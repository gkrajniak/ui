import { selectedRoles } from '../../../utils/selected-roles';
import { ERROR_MUST_HAVE_AT_LEAST_ONE_ROLE } from '../members-page/string-variables';
import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  OnDestroy,
  OnInit,
  inject,
} from '@angular/core';
import { Avatar } from '@fundamental-ngx/ui5-webcomponents/avatar';
import { Bar } from '@fundamental-ngx/ui5-webcomponents/bar';
import { Button } from '@fundamental-ngx/ui5-webcomponents/button';
import { Icon } from '@fundamental-ngx/ui5-webcomponents/icon';
import { Input } from '@fundamental-ngx/ui5-webcomponents/input';
import { Label } from '@fundamental-ngx/ui5-webcomponents/label';
import { MultiComboBox } from '@fundamental-ngx/ui5-webcomponents/multi-combo-box';
import { MultiComboBoxItem } from '@fundamental-ngx/ui5-webcomponents/multi-combo-box-item';
import { SuggestionItemCustom } from '@fundamental-ngx/ui5-webcomponents/suggestion-item-custom';
import { SuggestionItemGroup } from '@fundamental-ngx/ui5-webcomponents/suggestion-item-group';
import { Table } from '@fundamental-ngx/ui5-webcomponents/table';
import { TableCell } from '@fundamental-ngx/ui5-webcomponents/table-cell';
import { TableHeaderCell } from '@fundamental-ngx/ui5-webcomponents/table-header-cell';
import { TableHeaderRow } from '@fundamental-ngx/ui5-webcomponents/table-header-row';
import { TableRow } from '@fundamental-ngx/ui5-webcomponents/table-row';
import {
  AvatarComponent as IAMAvatarComponent,
  LuigiClient,
  Member,
  MemberService,
  NotificationService,
  Role,
  RolesTechnicalName,
  User,
} from '@platform-mesh/iam-lib';
import { BehaviorSubject, Subscription, debounceTime } from 'rxjs';

export type DropDownValue =
  { user: User } | { email: string } | { noData: true };

export const MAX_USERS_SHOWN = 5;

