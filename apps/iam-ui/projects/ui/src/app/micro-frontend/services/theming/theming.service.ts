import { DOCUMENT, DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { setTheme } from '@ui5/webcomponents-base/dist/config/Theme.js';
import { filter, map } from 'rxjs';

export const THEME_QUERY_PARAM = 'sap-theme';

/**
 * Applies the UI5 theme from the `sap-theme` URL parameter. UI5 reads URL
 * parameters itself only when the first component boots, after the hash router has already dropped the query,
 * so the theme is read here at startup and then followed through route query params.
 */
@Injectable({ providedIn: 'root' })
export class ThemingService {
  private document = inject(DOCUMENT);
  private route = inject(ActivatedRoute);
  private destroyRef = inject(DestroyRef);

  init(): void {
    // Covers both `?sap-theme=x#/route` and `#/route?sap-theme=x`.
    const theme = new RegExp(`[?&]${THEME_QUERY_PARAM}=([^&#]*)`).exec(
      this.document.location.href,
    )?.[1];
    if (theme) {
      void setTheme(decodeURIComponent(theme.replace(/\+/g, ' ')));
    }

    this.route.queryParamMap
      .pipe(
        map((params) => params.get(THEME_QUERY_PARAM)),
        filter(Boolean),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((queryTheme) => void setTheme(queryTheme));
  }
}
