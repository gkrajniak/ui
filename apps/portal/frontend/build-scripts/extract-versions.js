const fs = require('fs');
const path = require('path');
const { createRequire } = require('module');

const frontendDirectory = path.resolve(__dirname, '..');

const readManifest = (directory) =>
  JSON.parse(fs.readFileSync(path.join(directory, 'package.json'), 'utf8'));

const packageDirectory = (packageName, fromDirectory) => {
  const lookupPaths =
    createRequire(path.join(fromDirectory, 'package.json')).resolve.paths(
      packageName,
    ) ?? [];
  const directory = lookupPaths
    .map((nodeModules) => path.join(nodeModules, packageName))
    .find((candidate) => fs.existsSync(path.join(candidate, 'package.json')));
  return directory && fs.realpathSync(directory);
};

const versionOf = (packageName, fromDirectory = frontendDirectory) => {
  const directory = packageDirectory(packageName, fromDirectory);
  return directory && readManifest(directory).version;
};

const openmfpNgxDirectory = packageDirectory('@openmfp/ngx', frontendDirectory);

const config = {
  portal: readManifest(frontendDirectory).version,
  angularCore: versionOf('@angular/core'),
  openmfpPortalUi: versionOf('@openmfp/portal-ui-lib'),
  openmfpNgx: versionOf('@openmfp/ngx'),
  platformMeshPortalUi: versionOf('@platform-mesh/portal-ui-lib'),
  luigiCore: versionOf('@luigi-project/core'),
  luigiClient: versionOf('@luigi-project/client'),
  ui5WebComponentsViaFundamentalsNgx:
    openmfpNgxDirectory &&
    versionOf('@fundamental-ngx/ui5-webcomponents', openmfpNgxDirectory),
};

for (const [key] of Object.entries(config)) {
  if (!config[key]) {
    delete config[key];
  }
}

const outputPath = path.resolve(
  __dirname,
  '../',
  'src',
  'assets',
  'dependencies-versions.json',
);

const outputDir = path.dirname(outputPath);
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

fs.writeFileSync(outputPath, JSON.stringify(config, null, 2));
