import { stripTypename } from '@platform-mesh/portal-ui-lib/utils';

describe('stripTypename (utils)', () => {
  it('should return primitives as-is', () => {
    expect(stripTypename(42)).toBe(42);
    expect(stripTypename('x')).toBe('x');
    expect(stripTypename(null)).toBe(null);
    expect(stripTypename<unknown>(undefined)).toBe(undefined);
  });

  it('should clean nested objects and arrays', () => {
    const input = {
      __typename: 'Root',
      a: { __typename: 'A', b: 1 },
      arr: [{ __typename: 'X', v: 1 }, [{ __typename: 'Y', z: 2 }, 3]],
    };

    const output = stripTypename(input);
    expect(output).toEqual({ a: { b: 1 }, arr: [{ v: 1 }, [{ z: 2 }, 3]] });
  });
});
