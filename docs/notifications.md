# Notifications while Klang Valley 3D is closed

Who has saved a trip can switch on notifications on the start page. When a notice about a line of a saved trip is put into `public/notices.json`, the phone tells it, also while Klang Valley 3D is
closed: once when it is announced and once when it begins. **Only notices that the owner approved go out**, see [notices.md](notices.md).

**It is switched on since 28 December 2026.** The address of the server stands in `server/address.js`. With an empty address travellers see nothing of it.

## How it works

1. The browser gives the page an address that wakes this device. It belongs to Google, Apple, Mozilla or Microsoft.
2. The page sends this address and the lines of the saved trips, such as `KJ`, to our server. Once a day, when it is open, it asks whether the server still knows the device.
3. The server reads `notices.json` every minute. GitHub may hand out an old copy for about ten minutes after a change.
4. When something new stands there, the server wakes the devices of that line, 40 in a minute. With many devices that takes a while: 1,000 need 25 minutes.
5. The device fetches the news and shows them.
6. When Google or the others answer that an address does not exist any more, the server deletes it and writes that into its log. When Klang Valley 3D is opened there on another day, the device
   gets a new address by itself.

**The switch only says "on" when the browser really has such an address.** The page looks at that whenever it is opened or comes back to the front.

**What the server knows:** the address, the lines, and when the device last came by. No name, no trip, no station. Who switches it off is deleted at once, who does not come back for a year as well.
Because the server does not know the trip, a notification can be about another part of the line. The pop-up looks at the trip itself.

**On an iPhone** it only works from iOS 16.4, and only when Klang Valley 3D is on the home screen. Trips have to be saved there again. The start page says so.

## Setting it up, once

It costs nothing with a free account at Cloudflare. No key has to be copied: the server makes its own and keeps it. The names of the buttons may have changed since December 2026.

1. Make a free account at [dash.cloudflare.com](https://dash.cloudflare.com).
2. Open **Workers & Pages**. Look for the subdomain that ends with `workers.dev`. **It becomes public**, and it may be made from your name or email: change it to something neutral, such as `kv3d`.
3. **Create**, then import a repository from GitHub, and choose `klang-valley-3d`. Allow Cloudflare only this repository.
4. Name: `klang-valley-3d-news`. Root directory: `server`. Build command: empty. Deploy command: `npx wrangler deploy`. Production branch: `main`.
5. After the deploy, open the address of the server with `/key` at the end. A line with `"key"` and many letters means that it works.
6. Put the address, without `/` at the end, into `server/address.js`, and merge that. A minute later the switch is on the start page.
7. In the settings of the build, under the watch paths, put `server/*`, `src/transit/notices.js` and `src/transit/saved.js`: then it is not deployed anew at every change of the city.

To stop everything: make `server/address.js` empty again and delete the server at Cloudflare. All addresses are deleted with it.

**Do not delete the server without need, and do not rename it:** its key is gone then, and everybody has to open Klang Valley 3D once before notifications come again.

## For developers

- `server/post.js` does the work, `server/index.js` is the door, `server/wrangler.jsonc` the settings. It shares `src/transit/notices.js` and `src/transit/saved.js` with the page.
- `src/ui/push.js` is the switch, the end of `src/offline/sw.js` shows the notification. Both only live in the finished site, not in `npm run dev`.
- Klang Valley 3D may be open in several tabs. `save()` in `src/core/settings.js` only writes what was changed in its own tab, and `catchUp()` in `src/ui/trips.js` takes over the trips and the
  switch from the others. Until 29 December 2026 an old tab wrote back all it knew: then the trip was gone, the server forgot the device, and another tab still said "on".
- `npm test -- tests/push.test.js`. To try all of it: `npx wrangler dev --config server/wrangler.jsonc --port 8791 --test-scheduled --var SITE:http://localhost:5190/`, then build with `PUSH=http://localhost:8791`
  in front and show it with `npx vite preview --port 5190`.
- **Checked:** the server at Cloudflare and a real iPhone, which got a test notice through Apple (28 December 2026). Chrome with several tabs
  and the server on the same computer, with real calls through Google, also after the browser or the server had lost the address (29 December 2026).
- **Not checked:** a real Android phone, Firefox, Safari on a computer.
