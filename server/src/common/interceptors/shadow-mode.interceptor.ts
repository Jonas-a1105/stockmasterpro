import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ShadowModeInterceptor implements NestInterceptor {
  private readonly logger = new Logger(ShadowModeInterceptor.name);

  constructor(private configService: ConfigService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const isShadowMode = this.configService.get<string>('SHADOW_MODE') === 'true';
    
    if (isShadowMode) {
      const request = context.switchToHttp().getRequest();
      const method = request.method;

      // Intercept only mutating requests
      if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        this.logger.warn(`[SHADOW MODE] Bloqueada mutación: ${method} ${request.url}`);
        
        // Return a simulated success response
        return of({
          shadowMode: true,
          message: 'Operación simulada (Shadow Mode activo). No se han realizado cambios en la base de datos.',
          timestamp: new Date().toISOString(),
          originalRequest: {
            method,
            url: request.url,
            body: request.body
          }
        });
      }
    }

    return next.handle();
  }
}
