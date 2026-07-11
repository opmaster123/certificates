import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import axios from 'axios';
import * as crypto from 'crypto';

export interface PaymobBillingData {
  first_name: string;
  last_name: string;
  email: string;
  phone_number?: string;
  apartment?: string;
  floor?: string;
  street?: string;
  building?: string;
  postal_code?: string;
  city?: string;
  country?: string;
  state?: string;
}

export interface PaymobItemDto {
  name: string;
  amount: number;
  description: string;
  quantity: number;
}

export interface CreateIntentionOptions {
  userId: string;
  amount: number;
  user: {
    id: string;
    email: string;
    firstName?: string;
    lastName?: string;
    phoneNumber?: string | null;
  };
  title?: string;
  items?: PaymobItemDto[];
}

@Injectable()
export class PaymobService {
  private readonly logger = new Logger(PaymobService.name);

  private readonly baseUrl: string;
  private readonly apiKey: string;
  private readonly secretKey: string;
  private readonly publicKey: string;
  private readonly hmacSecret: string;
  private readonly integrationId: number;
  private readonly currency: string;
  private readonly frontendUrl: string;
  private readonly webhookUrl?: string;

  private authToken: string | null = null;
  private authTokenExpiresAt = 0;

  constructor() {
    const baseUrl = process.env.PAYMOB_BASE_URL?.trim();
    const apiKey = process.env.PAYMOB_API_KEY?.trim();
    const secretKey = process.env.PAYMOB_SECRET_KEY?.trim();
    const publicKey = process.env.PAYMOB_PUBLIC_KEY?.trim();
    const hmacSecret = process.env.PAYMOB_HMAC_SECRET?.trim();
    const integrationIdStr = process.env.PAYMOB_INTEGRATION_ID?.trim();
    const currency = process.env.PAYMOB_CURRENCY?.trim();
    const frontendUrl = process.env.FRONTEND_URL?.trim();
    const webhookUrl = process.env.PAYMOB_WEBHOOK_URL?.trim() || undefined;

    if (!baseUrl) {
      throw new Error('PAYMOB_BASE_URL environment variable is required and missing.');
    }
    if (!apiKey) {
      throw new Error('PAYMOB_API_KEY environment variable is required and missing.');
    }
    if (!secretKey) {
      throw new Error('PAYMOB_SECRET_KEY environment variable is required and missing.');
    }
    if (!publicKey) {
      throw new Error('PAYMOB_PUBLIC_KEY environment variable is required and missing.');
    }
    if (!hmacSecret) {
      throw new Error('PAYMOB_HMAC_SECRET environment variable is required and missing.');
    }
    const integrationIdNum = Number(integrationIdStr);
    if (!integrationIdStr || !Number.isFinite(integrationIdNum)) {
      throw new Error(
        'PAYMOB_INTEGRATION_ID environment variable is required and must be a valid number.',
      );
    }
    if (!currency) {
      throw new Error('PAYMOB_CURRENCY environment variable is required and missing.');
    }
    if (!frontendUrl) {
      throw new Error('FRONTEND_URL environment variable is required and missing.');
    }
    if (!webhookUrl) {
      this.logger.warn(
        'PAYMOB_WEBHOOK_URL is not set; ensure the Transaction Processed Callback URL is configured in Paymob Dashboard.',
      );
    }

    this.baseUrl = baseUrl.replace(/\/+$/, '');
    this.apiKey = apiKey;
    this.secretKey = secretKey;
    this.publicKey = publicKey;
    this.hmacSecret = hmacSecret;
    this.integrationId = integrationIdNum;
    this.currency = currency;
    this.frontendUrl = frontendUrl.replace(/\/+$/, '');
    this.webhookUrl = webhookUrl;
  }

  /**
   * Authenticates with Paymob using PAYMOB_API_KEY to obtain a short-lived Bearer auth token
   */
  private async getAuthToken(forceRefresh = false): Promise<string> {
    if (!forceRefresh && this.authToken && Date.now() < this.authTokenExpiresAt) {
      return this.authToken;
    }

    const response = await axios.post(
      `${this.baseUrl}/api/auth/tokens`,
      { api_key: this.apiKey },
      {
        headers: {
          'Content-Type': 'application/json',
        },
      },
    );

    const token = response.data?.token;
    if (typeof token !== 'string' || !token.trim()) {
      throw new Error('Paymob auth response did not include a valid token.');
    }

    this.authToken = token.trim();
    this.authTokenExpiresAt = Date.now() + 45 * 60 * 1000;
    return this.authToken;
  }

