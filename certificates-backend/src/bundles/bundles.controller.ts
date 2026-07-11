import { Controller, Post, Delete, Param, Body, UseGuards, Req } from '@nestjs/common';
import { BundlesService } from './bundles.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { ConfirmBundleDto, ProgressBundleDto, AddBundleItemsDto } from '@shared/dtos-and-types';
import {
  ApiBundlesTags,
  ApiConfirmBundleDoc,
  ApiProgressBundleDoc,
  ApiAddBundleItemsDoc,
  ApiRemoveBundleItemDoc,
} from './bundles.swagger';

@ApiBundlesTags()
@Controller('bundles')
@UseGuards(JwtAuthGuard)
export class BundlesController {
  constructor(private readonly bundlesService: BundlesService) {}

  @Post('confirm')
  @ApiConfirmBundleDoc()
  confirm(@Req() req: any, @Body() body: ConfirmBundleDto) {
    return this.bundlesService.confirm(req.user.id, body.variantIds);
  }

  @Post('progress')
  @ApiProgressBundleDoc()
  progress(@Req() req: any, @Body() body: ProgressBundleDto) {
    return this.bundlesService.progress(req.user.id, body.testVariantId);
  }

  @Post('items')
  @ApiAddBundleItemsDoc()
  addItems(@Req() req: any, @Body() body: AddBundleItemsDto) {
    const ids = body.variantIds?.length
      ? body.variantIds
      : body.testVariantId
        ? [body.testVariantId]
        : [];
    return this.bundlesService.addItems(req.user.id, ids);
  }

  @Delete('items/:testVariantId')
  @ApiRemoveBundleItemDoc()
  removeItem(@Req() req: any, @Param('testVariantId') testVariantId: string) {
    return this.bundlesService.removeItem(req.user.id, testVariantId);
  }
}
