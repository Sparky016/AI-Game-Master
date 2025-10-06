import { ApplicationConfig, provideZoneChangeDetection, ErrorHandler } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { GlobalErrorHandlerService } from './core/services/global-error-handler.service';
import { SecurityHeadersService } from './core/services/security-headers.service';
import { InputSanitizationService } from './core/services/input-sanitization.service';
import { RateLimitingService } from './core/services/rate-limiting.service';
import { ContentValidationService } from './core/services/content-validation.service';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }), 
    provideRouter(routes),
    provideHttpClient(
      withInterceptors([
        // Security headers interceptor will be added via the service
      ])
    ),
    { provide: ErrorHandler, useClass: GlobalErrorHandlerService },
    SecurityHeadersService,
    InputSanitizationService,
    RateLimitingService,
    ContentValidationService
  ]
};
