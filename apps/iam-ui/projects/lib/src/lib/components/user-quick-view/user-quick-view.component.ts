import { User } from '../../models';
import {
  AvatarProviderService,
  IamLuigiContextService,
  LuigiClient,
} from '../../services';
import { UserUtils } from '../../utils';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  resource,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Avatar } from '@fundamental-ngx/ui5-webcomponents/avatar';
import { Button } from '@fundamental-ngx/ui5-webcomponents/button';
import { Link } from '@fundamental-ngx/ui5-webcomponents/link';
import { ResponsivePopover } from '@fundamental-ngx/ui5-webcomponents/responsive-popover';

@Component({
  selector: 'app-user-quick-view[user]',
  imports: [ResponsivePopover, Avatar, Button, Link],
  standalone: true,
  templateUrl: './user-quick-view.component.html',
  styleUrl: './user-quick-view.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserQuickViewComponent {
  private luigiClient = inject(LuigiClient);
  private avatarProviderService = inject(AvatarProviderService);
  private iamLuigiContextService = inject(IamLuigiContextService);
  /**
   * The user data that will be shown in the quick view
   */
  user = input.required<User>();
  ctx = toSignal(this.iamLuigiContextService.contextObservable());

  /** Avatar URL, reloaded when the user or the context changes. */
  protected avatarImgUrl = resource({
    params: () => ({ user: this.user(), ctx: this.ctx() }),
    loader: () => this.getUserAvatarImgUrl(),
  });

  protected popoverOpen = false;

  togglePopover(): void {
    this.popoverOpen = !this.popoverOpen;
  }

  public getUserAvatarImgUrl(): Promise<string | undefined> {
    return this.avatarProviderService.getAvatarImageUrl(
      this.user(),
      this.ctx()?.context.portalContext.avatarImgUrl,
    );
  }

  public getGithubURL(): string {
    return `https://github.tools.sap/${this.user().userId}`;
  }

  public getUserFullName(): string {
    const user = this.user();
    return `${user.firstName || ''} ${user.lastName || ''}`;
  }

  /** Initials shown by the avatar when the user has no image. */
  public getInitials(user: User): string {
    return UserUtils.getInitials(user);
  }

  public callUserViaTeams(email: string, withVideo = false): void {
    const url = `msteams:/l/call/0/0?users=${email}&withVideo=${withVideo}`;
    this.openNewWindow(url);
  }

  public chatWithUserViaTeams(email: string): void {
    const url = `msteams:/l/chat/0/0?users=${email}`;
    this.openNewWindow(url);
  }

  public emailUser(email: string): void {
    window.location.href = `mailto:${email}`;
  }

  private openNewWindow(url: string): void {
    window.open(url, '_blank');
  }

  public navigateToUserProfile(userId: string | undefined): void {
    this.luigiClient.linkManager().navigate(`/users/${userId}/overview`);
  }
}
