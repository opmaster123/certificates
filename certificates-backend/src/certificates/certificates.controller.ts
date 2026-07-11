import { Controller, Get, Post, Patch, Param, Body, UseGuards, Req, Query } from '@nestjs/common';
import { CertificatesService } from './certificates.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  ApiCertificatesTags,
  ApiFindMyCertificatesDoc,
  ApiFindOneCertificateDoc,
  ApiUpdateCertificateDatesDoc,
  ApiGetFreeCertificateOptionsDoc,
  ApiClaimFreeCertificateDoc,
} from './certificates.swagger';

@ApiCertificatesTags()
@Controller('certificates')
export class CertificatesController {
  constructor(private readonly certificatesService: CertificatesService) {}

  @Get('my')
  @UseGuards(JwtAuthGuard)
  @ApiFindMyCertificatesDoc()
  findMyCertificates(
    @Req() req: any,
    @Query('page') page?: string,
    @Query('cert') cert?: string,
    @Query('limit') limit?: string,
  ) {
    return this.certificatesService.findMyCertificates(req.user.id, {
      page: page ? parseInt(page, 10) : undefined,
      cert,
      limit: limit ? parseInt(limit, 10) : undefined,
    });
  }

  @Get('free-options')
  @UseGuards(JwtAuthGuard)
  @ApiGetFreeCertificateOptionsDoc()
  getFreeOptions(@Query('cert') cert?: string) {
    return this.certificatesService.getFreeOptions(cert);
  }

  @Post('claim-free')
  @UseGuards(JwtAuthGuard)
  @ApiClaimFreeCertificateDoc()
  claimFreeCertificate(
    @Req() req: any,
    @Body() body: { testVariantId: string },
  ) {
    return this.certificatesService.claimFreeCertificate(req.user.id, body?.testVariantId);
  }

  @Get(':identifier')
  @ApiFindOneCertificateDoc()
  findOne(@Param('identifier') identifier: string) {
    return this.certificatesService.findOne(identifier);
  }

  @Patch(':id/dates')
  @UseGuards(JwtAuthGuard)
  @ApiUpdateCertificateDatesDoc()
  updateDates(
    @Req() req: any,
    @Param('id') id: string,
    @Body() body: { startDate: string; endDate: string },
  ) {
    return this.certificatesService.updateDates(req.user.id, id, body);
  }
}

