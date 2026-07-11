import { Module } from '@nestjs/common';
import { PaymentsService } from './payments.service';
import { PaymobService } from './paymob.service';
import { PaymentsController } from './payments.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { CertificatesModule } from '../certificates/certificates.module';
import { AuthModule } from '../auth/auth.module';
import { BundlesModule } from '../bundles/bundles.module';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    PrismaModule,
    CertificatesModule,
    AuthModule,
    BundlesModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'fallbackSecretKey',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  providers: [PaymentsService, PaymobService],
  controllers: [PaymentsController],
  exports: [PaymentsService, PaymobService],
})
export class PaymentsModule {}
