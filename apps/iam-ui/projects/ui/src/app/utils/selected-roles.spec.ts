import { selectedRoles } from './selected-roles';
import { Role } from '@platform-mesh/iam-lib';

describe('selectedRoles', () => {
  const roles = [
    { id: 'owner', displayName: 'Owner' },
    { id: 'member', displayName: 'Member' },
  ] as Role[];

  it('returns the roles whose ids match the selected item values', () => {
    expect(selectedRoles([{ value: 'member' }], roles)).toEqual([roles[1]]);
  });

  it('returns no roles when nothing is selected', () => {
    expect(selectedRoles([], roles)).toEqual([]);
  });
});
