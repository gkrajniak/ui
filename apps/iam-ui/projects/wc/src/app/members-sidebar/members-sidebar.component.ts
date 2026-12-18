import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnInit,
  ViewEncapsulation,
  effect,
  inject,
  input,
} from '@angular/core';
import { Avatar } from '@fundamental-ngx/ui5-webcomponents/avatar';
import { AvatarGroup } from '@fundamental-ngx/ui5-webcomponents/avatar-group';
import { Bar } from '@fundamental-ngx/ui5-webcomponents/bar';
import { Button } from '@fundamental-ngx/ui5-webcomponents/button';
import { Label } from '@fundamental-ngx/ui5-webcomponents/label';
import { Link } from '@fundamental-ngx/ui5-webcomponents/link';
import { Popover } from '@fundamental-ngx/ui5-webcomponents/popover';
import { Title } from '@fundamental-ngx/ui5-webcomponents/title';
import { LuigiClient } from '@luigi-project/client/luigi-element';
import {
  AvatarProviderService,
  DashboardSidebarItemComponent,
  IamLuigiContextService,
  MemberService,
  NodeContext,
  User,
  UserConnection,
  UserUtils,
} from '@platform-mesh/iam-lib';
import type UI5AvatarGroup from '@ui5/webcomponents/dist/AvatarGroup.js';
import { map } from 'rxjs';

@Component({
  selector: 'app-members-sidebar-component',
  imports: [
    Avatar,
    AvatarGroup,
    Bar,
    Button,
    Label,
    Link,
    Popover,
    Title,
    DashboardSidebarItemComponent,
  ],
  templateUrl: './members-sidebar.component.html',
  styleUrl: './members-sidebar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.ShadowDom,
})
export class MembersSidebarComponent implements OnInit {
  private iamLuigiContextService = inject(IamLuigiContextService);
  private memberService = inject(MemberService);
  private cdr = inject(ChangeDetectorRef);
  private avatarProviderService = inject(AvatarProviderService);

  members: User[] = [];
  /** Avatar image URL per userId; users without a loadable image show initials or a placeholder. */
  avatarUrls: Record<string, string | undefined> = {};
  /** Member shown in the details popover, opened from its avatar. */
  selectedMember?: User;
  /** Members hidden behind the overflow button, listed in the popover it opens. */
  overflowMembers?: User[];
  popoverOpener?: HTMLElement;
  loading = true;

  readonly LuigiClient = input<LuigiClient>();
  readonly context = input<NodeContext>();

  constructor() {
    effect(() => {
      const context = this.context();
      if (context) {
        this.iamLuigiContextService.setContext(context);
      }
    });
  }

  ngOnInit(): void {
    this.getUsersOfEntity();
  }

  navigateToUser(userId: string): void {
    this.LuigiClient()?.linkManager().navigate(`/users/${userId}/overview`);
  }

  getUsersOfEntity(): void {
    this.memberService
      .users({
        page: { page: 1, limit: -1 },
      })
      .pipe(
        map((grantedUsers: UserConnection | undefined) =>
          grantedUsers?.users.map((u) => u.user),
        ),
      )
      .subscribe((users: User[] | undefined) => {
        this.members = users || [];
        this.loading = false;
        this.cdr.detectChanges();
        void this.loadAvatarImages();
      });
  }

  getInitials(user: User): string {
    return UserUtils.getInitials(user);
  }

  getName(user: User): string {
    return UserUtils.getNameOrId(user);
  }

  /** ui5-avatar-group click: an avatar opens its member details, the overflow button lists the hidden members. */
  onAvatarGroupClick(
    event: CustomEvent<{
      targetRef: HTMLElement;
      overflowButtonClicked: boolean;
    }>,
  ): void {
    if (event.detail.overflowButtonClicked) {
      const hiddenIds = new Set(
        (event.target as UI5AvatarGroup).hiddenItems.map(
          (item) => item.dataset['userId'],
        ),
      );
      this.popoverOpener = event.detail.targetRef;
      this.overflowMembers = this.members.filter((m) =>
        hiddenIds.has(m.userId),
      );
      this.selectedMember = undefined;
      this.cdr.detectChanges();
      return;
    }
    const avatar =
      event.detail.targetRef.closest<HTMLElement>('[data-user-id]');
    const member = this.members.find(
      (m) => m.userId === avatar?.dataset['userId'],
    );
    if (!avatar || !member) {
      return;
    }
    this.popoverOpener = avatar;
    this.overflowMembers = undefined;
    this.selectedMember = member;
    this.cdr.detectChanges();
  }

  /** Shows the details of a member picked in the overflow popover. */
  showOverflowMember(member: User): void {
    this.selectedMember = member;
    this.cdr.detectChanges();
  }

  /** Goes back from the member details to the overflow list. */
  showOverflowMembers(): void {
    this.selectedMember = undefined;
    this.cdr.detectChanges();
  }

  closeMemberDetails(): void {
    this.selectedMember = undefined;
    this.overflowMembers = undefined;
    this.cdr.detectChanges();
  }

  private async loadAvatarImages(): Promise<void> {
    const avatarImgUrl = this.context()?.portalContext?.avatarImgUrl;
    const urls = await Promise.all(
      this.members.map((user) =>
        this.avatarProviderService.getAvatarImageUrl(user, avatarImgUrl),
      ),
    );
    this.avatarUrls = Object.fromEntries(
      this.members.map((user, i) => [user.userId, urls[i]]),
    );
    this.cdr.detectChanges();
  }
}
