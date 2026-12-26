// Where Chrome is on this computer. CHROME=<path> names another Chrome or Chromium.

import fs from 'node:fs';
import path from 'node:path';

export function findChrome() {
  const { env, platform } = process;
  if (env.CHROME) return env.CHROME;
  const list = platform === 'win32'
    ? [env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).map((p) => path.join(p, 'Google/Chrome/Application/chrome.exe'))
    : platform === 'darwin'
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium']
      : (env.PATH ?? '').split(':').flatMap((p) => ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'].map((n) => path.join(p, n)));
  return list.find((p) => fs.existsSync(p));
}