@Component({
  selector: 'app-add-member-dialog',
  imports: [
    NgTemplateOutlet,
    IAMAvatarComponent,
    Label,
    Input,
    Icon,
    SuggestionItemCustom,
    SuggestionItemGroup,
    Avatar,
    Table,
    TableHeaderRow,
    TableHeaderCell,
    TableRow,
    TableCell,
    MultiComboBox,
    MultiComboBoxItem,
    Button,
    Bar,
  ],
  templateUrl: './add-member-dialog.component.html',
  styleUrl: './add-member-dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AddMemberDialogComponent implements OnInit, OnDestroy {
  private luigiClient = inject(LuigiClient);
  private memberService = inject(MemberService);
  private cdr = inject(ChangeDetectorRef);
  private notificationService = inject(NotificationService);
  protected readonly selectedRoles = selectedRoles;

  searchInput: BehaviorSubject<string> = new BehaviorSubject<string>('');

  availableRoles: Role[] = [];
  dropDownValues: DropDownValue[] = [];
  filteredUsersCollectionLength?: number;
  selectedMembers: Member[] = [];
  selectedInvitees: Member[] = [];
  currentInput = '';
  defaultRole?: Role;
  touched = false;
  emailDomains: string[] = [];
  currentEntity?: string;
  /** i18n text for the table empty-state message */
  noDataText = $localize`:No new members added yet|text when no members are selected to be added:No new members added yet`;
  private subscriptions = new Subscription();

  /** "N user(s) found" header text shown above the suggestion list. */
  get suggestionHeaderText(): string {
    const count = this.filteredUsersCollectionLength ?? 0;
    return count > 1 ? `${count} users found` : `${count} user found`;
  }

  async ngOnInit() {
    this.subscriptions.add(
      this.searchInput.pipe(debounceTime(500)).subscribe((searchTerm) => {
        this.filter(searchTerm);
      }),
    );

    this.memberService.roles().subscribe((roles) => {
      this.availableRoles = roles || [];
      this.defaultRole = this.availableRoles.find(
        (roles) => roles.id === (RolesTechnicalName.MEMBER as string),
      );
    });
  }

  onRoleChange(roles: Role[], potentialMember: Member) {
    if (roles.length > 0) {
      potentialMember.roles = roles;
    } else {
      this.notificationService.openErrorStrip(
        ERROR_MUST_HAVE_AT_LEAST_ONE_ROLE,
      );
      // Re-render so the combobox shows the kept roles again.
      this.cdr.detectChanges();
    }
  }

  getSelectedRoleValues(member: Member): string[] {
    return member.roles.map((r) => r.id);
  }

  addMembers(): void {
    this.touched = true;
    const input = this.selectedMembers.concat(this.selectedInvitees);
    if (!input.length) {
      return;
    }

    this.memberService
      .assignRolesToUser({
        changes: this.selectedMembers.map((m) => ({
          userId: m.user.userId,
          roles: m.roles.map((role) => role.id),
        })),
        invites: this.selectedInvitees.map((m) => ({
          email: m.user.email,
          roles: m.roles.map((role) => role.id),
        })),
      })
      .subscribe({
        next: (results) => {
          const addedMembers = results?.assignedCount;
          if (addedMembers && addedMembers > 0) {
            this.closeDialogSuccess(addedMembers);
          } else {
            this.closeDialogError();
          }
        },
        error: (error: Error) => {
          this.closeDialogError(error.toString());
        },
      });
  }

  public deleteMemberFromList(userId: string | undefined): void {
    if (!userId) {
      return;
    }
    const index = this.selectedMembers.findIndex(
      (ga) => ga.user.userId === userId,
    );
    if (index < 0) {
      return;
    }
    this.selectedMembers.splice(index, 1);
  }

  public deleteInviteeFromList(email: string | undefined): void {
    if (!email) {
      return;
    }
    const index = this.selectedInvitees.findIndex(
      (ga) => ga.user.email === email,
    );
    if (index < 0) {
      return;
    }
    this.selectedInvitees.splice(index, 1);
  }

  public inputChange(searchTerm: string): void {
    this.searchInput.next(searchTerm?.toLocaleLowerCase());
  }

  public filter(searchTerm: string): void {
    const mapUser = (member: Member): DropDownValue => {
      return { user: member.user };
    };

    if (!searchTerm || searchTerm.length === 0) {
      this.dropDownValues = [];
      this.filteredUsersCollectionLength = 0;
      this.cdr.detectChanges();
      return;
    }

    this.memberService.knownUsers().subscribe({
      next: (response) => {
        this.filteredUsersCollectionLength = response?.pageInfo.totalCount;
        if (response && response.users?.length > 0) {
          if (this.isEmail(searchTerm)) {
            const emailMatches = response?.users.filter(
              (member) => member.user.email === searchTerm,
            );
            this.filteredUsersCollectionLength = emailMatches?.length;
            this.dropDownValues =
              emailMatches?.length === 0
                ? [{ email: searchTerm }]
                : emailMatches?.map(mapUser) || [];
          } else {
            this.dropDownValues = response?.users.map(mapUser) || [];
          }
        } else if (this.isEmail(searchTerm)) {
          this.dropDownValues = [{ email: searchTerm }];
        } else {
          this.dropDownValues = [{ noData: true }];
        }
        this.cdr.detectChanges();
      },
    });
  }

  isEmail(email: string): boolean {
    if (!email) return false;

    const [localPart, domain] = email.split('@');
    if (!localPart || !domain || localPart.length > 64) return false;

    const unquotedLocalPartRegex =
      /^[a-zA-Z0-9!#$%&'*+\-/=?^_`{|}~]+(?:\.[a-zA-Z0-9!#$%&'*+\-/=?^_`{|}~]+)*$/;

    const quotedLocalPartRegex =
      /^"(?:[\x20\t\x21\x23-\x5B\x5D-\x7E]|\\[\x20\t\x21-\x7E])*"$/;

    const isQuoted = quotedLocalPartRegex.test(localPart);
    const isUnquoted = unquotedLocalPartRegex.test(localPart);

    if (!isQuoted && !isUnquoted) return false;

    return this.isAllowedDomain(email);
  }

  private isAllowedDomain(email: string): boolean {
    return (
      !this.emailDomains ||
      this.emailDomains.length === 0 ||
      !!this.emailDomains?.some((x) => email.endsWith(`@${x}`))
    );
  }

  displayFunc(user: User): string {
    if (user) {
      return user.firstName
        ? `${user.firstName} ${user.lastName}`
        : user.userId || '';
    } else {
      return '';
    }
  }

  itemClicked(value: DropDownValue): void {
    if ('email' in value) {
      const isUserAlreadySelected = this.selectedInvitees.some(
        (ga) => ga.user.email === value.email,
      );
      if (!isUserAlreadySelected) {
        this.selectedInvitees.push({
          user: {
            email: value.email,
            userId: '',
          },
          roles: this.defaultRole ? [this.defaultRole] : [],
        });
      }
    }

    if ('user' in value) {
      const isUserAlreadySelected = this.selectedMembers.some(
        (ga) => ga.user.userId === value.user.userId,
      );
      if (!isUserAlreadySelected) {
        this.selectedMembers.push({
          user: value.user,
          roles: this.defaultRole ? [this.defaultRole] : [],
        });
      }
    }

    this.clearSearch();
  }

  /** Index of the suggestion previewed by click or arrow keys (UI5 "selection-change"). */
  previewedSuggestionIdx?: number;

  onSuggestionPreview(item: HTMLElement | null): void {
    const idx = item?.dataset['idx'];
    this.previewedSuggestionIdx = idx === undefined ? undefined : +idx;
  }

  /**
   * UI5 fires "change" when a suggestion is accepted (click or Enter). Adds the
   * previewed item and clears the text UI5 wrote into the input. UI5 picks up a value changed in the change handler, so the
   * next accepted suggestion with the same text fires "change" again.
   */
  onSuggestionAccepted(input: HTMLInputElement): void {
    const idx = this.previewedSuggestionIdx;
    this.previewedSuggestionIdx = undefined;
    const value = idx === undefined ? undefined : this.dropDownValues[idx];
    if (!value || this.getSuggestionText(value) !== input.value) {
      return;
    }
    this.itemClicked(value);
    input.value = '';
  }

  clearSearch() {
    this.filter('');
    this.currentInput = '';
  }

  private closeDialogSuccess(addedMembers: number): void {
    this.luigiClient.linkManager().goBack({ addedMembers });
  }

  closeDialogError(reason?: string): void {
    this.luigiClient.linkManager().goBack({ error: reason });
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  hasError() {
    return (
      !this.selectedMembers.length &&
      !this.selectedInvitees.length &&
      this.touched
    );
  }

  getSuggestionText(value: DropDownValue): string {
    if ('user' in value) {
      return this.displayFunc(value.user);
    }
    if ('email' in value) {
      return `Invite ${value.email}`;
    }
    return 'No user found';
  }
}
