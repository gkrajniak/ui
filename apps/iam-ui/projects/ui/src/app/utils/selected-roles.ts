import { Role } from '@platform-mesh/iam-lib';

/** Returns the roles whose ids match the values of the selected multi-combobox items. */
export function selectedRoles(
  items: readonly { value?: string }[],
  roles: Role[],
): Role[] {
  const ids = new Set(items.map((item) => item.value));
  return roles.filter((role) => ids.has(role.id));
}
