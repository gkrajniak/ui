import { User } from '../../models';
import { AvatarProviderService, IamLuigiContextService } from '../../services';
import { UserUtils } from '../../utils';
import { UserQuickViewComponent } from '../user-quick-view';
import { AvatarMode, AvatarSize } from './avatar.model';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Avatar } from '@fundamental-ngx/ui5-webcomponents/avatar';

@Component({
  selector: 'iam-avatar',
  imports: [UserQuickViewComponent, NgTemplateOutlet, Avatar],
  standalone: true,
  templateUrl: './avatar.component.html',
  styleUrl: './avatar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvatarComponent {
  private cdr = inject(ChangeDetectorRef);

  private avatarProviderService = inject(AvatarProviderService);
  private iamLuigiContextService = inject(IamLuigiContextService);
  /**
   * The size of the avatar component.
   */
  size = input.required<AvatarSize>();
  /**
   * The user data used to generate the avatar
   */
  user = input.required<User>();
  /**
   * Determines whether to disable the popover when clicking on the avatar
   */
  disablePopover = input<boolean>(false);

  /** Uppercase size for the UI5 avatar (UI5 expects 'XS', 'S', 'M', 'L', 'XL'). */
  readonly ui5Size = computed(
    () => this.size().toUpperCase() as Uppercase<AvatarSize>,
  );

  ctx = toSignal(this.iamLuigiContextService.contextObservable());

  imageUrl!: string;
  avatarMode: AvatarMode = AvatarMode.GlyphIcon;
  allAvatarModes = AvatarMode;

  constructor() {
    effect(() => {
      this.setupUserAvatar();
    });
  }

  async setupUserAvatar(): Promise<void> {
    const user = this.user();
    const ctx = this.ctx();
    const avatarImageUrl = await this.avatarProviderService.getAvatarImageUrl(
      user,
      ctx?.context.portalContext.avatarImgUrl,
    );

    if (avatarImageUrl) {
      this.imageUrl = avatarImageUrl;
      this.avatarMode = AvatarMode.Image;
    } else if (user.firstName || user.lastName) {
      this.avatarMode = AvatarMode.Name;
    } else {
      this.avatarMode = AvatarMode.GlyphIcon;
    }

    this.cdr.detectChanges();
  }

  getInitials(user: User): string {
    return UserUtils.getInitials(user);
  }
}
