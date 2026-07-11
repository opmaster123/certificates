import { applyDecorators } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBearerAuth,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { CertificateResponseDto } from '@shared/dtos-and-types';

export const ApiCertificatesTags = () => ApiTags('Certificates');

export const ApiFindMyCertificatesDoc = () =>
  applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Retrieve paginated certificates belonging to the signed-in user',
    }),
    ApiQuery({
      name: 'page',
      required: false,
      type: Number,
      description: 'Page number (default: 1)',
    }),
    ApiQuery({
      name: 'cert',
      required: false,
      type: String,
      description: 'Filter by cert type(s), comma-separated',
    }),
    ApiResponse({
      status: 200,
      description: 'Certificates retrieved successfully.',
    }),
    ApiResponse({ status: 401, description: 'Unauthorized.' }),
  );

export const ApiFindOneCertificateDoc = () =>
  applyDecorators(
    ApiOperation({
      summary: 'Retrieve a certificate by ULID ID or public Certificate Number',
    }),
    ApiParam({
      name: 'identifier',
      description: 'Certificate ULID ID or public Certificate Number (e.g., KH12345678)',
    }),
    ApiResponse({
      status: 200,
      description: 'Certificate retrieved successfully.',
      type: CertificateResponseDto,
    }),
    ApiResponse({ status: 404, description: 'Certificate not found.' }),
  );

export const ApiUpdateCertificateDatesDoc = () =>
  applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary: 'Set start date and end date on a certificate (irreversible operation)',
    }),
    ApiParam({
      name: 'id',
      description: 'Certificate ULID primary key ID',
    }),
    ApiBody({
      schema: {
        type: 'object',
        required: ['startDate', 'endDate'],
        properties: {
          startDate: {
            type: 'string',
            format: 'date-time',
            example: '2026-01-10T00:00:00.000Z',
            description: 'Training start date',
          },
          endDate: {
            type: 'string',
            format: 'date-time',
            example: '2026-01-14T00:00:00.000Z',
            description: 'Training end date (gap in days must not exceed credit hours)',
          },
        },
      },
    }),
    ApiResponse({
      status: 200,
      description: 'Certificate dates updated successfully.',
      type: CertificateResponseDto,
    }),
    ApiResponse({ status: 400, description: 'Invalid dates, gap exceeded, or dates already set.' }),
    ApiResponse({ status: 401, description: 'Unauthorized.' }),
    ApiResponse({ status: 404, description: 'Certificate not found.' }),
  );

export const ApiGetFreeCertificateOptionsDoc = () =>
  applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary:
        'Retrieve the fixed 2-hour CIA topic eligible for the free welcome certificate (Internal Audit and Artificial Intelligence)',
    }),
    ApiResponse({
      status: 200,
      description: 'Fixed free 2-hour certificate topic retrieved successfully.',
    }),
    ApiResponse({ status: 401, description: 'Unauthorized.' }),
  );

export const ApiClaimFreeCertificateDoc = () =>
  applyDecorators(
    ApiBearerAuth(),
    ApiOperation({
      summary:
        'Claim the one-time free 2-hour CIA certificate (Internal Audit and Artificial Intelligence) for the signed-in user',
    }),
    ApiBody({
      required: false,
      schema: {
        type: 'object',
        properties: {
          testVariantId: {
            type: 'string',
            description:
              'Optional ULID verifying the fixed SMALL (2-hour) CIA Internal Audit and Artificial Intelligence TestVariant',
          },
        },
      },
    }),
    ApiResponse({
      status: 201,
      description: 'Free certificate issued successfully.',
      type: CertificateResponseDto,
    }),
    ApiResponse({ status: 400, description: 'Already claimed or invalid topic.' }),
    ApiResponse({ status: 401, description: 'Unauthorized.' }),
    ApiResponse({ status: 404, description: 'Fixed free test variant not found.' }),
  );
