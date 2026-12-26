// node on.mjs <build> <script> ...: runs one of the scripts that want a running game (lead, trip, around, inside, some in masjidjamek/) on a finished build, for example
// node on.mjs dist lead.mjs c-out KG18A 0 -3.4 out 1. Without it they take the game at GAME=<address>, or the one of "npm run dev:still".
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { serve } from './served.mjs';
const [build, script, ...rest] = process.argv.slice(2), server = await serve(build);
process.env.GAME = `http://127.0.0.1:${server.address().port}/?3d`;
process.argv = [process.argv[0], script, ...rest];
try { await import(pathToFileURL(path.resolve(import.meta.dirname, script)).href); } finally { server.close(); }
