import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { containsArabic, sanitizeArabicForLog } from '../logger/english-logger';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exceptions');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const exceptionResponse =
      exception instanceof HttpException
        ? exception.getResponse()
        : null;

    let message: any = 'Internal server error';
    if (exceptionResponse) {
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null &&
        'message' in exceptionResponse
      ) {
        message = (exceptionResponse as any).message;
      }
    } else if (exception instanceof Error) {
      message = exception.message;
    }

    const safeUrl = sanitizeArabicForLog(request.originalUrl);
    const logPrefix = `[${request.method}] ${safeUrl} -> HTTP ${status}`;
    const exceptionName =
      exception instanceof Error ? exception.name : 'UnknownError';
    const statusName = HttpStatus[status] || String(status);
    const rawText =
      typeof message === 'object'
        ? JSON.stringify(message)
        : String(message ?? '');
    const englishDetail =
      !rawText || containsArabic(rawText)
        ? `${exceptionName} (${statusName})`
        : `${exceptionName}: ${rawText}`;

    if (status >= 500) {
      const safeStack =
        exception instanceof Error && exception.stack
          ? sanitizeArabicForLog(exception.stack)
          : '';
      this.logger.error(`${logPrefix} [ERROR]: ${englishDetail}`, safeStack);
    } else {
      this.logger.warn(`${logPrefix} [WARN]: ${englishDetail}`);
    }

    if (exceptionResponse && typeof exceptionResponse === 'object') {
      response.status(status).json(exceptionResponse);
    } else {
      response.status(status).json({
        statusCode: status,
        message,
        timestamp: new Date().toISOString(),
        path: request.url,
      });
    }
  }
}
