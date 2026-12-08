import { GraphQLFieldSelection } from './columns-to-gql-fields';

export const parseRawGqlQueryToFields = (
  s: string,
): GraphQLFieldSelection[] => {
  const tokens = s.replace(/[{}]/g, ' $& ').trim().split(/\s+/);
  const root: GraphQLFieldSelection[] = [];
  const stack: GraphQLFieldSelection[][] = [root];

  for (let i = 0; i < tokens.length; i++) {
    const v = tokens[i];

    if (v === '{') continue;
    if (v === '}') {
      stack.pop();
      continue;
    }

    if (tokens[i + 1] === '{') {
      const children: GraphQLFieldSelection[] = [];
      stack.at(-1)?.push({ [v]: children });
      stack.push(children);
    } else {
      stack.at(-1)?.push(v);
    }
  }

  return root;
};
