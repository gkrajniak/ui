## Local Development Setup

Run the commands from the repository root:

```bash
pnpm install
pnpm --filter @platform-mesh/marketplace-ui start
```

The application is served at http://localhost:4201/ui/marketplace/ui/. To show it in a local portal, add http://localhost:4201/ui/marketplace/ui/assets/content-configuration.json to the Development settings of the portal, see Local development in the [root README](../../README.md#local-development).

---

## Updating GraphQL Schemas

The application merges schemas from two endpoints. To refresh them:

```bash
./scripts/fetch-schemas.sh <your-bearer-token>
```

The merged schema is written to `schemas/schema.graphql`.

---

<p align="center"><img alt="Bundesministerium für Wirtschaft und Energie (BMWE)-EU funding logo" src="https://apeirora.eu/assets/img/BMWK-EU.png" width="400"/></p>
