// A small server for the studio of trains: it writes every picture that studio.send() posts into a folder.
//   node dev/trains-receiver.mjs check-results/trains/shots 5196

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const [dir = 'check-results/trains/shots', port = 5196] = process.argv.slice(2);
http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  if (req.method !== 'POST') return void res.end();
  const name = decodeURIComponent(req.url.slice(1)).replace(/[^\w./-]/g, '_').replace(/\.\.+/g, '_');
  const chunks = [];
  req.on('data', (c) => chunks.push(c)).on('end', () => {
    const text = Buffer.concat(chunks).toString();
    const file = path.join(dir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(text.slice(text.indexOf(',') + 1), 'base64'));
    res.end('ok');
  });
}).listen(+port, '127.0.0.1', () => console.log(`pictures go to ${dir}, port ${port}`));
