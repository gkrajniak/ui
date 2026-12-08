import { isNamespacedResource } from './is-namespaced-resource';

describe('isNamespacedResource', () => {
  it('returns true for namespaced scope', () => {
    expect(
      isNamespacedResource({
        resourceDefinition: { scope: 'Namespaced' },
      }),
    ).toBe(true);
  });

  it('returns false for cluster scope', () => {
    expect(
      isNamespacedResource({
        resourceDefinition: { scope: 'Cluster' },
      }),
    ).toBe(false);
  });

  it('returns false for missing resourceDefinition', () => {
    expect(isNamespacedResource({})).toBe(false);
  });
});
