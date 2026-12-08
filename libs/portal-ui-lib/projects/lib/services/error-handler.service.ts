import { Injectable, inject } from '@angular/core';
import { LuigiCoreService } from '@openmfp/portal-ui-lib';

const FORBIDDEN_ERROR_CODE = 403;

interface ErrorDetails {
  message?: string;
  errors?: { message?: string }[];
  status?: number;
  statusCode?: number;
  networkError?: { status?: number; statusCode?: number };
  response?: { status?: number };
}

@Injectable({ providedIn: 'root' })
export class ErrorHandlerService {
  private luigiCoreService = inject(LuigiCoreService);

  handleError(error: unknown, msg?: string) {
    const details = error as ErrorDetails | undefined;
    const message =
      details?.message || details?.errors?.map((e) => e.message).join('\n');
    this.luigiCoreService.showAlert({
      text:
        [msg, message].filter(Boolean).join('\n') ||
        'An unknown error occurred',
      type: 'error',
    });
    console.error(error);
  }

  errorCode(error: unknown): number {
    if (this.isUnauthorizedAccess(error)) {
      return FORBIDDEN_ERROR_CODE;
    }

    const details = error as ErrorDetails | undefined;
    return (
      [
        details?.statusCode,
        details?.status,
        details?.networkError?.statusCode,
        details?.networkError?.status,
        details?.response?.status,
      ].find(Boolean) ?? 500
    );
  }

  navigateToErrorPageIfForbidden(code: number | undefined): boolean {
    if (code !== FORBIDDEN_ERROR_CODE) {
      return false;
    }

    this.luigiCoreService
      .navigation()
      .withOptions({ preventHistoryEntry: true })
      .navigate(`/error/${code}`);
    return true;
  }

  private isUnauthorizedAccess(error: unknown): boolean {
    const details = error as ErrorDetails | undefined;
    return (
      !!details?.message?.toLowerCase().includes('forbidden') ||
      !!details?.message?.toLowerCase()?.includes('access denied')
    );
  }
}
