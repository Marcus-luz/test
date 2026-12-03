import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export type AppEnvironment = 'development' | 'test' | 'production';

export function getAppEnvironment(value = process.env.NODE_ENV): AppEnvironment {
  if (value === 'test' || value === 'production') {
    return value;
  }

  return 'development';
}

export function getEnvironmentFiles(): string[] {
  const environment = getAppEnvironment();
  const packageFile = resolve(__dirname, '../../../package.json');
  const projectRoot = existsSync(packageFile)
    ? dirname(packageFile)
    : resolve(__dirname, '../../../../');

  return [
    resolve(projectRoot, `.env.${environment}`),
    resolve(projectRoot, '.env'),
  ];
}
