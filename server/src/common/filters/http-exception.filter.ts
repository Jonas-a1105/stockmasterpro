import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { CommonService } from '../common.service';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('AllExceptionsFilter');

  constructor(private readonly commonService: CommonService) {}

  async catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const errorDetails =
      exception instanceof HttpException ? exception.getResponse() : exception;

    let message = 'Error interno del servidor';
    if (exception instanceof HttpException) {
      const resp = exception.getResponse();
      message =
        typeof resp === 'string'
          ? resp
          : (resp as any).message || exception.message;
    } else if (exception instanceof Error) {
      message = exception.message;
    }

    // Paridad con el formato esperado por el Frontend legado
    const responseBody = {
      success: false,
      error: message,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      details:
        typeof errorDetails === 'object'
          ? errorDetails
          : { message: errorDetails },
    };

    // Auditoría automática de errores 500 (ERROR_SISTEMA)
    // Replicando la lógica de handleControllerError del backend legado
    if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
      console.error('🔥 [CRITICAL] Internal Server Error:', {
        method: request.method,
        url: request.url,
        message,
        stack: exception instanceof Error ? exception.stack : 'No stack',
      });

      this.logger.error(
        `[SYSTEM ERROR] ${request.method} ${request.url}`,
        (exception as Error).stack,
      );

      try {
        await this.commonService.logAudit(null, 'ERROR_SISTEMA', 'SISTEMA', {
          method: request.method,
          url: request.url,
          error: message,
          stack: (exception as Error).stack,
        });
      } catch (auditError) {
        this.logger.error(
          'Error al intentar auditar falla del sistema:',
          auditError.message,
        );
      }
    } else {
      this.logger.warn(
        `[HTTP ${status}] ${request.method} ${request.url} - ${message}`,
      );
    }

    response.status(status).json(responseBody);
  }
}
