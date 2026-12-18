import { StatusInfo, StatusItem } from '../../models/status-info';
import { StatusInfoPopoverComponent } from './status-info-popover.component';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

describe('StatusInfoPopoverComponent', () => {
  let component: StatusInfoPopoverComponent;
  let fixture: ComponentFixture<StatusInfoPopoverComponent>;
  let componentRef: ComponentRef<StatusInfoPopoverComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatusInfoPopoverComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(StatusInfoPopoverComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    componentRef.setInput('statusInfo', {
      items: [{ header: 'Item 1', status: 'Negative', glyph: 'error' }],
    });
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should set selectedItem when statusInfo.items has one item', () => {
    const statusInfo: StatusInfo = {
      items: [
        {
          header: 'Item 1',
          status: 'Negative',
          glyph: 'error',
          content: '',
        },
      ],
    };
    componentRef.setInput('statusInfo', statusInfo);
    fixture.detectChanges();

    expect(component.selectedItem()).toEqual(statusInfo.items[0]);
  });

  it.each([
    [{ status: 'Positive', items: [] }, 'Positive'],
    [{ items: [{ status: 'Critical' }] }, 'Critical'],
    [{ items: [] }, 'Neutral'],
  ])('should resolve the tag design of %j', (statusInfo, expected) => {
    componentRef.setInput('statusInfo', statusInfo);

    expect(component.tagDesign).toBe(expected);
  });

  it('should update selectedItem when selectItem is called', () => {
    const item: StatusItem = {
      content: '',
      header: 'Item 2',
      status: 'Negative',
      glyph: 'warning',
    };

    component.selectItem(item);

    expect(component.selectedItem()).toEqual(item);
  });

  it('should toggle the popover from the clicked tag', () => {
    const tag = document.createElement('div');
    const event = new MouseEvent('click');
    Object.defineProperty(event, 'currentTarget', { value: tag });
    const stopPropagation = vi.spyOn(event, 'stopPropagation');

    component.togglePopover(event);

    expect(stopPropagation).toHaveBeenCalled();
    expect(component['opener']).toBe(tag);
    expect(component['popoverOpen']).toBe(true);

    component.togglePopover(event);

    expect(component['popoverOpen']).toBe(false);
  });

  it('should close the popover', () => {
    component['popoverOpen'] = true;

    component.closePopover();

    expect(component['popoverOpen']).toBe(false);
  });
});
