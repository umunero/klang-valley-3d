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
   gets a new address by itself, as long as it is still allowed to show notifications.

**The switch only says "on" when the browser really has such an address.** The page looks at that whenever it is opened, when it comes back to the front, and when the internet is back.

- **Notifications were on, and nothing can come any more:** the start page says so in red, with the reason and what to do. Who then says no to the question of the phone does not read it again.
- **Something does not work,** for example without internet: the page tries again by itself after a minute, and then waits twice as long every time.
- **Only a way on foot is saved.** One can do that on the map, for example KL Sentral to Muzium Negara. Then there is no switch, because there is no line to hear of.

**What the server knows:** the address, the lines, and when the device last came by. The same stands below the switch. No name, no trip, no station. Who switches it off is deleted at once, who does
not come back for a year as well. Because the server does not know the trip, a notification can be about another part of the line. The pop-up looks at the trip itself.

**On an iPhone** it only works from iOS 16.4, and only when Klang Valley 3D is on the home screen. Trips have to be saved there again. The start page says so.

**On an Android phone** the installed app needs a permission of its own. Who switches notifications on in Chrome and installs Klang Valley 3D afterwards has to tap the button once more, in the app.
Until then nothing comes: Chrome hands the permission over to the app, which has not asked yet, and throws away the address that wakes the phone. The saved trips stay. That is how a real phone
missed the first test notice on 28 December 2026. Since the repair of 29 December 2026 the start page says it in red: "This device needs your permission again".

## Setting it up, once

**Done on 28 December 2026.** These steps are only needed again for a new server. A free account at Cloudflare is enough: stop when it asks for a credit card or a paid plan. No key has to be copied,
the server makes its own and keeps it. The names of the buttons are those of December 2026.

1. Make a free account at [dash.cloudflare.com](https://dash.cloudflare.com) and open **Workers & Pages**.
2. On the right, under **Account details**, stands the subdomain that ends with `workers.dev`. **It becomes public**, and it may be made from your name or email: change it with the pencil to something
   neutral, such as `kv3d`.
3. **+ Create application**, **From Git repository**, **Connect GitHub**, **Connect GitHub account**. On the page of GitHub: **Authorize**, choose your account, **Only select repositories**,
   `klang-valley-3d`, **Install & Authorize**. GitHub may ask for a code in between.
4. Back at Cloudflare choose `klang-valley-3d`, press **Next**, and fill in the form. It has no field for the branch: it takes `main`. Then press **Deploy**.

   | Field | What goes in |
   |---|---|
   | Project name | `klang-valley-3d-news` |
   | Build command | nothing. If `npm run build` stands there, take it away |
   | Deploy command | `npx wrangler deploy` |
   | Enable Preview builds | off |
   | Protect with Cloudflare Access | off |
   | Path, under "Advanced settings" | `/server` |
   | API token, under "Advanced settings" | "Create new token". Cloudflare makes it by itself |

5. Open the address of the server with `/key` at the end. A line with `"key"` and many letters means that it works.
6. Put the address, without `/` at the end, into `server/address.js`, and merge that. A minute later the switch is on the start page.
7. Open **Settings**, **Builds**, and look for **Build watch paths**. Under "Include paths" add `server/*`, `src/transit/notices.js` and `src/transit/saved.js`, take away `*`, and press **Save**.

To stop everything: make `server/address.js` empty again and delete the server at Cloudflare. All addresses are deleted with it.

**Do not delete the server without need, and do not rename it:** its key is gone then, and everybody has to open Klang Valley 3D once before notifications come again.

## Looking after it

At Cloudflare under **Workers & Pages**, `klang-valley-3d-news`:

- **When is it deployed anew?** Since 29 December 2026 only when a merge into `main` changes a file that it needs: those of step 7. These paths begin at the top of the repository, not in `/server`.
  **If the server ever needs another file of `src/`, add it there**, or changes in it do not get to the server. A merge of 20 commits or more is deployed in any case. The tab **Deployments** shows all of them.
- **Does it run?** The tab **Observability**, **Live**, **Begin log stream** shows a line every minute, and what Google or Apple refused. Nothing of it is kept.
- **How many devices are there?** **Durable Objects** in the menu on the left, `PostOffice`, **Data Studio**, `all`: `SELECT COUNT(*) FROM devices`. Only count them: the addresses belong to travellers,
  and what stands in the tables `keys` and `passes` is secret.

## For developers

- `server/post.js` does the work, `server/index.js` is the door, `server/wrangler.jsonc` the settings. It shares `src/transit/notices.js` and `src/transit/saved.js` with the page.
- `src/ui/push.js` is the switch, the end of `src/offline/sw.js` shows the notification. Both only live in the finished site, not in `npm run dev`.
- Klang Valley 3D may be open in several tabs. `save()` in `src/core/settings.js` only writes what was changed in its own tab, and `catchUp()` in `src/ui/trips.js` takes over the trips and the
  switch from the others. Until 29 December 2026 an old tab wrote back all it knew: then the trip was gone, the server forgot the device, and another tab still said "on".
- With every call the server shows a signed pass, so that Google or Apple knows who is calling. It is good for 12 hours and used for 6, also after the server was deployed anew: Apple asks servers not to
  make a new one more often than
  [once an hour](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers). So a change in `pass()` can take six hours until it is used.
- `npm test -- tests/push.test.js`. To try all of it: `npx wrangler dev --config server/wrangler.jsonc --port 8791 --test-scheduled --var SITE:http://localhost:5190/`, then build with `PUSH=http://localhost:8791`
  in front and show it with `npx vite preview --port 5190`.
- **Checked:** the server at Cloudflare. A real iPhone got a test notice through Apple (28 December 2026). A real Android phone got one through Google, with the installed app in the background, about
  40 seconds after the merge (29 December 2026). Chrome with several tabs and the server on the same computer, with real calls through Google, also after the browser or the server had lost the address
  (29 December 2026). In the same way: the permission taken away and given back, no internet, a server that does not answer, and several calls with one pass, also after a new start of the server.
- **Not checked:** a tap on the notification on a real phone, an app that was swiped away, a phone that was started anew, the red hint in an installed app, and whether Apple takes the same pass for hours.
  Firefox, Safari on a computer.
