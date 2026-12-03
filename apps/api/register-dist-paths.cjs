const path = require('node:path');
const tsconfigPaths = require('tsconfig-paths');
const { compilerOptions } = require('./tsconfig.json');

const paths = Object.fromEntries(
  Object.entries(compilerOptions.paths ?? {}).map(([alias, targets]) => [
    alias,
    targets.map((target) => target.replace(/^src[\\/]/, '')),
  ]),
);

tsconfigPaths.register({
  baseUrl: path.join(__dirname, 'dist'),
  paths,
});
