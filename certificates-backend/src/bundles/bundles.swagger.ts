import { applyDecorators } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';

export const ApiBundlesTags = () =>
  applyDecorators(ApiTags('Bundles'), ApiBearerAuth());

export const ApiConfirmBundleDoc = () =>
  applyDecorators(
    ApiOperation({ summary: 'Confirm a shopping cart selection into an active bundle' }),
    ApiBody({
      schema: {
        type: 'object',
        required: ['variantIds'],
        properties: {
          variantIds: {
            type: 'array',
            items: { type: 'string' },
            example: ['01J0000000000000000000001', '01J0000000000000000000002'],
            description: 'Array of test variant IDs to include in the confirmed bundle',
          },
        },
      },
    }),
    ApiResponse({ status: 201, description: 'Bundle successfully confirmed.' }),
    ApiResponse({ status: 400, description: 'User already has an active bundle.' }),
    ApiResponse({ status: 401, description: 'Unauthorized.' }),
  );

export const ApiProgressBundleDoc = () =>
  applyDecorators(
    ApiOperation({ summary: 'Submit progress for a test within the active bundle' }),
    ApiBody({
      schema: {
        type: 'object',
        required: ['testVariantId'],
        properties: {
          testVariantId: {
            type: 'string',
            example: '01J0000000000000000000001',
            description: 'Test variant ID completed within the active bundle',
          },
        },
      },
    }),
    ApiResponse({ status: 200, description: 'Progress saved successfully.' }),
    ApiResponse({ status: 400, description: 'No active bundle found or test not in bundle.' }),
    ApiResponse({ status: 401, description: 'Unauthorized.' }),
  );

export const ApiAddBundleItemsDoc = () =>
  applyDecorators(
    ApiOperation({ summary: 'Add one or more test variants to the user active bundle' }),
    ApiBody({
      schema: {
        type: 'object',
        properties: {
          testVariantId: { type: 'string', example: '01J0000000000000000000001' },
          variantIds: {
            type: 'array',
            items: { type: 'string' },
          },
        },
      },
    }),
    ApiResponse({ status: 201, description: 'Items added to active bundle.' }),
    ApiResponse({ status: 400, description: 'Invalid or duplicate test variant.' }),
    ApiResponse({ status: 404, description: 'No active bundle found.' }),
  );

export const ApiRemoveBundleItemDoc = () =>
  applyDecorators(
    ApiOperation({ summary: 'Remove an unfinished test variant from the active bundle' }),
    ApiParam({ name: 'testVariantId', description: 'Test variant ID to remove' }),
    ApiResponse({ status: 200, description: 'Item removed from active bundle.' }),
    ApiResponse({ status: 400, description: 'Cannot remove finished item or last remaining item.' }),
    ApiResponse({ status: 404, description: 'No active bundle or item found.' }),
  );
