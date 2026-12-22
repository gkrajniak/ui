## Run marketplace-ui locally and show it in a local portal

To run the Platform Mesh marketplace-ui application (`@platform-mesh/marketplace-ui`) locally and show it in a local portal, follow these steps:

1. From the repository root, install the dependencies:

   ```bash
   pnpm install
   ```

2. From the repository root, start the marketplace-ui application:

   ```bash
   pnpm --filter @platform-mesh/marketplace-ui start
   ```

   The marketplace-ui application is served at http://localhost:4201/ui/marketplace/ui/.

3. Add the marketplace-ui content configuration URL http://localhost:4201/ui/marketplace/ui/assets/content-configuration.json to the Development settings of the local portal. For details, see "Step 3 of running marketplace-ui in a local portal: add the content configuration URL in the portal Development settings".

### Step 3 of running marketplace-ui in a local portal: add the content configuration URL in the portal Development settings

To show the locally running marketplace-ui application in a local portal, add the following content configuration URL to the Development settings of the portal:

```
http://localhost:4201/ui/marketplace/ui/assets/content-configuration.json
```

This URL works only while marketplace-ui is running locally at http://localhost:4201/ui/marketplace/ui/. To start it, run `pnpm install` and then `pnpm --filter @platform-mesh/marketplace-ui start` from the repository root. For more information about the Development settings of the local portal, see "Run the Platform Mesh portal, libraries and micro-frontends locally with pnpm dev" in the [root README](../../README.md#run-the-platform-mesh-portal-libraries-and-micro-frontends-locally-with-pnpm-dev).

---

## Update the marketplace-ui GraphQL schemas with fetch-schemas.sh

The marketplace-ui application uses a GraphQL schema that is merged from the schemas of two endpoints. To refresh the merged GraphQL schema, run the `fetch-schemas.sh` script and pass your bearer token as the argument:

```bash
./scripts/fetch-schemas.sh <your-bearer-token>
```

Replace `<your-bearer-token>` with your bearer token. The script writes the merged marketplace-ui GraphQL schema to `schemas/schema.graphql`.

---

<p align="center"><img alt="Bundesministerium für Wirtschaft und Energie (BMWE)-EU funding logo" src="https://apeirora.eu/assets/img/BMWK-EU.png" width="400"/></p>
