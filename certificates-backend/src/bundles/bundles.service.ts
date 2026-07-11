import { Injectable, BadRequestException, NotFoundException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { attachMetrics, calculateBundlePricing } from '@shared/pricing';

@Injectable()
export class BundlesService {
  private readonly logger = new Logger(BundlesService.name);

  constructor(private readonly prisma: PrismaService) {}

  async confirm(userId: string, variantIds: string[]) {
    // 1. Check if user already has an active bundle
    const activeBundle = await this.prisma.activeBundle.findUnique({
      where: { userId },
    });
    if (activeBundle) {
      throw new BadRequestException('لديك باقة اختبارات نشطة ومحجوزة حالياً. لا يمكنك حجز باقة جديدة.');
    }

    const uniqueVariantIds = Array.from(
      new Set(
        Array.isArray(variantIds)
          ? variantIds.filter((id) => typeof id === 'string' && id.trim().length > 0)
          : [],
      ),
    );

    if (uniqueVariantIds.length === 0) {
      throw new BadRequestException('يجب اختيار اختبار واحد على الأقل لحجز الباقة.');
    }

    // 2. Validate that all variant IDs exist
    const variants = await this.prisma.testVariant.findMany({
      where: { id: { in: uniqueVariantIds } },
    });
    if (variants.length !== uniqueVariantIds.length) {
      throw new BadRequestException('بعض معرفات الاختبارات المحددة غير صالحة.');
    }

    // 3. Create active bundle with bundle items
    const created = await this.prisma.activeBundle.create({
      data: {
        userId,
        items: {
          create: uniqueVariantIds.map((variantId) => ({
            testVariantId: variantId,
            finished: false,
          })),
        },
      },
      include: {
        items: {
          include: {
            testVariant: {
              include: {
                test: true,
              },
            },
          },
        },
      },
    });

    this.logger.log(`User ${userId} confirmed new bundle with ${uniqueVariantIds.length} test variants: [${uniqueVariantIds.join(', ')}]`);
    return created;
  }

  async getActive(userId: string) {
    const activeBundle = await this.prisma.activeBundle.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            testVariant: {
              include: {
                test: true,
              },
            },
          },
        },
      },
    });
    if (!activeBundle) return null;

    // Map properties to match the frontend expected ConfirmedBundle shape

    const tests = activeBundle.items.map((item) => {
      const variant: any = item.testVariant;
      attachMetrics(variant);
      return {
        variantId: variant.id,
        testId: variant.testId,
        testTitle: variant.test.arabicTitle || variant.test.englishTitle || variant.test.title || '',
        arabicTitle: variant.test.arabicTitle || '',
        englishTitle: variant.test.englishTitle || '',
        cert: variant.test.cert,
        tierName: variant.tierName,
        hours: variant.hours,
        duration: variant.duration,
        questionCount: variant.questionCount,
        price: variant.price,
        finished: item.finished,
        finishedAt: item.finishedAt,
      };
    });

    const pricing = calculateBundlePricing(tests);

    return {
      id: activeBundle.id,
      userId: activeBundle.userId,
      createdAt: activeBundle.createdAt,
      tests,
      ...pricing,
    };
  }

  async progress(userId: string, testVariantId: string) {
    const activeBundle = await this.prisma.activeBundle.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            testVariant: {
              include: {
                test: true,
              },
            },
          },
        },
      },
    });

    if (!activeBundle) {
      throw new NotFoundException('لا توجد باقة نشطة لهذا المستخدم.');
    }

    const bundleItem = activeBundle.items.find(
      (item) => item.testVariantId === testVariantId,
    );

    if (!bundleItem) {
      throw new BadRequestException('هذا الاختبار ليس جزءاً من باقتك النشطة.');
    }

    // Update the progress
    await this.prisma.activeBundleItem.update({
      where: { id: bundleItem.id },
      data: {
        finished: true,
        finishedAt: new Date(),
      },
    });

    // Verify if all items in bundle are now finished
    const updatedBundle = await this.prisma.activeBundle.findUnique({
      where: { userId },
      include: { items: true },
    });

    const allFinished = updatedBundle?.items.every((item) => item.finished) ?? false;

    this.logger.log(`User ${userId} completed test variant ${testVariantId} in bundle. All finished: ${allFinished}`);

    return {
      success: true,
      allFinished,
    };
  }

  /**
   * Adds one or more test variants to an existing active bundle without discarding completed progress.
   */
  async addItems(userId: string, variantIds: string[]) {
    const activeBundle = await this.prisma.activeBundle.findUnique({
      where: { userId },
      include: {
        items: true,
      },
    });

    if (!activeBundle) {
      throw new NotFoundException('لا توجد باقة نشطة حالياً لإضافة اختبارات إليها.');
    }

    const uniqueIds = Array.from(
      new Set(
        Array.isArray(variantIds)
          ? variantIds.filter((id) => typeof id === 'string' && id.trim().length > 0)
          : [],
      ),
    );

    if (uniqueIds.length === 0) {
      throw new BadRequestException('يرجى تحديد اختبار واحد على الأقل للإضافة.');
    }

    const variants = await this.prisma.testVariant.findMany({
      where: { id: { in: uniqueIds } },
    });
    if (variants.length !== uniqueIds.length) {
      throw new BadRequestException('بعض معرفات الاختبارات المحددة غير صالحة.');
    }

    const existingVariantIds = new Set(activeBundle.items.map((i) => i.testVariantId));

    for (const v of variants) {
      if (existingVariantIds.has(v.id)) {
        throw new BadRequestException('هذا الاختبار موجود بالفعل في باقتك النشطة.');
      }
    }

    await this.prisma.activeBundleItem.createMany({
      data: uniqueIds.map((testVariantId) => ({
        bundleId: activeBundle.id,
        testVariantId,
        finished: false,
      })),
    });

    this.logger.log(`User ${userId} added ${uniqueIds.length} test variant(s) [${uniqueIds.join(', ')}] to active bundle ${activeBundle.id}`);
    return this.getActive(userId);
  }

  /**
   * Removes an unfinished test variant from an active bundle while keeping completed items intact.
   */
  async removeItem(userId: string, testVariantId: string) {
    const activeBundle = await this.prisma.activeBundle.findUnique({
      where: { userId },
      include: { items: true },
    });

    if (!activeBundle) {
      throw new NotFoundException('لا توجد باقة نشطة حالياً.');
    }

    const targetItem = activeBundle.items.find((i) => i.testVariantId === testVariantId);
    if (!targetItem) {
      throw new NotFoundException('هذا الاختبار غير موجود في باقتك النشطة.');
    }

    if (targetItem.finished) {
      throw new BadRequestException('لا يمكن إزالة اختبار تم اجتيازه بالفعل من الباقة.');
    }

    if (activeBundle.items.length <= 1) {
      throw new BadRequestException('لا يمكن إزالة آخر اختبار في الباقة. يمكنك إلغاء الباقة بالكامل بدلاً من ذلك.');
    }

    await this.prisma.activeBundleItem.delete({
      where: { id: targetItem.id },
    });

    this.logger.log(`User ${userId} removed unfinished test variant ${testVariantId} from active bundle ${activeBundle.id}`);
    return this.getActive(userId);
  }
}
