export function stripTypename<T>(value: T): T {
  if (Array.isArray(value)) {
    return (value as unknown[]).map((v) => stripTypename(v)) as T;
  }
  if (value && typeof value === 'object') {
    const { __typename, ...rest } = value as Record<string, unknown>;
    for (const k of Object.keys(rest)) {
      rest[k] = stripTypename(rest[k]);
    }
    return rest as T;
  }
  return value;
}
