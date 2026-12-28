// Runs the tests, as many files at a time as there are processors: `node --test` by itself leaves one idle.
//
//   npm test
//   npm test -- tests/lines.test.js             only this file; several are fine too
//   npm test -- --test-name-pattern=Maluri      any option of `node --test`, with an = where it has a value

import { spawn } from 'node:child_process';
import os from 'node:os';

const words = process.argv.slice(2), files = words.filter((w) => !w.startsWith('-')), options = words.filter((w) => w.startsWith('-'));
// Tests make many small lists that are thrown away at once. With 64 MB for these, node tidies up less often: that saves a twentieth of the time.
const child = spawn(process.execPath, ['--max-semi-space-size=64', '--test', `--test-concurrency=${os.availableParallelism()}`, ...options, ...(files.length ? files : ['tests/*.test.js'])], { stdio: 'inherit' });
child.on('exit', (code) => { process.exitCode = code ?? 1; });
