import { MembersSidebarComponent } from './members-sidebar.component';
import { ChangeDetectorRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  AvatarProviderService,
  DashboardSidebarItemComponent,
  IamLuigiContextService,
  LuigiClient,
  MemberService,
  NodeContext,
  User,
} from '@platform-mesh/iam-lib';
import { MockComponent, MockService } from 'ng-mocks';
import { EMPTY, of } from 'rxjs';

describe('MembersSidebarComponent', () => {
  let component: MembersSidebarComponent;
  let fixture: ComponentFixture<MembersSidebarComponent>;
  let luigiContextService: IamLuigiContextService;
  let memberService: MemberService;
  let cdr: ChangeDetectorRef;
  let luigiClient: LuigiClient;
  let mockAvatarService: { getAvatarImageUrl: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    luigiContextService = MockService(IamLuigiContextService, {
      contextObservable: vi.fn().mockReturnValue(EMPTY),
    });

    memberService = MockService(MemberService, {
      users: vi.fn().mockReturnValue(of([])),
      user: vi.fn().mockReturnValue(of([])),
    } as Partial<MemberService>);

    cdr = MockService(ChangeDetectorRef, {
      detectChanges: vi.fn(),
    });

    luigiClient = MockService(LuigiClient, {
      linkManager: vi.fn().mockReturnValue({
        fromClosestContext: vi.fn().mockReturnValue({
          navigate: vi.fn(),
        }),
        navigate: vi.fn(),
      }),
    });

    mockAvatarService = {
      getAvatarImageUrl: vi.fn().mockResolvedValue(undefined),
    };

    await TestBed.configureTestingModule({
      providers: [
        { provide: AvatarProviderService, useValue: mockAvatarService },
        { provide: IamLuigiContextService, useValue: luigiContextService },
        { provide: MemberService, useValue: memberService },
        { provide: ChangeDetectorRef, useValue: cdr },
      ],
    })
      .overrideComponent(MembersSidebarComponent, {
        remove: { imports: [DashboardSidebarItemComponent] },
        add: { imports: [MockComponent(DashboardSidebarItemComponent)] },
      })
      .compileComponents();

    fixture = TestBed.createComponent(MembersSidebarComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('LuigiClient', luigiClient);
  });

  it('should get members on init', () => {
    const spy = vi.spyOn(component, 'getUsersOfEntity').mockReturnValue();
    component.ngOnInit();
    expect(spy).toHaveBeenCalled();
  });

  it('should navigate to user', () => {
    const spy = vi.spyOn(luigiClient.linkManager(), 'navigate');
    component.navigateToUser('123');
    expect(spy).toHaveBeenCalledWith('/users/123/overview');
  });

  it('should retrieve users and stop showing loading spinner', () => {
    const expectedUsers: User = {
      userId: 'foo',
      email: '',
    };
    memberService.users = vi
      .fn()
      .mockReturnValue(of({ users: [{ user: expectedUsers }] }));
    component.loading = true;

    const detectChangesSpy = vi.spyOn(component['cdr'], 'detectChanges');
    component.getUsersOfEntity();

    expect(component.loading).toBe(false);
    expect(component.members).toEqual([expectedUsers]);
    expect(detectChangesSpy).toHaveBeenCalled();
  });

  it('should load avatar images for the members', async () => {
    const user: User = { userId: 'foo', email: '' };
    memberService.users = vi.fn().mockReturnValue(of({ users: [{ user }] }));
    mockAvatarService.getAvatarImageUrl.mockResolvedValue('foo.png');
    fixture.componentRef.setInput('context', {
      portalContext: { avatarImgUrl: '${userId}.png' },
    } as unknown as NodeContext);

    component.getUsersOfEntity();

    await vi.waitFor(() => {
      expect(component.avatarUrls).toEqual({ foo: 'foo.png' });
    });
    expect(mockAvatarService.getAvatarImageUrl).toHaveBeenCalledWith(
      user,
      '${userId}.png',
    );
  });

  describe('onAvatarGroupClick', () => {
    // Logic only: rendering an open ui5-popover needs IntersectionObserver, which jsdom lacks.
    beforeEach(() => {
      vi.spyOn(component['cdr'], 'detectChanges').mockImplementation(vi.fn());
    });

    const click = (
      targetRef: HTMLElement,
      overflowButtonClicked = false,
      hiddenItems: HTMLElement[] = [],
    ) => {
      const event = new CustomEvent('ui5-click', {
        detail: { targetRef, overflowButtonClicked },
      });
      Object.defineProperty(event, 'target', { value: { hiddenItems } });
      component.onAvatarGroupClick(event);
    };

    it('should open the details of the clicked member', () => {
      const member: User = { userId: 'foo', email: 'foo@test.com' };
      component.members = [member];
      const avatar = document.createElement('div');
      avatar.dataset['userId'] = 'foo';
      const img = document.createElement('img');
      avatar.appendChild(img);

      click(img);

      expect(component.selectedMember).toBe(member);
      expect(component.popoverOpener).toBe(avatar);
    });

    it('should ignore clicks outside an avatar', () => {
      click(document.createElement('div'));

      expect(component.selectedMember).toBeUndefined();
    });

    it('should close the member details', () => {
      component.selectedMember = { userId: 'foo', email: '' };
      component.overflowMembers = [];

      component.closeMemberDetails();

      expect(component.selectedMember).toBeUndefined();
      expect(component.overflowMembers).toBeUndefined();
    });

    it('should list the hidden members from the overflow button', () => {
      const shown: User = { userId: 'foo', email: '' };
      const hidden: User = { userId: 'bar', email: '' };
      component.members = [shown, hidden];
      const hiddenAvatar = document.createElement('div');
      hiddenAvatar.dataset['userId'] = 'bar';
      const button = document.createElement('button');

      click(button, true, [hiddenAvatar]);

      expect(component.overflowMembers).toEqual([hidden]);
      expect(component.selectedMember).toBeUndefined();
      expect(component.popoverOpener).toBe(button);
    });

    it('should switch between the overflow list and a member', () => {
      const member: User = { userId: 'bar', email: '' };
      component.overflowMembers = [member];

      component.showOverflowMember(member);
      expect(component.selectedMember).toBe(member);

      component.showOverflowMembers();
      expect(component.selectedMember).toBeUndefined();
      expect(component.overflowMembers).toEqual([member]);
    });
  });
});
