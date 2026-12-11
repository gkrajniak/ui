import type { NodeContext } from '../app/models/node-context';

export const environment = {
  production: false,
  mockGraphql: false,
  luigiContextOverwrite: undefined as Partial<NodeContext> | undefined,
};
