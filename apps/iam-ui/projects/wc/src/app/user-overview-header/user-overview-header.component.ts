import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  ViewEncapsulation,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Button } from '@fundamental-ngx/ui5-webcomponents/button';
import { Text } from '@fundamental-ngx/ui5-webcomponents/text';
import { LuigiClient } from '@luigi-project/client/luigi-element';
import {
  AvatarComponent,
  DashboardComponent,
  Header,
  IamLuigiContextService,
  MemberService,
  NodeContext,
  User,
  UserUtils,
} from '@platform-mesh/iam-lib';

@Component({
  selector: 'app-user-overview-header',
  imports: [AvatarComponent, Button, DashboardComponent, Text],
  templateUrl: './user-overview-header.component.html',
  styleUrl: './user-overview-header.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.ShadowDom,
})
export class UserOverviewHeaderComponent implements OnInit {
  private luigiContextService = inject(IamLuigiContextService);
  private memberService = inject(MemberService);

  user = signal<User | undefined>(undefined);
  header: Header = {
    title: 'User Profile',
    subtitle: '',
  };

  readonly LuigiClient = input<LuigiClient>();
  readonly context = input<NodeContext>();

  constructor() {
    effect(() => {
      const context = this.context();
      if (context) {
        this.luigiContextService.setContext(context);
      }
    });
  }

  ngOnInit(): void {
    const userId = this.context()?.userId;
    if (!userId) {
      return;
    }
    this.memberService.user(userId).subscribe({
      next: (user) => {
        this.user.set(user);
      },
      error: () => {
        this.user.set({
          userId,
          email: 'test@test.com',
          firstName: 'First',
          lastName: 'Last',
        });
      },
    });
  }

  getFirstLastNameOrUserId(user: User): string {
    const name = UserUtils.getNameOrDefault(user, '');
    return name ? `${name} (${user.userId})` : user.userId || '';
  }

  callUserViaTeams(email: string | undefined, withVideo = false): void {
    const url = `msteams:/l/call/0/0?users=${email}&withVideo=${withVideo}`;
    this.openNewWindow(url);
  }

  chatWithUserViaTeams(email: string | undefined): void {
    const url = `msteams:/l/chat/0/0?users=${email}`;
    this.openNewWindow(url);
  }

  emailUser(email: string | undefined): void {
    window.location.assign(`mailto:${email}`);
  }

  private openNewWindow(url: string): void {
    window.open(url, '_blank');
  }

  getUserContactsHeaderText(): string {
    const user = this.user();
    return user?.firstName ? `See ${user?.firstName} on:` : 'Check on:';
  }
}
