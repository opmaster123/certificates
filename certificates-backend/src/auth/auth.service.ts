import {
  Injectable,
  ConflictException,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
  Inject,
  forwardRef,
  Logger,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { BundlesService } from '../bundles/bundles.service';
import { MailService } from './mail.service';
import { RegisterProfile, UpdateProfile, ChangePasswordData } from '@shared/dtos-and-types/auth';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import * as express from 'express';

const ENGLISH_NAME_REGEX = /^[A-Za-z\s'-]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_REGEX = /^\d{6}$/;
const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;

function safeUser(user: any) {
  if (!user) return null;
  const { password, ...result } = user;
  return result;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    @Inject(forwardRef(() => BundlesService))
    private readonly bundlesService: BundlesService,
    private readonly mailService: MailService,
  ) {}

  async getMe(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });
    if (!user) return null;

    const activeBundle = await this.bundlesService.getActive(id);

    let activeLock: any = null;
    if (activeBundle) {
      const isReadyForPayment =
        activeBundle.tests &&
        activeBundle.tests.length > 0 &&
        activeBundle.tests.every((t) => t.finished);
      const finishedCount = activeBundle.tests
        ? activeBundle.tests.filter((t) => t.finished).length
        : 0;
      const totalCount = activeBundle.tests ? activeBundle.tests.length : 0;

      activeLock = {
        type: 'bundle',
        isBundle: true,
        isReadyForPayment,
        finishedCount,
        totalCount,
        items: activeBundle.tests,
        payablePrice: activeBundle.discountedPrice,
        originalPrice: activeBundle.originalPrice,
        discountPercentage: activeBundle.discountPercentage,
        discountAmount: activeBundle.discountAmount,
        totalCpe: activeBundle.totalHours,
        bundle: activeBundle,
      };
    }

    return {
      ...safeUser(user),
      activeBundle,
      activeLock,
    };
  }

  async cancelActiveLock(userId: string): Promise<{ success: boolean; type: 'bundle' }> {
    const activeBundle = await this.prisma.activeBundle.findUnique({
      where: { userId },
    });
    if (activeBundle) {
      await this.prisma.activeBundleItem.deleteMany({
        where: { bundleId: activeBundle.id },
      });
      await this.prisma.activeBundle.delete({
        where: { userId },
      });
      this.logger.log(`Active bundle lock cancelled for user ID: ${userId}`);
      return { success: true, type: 'bundle' };
    }

    throw new NotFoundException('لا توجد باقة نشطة لإلغائها.');
  }

  async register(data: RegisterProfile, response: express.Response) {
    const normalizedEmail = data.email?.trim().toLowerCase() || '';
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      throw new BadRequestException('يرجى إدخال بريد إلكتروني صحيح');
    }

    const existing = await this.prisma.user.findFirst({
      where: { email: { equals: normalizedEmail, mode: 'insensitive' } },
    });
    if (existing) {
      throw new ConflictException('البريد الإلكتروني مسجل بالفعل');
    }

    const rawOtp = typeof data.otp === 'string' ? data.otp.trim() : '';

    // Step 2: Verify 6-digit OTP and create user account
    if (rawOtp.length > 0) {
      if (!OTP_REGEX.test(rawOtp)) {
        throw new BadRequestException('رمز التحقق يجب أن يكون مكوناً من 6 أرقام');
      }

      const verification = await this.prisma.emailVerification.findUnique({
        where: { email: normalizedEmail },
      });

      if (!verification) {
        throw new BadRequestException(
          'لم يتم العثور على طلب تحقق نشط لهذا البريد الإلكتروني. يرجى طلب رمز جديد.',
        );
      }

      if (verification.expiresAt.getTime() < Date.now()) {
        await this.prisma.emailVerification.delete({
          where: { id: verification.id },
        });
        throw new BadRequestException('انتهت صلاحية رمز التحقق. يرجى طلب رمز جديد.');
      }

      if (verification.attempts >= OTP_MAX_ATTEMPTS) {
        await this.prisma.emailVerification.delete({
          where: { id: verification.id },
        });
        throw new BadRequestException(
          'تم تجاوز الحد الأقصى لمحاولات إدخال الرمز. يرجى طلب رمز جديد.',
        );
      }

      const isOtpMatch = await bcrypt.compare(rawOtp, verification.codeHash);
      if (!isOtpMatch) {
        const nextAttempts = verification.attempts + 1;
        if (nextAttempts >= OTP_MAX_ATTEMPTS) {
          await this.prisma.emailVerification.delete({
            where: { id: verification.id },
          });
          throw new BadRequestException(
            'رمز التحقق غير صحيح، وتم تجاوز الحد الأقصى للمحاولات. يرجى طلب رمز جديد.',
          );
        }

        await this.prisma.emailVerification.update({
          where: { id: verification.id },
          data: { attempts: { increment: 1 } },
        });
        throw new BadRequestException('رمز التحقق غير صحيح');
      }

      const stored = verification.payload as {
        password: string;
        firstName: string;
        secondName: string;
        thirdName: string;
        lastName: string;
        avatar: string | null;
        phoneNumber: string | null;
        birthDate: string | null;
        jobTitle: string | null;
        company: string | null;
        experienceYears: number | null;
      };

      const user = await this.prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            email: normalizedEmail,
            password: stored.password,
            firstName: stored.firstName,
            secondName: stored.secondName,
            thirdName: stored.thirdName,
            lastName: stored.lastName,
            avatar: stored.avatar || null,
            phoneNumber: stored.phoneNumber || null,
            birthDate: stored.birthDate ? new Date(stored.birthDate) : null,
            jobTitle: stored.jobTitle || null,
            company: stored.company || null,
            experienceYears: stored.experienceYears ?? null,
          },
        });

        await tx.emailVerification.delete({
          where: { id: verification.id },
        });

        return created;
      });

      const payload = { sub: user.id, email: user.email };
      const access_token = this.jwtService.sign(payload);

      response.cookie('token', access_token, {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        path: '/',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      this.logger.log(`New user verified & registered successfully: ${user.email} (ID: ${user.id})`);
      return { success: true };
    }

    // Step 1: Validate registration fields, generate 6-digit OTP, and send verification email
    if (!data.password || data.password.length < 6) {
      throw new BadRequestException('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
    }

    const firstName = data.firstName?.trim() || '';
    const secondName = data.secondName?.trim() || '';
    const thirdName = data.thirdName?.trim() || '';
    const lastName = data.lastName?.trim() || '';

    if (!firstName || !ENGLISH_NAME_REGEX.test(firstName)) {
      throw new BadRequestException(
        'الاسم الأول يجب أن يكون بالأحرف الإنجليزية فقط',
      );
    }
    if (!secondName || !ENGLISH_NAME_REGEX.test(secondName)) {
      throw new BadRequestException(
        'الاسم الثاني يجب أن يكون بالأحرف الإنجليزية فقط',
      );
    }
    if (!thirdName || !ENGLISH_NAME_REGEX.test(thirdName)) {
      throw new BadRequestException(
        'الاسم الثالث يجب أن يكون بالأحرف الإنجليزية فقط',
      );
    }
    if (!lastName || !ENGLISH_NAME_REGEX.test(lastName)) {
      throw new BadRequestException(
        'الاسم الرابع (العائلة) يجب أن يكون بالأحرف الإنجليزية فقط',
      );
    }

    const existingPending = await this.prisma.emailVerification.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingPending) {
      const elapsed = Date.now() - existingPending.lastSentAt.getTime();
      if (elapsed < OTP_RESEND_COOLDOWN_MS) {
        const waitSeconds = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000);
        throw new BadRequestException(
          `يرجى الانتظار ${waitSeconds} ثانية قبل إعادة إرسال رمز التحقق`,
        );
      }
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);
    const otp = crypto.randomInt(100000, 1000000).toString();
    const codeHash = await bcrypt.hash(otp, 10);

    const parsedExperience =
      data.experienceYears !== undefined &&
      data.experienceYears !== null &&
      String(data.experienceYears) !== ''
        ? parseInt(String(data.experienceYears), 10)
        : null;

    const storedPayload = {
      password: hashedPassword,
      firstName,
      secondName,
      thirdName,
      lastName,
      avatar: data.avatar || null,
      phoneNumber: data.phoneNumber || null,
      birthDate: data.birthDate ? new Date(data.birthDate).toISOString() : null,
      jobTitle: data.jobTitle || null,
      company: data.company || null,
      experienceYears: Number.isNaN(parsedExperience) ? null : parsedExperience,
    };

    const now = new Date();
    const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

    await this.prisma.emailVerification.upsert({
      where: { email: normalizedEmail },
      create: {
        email: normalizedEmail,
        codeHash,
        payload: storedPayload,
        attempts: 0,
        lastSentAt: now,
        expiresAt,
      },
      update: {
        codeHash,
        payload: storedPayload,
        attempts: 0,
        lastSentAt: now,
        expiresAt,
      },
    });

    await this.mailService.sendVerificationOtp(normalizedEmail, firstName, otp);

    return {
      success: true,
      requiresVerification: true,
      message: 'تم إرسال رمز التحقق المكون من 6 أرقام إلى بريدك الإلكتروني',
    };
  }

  async login(data: any, response: express.Response) {
    const emailInput = data.email?.trim() || '';
    const user = await this.prisma.user.findFirst({
      where: { email: { equals: emailInput, mode: 'insensitive' } },
    });
    if (!user) {
      this.logger.warn(`Failed login attempt - user not found: ${data.email}`);
      throw new UnauthorizedException(
        'البريد الإلكتروني أو كلمة المرور غير صحيحة',
      );
    }

    const isMatch = await bcrypt.compare(data.password, user.password);
    if (!isMatch) {
      this.logger.warn(`Failed login attempt - invalid password for: ${data.email}`);
      throw new UnauthorizedException(
        'البريد الإلكتروني أو كلمة المرور غير صحيحة',
      );
    }

    const payload = { sub: user.id, email: user.email };
    const access_token = this.jwtService.sign(payload);

    // Set cookie containing the JWT token
    response.cookie('token', access_token, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    this.logger.log(`User logged in successfully: ${user.email} (ID: ${user.id})`);
    return { success: true };
  }

  async logout(response: express.Response) {
    // Clear the token cookie
    response.cookie('token', '', {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      expires: new Date(0), // Set expiration date in the past to delete the cookie
    });

    this.logger.log('User logged out');
    return { success: true };
  }

  async updateProfile(userId: string, data: UpdateProfile) {
    const firstName = data.firstName?.trim();
    const secondName = data.secondName?.trim();
    const thirdName = data.thirdName?.trim();
    const lastName = data.lastName?.trim();

    if (firstName !== undefined) {
      if (!firstName || !ENGLISH_NAME_REGEX.test(firstName)) {
        throw new BadRequestException(
          'الاسم الأول يجب أن يكون بالأحرف الإنجليزية فقط',
        );
      }
    }
    if (secondName !== undefined) {
      if (!secondName || !ENGLISH_NAME_REGEX.test(secondName)) {
        throw new BadRequestException(
          'الاسم الثاني يجب أن يكون بالأحرف الإنجليزية فقط',
        );
      }
    }
    if (thirdName !== undefined) {
      if (!thirdName || !ENGLISH_NAME_REGEX.test(thirdName)) {
        throw new BadRequestException(
          'الاسم الثالث يجب أن يكون بالأحرف الإنجليزية فقط',
        );
      }
    }
    if (lastName !== undefined) {
      if (!lastName || !ENGLISH_NAME_REGEX.test(lastName)) {
        throw new BadRequestException(
          'الاسم الرابع (العائلة) يجب أن يكون بالأحرف الإنجليزية فقط',
        );
      }
    }

    const updateData: any = {};
    if (firstName !== undefined) updateData.firstName = firstName;
    if (secondName !== undefined) updateData.secondName = secondName;
    if (thirdName !== undefined) updateData.thirdName = thirdName;
    if (lastName !== undefined) updateData.lastName = lastName;
    if (data.email !== undefined && data.email !== null)
      updateData.email = data.email.trim();
    if (data.avatar !== undefined) updateData.avatar = data.avatar || null;
    if (data.phoneNumber !== undefined)
      updateData.phoneNumber = data.phoneNumber || null;
    if (data.birthDate !== undefined) {
      updateData.birthDate = data.birthDate ? new Date(data.birthDate) : null;
    }
    if (data.jobTitle !== undefined)
      updateData.jobTitle = data.jobTitle || null;
    if (data.company !== undefined) updateData.company = data.company || null;
    if (data.experienceYears !== undefined) {
      updateData.experienceYears =
        data.experienceYears !== null && String(data.experienceYears) !== ''
          ? parseInt(String(data.experienceYears))
          : null;
    }

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    this.logger.log(`User profile updated successfully for ID: ${userId}`);
    return safeUser(user);
  }

  async changePassword(userId: string, data: ChangePasswordData) {
    if (!data.currentPassword || !data.newPassword) {
      throw new BadRequestException('يرجى توفير كلمة المرور الحالية والجديدة');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user) {
      this.logger.warn(`Change password attempt failed - user not found: ${userId}`);
      throw new UnauthorizedException('المستخدم غير موجود');
    }

    const isMatch = await bcrypt.compare(data.currentPassword, user.password);
    if (!isMatch) {
      this.logger.warn(`Change password attempt failed - incorrect current password for user: ${userId}`);
      throw new BadRequestException('كلمة المرور الحالية غير صحيحة');
    }

    const hashedPassword = await bcrypt.hash(data.newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    this.logger.log(`User changed password successfully for ID: ${userId}`);
    return { success: true, message: 'تم تحديث كلمة المرور بنجاح' };
  }
}
