import {
  Injectable,
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { CertificatesService } from '../certificates/certificates.service';
import { IndividualTestsService } from '../individual-tests/individual-tests.service';
import { BundlesService } from '../bundles/bundles.service';
import { AuthService } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { PaymobService } from './paymob.service';
import {
  PaymentResponseDto,
  CertificateResponseDto,
  CreateIntentionResponseDto,
  ConfirmPaymentDto,
} from '@shared/dtos-and-types';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly certificatesService: CertificatesService,
    private readonly individualTestsService: IndividualTestsService,
    private readonly bundlesService: BundlesService,
    private readonly authService: AuthService,
    private readonly prisma: PrismaService,
    private readonly paymobService: PaymobService,
  ) {}

  /**
   * Creates a Paymob Intention for the user's active checkout item
   */
  async createIntention(userId: string): Promise<CreateIntentionResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      throw new NotFoundException('المستخدم غير موجود.');
    }

    // 1. Validate eligibility
    const activeIndTest = await this.individualTestsService.getActive(userId);
    const activeBundle = !activeIndTest
      ? await this.bundlesService.getActive(userId)
      : null;

    if (!activeIndTest && !activeBundle) {
      throw new NotFoundException('لا توجد باقة مكتملة أو اختبار فردي بانتظار الدفع.');
    }

    let payableAmount = 0;
    let itemTitle = '';
    let intentionItems: Array<{
      name: string;
      amount: number;
      description: string;
      quantity: number;
    }> | undefined = undefined;

    if (activeBundle) {
      const allFinished =
        activeBundle.tests &&
        activeBundle.tests.length > 0 &&
        activeBundle.tests.every((item) => item.finished);

      if (!allFinished) {
        throw new BadRequestException(
          'يجب إكمال جميع اختبارات الباقة قبل إتمام عملية الدفع.',
        );
      }

      if (typeof activeBundle.discountedPrice !== 'number' || activeBundle.discountedPrice <= 0) {
        throw new BadRequestException('تعذر تحديد سعر الباقة المطلوب دفعها بدقة.');
      }

      payableAmount = activeBundle.discountedPrice;
      const totalAmountInCents = Math.round(payableAmount * 100);
      const originalTotalPrice =
        activeBundle.originalPrice > 0 ? activeBundle.originalPrice : payableAmount;

      let accumulatedCents = 0;
      intentionItems = activeBundle.tests.map((test, index) => {
        const isLast = index === activeBundle.tests.length - 1;
        let itemCents: number;

        if (isLast) {
          itemCents = totalAmountInCents - accumulatedCents;
        } else {
          const itemPrice =
            typeof test.price === 'number' && test.price > 0
              ? test.price
              : payableAmount / activeBundle.tests.length;
          const ratio = itemPrice / originalTotalPrice;
          itemCents = Math.round(ratio * totalAmountInCents);
          accumulatedCents += itemCents;
        }

        const itemName = test.testTitle.trim();

        return {
          name: itemName,
          amount: itemCents,
          description: itemName,
          quantity: 1,
        };
      });

      itemTitle = `باقة اختبارات معتمدة (${activeBundle.tests.length} اختبار)`;
    } else if (activeIndTest) {
      if (typeof activeIndTest.price !== 'number' || activeIndTest.price <= 0) {
        throw new BadRequestException('تعذر تحديد سعر الاختبار المطلوب دفعه بدقة.');
      }

      payableAmount = activeIndTest.price;
      if (!activeIndTest.testTitle?.trim()) {
        throw new BadRequestException('عنوان الاختبار المطلوب دفعه غير متوفر.');
      }

      itemTitle = activeIndTest.testTitle.trim();

      intentionItems = [
        {
          name: itemTitle,
          amount: Math.round(payableAmount * 100),
          description: itemTitle,
          quantity: 1,
        },
      ];
    }

    // 2. Call Paymob Intention API
    const intention = await this.paymobService.createIntention({
      userId,
      amount: payableAmount,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber,
      },
      title: itemTitle,
      items: intentionItems,
    });

    return {
      clientSecret: intention.clientSecret,
      publicKey: intention.publicKey,
      intentionId: intention.intentionId,
      amount: intention.amount,
      currency: intention.currency,
      integrationId: intention.integrationId,
    };
  }

  private isPaymobBoolTrue(val: unknown): boolean {
    return val === true || String(val).toLowerCase() === 'true';
  }

  private extractUserIdFromTransaction(tx: any): string | null {
    const refCandidates = [
      tx?.order?.merchant_order_id,
      tx?.order?.special_reference,
      tx?.special_reference,
    ];

    for (const ref of refCandidates) {
      if (typeof ref === 'string' && ref.startsWith('USER_')) {
        const parts = ref.split('_');
        if (parts.length >= 2 && parts[1]?.trim()) {
          return parts[1].trim();
        }
      }
    }

    const extraUserId =
      tx?.payment_key_claims?.extra?.userId ??
      tx?.payment_key_claims?.extras?.userId ??
      tx?.order?.extra?.userId ??
      tx?.data?.extras?.userId;

    if (typeof extraUserId === 'string' && extraUserId.trim()) {
      return extraUserId.trim();
    }

    return null;
  }

  /**
   * Strict fail-closed verification & atomic fulfillment of a Paymob transaction.
   * Shared by both Webhook and Confirm endpoints.
   */
  private async verifyAndFulfillTransaction(
    tx: any,
    expectedUserId?: string,
  ): Promise<PaymentResponseDto> {
    if (!tx || tx.id === undefined || tx.id === null || !String(tx.id).trim()) {
      throw new BadRequestException('بيانات معاملة الدفع غير مكتملة أو غير صالحة.');
    }

    const paymobTransactionId = String(tx.id).trim();

    // 1. Strict status checks
    const isSuccess = this.isPaymobBoolTrue(tx.success);
    const isPending = this.isPaymobBoolTrue(tx.pending);
    const hasError = this.isPaymobBoolTrue(tx.error_occured);
    const isVoided = this.isPaymobBoolTrue(tx.is_voided);
    const isRefunded = this.isPaymobBoolTrue(tx.is_refunded);

    if (!isSuccess || isPending || hasError || isVoided || isRefunded) {
      throw new BadRequestException('عملية الدفع لم تكتمل بنجاح في سجلات Paymob.');
    }

    // 2. Strict integration ID check
    const txIntegrationId = Number(tx.integration_id);
    if (
      !Number.isFinite(txIntegrationId) ||
      txIntegrationId !== this.paymobService.getIntegrationId()
    ) {
      throw new BadRequestException(
        'معرف بوابة الدفع في المعاملة لا يطابق الإعدادات المعتمدة.',
      );
    }

    // 3. Strict currency check
    const txCurrency = String(tx.currency ?? '').trim().toUpperCase();
    if (txCurrency !== this.paymobService.getCurrency().toUpperCase()) {
      throw new BadRequestException('عملة المعاملة لا تطابق العملة المعتمدة.');
    }

    // 4. Strict user ownership check
    const txUserId = this.extractUserIdFromTransaction(tx);
    if (!txUserId) {
      throw new BadRequestException('تعذر التحقق من هوية المستخدم في بيانات المعاملة.');
    }
    if (expectedUserId && txUserId !== expectedUserId) {
      throw new UnauthorizedException('هذه المعاملة لا تخص حسابك.');
    }

    // 5. Persistent database idempotency pre-check
    const existing = await this.prisma.paymentTransaction.findUnique({
      where: { paymobTransactionId },
    });
    if (existing) {
      if (existing.userId !== txUserId) {
        throw new UnauthorizedException('هذه المعاملة مسجلة لحساب آخر.');
      }
      return new PaymentResponseDto({
        success: true,
        type: existing.orderType as 'individual' | 'bundle',
        certificates: [],
        count: existing.certificateCount,
        message: 'تم تأكيد هذه المعاملة وتفعيل الشهادات مسبقاً بنجاح.',
      });
    }

    // 6. Active order & strict amount verification
    const activeIndTest = await this.individualTestsService.getActive(txUserId);
    const activeBundle = !activeIndTest
      ? await this.bundlesService.getActive(txUserId)
      : null;

    if (!activeIndTest && !activeBundle) {
      throw new BadRequestException(
        'لا يوجد اختبار أو باقة نشطة بانتظار الدفع لهذا الحساب.',
      );
    }

    if (activeBundle) {
      const allFinished =
        activeBundle.tests &&
        activeBundle.tests.length > 0 &&
        activeBundle.tests.every((item) => item.finished);

      if (!allFinished) {
        throw new BadRequestException(
          'يجب إكمال جميع اختبارات الباقة قبل تأكيد عملية الدفع.',
        );
      }
    }

    const expectedAmount = activeIndTest
      ? activeIndTest.price
      : activeBundle!.discountedPrice;

    if (typeof expectedAmount !== 'number' || expectedAmount <= 0) {
      throw new BadRequestException('تعذر تحديد المبلغ المستحق للطلب بدقة.');
    }

    const expectedAmountCents = Math.round(expectedAmount * 100);
    const paidAmountCents = Number(tx.amount_cents);
    if (!Number.isFinite(paidAmountCents) || paidAmountCents !== expectedAmountCents) {
      throw new BadRequestException('المبلغ المدفوع لا يطابق المبلغ المستحق للطلب.');
    }

    const rawSpecialRef =
      tx.order?.merchant_order_id ??
      tx.order?.special_reference ??
      tx.special_reference ??
      null;
    const specialReference =
      rawSpecialRef !== null && rawSpecialRef !== undefined
        ? String(rawSpecialRef)
        : null;
    const paymobOrderId =
      tx.order?.id !== undefined && tx.order?.id !== null
        ? String(tx.order.id)
        : null;

    // 7. Single atomic Prisma transaction for ledger, certificate issuance, payment total & cleanup
    try {
      return await this.prisma.$transaction(async (db) => {
        const orderType: 'individual' | 'bundle' = activeIndTest
          ? 'individual'
          : 'bundle';
        const certCount = activeIndTest ? 1 : activeBundle!.tests.length;

        const paymentTx = await db.paymentTransaction.create({
          data: {
            paymobTransactionId,
            paymobOrderId,
            specialReference,
            userId: txUserId,
            amountCents: paidAmountCents,
            currency: txCurrency,
            orderType,
            certificateCount: certCount,
          },
        });

        let issuedCertDtos: CertificateResponseDto[] = [];

        if (activeIndTest) {
          const cert = await this.certificatesService.acquireCertificate(
            txUserId,
            activeIndTest.testVariantId,
            db,
            paymentTx.id,
          );
          issuedCertDtos = [new CertificateResponseDto(cert)];
          await db.activeIndividualTest.deleteMany({
            where: { userId: txUserId },
          });
        } else {
          const variantIds = activeBundle!.tests.map((item) => item.variantId);
          const createdCerts =
            await this.certificatesService.acquireBundleCertificates(
              txUserId,
              variantIds,
              db,
              paymentTx.id,
            );

          issuedCertDtos = createdCerts.map(
            (cert) => new CertificateResponseDto(cert),
          );

          const bundleRecord = await db.activeBundle.findUnique({
            where: { userId: txUserId },
          });
          if (bundleRecord) {
            await db.activeBundleItem.deleteMany({
              where: { bundleId: bundleRecord.id },
            });
            await db.activeBundle.delete({
              where: { userId: txUserId },
            });
          }
        }

        await db.user.update({
          where: { id: txUserId },
          data: {
            totalMoneyPaid: {
              increment: expectedAmount,
            },
          },
        });

        this.logger.log(
          `Verified & fulfilled Paymob tx ${paymobTransactionId} (${orderType}, ${issuedCertDtos.length} certs, ${expectedAmount} ${txCurrency}) for user ${txUserId}`,
        );

        return new PaymentResponseDto({
          success: true,
          type: orderType,
          certificates: issuedCertDtos,
          count: issuedCertDtos.length,
        });
      });
    } catch (err: any) {
      if (err?.code === 'P2002') {
        const alreadyRecorded = await this.prisma.paymentTransaction.findUnique({
          where: { paymobTransactionId },
        });
        if (alreadyRecorded && alreadyRecorded.userId === txUserId) {
          return new PaymentResponseDto({
            success: true,
            type: alreadyRecorded.orderType as 'individual' | 'bundle',
            certificates: [],
            count: alreadyRecorded.certificateCount,
            message: 'تم تأكيد هذه المعاملة وتفعيل الشهادات مسبقاً بنجاح.',
          });
        }
      }
      throw err;
    }
  }

  /**
   * Webhook handler for Paymob Transaction Processed callback
   * Authenticates mandatory HMAC SHA-512 and fulfills order atomically
   */
  async handleWebhook(body: any, queryHmac?: string) {
    const obj = body?.obj ?? body;
    if (!obj || typeof obj !== 'object') {
      throw new BadRequestException('Invalid Paymob webhook payload.');
    }

    const hmacToVerify = queryHmac || body?.hmac;
    if (!hmacToVerify) {
      this.logger.error('Rejected Paymob webhook: missing HMAC signature');
      throw new UnauthorizedException('Missing Paymob HMAC signature.');
    }

    const isValid = this.paymobService.verifyHmac(obj, hmacToVerify);
    if (!isValid) {
      this.logger.error(`Invalid HMAC signature for transaction ${obj.id}`);
      throw new UnauthorizedException('Invalid Paymob HMAC signature.');
    }

    if (!this.isPaymobBoolTrue(obj.success) || this.isPaymobBoolTrue(obj.pending)) {
      this.logger.warn(
        `Webhook ignored for non-completed transaction ${obj.id}: success=${obj.success}, pending=${obj.pending}, error_occured=${obj.error_occured}`,
      );
      return { success: false, message: 'Transaction not completed successfully' };
    }

    const result = await this.verifyAndFulfillTransaction(obj);
    return {
      success: true,
      message: 'Payment verified and certificates issued',
      result,
    };
  }

  /**
   * Confirmation endpoint called by client after Pixel onSuccess or 3DS redirect.
   * Strictly requires transactionId and verifies the transaction directly against Paymob API.
   */
  async confirmPayment(
    userId: string,
    confirmDto: ConfirmPaymentDto,
  ): Promise<PaymentResponseDto> {
    const rawTxId = confirmDto?.transactionId;
    if (
      rawTxId === undefined ||
      rawTxId === null ||
      !String(rawTxId).trim()
    ) {
      throw new BadRequestException('معرّف المعاملة مطلوب لتأكيد الدفع.');
    }

    const tx = await this.paymobService.getTransaction(rawTxId);
    return this.verifyAndFulfillTransaction(tx, userId);
  }
}
