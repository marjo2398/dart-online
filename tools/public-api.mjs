import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

// Only runtime modules and access rules belong in a public build or a fresh test fixture.
export const apiModules = [
  'index.php', 'sync.php', 'formats.php', 'operations.php', 'profiles.php',
  'analysis.php', 'offline.php', 'public.php', 'pairing.php',
];

export function copyPublicApi(repo, destination) {
  mkdirSync(join(destination, 'data'), { recursive: true });
  for (const file of [...apiModules, '.htaccess', 'data/.htaccess']) {
    copyFileSync(join(repo, 'public/api', file), join(destination, file));
  }
}
