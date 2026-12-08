import { ErrorState } from './error-state.component';
import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
  input,
} from '@angular/core';
import { LuigiCoreService } from '@openmfp/portal-ui-lib';

@Component({
  selector: 'pm-error',
  imports: [ErrorState],
  standalone: true,
  templateUrl: './error.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.ShadowDom,
})
export class ErrorView {
  private luigiCoreService = inject(LuigiCoreService);

  public context = input.required<{ entityErrorCode?: number; id: string }>();

  protected entityErrorCode = computed<number | undefined>(
    () => this.context().entityErrorCode,
  );
  protected code = computed(
    () => +(this.entityErrorCode() ?? this.context().id),
  );

  retry(): void {
    this.luigiCoreService.configChanged();
  }
}
