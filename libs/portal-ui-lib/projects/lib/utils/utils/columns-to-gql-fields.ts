import { flattenFieldTree } from './flatten-field-tree';
import { PlatformMeshFieldDefinition } from '@platform-mesh/portal-ui-lib/models';

export type GraphQLFieldSelection =
  string | Record<string, GraphQLFieldSelection[]>;

export interface GenerateGraphQLFieldsOptions {
  /** Omit fields marked writeOnly (for queries/mutation return selections). */
  forRead?: boolean;
}

/** Builds GraphQL field selections for reads, omitting write-only secrets. */
export const generateGraphQLReadFields = (
  uiFields: readonly PlatformMeshFieldDefinition[],
): GraphQLFieldSelection[] =>
  generateGraphQLFields(uiFields, { forRead: true });

export const generateGraphQLFields = (
  uiFields: readonly PlatformMeshFieldDefinition[],
  options: GenerateGraphQLFieldsOptions = {},
): GraphQLFieldSelection[] => {
  const graphQLFields: GraphQLFieldSelection[] = [];
  const flattened = flattenFieldTree(uiFields);
  const fields = options.forRead
    ? flattened.filter((field) => !field.writeOnly)
    : flattened;
  fields.map((field) => {
    if (field.property instanceof Array) {
      field.property.map((property) => generate(property, graphQLFields));
    } else {
      generate(field.property, graphQLFields);
    }
  });
  return graphQLFields;
};

const generate = (
  root: string | undefined,
  fields: GraphQLFieldSelection[] = [],
): GraphQLFieldSelection[] => {
  if (!root) {
    return [];
  }

  const paths = root.split('.');

  for (const part of paths) {
    if (paths.length === 1) {
      fields.push(part);
      return fields;
    }

    fields.push({
      [part]: [...generate(paths.splice(1).join('.'))],
    });

    return fields;
  }

  return fields;
};
