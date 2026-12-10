import { ConfirmationMessagesService } from '../../services/confirmation-messages/confirmation-messages.service';
import {
  ConfirmationDialogDecision,
  ConfirmationService,
} from '../../services/notification/confirmation.service';
import {
  ERROR_CHANGING_MEMBERS_ROLE,
  ERROR_MUST_HAVE_AT_LEAST_ONE_OWNER,
  ERROR_MUST_HAVE_AT_LEAST_ONE_ROLE,
  SUCCESS_CHANGING_MEMBERS_ROLE,
} from './string-variables';
import { sceneUnsuccessfulAuth } from './svg/scene-unsuccessful-auth';
import { CdkScrollable } from '@angular/cdk/scrolling';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  inject,
  signal,
} from '@angular/core';
import { CombinedGraphQLErrors } from '@apollo/client';
import {
  FormItemComponent,
  FormLabelComponent,
  MultiComboboxComponent,
  MultiComboboxSelectionChangeEvent,
} from '@fundamental-ngx/core';
import { AvatarComponent } from '@fundamental-ngx/core/avatar';
import { BusyIndicatorComponent } from '@fundamental-ngx/core/busy-indicator';
import { ButtonComponent } from '@fundamental-ngx/core/button';
import {
  IllustratedMessageActionsComponent,
  IllustratedMessageComponent,
  IllustratedMessageFigcaptionComponent,
  IllustratedMessageTextDirective,
  IllustratedMessageTitleDirective,
} from '@fundamental-ngx/core/illustrated-message';
import { PaginationComponent } from '@fundamental-ngx/core/pagination';
import {
  ToolbarComponent,
  ToolbarItemDirective,
} from '@fundamental-ngx/core/toolbar';
import {
  DynamicPageContentComponent,
  DynamicPageTitleComponent,
  SearchFieldComponent,
  TableColumnComponent,
  TableSortChangeEvent,
} from '@fundamental-ngx/platform';
import {
  DynamicPageComponent,
  DynamicPageGlobalActionsComponent,
  DynamicPageHeaderComponent,
} from '@fundamental-ngx/platform/dynamic-page';
import {
  NoDataWrapperComponent,
  TableComponent,
} from '@fundamental-ngx/platform/table';
import {
  FdpCellDef,
  FdpTableCell,
  TableInitialStateDirective,
} from '@fundamental-ngx/platform/table-helpers';
import {
  ClaimEntityService,
  AvatarComponent as IAMAvatarComponent,
  IamLuigiContextService,
  LuigiClient,
  Member,
  MemberService,
  NodeContext,
  NotificationService,
  Role,
  RoutingService,
  SortByInput,
  SortDirection,
  User,
  UserConnection,
  UserSortField,
  UserUtils,
} from '@platform-mesh/iam-lib';
import { finalize, forkJoin } from 'rxjs';

export interface AddMembersData {
  error?: string;
  addedMembers?: User[];
}

