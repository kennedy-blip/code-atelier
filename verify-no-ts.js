import fs from 'node:fs';
import path from 'node:path';

function scanDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== '.git' && entry.name !== 'android') {
        scanDir(fullPath);
      }
    } else {
      if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx') || entry.name === 'tsconfig.json') {
        console.error(`\x1b[31m[CRITICAL ZERO-TS VIOLATION] Forbidden TypeScript artifact detected: ${fullPath}\x1b[0m`);
        process.exit(1);
      }
    }
  }
}

scanDir('.');
console.log('\x1b[32m[TS AUDIT PASSED] 0.0% TypeScript verified across repository.\x1b[0m');
