import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import * as dns from 'dns';
import * as net from 'net';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly smtpHost = process.env.SMTP_HOST?.trim() || '';
  private readonly smtpPort = Number(process.env.SMTP_PORT || 465);
  private readonly smtpSecure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE.toLowerCase() === 'true'
      : Number(process.env.SMTP_PORT || 465) === 465;
  private readonly smtpUser = process.env.SMTP_USER?.trim() || '';
  private readonly smtpPass = process.env.SMTP_PASS || '';
  private readonly isConfigured = Boolean(this.smtpHost && this.smtpUser && this.smtpPass);

  constructor() {
    if (this.isConfigured) {
      this.logger.log(
        `SMTP configured (${this.smtpHost}:${this.smtpPort}, secure=${this.smtpSecure})`,
      );
    } else {
      this.logger.warn(
        'SMTP credentials are not configured; verification OTP codes will be logged to the console.',
      );
    }
  }

  private async createTransporter(): Promise<nodemailer.Transporter> {
    let connectHost = this.smtpHost;
    if (!net.isIP(connectHost)) {
      const resolved = await dns.promises.lookup(connectHost, { family: 4 });
      connectHost = resolved.address;
    }

    return nodemailer.createTransport({
      host: connectHost,
      port: this.smtpPort,
      secure: this.smtpSecure,
      servername: this.smtpHost,
      tls: {
        servername: this.smtpHost,
      },
      auth: {
        user: this.smtpUser,
        pass: this.smtpPass,
      },
      connectionTimeout: 15000,
      greetingTimeout: 15000,
      socketTimeout: 20000,
    } as nodemailer.TransportOptions);
  }

  async sendVerificationOtp(toEmail: string, firstName: string, otp: string): Promise<void> {
    const from =
      process.env.SMTP_FROM?.trim() ||
      `خطى للتدريب والاستشارات <${this.smtpUser || 'support@khutta.app'}>`;

    const subject = 'رمز التحقق من البريد الإلكتروني - خطى للتدريب والاستشارات';
    const text = [
      `مرحباً ${firstName || ''}،`,
      '',
      `رمز التحقق الخاص بك لإنشاء الحساب هو: ${otp}`,
      'صلاحية الرمز 10 دقائق فقط. لا تشارك هذا الرمز مع أي شخص.',
      '',
      'خطى للتدريب والاستشارات',
    ].join('\n');

    const html = `
      <div dir="rtl" style="font-family: 'Segoe UI', Tahoma, Arial, sans-serif; background-color: #f8fafc; padding: 32px 16px; color: #0f172a;">
        <div style="max-width: 520px; margin: 0 auto; background-color: #ffffff; border: 1px solid #d1fae5; border-radius: 16px; padding: 32px; text-align: right;">
          <h2 style="margin: 0 0 12px; font-size: 20px; color: #064e3b;">
            خطى للتدريب والاستشارات
          </h2>
          <p style="margin: 0 0 16px; font-size: 15px; line-height: 1.7; color: #334155;">
            مرحباً <strong>${firstName || 'بك'}</strong>،
          </p>
          <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.7; color: #334155;">
            لإتمام إنشاء حسابك وتأكيد بريدك الإلكتروني، يرجى إدخال رمز التحقق التالي في صفحة التسجيل:
          </p>
          <div dir="ltr" style="background-color: #ecfdf5; border: 1px solid #6ee7b7; border-radius: 12px; padding: 18px; text-align: center; margin: 0 0 20px;">
            <span style="font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #065f46; font-family: monospace;">
              ${otp}
            </span>
          </div>
          <p style="margin: 0 0 8px; font-size: 13px; color: #64748b;">
            • صلاحية هذا الرمز <strong>10 دقائق</strong> فقط.
          </p>
          <p style="margin: 0; font-size: 13px; color: #64748b;">
            • إذا لم تقم بطلب إنشاء حساب، يمكنك تجاهل هذه الرسالة بأمان.
          </p>
        </div>
      </div>
    `;

    if (!this.isConfigured) {
      this.logger.log(`[DEV EMAIL FALLBACK] OTP for ${toEmail}: ${otp}`);
      return;
    }

    try {
      const transporter = await this.createTransporter();
      await transporter.sendMail({
        from,
        to: toEmail,
        subject,
        text,
        html,
      });
      this.logger.log(`Verification OTP email sent to ${toEmail}`);
    } catch (err: any) {
      this.logger.error(
        `Failed to send verification OTP email to ${toEmail}: ${err?.message || err}`,
      );
      throw new BadRequestException(
        'تعذر إرسال رسالة التحقق إلى بريدك الإلكتروني، يرجى التأكد من صحة البريد والمحاولة مرة أخرى',
      );
    }
  }
}
