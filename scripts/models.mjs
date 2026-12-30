// Which models there are, and whether each one was made from the newest version of its source. Used by build-models.mjs and the tests.

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const FROM = 'models', TO = 'src/models';

// A short print of a file. Windows may end its lines in another way, that does not count.
export function printOf(file) {
  const data = fs.readFileSync(file);
  return createHash('sha256').update(file.endsWith('.py') ? data.toString('utf8').replaceAll('\r', '') : data).digest('hex').slice(0, 12);
}

export function sources(root = '.') {
  return fs.readdirSync(path.join(root, FROM)).filter((f) => /\.(py|blend)$/.test(f) && !f.startsWith('kit')).sort().map((f) => {
    const name = f.replace(/\.\w+$/, ''), result = path.join(root, TO, `${name}.js`);
    return { name, file: path.posix.join(root.replaceAll('\\', '/'), FROM, f), result, made: fs.existsSync(result) ? /made: '(\w+)'/.exec(fs.readFileSync(result, 'utf8'))?.[1] : null };
  });
}