  /**
   * Creates a Paymob Intention for Pixel / Unified checkout
   */
  async createIntention(options: CreateIntentionOptions) {
    const { userId, amount, user, title } = options;
    const amountInCents = Math.round(amount * 100);

    if (!user.firstName?.trim()) {
      throw new BadRequestException('الاسم الأول مطلوب لإتمام عملية الدفع.');
    }
    if (!user.lastName?.trim()) {
      throw new BadRequestException('اسم العائلة مطلوب لإتمام عملية الدفع.');
    }
    if (!user.email?.trim()) {
      throw new BadRequestException('البريد الإلكتروني مطلوب لإتمام عملية الدفع.');
    }
    if (!user.phoneNumber?.trim()) {
      throw new BadRequestException(
        'يرجى إضافة رقم الهاتف في ملفك الشخصي قبل إتمام عملية الدفع.',
      );
    }
    if (!title?.trim()) {
      throw new BadRequestException('عنوان عملية الدفع مطلوب.');
    }

    const firstName = user.firstName.trim();
    const lastName = user.lastName.trim();
    const email = user.email.trim();
    const phoneNumber = user.phoneNumber.trim();
    const itemTitle = title.trim();

    const specialReference = `USER_${userId}_${Date.now()}`;
    const redirectionUrl = `${this.frontendUrl}/certificates`;

    const intentionItems =
      options.items && options.items.length > 0
        ? options.items
        : [
            {
              name: itemTitle,
              amount: amountInCents,
              description: itemTitle,
              quantity: 1,
            },
          ];

    const payload: Record<string, any> = {
      amount: amountInCents,
      currency: this.currency,
      payment_methods: [this.integrationId],
      redirection_url: redirectionUrl,
      items: intentionItems,
      billing_data: {
        apartment: 'NA',
        first_name: firstName,
        last_name: lastName,
        street: 'NA',
        building: 'NA',
        phone_number: phoneNumber,
        city: 'Cairo',
        country: 'EG',
        email: email,
        floor: 'NA',
        state: 'Cairo',
      },
      customer: {
        first_name: firstName,
        last_name: lastName,
        email: email,
        extras: {
          userId,
        },
      },
      extras: {
        userId,
      },
      special_reference: specialReference,
    };

    if (this.webhookUrl) {
      payload.notification_url = this.webhookUrl;
    }

    try {
      this.logger.log(
        `Creating Paymob Intention for userId: ${userId}, amount: ${amount} ${this.currency}`,
      );

      const response = await axios.post(
        `${this.baseUrl}/v1/intention/`,
        payload,
        {
          headers: {
            Authorization: `Token ${this.secretKey}`,
            'Content-Type': 'application/json',
          },
        },
      );

      const data = response.data;
      if (!data.client_secret) {
        throw new Error('Paymob intention response is missing client_secret.');
      }
      const clientSecret = data.client_secret;
      const intentionId = String(data.id);

      return {
        clientSecret,
        publicKey: this.publicKey,
        intentionId,
        amount,
        currency: this.currency,
        integrationId: this.integrationId,
        specialReference,
      };
    } catch (error: any) {
      this.logger.error(
        `Failed to create Paymob Intention: ${error?.response?.data ? JSON.stringify(error.response.data) : error.message}`,
      );
      const errorMessage =
        error?.response?.data?.message ??
        error?.message ??
        'فشل في إنشاء جلسة الدفع عبر Paymob.';
      throw new BadRequestException(errorMessage);
    }
  }

  /**
   * Verifies the HMAC SHA-512 signature on Paymob callbacks
   * Following Paymob's 20-field canonical lexicographical specification
   */
  verifyHmac(obj: any, providedHmac: string): boolean {
    if (!obj || !providedHmac) {
      return false;
    }

    // Handle nested order ID
    const orderId =
      obj.order && typeof obj.order === 'object' && obj.order.id !== undefined
        ? obj.order.id
        : obj.order !== undefined && obj.order !== null
          ? obj.order
          : '';

    // Standard 20 fields in exact alphabetical order
    const fields = [
      obj.amount_cents,
      obj.created_at,
      obj.currency,
      obj.error_occured, // single 'r' is intentional per Paymob spec
      obj.has_parent_transaction,
      obj.id,
      obj.integration_id,
      obj.is_3d_secure,
      obj.is_auth,
      obj.is_capture,
      obj.is_refunded,
      obj.is_standalone_payment,
      obj.is_voided,
      orderId,
      obj.owner,
      obj.pending,
      obj.source_data?.pan ?? '',
      obj.source_data?.sub_type ?? '',
      obj.source_data?.type ?? '',
      obj.success,
    ];

    const concatenatedString = fields
      .map((val) => (val === null || val === undefined ? '' : String(val)))
      .join('');

    const calculatedHmac = crypto
      .createHmac('sha512', this.hmacSecret)
      .update(concatenatedString)
      .digest('hex');

    const calculatedBuffer = Buffer.from(calculatedHmac.toLowerCase(), 'utf8');
    const providedBuffer = Buffer.from(String(providedHmac).trim().toLowerCase(), 'utf8');

    const isValid =
      calculatedBuffer.length === providedBuffer.length &&
      crypto.timingSafeEqual(calculatedBuffer, providedBuffer);

    if (!isValid) {
      this.logger.warn(
        `Paymob HMAC mismatch. Calculated: ${calculatedHmac}, Provided: ${providedHmac}`,
      );
    }

    return isValid;
  }

  /**
   * Inquires a transaction directly from Paymob API (fail-closed)
   */
  async getTransaction(transactionId: string | number) {
    const normalizedId = String(transactionId ?? '').trim();
    if (!normalizedId) {
      throw new BadRequestException('معرّف معاملة الدفع غير صالح.');
    }

    const url = `${this.baseUrl}/api/acceptance/transactions/${encodeURIComponent(normalizedId)}`;

    try {
      let token = await this.getAuthToken(false);
      let response;

      try {
        response = await axios.get(url, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      } catch (err: any) {
        if (err?.response?.status === 401) {
          token = await this.getAuthToken(true);
          response = await axios.get(url, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          });
        } else {
          throw err;
        }
      }

      if (!response?.data || response.data.id === undefined || response.data.id === null) {
        throw new Error('Paymob transaction inquiry response missing transaction id.');
      }

      return response.data;
    } catch (error: any) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(
        `Failed to inquire transaction ${normalizedId}: ${error?.response?.data ? JSON.stringify(error.response.data) : error.message}`,
      );
      throw new BadRequestException('تعذر التحقق من حالة المعاملة لدى Paymob.');
    }
  }

  getPublicKey(): string {
    return this.publicKey;
  }

  getIntegrationId(): number {
    return this.integrationId;
  }

  getCurrency(): string {
    return this.currency;
  }
}
