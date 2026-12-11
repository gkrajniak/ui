import type { NodeContext } from '../app/models/node-context';

export const environment = {
  production: true,
  luigiContextOverwrite: undefined as Partial<NodeContext> | undefined,
};
