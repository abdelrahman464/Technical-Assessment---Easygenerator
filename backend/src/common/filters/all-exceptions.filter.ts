import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    if (!(exception instanceof HttpException) || status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const stack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error(stack ?? 'Unhandled exception');
    }

    const body = exception instanceof HttpException ? exception.getResponse() : null;
    let message: string | string[] = 'Internal server error';
    let error = 'Internal Server Error';

    if (typeof body === 'string') {
      message = body;
    } else if (body && typeof body === 'object') {
      const record = body as { message?: string | string[]; error?: string };
      if (record.message !== undefined) {
        message = record.message;
      }
      if (record.error) {
        error = record.error;
      }
    }

    response.status(status).json({ statusCode: status, message, error });
  }
}
