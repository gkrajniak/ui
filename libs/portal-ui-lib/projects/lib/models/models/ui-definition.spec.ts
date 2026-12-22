import { DashboardCardAction } from './ui-definition';
import { CardTemplateAction } from '@openmfp/ngx';

describe('DashboardCardAction', () => {
  it('fits the card template actions of ngx', () => {
    expectTypeOf<DashboardCardAction>().toExtend<CardTemplateAction>();
  });
});