@Component({
  selector: 'app-members-page',
  imports: [
    ToolbarComponent,
    ButtonComponent,
    CdkScrollable,
    TableComponent,
    TableInitialStateDirective,
    TableColumnComponent,
    FdpCellDef,
    FdpTableCell,
    AvatarComponent,
    IAMAvatarComponent,
    NoDataWrapperComponent,
    IllustratedMessageComponent,
    IllustratedMessageFigcaptionComponent,
    IllustratedMessageTitleDirective,
    IllustratedMessageTextDirective,
    IllustratedMessageActionsComponent,
    PaginationComponent,
    ToolbarItemDirective,
    BusyIndicatorComponent,
    SearchFieldComponent,
    DynamicPageComponent,
    DynamicPageTitleComponent,
    DynamicPageHeaderComponent,
    DynamicPageGlobalActionsComponent,
    DynamicPageContentComponent,
    FormItemComponent,
    FormLabelComponent,
    MultiComboboxComponent,
  ],
  templateUrl: './members-page.component.html',
  styleUrl: './members-page.component.scss',
  providers: [ConfirmationService, ConfirmationMessagesService],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MembersPageComponent implements OnInit {
  private memberService = inject(MemberService);
  private notificationService = inject(NotificationService);
  private confirmationService = inject(ConfirmationService);
  private luigiClient = inject(LuigiClient);
  private luigiContextService = inject(IamLuigiContextService);
  private claimEntityService = inject(ClaimEntityService);
  private confirmationMessagesService = inject(ConfirmationMessagesService);
  private routingService = inject(RoutingService);

  public scopeDisplayName?: string;
  public currentEntity?: string;
  public iamClaimEntityUrl?: string;
  private lockView = false;

  members = signal<Member[]>([]);
  ownersCount = signal<number>(0);
  rolesForEntity = signal<Role[]>([]);
  totalItems = signal<number>(10);
  searchTerm = '';
  selectedFilterRoleIds: string[] = [];
  sortBy: SortByInput = {
    field: UserSortField.lastName,
    direction: SortDirection.asc,
  };
  initialSortOrder = [this.sortBy];
  itemsPerPage = 10;
  currentPage = 1;
  itemsPerPageOptions: number[] = [5, 10, 15];
  isLoading = signal<boolean>(true);
  /**
   * Becomes `true` when the `users` GraphQL query fails with an error whose
   * message is exactly `"unauthorized"` (case-insensitive) as detected via
   * Apollo Client v4's `CombinedGraphQLErrors.is()` check.
   *
   * While `true` the page renders an illustrated "You are not authorized to
   * access this content." message and hides the Add button and Search field.
   * It is reset to `false` at the start of every `readMembers()` call.
   */
  isUnauthorized = signal<boolean>(false);

  svgConfig = {
    scene: {
      url: 'assets/images/tnt-Scene-Teams.svg',
      id: 'tnt-Scene-Teams',
    },
    dialog: {
      url: 'assets/images/tnt-Dialog-Teams.svg',
      id: 'tnt-Dialog-Teams',
    },
  };

  noSearchResults = {
    scene: {
      url: 'assets/images/sapIllus-Scene-NoSearchResults.svg',
      id: 'sapIllus-Scene-NoSearchResults',
    },
    dialog: {
      url: 'assets/images/sapIllus-Dialog-NoSearchResults.svg',
      id: 'sapIllus-Dialog-NoSearchResults',
    },
  };

  unauthorizedConfig = {
    scene: {
      file: sceneUnsuccessfulAuth,
      id: 'tnt-Scene-UnsuccessfulAuth',
    },
  };
  context!: NodeContext;
  currentUserId!: string;
  currentUser: Member | undefined;
  currentUserIsOwner = false;

  async ngOnInit() {
    this.context = await this.luigiContextService.getContextAsync();
    this.currentEntity = this.context.entityName;
    this.iamClaimEntityUrl = this.context.portalContext.iamClaimEntityUrl;
    this.scopeDisplayName = this.context.entityId;

    this.memberService.me().subscribe({
      next: (user) => {
        this.currentUserId = user?.userId || '';
      },
    });

    this.memberService.roles().subscribe({
      next: (roles) => {
        this.rolesForEntity.set(roles || []);
      },
    });

    this.readMembers();
  }

  public isUserMember(member: Member) {
    return member.roles.some((r) => r.id === 'member');
  }

  navigateToUserProfile(userId: string): void {
    const searchItemLink = {
      displayName: userId,
      link: {
        url: `/users/${userId}/overview`,
        external: false,
      },
    };
    this.routingService.openLink(searchItemLink);
  }

  isCurrentUser(member: Member): boolean {
    return member.user && this.currentUserId === member.user.userId;
  }

  getUserNameOrId(member: Member): string {
    const postFix = this.isCurrentUser(member) ? ` (${$localize`You`})` : '';
    const userName = UserUtils.getNameOrId(member.user);
    return `${userName}${postFix}`;
  }

  /**
   * Fetches the current page of members from the GraphQL API.
   *
   * Always resets `isUnauthorized` to `false` before issuing the request so
   * that a subsequent successful load clears any prior error state.
   *
   * On error, uses Apollo Client v4's `CombinedGraphQLErrors.is()` to
   * distinguish GraphQL-level errors from network failures. When the error
   * list contains an entry whose `message` is `"unauthorized"` (matched
   * case-insensitively), `isUnauthorized` is set to `true` and the template
   * renders the illustrated authorization-error state rather than the normal
   * empty-state or busy indicator.
   */
  readMembers(): void {
    this.isUnauthorized.set(false);
    this.memberService
      .users({
        page: { page: this.currentPage, limit: this.itemsPerPage },
        roleFilters: this.selectedFilterRoleIds,
        sortBy: this.sortBy,
      })
      .subscribe({
        next: (members: UserConnection | undefined) => {
          this.isLoading.set(false);
          if (!members) {
            return;
          }

          this.members.set(members.users);
          this.ownersCount.set(members.ownersCount ?? 0);
          this.totalItems.set(members.pageInfo.totalCount || 0);
          this.currentUser = (members.users || []).find(
            (m) => m.user.userId === this.currentUserId,
          );
          this.currentUserIsOwner = !!this.currentUser?.roles.some(
            (r) => r.id === 'owner',
          );
        },
        error: (error: unknown) => {
          this.isLoading.set(false);
          if (
            CombinedGraphQLErrors.is(error) &&
            error.errors.some(
              (e) => e.message?.toLowerCase() === 'unauthorized',
            )
          ) {
            this.isUnauthorized.set(true);
          }
        },
      });
  }

  openAddMembersDialog(): void {
    void this.luigiClient
      .linkManager()
      .fromParent()
      .openAsModal('add-members', {
        title: $localize`Add Members`,
        width: '60rem',
        height: '40rem',
      });
  }

  openRemoveMemberDialog(member: Member): void {
    this.confirmationService
      .showRemoveMemberDialog(member.user)
      .then((confirmation) => {
        if (confirmation !== ConfirmationDialogDecision.CONFIRMED) return;

        const removals$ = member.roles.map((role) =>
          this.memberService.removeRole(member.user.userId, role.id),
        );

        forkJoin(removals$)
          .pipe(
            finalize(() => {
              this.readMembers();
            }),
          )
          .subscribe({
            next: () => {
              this.removeMemberSuccessNotification(member.user);
            },
            error: (error: Error) => {
              this.removeMemberErrorNotification(error);
            },
          });
      })
      .catch((error: Error) => {
        this.removeMemberErrorNotification(error);
      });
  }

  openLeaveDialog(): void {
    this.confirmationService
      .showLeaveScopeDialog()
      .then((confirmation) => {
        if (confirmation !== ConfirmationDialogDecision.CONFIRMED) return;

        const removals$ = (this.currentUser?.roles ?? []).map((role) =>
          this.memberService.removeRole(this.currentUserId, role.id),
        );

        forkJoin(removals$).subscribe({
          next: () => {
            this.leaveSuccessNotification();
            this.readMembers();
          },
          error: (error: Error) => {
            this.leaveErrorNotification(error);
          },
        });
      })
      .catch((error: Error) => {
        this.leaveErrorNotification(error);
      });
  }

  private removeMemberSuccessNotification(user: User): void {
    this.notificationService.openSuccessToast(
      UserUtils.getNameOrId(user) +
        $localize` has been removed from the ${this.currentEntity}.`,
    );
  }

  private removeMemberErrorNotification(reason: Error): void {
    this.notificationService.openErrorStrip(
      $localize`Could not remove user from ${this.currentEntity}. Reason: ` +
        reason.toString(),
    );
  }

  private leaveSuccessNotification(): void {
    this.notificationService.openSuccessToast(
      $localize`You have left the ${this.currentEntity} ` +
        `${this.scopeDisplayName}.`,
    );
  }

  private leaveErrorNotification(reason: Error): void {
    this.notificationService.openErrorStrip(
      $localize`Could not leave ${this.currentEntity}. Reason: ` +
        reason.toString(),
    );
  }

  public saveMember(
    event: MultiComboboxSelectionChangeEvent,
    member: Member,
  ): void {
    const selectedItems = event.selectedItems as Role[];
    const sortByRoleTechnicalName = (a: Role, b: Role) =>
      a.id?.localeCompare(b.id, 'en');
    const selectedSortedRoles = [...selectedItems].sort(
      sortByRoleTechnicalName,
    );
    const memberSortedRoles = [...member.roles].sort(sortByRoleTechnicalName);

    if (
      JSON.stringify(selectedSortedRoles) === JSON.stringify(memberSortedRoles)
    ) {
      // Fundamental Multi Combobox has a bug where it triggers the change event twice
      // The second time around, the values will be the same as the original values so we ignore it
      return;
    }

    if (selectedItems.length === 0) {
      // Defer validation to ignore the transient empty selection emitted during initialization.
      queueMicrotask(() => {
        if (event.source.selectedItems.length > 0) {
          return;
        }

        this.notificationService.openErrorStrip(
          ERROR_MUST_HAVE_AT_LEAST_ONE_ROLE,
        );
        event.source.setValue(member.roles);
        this.members.set([...this.members()]);
      });
      return;
    }

    // if the user is the owner, he cannot remove himself from the owner role
    const ownerRoleRemains = selectedItems.find((role) => role.id === 'owner');

    if (
      this.isCurrentUser(member) &&
      !ownerRoleRemains &&
      this.ownersCount() === 1
    ) {
      this.notificationService.openErrorStrip(
        ERROR_MUST_HAVE_AT_LEAST_ONE_OWNER,
      );
      event.source.setValue(member.roles);
      this.members.set([...this.members()]);
      return;
    }

    if (this.lockView) {
      return;
    }
    this.lockView = true;

    if (selectedItems.length < member.roles.length) {
      member.roles.forEach((role) => {
        const includedInSelection = selectedItems
          .map((r) => r.id)
          .includes(role.id);

        if (!includedInSelection) {
          this.memberService
            .removeRole(member.user.userId, role.id)
            .pipe(finalize(() => (this.lockView = false)))
            .subscribe({
              next: () => {
                this.readMembers();
              },
              error: (error: Error) => {
                this.removeMemberErrorNotification(error);
              },
            });
        }
      });
    } else {
      this.memberService
        .assignRolesToUser({
          changes: [
            {
              userId: member.user.userId,
              roles: (event.selectedItems as Role[]).map((r) => r.id),
            },
          ],
        })
        .pipe(finalize(() => (this.lockView = false)))
        .subscribe({
          next: () => {
            if (member.user.userId === this.currentUserId) {
              this.luigiClient.clearFrameCache();
            }
            this.notificationService.openSuccessToast(
              SUCCESS_CHANGING_MEMBERS_ROLE,
            );
            this.readMembers();
          },
          error: (error) => {
            console.error(error);
            this.notificationService.openErrorStrip(
              ERROR_CHANGING_MEMBERS_ROLE,
            );
            this.readMembers();
          },
        });
    }
  }

  selectedRoles(member: Member): Role[] {
    return (
      this.rolesForEntity().filter((r) =>
        member.roles.map((mr) => mr.id).includes(r.id),
      ) || []
    );
  }

  newPageClicked(pageNumber: number): void {
    this.currentPage = pageNumber;
    this.readMembers();
  }

  public emailUser(user: User): void {
    window.location.href = `mailto:${user.email}`;
  }

  public callUserViaTeams(user: User, withVideo = false): void {
    const url = `msteams:/l/call/0/0?users=${user.email}&withVideo=${String(
      withVideo,
    )}`;
    MembersPageComponent.openNewWindow(url);
  }

  public chatWithUserViaTeams(user: User): void {
    const url = `msteams:/l/chat/0/0?users=${user.email}`;
    MembersPageComponent.openNewWindow(url);
  }

  private static openNewWindow(url: string): void {
    window.open(url, '_blank');
  }

  itemsPerPageChange(value: number): void {
    this.itemsPerPage = value;
    this.newPageClicked(1);
  }

  claim(): void {
    this.claimEntityService.claim();
  }

  onSearchSubmit(searchTerm = ''): void {
    this.currentPage = 1;
    this.searchTerm = searchTerm.trim();
    this.readMembers();
  }

  setRolesFilter(item: MultiComboboxSelectionChangeEvent): void {
    this.currentPage = 1;
    this.selectedFilterRoleIds = (item.selectedItems as Role[]).map(
      (i) => i.id,
    );
    this.readMembers();
  }

  sortChange(_event: TableSortChangeEvent): void {
    // gkr todo
    this.sortBy = {
      field: UserSortField.userId,
      direction: SortDirection.desc,
    };
    this.readMembers();
  }

  noFiltersApplied(): boolean {
    return this.selectedFilterRoleIds.length === 0 && !this.searchTerm;
  }
}
