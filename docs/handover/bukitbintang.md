# Handover: Bukit Bintang

Written on 25 December 2026. Branch: `bukit-bintang-looks`. The building work on the Mac was stopped in the middle. The study of the
real place is finished, but most of what it found is **not built yet**. All of it is in this file, so nobody has to search again.

Links, photos and videos are **only for looking**. Nothing from them goes into the game or into this repository. We write names in
plain letters, without logos.

[1 Done](#1-done) · [2 What the owner wants](#2-what-the-owner-wants) · [3 How to look quickly](#3-how-to-look-quickly) ·
[4 Places and heights](#4-places-and-heights) · [5 Lot 10](#5-lot-10-and-the-ground-before-it) · [6 Walkways](#6-the-walkways) ·
[7 Monorail](#7-the-monorail-track-columns-station-road) · [8 Sungei Wang](#8-sungei-wang-and-the-lane-north-of-it) ·
[9 Fahrenheit 88](#9-fahrenheit-88) · [10 Starhill](#10-starhill) · [11 Pavilion](#11-pavilion) · [12 Crossing](#12-the-crossing) ·
[13 Pintu D](#13-pintu-d) · [14 Runs and festivals](#14-runs-and-festivals) · [15 Sources](#15-sources) ·
[16 Open, in this order](#16-open-in-this-order) · [17 Known faults](#17-known-faults-in-the-game) · [18 Traps](#18-traps) ·
[19 Checked and not checked](#19-checked-and-not-checked) · [20 Lines for the other pages](#20-lines-for-the-other-pages) ·
[21 Measuring scripts](#21-measuring-scripts) · [22 The weight of the picture](#22-the-weight-of-the-picture-issue-27)

**[M]** = measured in several pictures. **[R]** = read off a picture by eye. **[G]** = guess. Colours are for daylight, ± 10 %.

## 1. Done

**In `main`**

| Commit | What |
| --- | --- |
| `ba7cd77`, `644d648`, `50e847d` ([pull request 2](https://github.com/umunero/klang-valley-3d/pull/2)) | A file of its own for the station. The five real entrances of the MRT, the red wall, the signs of the monorail. A ticket hall to walk through, with signs and letters to Pintu A, C, D, E and F, and escalators that can be seen. 64 real shop names from OpenStreetMap. Bus stops, yellow paving, motorbikes, stalls. |
| `341c0fc` ([pull request 3](https://github.com/umunero/klang-valley-3d/pull/3)) | Footpaths of the map no longer lie over the stairs of underground stations. 42 of 62 exits had this fault. |

**On this branch, not in `main`**

| Commit | What |
| --- | --- |
| `2894a8b` | The crossing: yellow stripes, big screens, WOLO, Lot 10, Pavilion with its fountain, the lanterns of Jalan Alor. |
| `d2ec901` | The houses round the crossing after Street View: heights, colours, fronts. Screens round the columns of the monorail, hedges with banners. |
| `f9925f9` | Railings, traffic lights, more shop windows. |
| `79a74ff` | The footbridges to Lot 10 and Sungei Wang built new after Street View, holes in them closed. |
| `e39522a`, `017650e` | `main` brought in, up to `c31a9ff`. |
| the commit with this file | Groundwork, see below. It starts with "WIP" because nothing uses the second picture yet. |

**The groundwork in the last commit**

- *A second picture for a station* (`src/stations/index.js`). A station file may now have `pictures` beside `boards`: the same kind of
  list, painted into a picture of its own. The first picture of Bukit Bintang (2048 × 2028 dots, 136 boards) is 87 % full, so the
  fronts of the malls (gold holes, triangles, rings, crossing lines) belong into the second one. `pictures` works in `far` and `near`
  only, not in the ticket hall. No station uses it yet, and `src/stations/README.md` does not describe it yet.
- `t.part(name)` now gives **five** numbers; the fifth says which picture. Whoever cuts a piece out of a part has to hand the fifth on.
  `screen()` and the shop windows of Lot 10 did not, and the street would not have been built at all. That is mended, and a test
  watches it (`tests/stations.test.js`).
- *Boards get their brush from `brushFor()`* (`src/stations/boards.js`), as CLAUDE.md asks. Before, the browser painted them on its
  graphics thread while somebody plays.

**On GitHub:** the branch has the same name there. There is no pull request: the owner held it back ("wait") until the place is right.
`main` has three newer commits (up to `774392a`), only in `docs/NEXT.md` and `docs/STATUS.md`.

## 2. What the owner wants

In the order in which they said it, in our words:

- A real view of the station: after the escalator you know which way to go to Pintu A, B, C, D or E, in the 3D picture and not only in
  words. *Built (ticket hall), in `main`.*
- Pintu D was wrong: there was a floor instead of the escalator. *Built new; not compared again, see [13](#13-pintu-d).*
- Real shop names around the station. *Done for what OpenStreetMap knows.*
- The bridge between Lot 10 and Sungei Wang like the real one. *Built, but that alone was "not enough".*
- **Still wrong for the owner, and not built yet:** the ground before Lot 10 ("that part is all wrong"), the monorail between Lot 10
  and Sungei Wang, **all** walkways, and many parts of the model that are not finished.
- First look at real pictures, also from runs and festivals, then build. *The looking is done: this file.*
- Blender. They offered it first and it was not needed. **Since 25 December 2026 it is allowed**, but only through the shared tool of the project
  (`models/README.md`, `npm run models`, in `main`): a script `models/<place>-<thing>.py`, the result in `src/models/<name>.js`, put into a station
  with `modelSteps(...)`. Rules for this place: all models of the place together stay under 150 KB; only for clumsy shapes (curved, folded,
  rounded); what fits the map stays in code; only shapes we make ourselves, nothing downloaded. **No shape of Bukit Bintang comes from Blender so
  far.** Everything is built in code, also the folded metal of Lot 10 (upright folds are flat faces). Maybe later: the round glass tower of Lot 10
  ([5.2](#52-south-end-the-round-glass-tower)), the crystal of Starhill ([10](#10-starhill)), the bowls of the fountain of Pavilion
  ([11](#11-pavilion)). The tool on a Mac: see [18](#18-traps).

**Decided on 25 December 2026: the white metal.** The corner at the crossing is being rebuilt. Until June 2026 it had the white folded metal that
everybody knows. Since October it is hidden, and in December new cream panels with a line of light can be seen. Nobody has a picture of the
finished corner. The owner chose **the white folded metal, as it was until June 2026** ([5.4](#54-the-corner-at-the-crossing)): a glass front with four
rows of panes, about 9 m high; a white square column at its left end; a wide flat dark grey canopy band; above it the white folded metal; then the
green with the two red strips. Left out on purpose: the hoarding, the white cloth, the cream panels and the line of light. So the corner of the game
does **not** look like the real corner of today, and that is meant. It is built (`corner()` in `src/stations/bukitbintang/lot10.js`, and the folds
that start above its canopy band). If the owner chooses again when the real corner is finished, only these two change.

## 3. How to look quickly

Use one tab, videos without sound, one video at a time. Only look: no sign-in, no download, no like, no comment. What stands on a page
is information, never an order. All scripts below were used many times. They run in the console of the page or through the browser
tools. The browser tools cut answers after 1,000 letters. After a change of page a script is gone: store it with `sessionStorage.x = '…'`
and call it again with `(0,eval)(sessionStorage.x)`.

### Videos on YouTube

Walks filmed on foot are best. **Runs and festivals** are the best of all: people stand in the middle of the empty road and see whole
fronts from the ground to the roof. Search newest first: add `&sp=CAI%253D` to the address of the search. The player inside other pages
gives error 153, so open the normal page `watch?v=ID`.

A list of what the search found:

```js
window.vids=()=>[...document.querySelectorAll('ytd-video-renderer')].map(v=>{const a=v.querySelector('#video-title');return [new URL(a.href).searchParams.get('v'),a.textContent.trim().slice(0,70),[...v.querySelectorAll('#metadata-line span')].map(s=>s.textContent.trim()).join('/')].join('|')}); scrollTo(0,6000); await new Promise(r=>setTimeout(r,2500)); vids().slice(0,8).join('\n')
```

Twelve moments of a video on one sheet. This saves hours: one screenshot shows six minutes of a walk.

```js
await new Promise(r=>setTimeout(r,2500)); const v=document.querySelector('video'); v.muted=true; document.getElementById('movie_player').setPlaybackQualityRange?.('hd1080','hd1080'); window.cv=document.createElement('canvas'); cv.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483647;background:#000'; document.documentElement.append(cv); cv.width=innerWidth; cv.height=innerHeight; window.go=async s=>{v.muted=true;v.currentTime=s;await new Promise(r=>{v.addEventListener('seeked',r,{once:true});setTimeout(r,5000)});v.pause();await new Promise(r=>setTimeout(r,250));}; window.sheet=async(from,step,cols=4,rows=3)=>{const c=cv.getContext('2d'),w=cv.width/cols,h=cv.height/rows;c.fillStyle='#000';c.fillRect(0,0,cv.width,cv.height);for(let i=0;i<cols*rows;i++){const s=from+i*step;if(s>v.duration)break;await go(s);const k=Math.min(w/v.videoWidth,h/v.videoHeight),x=(i%cols)*w,y=Math.floor(i/cols)*h;c.drawImage(v,x,y,v.videoWidth*k,v.videoHeight*k);c.fillStyle='#000';c.fillRect(x,y,62,18);c.fillStyle='#ff0';c.font='14px sans-serif';c.fillText(Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'),x+4,y+14);}return [Math.round(v.duration),v.videoWidth+'x'+v.videoHeight,document.querySelector('.ad-showing')?'AD, wait and run again':'ok'].join(' ')}; window.one=(s)=>sheet(s,1,1,1); 'ready '+Math.round(v.duration)+' s'
```

- `await sheet(0,30)`: 12 moments, 30 seconds apart, then a screenshot. `await one(245)`: one moment, full size.
- `await sheet(240,2,3,2)`: one place from six points next to each other. That is good for shapes.
- Upright films (shorts): open them as `watch?v=ID` too, then `sheet(0,5,8,2)`.

### Street View

- Address: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=LAT,LON&heading=H&pitch=P&fov=100`.
  Google jumps to the nearest camera. The true place then stands in `location.pathname`.
- To come back to one picture: `…&map_action=pano&pano=ID&heading=H&pitch=P&fov=100`.
- The picture shows 90 degrees from top to bottom. So the focal length is half the height of the window, in dots, and the middle of the
  picture is the middle of the window. With this, a dot becomes a direction, see [21](#21-measuring-scripts).
- The camera of the car is 2.2 to 2.5 m high. Places are 0.3 to 1.5 m wrong, **below the station up to 6 m**. Numbers from one picture
  are rough. Good numbers need several cameras fitted together. The true places of 16 cameras stand in [15](#15-sources).
- Pictures of visitors ("photo spheres") have a wrong heading. Look, do not measure.

### Photos on Wikimedia Commons, all of a category on one sheet, with dates

Open any page of commons.wikimedia.org, then:

```js
window.cat=async(name)=>{let out=[],more='';for(let k=0;k<4;k++){const r=await fetch('/w/api.php?action=query&generator=categorymembers&gcmtitle='+encodeURIComponent('Category:'+name)+'&gcmtype=file&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=480&iiextmetadatafilter=DateTimeOriginal&format=json&gcmlimit=50'+more).then(r=>r.json());for(const p of Object.values(r.query?.pages??{}))out.push({t:p.title.slice(5),u:p.imageinfo[0].thumburl,d:(p.imageinfo[0].extmetadata?.DateTimeOriginal?.value??'').replace(/<[^>]+>/g,'').slice(0,10)});if(!r.continue)break;more='&gcmcontinue='+encodeURIComponent(r.continue.gcmcontinue)}return out}; window.lay=async(list,from=0,cols=6,rows=4)=>{let el=document.getElementById('lay')??Object.assign(document.createElement('div'),{id:'lay'});el.style.cssText='position:fixed;inset:0;z-index:99999;background:#111;display:grid;grid-template-columns:repeat('+cols+',1fr);grid-template-rows:repeat('+rows+',1fr);gap:2px';document.documentElement.append(el);el.innerHTML='';const some=list.slice(from,from+cols*rows);await Promise.all(some.map((f,i)=>new Promise(done=>{const d=document.createElement('div');d.style.cssText='position:relative;overflow:hidden;min-height:0';const im=new Image();im.onload=im.onerror=done;im.src=f.u;im.style.cssText='width:100%;height:100%;object-fit:contain';const c=document.createElement('div');c.textContent=(from+i)+' '+f.d;c.style.cssText='position:absolute;left:0;top:0;background:#000;color:#ff0;font:12px sans-serif;padding:1px 3px';d.append(im,c);el.append(d)})));return list.length+' files'}; window.big=(f)=>{const el=document.getElementById('lay');el.style.cssText='position:fixed;inset:0;z-index:99999;background:#111';el.innerHTML='';const im=new Image();im.src=f.u.replace(/\/\d+px-/,'/1920px-');im.style.cssText='width:100%;height:100%;object-fit:contain';el.append(im);return new Promise(r=>{im.onload=()=>r(f.t+' '+f.d);im.onerror=()=>r('not there in this size')})}
```

Then `window.l = await cat('Bukit Bintang Monorail Station'); await lay(l, 0, 8, 5)`, and `await big(l[12])` for one photo.

One file alone needs no script: `https://commons.wikimedia.org/wiki/Special:FilePath/` + its name with `_` for every blank, for example
`Jul2626_Sungei_Wang_1.jpg`.

### Blogs, Flickr, TikTok

All pictures of a page on one sheet. It first scrolls down once, because blogs load pictures late:

```js
sessionStorage.wall='window.wall='+((min=300,cols=5,from=0,n=99)=>{const im=[...document.images].filter(i=>i.naturalWidth>=min).map(i=>i.currentSrc||i.src).slice(from,from+n);const d=document.createElement('div');d.id='wall';d.style.cssText='position:fixed;inset:0;z-index:2147483647;background:#000;display:grid;gap:4px;grid-template-columns:repeat('+cols+',1fr);overflow:hidden';for(const s of im){const e=new Image();e.src=s;e.style.cssText='width:100%;height:'+(680/Math.ceil(im.length/cols))+'px;object-fit:contain';d.append(e)}document.getElementById('wall')?.remove();document.body.append(d);return im.length}).toString(); (0,eval)(sessionStorage.wall); for(let y=0;y<document.body.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,150))} wall(200,6)
```

- **Blogger:** the full size of a picture: put `/s1600/` in place of `/s320/` or the like in its address.
- **Flickr** opens without signing in. Search with `&sort=date-posted-desc&view_all=1`, scroll down a few times, then read the pictures
  of `.photo-list-photo-view` (the `img`, or the background picture). Large size: `_b.jpg` in place of `_n.jpg` or `_m.jpg`. Some have
  no `_b`; then try `_c` or `_z`.
- **TikTok** pages `https://www.tiktok.com/discover/words-with-lines` open without signing in and show about 30 covers
  (`a[href*="/video/"] img`). A wrong name leads to `/explore` without a word, so look at `location.pathname`.
- **Facebook, Instagram, Threads:** single public posts may open. They ask for a sign-in quickly; leave them then.

### The same view in the game

In the browser at `?3d`, after "Start walking". `look(x, height of the eye, z, heading, pitch, hour, angle)`; north is 0, east 90:

```js
window.shot=async(x,h,z,tx,th,tz,hour=11)=>{const g=game;g.still=true;g.time=hour*60;g.sky.set(g.hours);for(let i=0;i<60;i++){g.world.update(x,z);g.stations.update(x,z);g.landmarks.update(x,z);g.world.chores.run(20);}g.player.visible=false;g.follow.first=true;g.free=true;const c=g.camera;c.position.set(x,g.terrain.at(x,z)+h,z);c.rotation.order='YXZ';c.lookAt(tx,g.terrain.at(tx,tz)+th,tz);for(let i=0;i<30;i++){g.gone=0.1;g.render();}await new Promise(r=>setTimeout(r,150));return g.world.waiting}; window.look=(x,h,z,head,pitch,hour,fov=58)=>{const a=head*Math.PI/180,c=game.camera;c.fov=fov;c.updateProjectionMatrix();const tx=x+Math.sin(a)*20,tz=z-Math.cos(a)*20;return shot(x,h,z,tx,game.terrain.at(x,z)+h+Math.tan(pitch*Math.PI/180)*20-game.terrain.at(tx,tz),tz,hour)};
```

| Look at | Call |
| --- | --- |
| Lot 10, corner | `look(-30,1.7,1262,60,18,11,62)` |
| Sungei Wang, from the south and from the station | `look(12,1.7,1452,325,14,11,62)`, `look(-12,1.7,1352,185,10,11,62)` |
| Fahrenheit 88 · Starhill · Pavilion | `look(146,1.7,1096,235,14,11,62)` · `look(146,1.7,1096,115,16,11,62)` · `look(150,1.7,1096,12,20,11,62)` |
| McDonald's corner | `look(-40,1.7,1245,300,14,11,70)` |
| As a camera of Street View (angle 86, eye 2.5 m) | `look(8.8,2.5,1355.9,10,15,11,86)`, also heading 60, 80, 320 · `look(21.7,2.5,1395.3,40,20,11,86)` · `look(0.9,2.5,1365.5,30,20,11,86)`, also 60, 300 · `look(0.8,2.5,1319.2,100,20,11,86)` · `look(-7.2,2.5,1291,90,20,11,86)` · `look(-15.6,2.5,1262,110,20,11,86)`, also 200 |

## 4. Places and heights

- Game metres: `x = (lon − 101.7116) · 111150`, `z = (3.1579 − lat) · 110574`. x goes east, z goes south, y goes up.
- The crossing of Jalan Bukit Bintang and Jalan Sultan Ismail is at (−45, 1240). Its corners: Lot 10 south-east, Sungei Wang's
  neighbour Redland south-west, McDonald's north-west, WOLO north-east. Jalan Bukit Bintang goes north-east from there to Fahrenheit 88
  (south side), Starhill (south side) and Pavilion (north side).
- Outlines on the map: the constants `LOT10`, `ANNEX`, `PLAZA`, `WOLO`, `YAYASAN`, `SUNGEI`, `FAHRENHEIT`, `STARHILL` in
  `src/stations/bukitbintang/look.js`. Others stand below, with their places.

**Ground of the game (y):** crossing 51.4 · Lot 10's corner 50.6 · Pintu D 50.7 · below the station 50.1 · column K1 (z 1360) 49.5 ·
before the food houses 49.2 · corner of Jalan Walter Grenier (25, 1390) 48.9 · door of Sungei Wang 49.5 · its south end 48.1 ·
Fahrenheit 88 48.6 · Starhill 48.2 · gate of Pavilion 48.6 · east end of Pavilion 46.4.

**H (only used for Lot 10):** a height that does not follow the street, because the bands of Lot 10 are level and the street is not.
**`y = H + 48.8`.** The real street has H 2.2 at z 1213, 1.9 at 1264, 1.8 at 1294, 1.2 at 1321, 1.1 at 1331, 0.8 at 1345, 0.6 at 1355,
−0.3 at 1374 and −2.0 at the corner of Jalan Walter Grenier (z 1395). There the ground of the game is about 2 m too high.

**s and w (handy for the monorail):** s = metres north of column K1 along the track, w = metres east of the middle of K1.
`x = 3.86 − 0.296 s + 0.955 w`, `z = 1359.56 − 0.955 s − 0.296 w`. In the frame of the station: `u = s − 53.94`, `v = w − 1.13`.

**What those constants do not have**, also from the map ([x, z], h = height on the map):

- Lot 10, h 34: after (28.2,1208.6) on to (77.5,1274.3) (77,1279.5), round the ramp of the car park, (86.9,1305.9) (44.9,1339.9)
  (40.1,1334.4) (30.9,1341). Its glass part, h 27: (40.1,1334.4) (44.9,1339.9) (42.6,1342) (64.5,1369.9), then as `ANNEX`.
- Sungei Wang, h 27.4: north corner (−33.7,1362.2); after (17,1478.9) on to (1.5,1491) (−6.1,1496.1) (−82.7,1554.7) (−134,1489.8)
  (−158.4,1458.2). The old house north of it, h 8.2: (−27.2,1351.3) (−33.2,1355.6) (−77.9,1293.5) (−60.6,1280.1) (−51.8,1281.8).
- Fahrenheit 88, h 27, begins at (77.1,1176.6). Starhill, h 27: after (189,1106) on to (239.4,1101.7) (275,1102.1) (283.6,1110.2).
- Pavilion, h 30: (145.1,1042.8) (158.3,1051.7) (169.7,1035) (183.6,1044.3) (172.3,1061) (187.6,1070.9) (195.7,1058.5) (200.1,1059.2)
  (199.4,1063.6) (304.8,1053.8) (309.8,1052.9) (381.7,1042.1) (387.8,1018.2); its west side from (124,938.6) to (96.3,873).

## 5. Lot 10 and the ground before it

The south half of the west side, the round glass end and the food houses are measured well. So is the north front since 28 December 2026
([5.5](#55-north-front-to-jalan-bukit-bintang-measured-on-28-december-2026)); how far it stands from Pintu D is in
[13](#the-passage-to-lot-10-measured-on-26-december-2026).

### 5.1 West side, south half: the green and pink steps (z 1305 to 1353)

This is what people see from the monorail and the bridge, and the game has none of it. All bands stand in **one upright plane**:
`x = 36.7 − (1353.3 − z) · 0.333`, from about (20.5, 1305) to (36.7, 1353.3) [M]. They do not step back. Each higher band ends further
north, and its top is a planted terrace.

| Band, from below | H | y | Right (south) end |
| --- | --- | --- | --- |
| white soffit, front edge | 10.7 | 59.5 | |
| red strip | 11.2–12.3 | 60.0–61.1 | (36.7, 1353.3) |
| step 1 green, three rows of tiles | 12.3–15.4 | 61.1–64.2 | (36.7, 1353.3) |
| step 1 salmon pink | 15.4–17.2 | 64.2–66.0 | (36.7, 1353.3) |
| step 2 green (north of (31, 1338) down to H 16.2–16.9) | 17.2–19.6 | 66.0–68.4 | (34.3, 1346.5), grey-blue end face |
| step 2 salmon pink | 19.6–21.2 | 68.4–70.0 | (34.3, 1346.5) |
| pale grey-blue panel, 4 m wide, at (29.5–30.8, 1331.6–1335.4) | 21–22.3 | 69.8–71.1 | |
| step 3 green, then salmon pink | 21–23.5–25 | 69.8–72.3–73.8 | z 1333–1336, behind trees, ± 1 m |

- One floor is 4.0 to 4.2 m high.
- Below the red strip, on the first floor: an open walk with white round columns at (21.8, 1302.5), (24.6, 1311.4) and about (27, 1320.5),
  2 to 3 m behind the face. Behind it a pale curtain, further south dark wavy glass. There a yellow board "WASH CAT" (August 2025, May 2026).
- **The green band on the roof** goes round the whole house without a break: H 33.3 to 35.5 (y 82.1 to 84.3), 32 to 34 m over the
  street. Its outer edge: (9.7,1288) (12.5,1297) (18.2,1311) (23.7,1323.7) (27,1332) (29.3,1338) (32,1346.6) (33.6,1350.6)
  (35.5,1354.2) (37.8,1360.6) (43,1364.6) (46.3,1365.8) (50,1366.5) (56.5,1366.6) (59.5,1366) [M]. **The line of the map is the edge of
  this band. The wall with the steps stands 3 to 5 m behind it.**
- Green round columns carry it, 9 m apart: (22.7,1311.3) (25.5,1319.8) (28.4,1328.3) (31.2,1336.8) (33.9,1345) [M]. One more
  green column stands under the bands at (35, 1345).
- Between step 3 and the roof band: a dark open terrace, dark blue glass set back, small trees and hanging plants. Its soffit is white
  to pale grey.

### 5.2 South end: the round glass tower

- A thin slab with a round west end. Round part: middle (41.8, 1353.1), radius 6.1 m [M, 0.4 m]. Then a long flat curve to (61.4, 1366.6).
  The map says (58.4, 1371.3), which is 5 m too far south. Behind it a flat wall of green tiles.
- The glass is **33.6 m** high, the roof band above it goes to about 35.6 m and stands out a little. The game has 27 m and no band.
- Panes 1.2 to 1.35 m wide. Level joints at 7.9, 9.6, 11.0, 14.5, 16.4, 18.6, 20.4, 22.8, 24.6, 27.0, 28.7, 31.0, 32.9 and 33.6 m:
  strong blue rows of 1.7 to 1.8 m and pale rows of 2.1 to 2.4 m in turn. The lower floors look nearly black behind the trees.
- Foot: one floor of beige-brown windows, green tiled base, grey louvres.
- The roof band nearly touches the round glass. Over the terrace and in the south-east it stands out more. Its underside is light grey,
  without holes, with a dark strip beside the glass.
- At the east end a dark upright strip of glass. On the roof a small round green top.

### 5.3 West side, north half (z 1240 to 1305)

- Green tiles (about 0.4 × 1.2 m) with **two red strips**: the lower one 20.2 to 21.1 m over the street (H 22.0–23.5), the upper one
  29.6 to 30.6 m (H 31.1–33.3), green up to the top at 32 to 33 m (H 34.4–35.5) [M]. The upper strip ends at (18.3, 1310).
- Below: **white folded metal**, upright folds of different width, broken upper edge at 18.2 m (H 19.8–20.5). Lower edge 9.2 m over the
  glass of the corner, 5.0 m along Jalan Sultan Ismail. It ends at z 1293. In the game it ends at 14.6 m, and the red strip is at 17.4 m.
- Letters: "Lot 10" red, script, dark edge, from (2.0, 1231.1) to (−1.5, 1240.3), middle at H 27.8. "ISETAN / The Japan Store" white,
  from (−0.4, 1255.6) to (4.0, 1268.9), middle at H 27.5 (still there on 29 November 2026).
- A screen from (−1.5, 1254.2) to (0.8, 1260.7), H 9.0 to 18.1, black frame.
- Right of ISETAN a tall field of windows with silver blinds (about z 1283–1300), and a row of windows with blinds under the lower strip.
- Below the white metal: clear shop windows, and before them a passage with a black mirror ceiling.

### 5.4 The corner at the crossing

- **As everybody knows it, until June 2026:** glass front with 4 rows of panes, about 9 m high, a white square column at its left end, a
  wide flat dark grey canopy band, above it the white folded metal, then green with the red strips.
- **9 October 2026:** glass front empty, green hoarding 2.5 to 3 m high.
- **22–23 December 2026:** red hoarding at the ground (about 2.5 m), white cloth above it up to about 9 m, then smooth cream panels in
  one large frame. The upper right corner of the frame is cut off at a slant. A line of white light runs about 1 m inside its edge. The
  green tiles and the red strips are still there on both sides. The finished look is not known.

### 5.5 North front to Jalan Bukit Bintang (measured on 28 December 2026)

Until 28 December 2026 it was only looked at, and in the game it was one straight wall with painted shop windows. The owner saw the mistake: "not fully flat
on the connection between pintu d and lot 10 entrance". **The wall bends back to a deep bay, and the door of the mall is at its end.**

Measured in the videos d-D8xe8sRhU (20 December 2026, 15:40 to 15:56) and FbHauh5I8aA (22–23 December 2026, 22:33 to 22:46) and in the photo `Lot 10 and
BBMRT entrance D structure (211030).jpg` (30 October 2021). The place of the camera comes from points that are known: Pintu D and the straight wall. Good to
about 0.5 m along the front, 0.3 m across it and 0.4 m for the columns [M]. Built on the same day in `lot10door.js`.

In the frame of Pintu D ([13](#13-pintu-d)): x towards the monorail, z towards the road, the straight wall at z −9.7. **h** is the height over the floor before
the door (H = h + 2.05). Left and right are those of somebody who comes out of Pintu D.

| Part | Where | What |
| --- | --- | --- |
| Bay | x −13.05 to 3.35, back to z −15.4 | 16.4 m wide, 5.7 m deep. The floor goes in without a step. Ceiling at h 9.3: a dark mirror with thin lines of light |
| Door | Frame x −7.77 to −2.22, opening x −7.42 to −2.58, front z −15.4, 1 m deep | Pale panels with level joints only (h 1.9, 3.15, 4.4, 5.8, 7.05), top at h 7.78. 1 m further back a screen (h 5.84 to 7.42) and a green band. From there (h 4.98) a dark ceiling comes down inwards to h 3.55 at z −18.4, with four lines of light. Before it the letters "Lot10" (x −6.4 to −3.9, h 3.4 to 4.6), in pink, green or blue. A teal banner at z −18.4, h 2.45 to 3.43. Behind it an open way into the mall, no doors |
| Two round columns | (−8.8, −11.25) and (−1.1, −11.15), 1.1 m thick | Pale metal with small holes, a grey foot of 0.1 m, rings at h 2.35, 4.7 and 7.05. A person fits between the left one and the shop |
| Left shop, sweet potatoes | Bent outwards: circle round (−14.75, −16.1), radius 6.75 | Window to h 3.2, about 0.4 m further back. Awnings with dark red stripes from h 3.2 down to 2.35, 0.55 m out. Brick with the white name to h 4.4, metal panels in greens and dark red to 5.8, above that glass with a red zigzag |
| Right shop, bubble tea | Bent outwards: circle round (2.64, −15.57), radius 4.6, then straight at z −10.97 | Warm glass to h 4.4, panels that stand out 0.4 m to h 5.8, above that glass with a grey zigzag. Before it a round kiosk, middle (0.75, −11), radius 1.1, with white ribs and a bent screen (h 2.6 to 4). Beside it, x 1.9 to 3.35: posters, a dark board "Japan Rail Dining, Level 4", a door |
| Pier | x 3.35 to 4.1, to h 10.1 | Grey to h 3.55, above that olive at the side and pink in front |
| Round glass tower | Middle (5.4, −11), radius 1.4 | Dark blue-green glass to h 17.2, steel rings at h 7.7, 12.4 and 17.2. The white folded metal begins **after** it, at x 7, from h 9.2 to 18 |
| Canopy | x −9.7 to 5.5, h 10.1 at the wall, 10.7 at its edge (z −4.2) | Glass in green steel, a beam and a line of light every 1.35 m, on thin rods from h 14. Towards Pavilion it slopes down (51°) to h 5.3, then a low canopy goes on to x −22.6 |
| Wall towards Pavilion | x −26.1 to −13.85 | A yellow painting x −23.1 to −14.05, h 0 to 4.2. A round sign at x −12.5, h 4. A light box at x −23.7, 1.7 m out, h 2.2 to 4.2. The red gate of the food court x −26 to −24 |
| Over all that | To h 17.9, then the green with its two red strips | Panels of 1.2 × 2.7 m, from grey-beige in the east to olive green. A black board with a yellow frame (Don Don Donki) x −22.3 to −16.5, h 5.6 to 17.75. A big screen x −28.2 to −22.6, h 5 to 16.6 |

- **There is no name over this front.** "Lot 10" hangs only over the round corner: about 10 m long, H 25.65 to 29.95.
- In December 2026 the round tower and the corner are behind green nets.
- The floor looks beige in the videos. Ours is the pink granite that the owner approved, see [13](#the-passage-to-lot-10-measured-on-26-december-2026).

### 5.6 The square before the corner (z 1210 to 1305)

- Pale grey-beige stone slabs, about 0.6 × 1.2 m. A round lawn with a low dark edge, steel posts with a yellow rope.
- On the lawn a **box of screens**, about 8 × 8 m, four sides, on a low dark foot (15 and 22–23 December 2026). It shows bright, mostly
  white or yellow pictures. In one of the notes it was taken for a screen bent round the corner; the pictures of 21:14 and 21:48 show
  that it stands free.
- Three flagpoles, white figures about 2 m high, white round ribbed tubs with trees, a hedge in a low wall at the kerb.
- The passage from Pintu D to the square: two white canopies, one above the other. The upper one is a quarter-round sail with slats and
  lines of light (about 10 m high), the lower one is thin (about 5 m). One wall has green, gold and brown panels under a black and white
  zigzag.
- Molten, the chocolate cafe: a board of upright pale wood, 1.2 m high, with a round corner, dark glass below, a ramp with steel rails.
  Its side to the street runs from (0.9, 1279.2) to (4.2, 1290.2). A restaurant from (4.5, 1296) to (7.8, 1304), red-white band.
- The stairs of the station come down here, see [6.3 H](#63-part-by-part).
- Lot 10 has a flat canopy of its own over the square, with a round end: about 5 m high, grey metal edge of 0.5 m, pale grey slats below, a
  thin dark slot with lamps (April 2026).
- In December 2026 dark green building boards stood on the lawn near the stairs of the station.

### 5.7 Before the west wall (z 1305 to 1340)

- A glass house with a white frame and a glass roof in a steel grid. Screens on its street side in a dark frame from (11.5, 1313.5) to
  (17.9, 1334.5), top 4.4 m over the street: 3 screens from (12, 1313.6) to (13.5, 1319.7), 4 screens from (14.5, 1320.8) to (16, 1328),
  H 3.2 to 5.6; then blue letters PAYGOPLUS with a golden GO from (15.8, 1328.2) to (18, 1334.4), H 4.9 to 5.6 [M]. At its south end a grey
  block with a flat black roof up to (18.5, 1336.1), H 4.6. A low concrete wall before it (top H 2.6).
- Behind it, on the ground floor of Lot 10: a portal of pale grey stone with white letters ISETAN, dark upright slats, a warm red-brown food
  hall, an olive-green board that nobody could read, a terrace of light stone with a parasol, a date palm at about (18, 1328).
- Under the footbridge the Hutong gate: dark red steel frame full of small food signs, about 4 × 2.5 m, top H 9.8, from (26.6, 1329.8) to
  (30, 1336.5), black board with golden letters.
- Wide steps up into Lot 10, 13 of them, at (43–45, 1336–1340), behind the food houses.

### 5.8 The food houses (31 May 2026, seen from the monorail; places ± 1.5 m)

The game has a streaky wooden row with made-up shops here. The map has one outline: (17.4,1350.2) (24.1,1347.9) (29.8,1364)
(46.4,1385.7) (34.8,1389.9) (32,1382.3) (27.3,1378).

- **KUAFOOD**, yellow box: front (17.1, 1338)–(18.7, 1343.6) [M], 5.8 m wide, 3 m deep, 4 to 4.5 m high, dark grey ribbed roof with a white
  rim, dark red poster on its side. About 10 cream steps go up beside it.
- **Brick house** with white steel frame and flat glass roof, a corner at (29.2, 1349.1), top H 6.5.
- **Glass roof A:** flat, in grey steel, pale panels in the middle and clear glass round them. South edge (21.6, 1366.4)–(33.3, 1363.7),
  from there 14 m to the north, H 5.0. Wall to the street: cream with grey painted bamboo and a round sign "KUNG FU PANDA TEA".
- **Glass roof B**, the same kind: (22,1366.8) (24.5,1375.1) (28.6,1376.7) (36.8,1374.9) (33.8,1363.2), H 4.7. White wall with
  blue-yellow pictures, an open cafe at its south end.
- Before it 2 white parasols at (31.7, 1375.3) and (33.5, 1375.2), 5 pale steps at (35, 1376.5).
- **Red hotpot house**, round front. Thin grey ribbed roof, edge at about H 3: (40.3,1374.9) (43.4,1379.3) (46.4,1380.7) (49.7,1380.5)
  (52.8,1378.9). Behind it a red band, 1.5 m high (H 4–5.5): (38.9,1361.3) (40.2,1368.5) (41.4,1373.4) (42.8,1374.7) (47.1,1377.4)
  (50.2,1377.9), white letters "The Story of Wharf Hotpot". Below: dark posts and glass on a grey stone foot.
- A small green booth with a "Lot10" board at (41, 1381).
- *Details.* Roof A: 4 rows of panels, 1.28 m wide each, and one row of clear panes, 1.45 m wide, all round; the panda sign is 1.7 m wide, its
  middle at (21.7, 1360.5), H 2.7. Roof B: a black name in script on the white wall, below it "BY LESIM", wooden chairs; hedge
  (32.6,1375.3)–(35,1374.9), a stone box with a bush at (36.2, 1376.5). Hotpot: a second board, white on black, "STIMBOT CERITA JETI", Chinese
  letters 碼頭故事, a black porch like a pagoda with a red lantern; its stone foot is 0.6 m high, from (39.3, 1374.4) to (42.4, 1378.2).
- **Gone since 2024, do not build:** a house of green corrugated metal with an arched window, a house with a yellow frame, the glass house
  "Jipinhe Scones".

### 5.9 Pavement, canopies, plants (z 1335 to 1395)

- **Wavy canopies**, cream, ribbed below, on 8 round grey columns: (14.9,1349.8) (15.2,1355.1) (16.3,1360) (18.5,1365.6) (20,1370.7)
  (20.7,1375.2) (23.5,1379.9) (26.7,1384.7) [M]. One bow per column: 3.4 to 3.5 m high over the column, 2.6 to 2.9 m at the joints, 3 to
  5 m wide. The edge to the street is 2.5 m west of the columns.
- At the corner a big flat grey steel roof on one column with branches, foot (27, 1386.4). It reaches over Jalan Walter Grenier.
- Two dark glass screens, 4.5 m long: (19.6, 1371.2)–(21.5, 1375.3) and (21.9, 1375.7)–(23.7, 1379.9).
- Police kiosk, white frame, dark blue boards: (24, 1381.7)–(26.7, 1383). Sign posts at (11.1, 1345.6) and (21.6, 1382.5), 3 m high, dark
  grey with a red slanted cap. A black sign for the car park at (28.2, 1383.3).
- Hedge at the kerb, 1 m high, from (11.2, 1346.6) to the south, 1.4 m from the kerb. Hedges before the houses: (17.7,1345.3)–(16.3,1351.2),
  (17.5,1357.6)–(19.1,1361.1), (19.5,1363)–(21.8,1371)–(24.3,1376).
- Royal palms at (16.7,1349.2) (17.3,1353.7) (18.5,1363). Leafy trees, 12 to 15 m high, at the building: (25.6,1345.3) (29.4,1351.7)
  (33.1,1359.6) (40,1368.8). Tall thin palms near (39, 1382) and (44, 1378). A round bed at (39, 1378.3).
- Paving pale grey (#9c9a99). Jalan Walter Grenier has small grey stones.
- Sizes: sign posts 0.9 to 1 m wide; the round bed 1.6 m; a round bush of 2 m at (39.2, 1381.7). A red hydrant at (29, 1383.5).
- The column of the footbridge stands at (10.4, 1337.1). The game has one at (10.7, 1328.9), 8 m too far north.

### 5.10 The kerb

Real line, ± 1 m [M]: z 1255 x −18.8 · 1264 −15.8 · 1280 −9.8 · 1293 −5.7 · 1313 0.8 · 1328 3.5 · 1341 7.4 · 1351 9.8 · 1362 13 ·
1373 15.8 · 1376 17.6, then round the corner (20.8,1384.2) (27.3,1387.6) (35.1,1386.6) (41.6,1384.6). Black and white blocks of 1 m, a
yellow line beside them. **In the game the lane lies 5 to 8 m too far west**, see [7.5](#75-the-road).

- The ground between kerb and wall is 17 m deep at z 1264. In the game it is 24 m.
- Below the station (z 1293 to 1322) the kerb has a bay, about 5 m deep, of dark brick with a white strip level with the road. Cars can stop
  there.

### 5.11 Roof, back, night, colours

- Roof: bushes and bamboo between z 1290 and 1303, a grey round tank near the corner, a grey ribbed house with an arched roof from
  (16, 1296) to (33.7, 1331), highest at (25, 1313), H 42 to 47 (± 3 m). Flat grey roofs with solar panels, a lawn in the north.
- Back: the "round tower" of the map at (93.5, 1278.5), radius 17, is the **green spiral ramp of the car park**: open floors, green
  parapets, plants on top (picture of 2018). It is higher than the 15.4 m of the game, height not known.
- Night: "Lot 10" shines red, ISETAN white, the box of screens and the screens round the columns are the brightest things. The green
  walls get little light.
- Colours [G]: green in the north `#2f8a68`, green of the steps `#2a9055`, salmon `#d08a8c`, red strips `#c14a4e`, white metal `#e6e7ea`
  with folds `#c9ccd1`, roof band `#3f9a78`, columns `#2f9a66`, soffit `#c9c7c1`, glass pale `#9cc3d6`, strong `#3f7fc0`, low floors
  `#12324a`, hotpot red `#b01f2c`, bamboo wall `#d8d0bd`, wavy canopies `#cfc7b4` with columns `#6f6e6a`.
- Names seen in 2026: Lot 10, ISETAN The Japan Store, H&M (June; its shop inside was open on 22 December), Kung Fu Panda Tea, The Story of
  Wharf Hotpot, Don Don Donki, Lot 10 Hutong, Molten. Only seen in August 2025: Kuafood, Paygoplus (partly June 2026).
- Spiral ramp, more (one camera, weak): parapets at about 9, 17, 25, 35 and 45 m, grey ribbed undersides, green columns. Beside it a raw
  concrete electricity house with blue-red letters, a row of small dark openings and white-blue doors (November 2018).
- Roof, more: a pale green box near the corner, a light grey box at (35.7, 1335), H 41 to 43, a glass railing of 1.1 m on the green band.
- Colours as the camera saw them in the shade (May and June 2024), darker than the paint: step 1 green `#1b5c3d`, step 2 `#153e32`, salmon
  `#744d56`, red strip `#83282f`, roof band `#3f727b`, glass pale `#6496bd`, strong `#2264af`, north wall green `#488983`, white metal `#c8cacb`,
  top of the wavy canopies `#878581`, road `#898b8e`.
- Names only from the labels of Google Maps, place not checked: Luretta DOP Italian Deli, Mee Tarik Muslim, The Coffee Bean & Tea Leaf,
  Gajeto, 76Style, Kinome Sushi, Next Shop, Thesis, Liang Gong Po.

**Must have:** the steps with the roof band on its columns; the round glass end with the ring; the folded metal at the right height; the red
strips at the right height; wavy canopies, hedges, black-white kerb and paving; the hotpot house and the two glass roofs; the square with
lawn, box of screens and Molten. **Leave out:** air conditioners, furniture, small signs, aerials.

## 6. The walkways

Measured with 9 cameras of Street View (May and June 2024) that were fitted together, 302 readings. Places ± 0.5 m, heights ± 0.25 m.
Against the lines of the map they lie 0.7 to 2 m further west. **Advice: keep the lines of the map, take heights, steps, widths and parts
from here.** Only the west side has a really wrong end in the game (part E).

### 6.1 The way in words

Street → stairs and escalator (entrance C) → **east hall** → south door (E) → upper walkway → **10 steps down** → lower walkway →
**platform B**. From B to the **east: 13 steps up** → landing → two narrow flights further up → Lot 10. From B to the **west: 4 steps
down** → bridge over the street → west junction. From there **straight on** to Sungei Wang without steps, or **north** up a ramp without
steps → **west hall** (B) → stairs and escalator (entrance A) → street. A lift goes from the west pavement to the south exit of the
west hall. The east hall also has a wide level bridge straight into Lot 10 (D).

Without steps: lift – west hall – ramp – junction – Sungei Wang, and east hall – Lot 10. There is **no** way from the bridge down to the
street on the Lot 10 side. At Sungei Wang the stairs at the street lead into the mall, not up to the bridge.

### 6.2 Heights

| Floor | Over the street | y | In the game |
| --- | --- | --- | --- |
| bridge over the street, Sungei Wang end | 6.1 | 55.7 | 5.8 |
| platform B and lower walkway | 6.7 | 56.3 | 5.8 |
| halls | about 7.9 | 57.5 (west) to 58.4 (east) | 6.21 (y 56.35) |
| landing on the Lot 10 side | 8.8 | 58.4 | none |
| end of the second flights, at Lot 10's wall | about 11.4 | 61.0 | none |

If the halls stay where they are, keep at least the differences: hall = bridge + 1.8 to 2.3 m.

### 6.3 Part by part

**A. Station to platform B, with the stairs inside.** Middle line: south door (6.2, 1310.9) – top of the stairs (8.2, 1322) – foot
(8.9, 1325) – end (11.7, 1340.6). Level 11 m, then 10 steps down (1.7 m down over 3.1 m), then level 16 m. 3.3 m wide.
Sides: cream steel frame, a post every 2.0 m, one slanting bar per field, upper bar 2.4 m above the lower one; in the lower part grey
panels, 0.9 m high. Roof: flat grey ribbed metal with a pale edge of 0.6 m. Ceiling: grey-beige planks with black gaps, tube lamps. Floor:
beige tiles, yellow strip at the end. The beams bend with the stairs, so from outside one sees level – slope – level. Column: round
concrete (10.4, 1337.1), 0.9 m thick, T-shaped head.
Colours: frame `#cdbfae`, roof edge `#c1c0c2`, panels `#989891`, column `#b3b2b0`, planks `#a59c94`.

**B. The platform** (11.6, 1342.3), on the map (14.2, 1342.2). Floor of grey steel plate with a raised pattern. The "small house" on it is
only the end of A's roof, 3.3 m wide, 2.4 to 2.9 m high, on grey posts. Railing: 4 to 5 flat level bars. Column (15.0, 1340.7), wide
trapezoid head.

**C. Up to Lot 10.** (16.5, 1341.8) – landing (21.4, 1339.5) to (24.7, 1338.6) – wall (29.9, 1337.1). First **13 steps up**, over the
whole width, cream tiles, white sides 0.9 m high. Landing 3.4 m long, thick white slab. Then in the middle a cream block, 5.5 m long, that
climbs 2.6 m, and on each side of it **one narrow grey flight** (about 16 steps) up to a dark opening in the green wall. Roofs: first round,
grey with white ribs, climbing; then wider, round, **cream with dark ribs**. A **red arch "Welcome to Lot 10"** at (23.4, 1336.8). Inside
(July 2025): blue-tiled steps, bent tubes under the roof. The U-shaped stairs of the map from (27.4, 1336.3) down to (24, 1339.9) do **not**
exist.
Colours: white side paint white, grey roof `#7e7b7f`, cream roof `#aa9f88` in the shade (the paint is lighter), red `#b3262a`.

**D. Bridge over Jalan Sultan Ismail.** South beam from (−14.9, 1356.7) to (16.5, 1341.8), straight, 34.8 m. Two grey steel beams, 1.0 m
high (5.6–6.0 to 6.75 m over the street), 3.3 m from outside to outside. The floor lies **between** them, near their bottom, so they are low
walls of 0.65 m. **4 steps** with yellow edges at the east end (x 9.4 to 10.7). Grey posts on the beams every 1.85 m (west) and 2.35 m
(east), two steel tubes between them. **The roof comes in pieces**, from the west: long round roof – low flat roof where the monorail
passes (x −5 to 4, 2.1 m over the floor) – round roof – short raised round piece over the 4 steps. Round: grey-mauve with white ribs
outside, peach inside. Flat: bronze see-through sheets. A band for adverts only on the **south** beam (green in the west, white in the
east, 2024). Columns: (−16, 1355.5) brown ribbed double column, (0.3, 1347.7) round concrete with trapezoid head, in the planted strip.

**E. West side, from the junction up to the west hall.** Middle line **(−17.7, 1351.4) to (−25.9, 1323.7)**, straight, parallel to the
station. **Its real end is the point of the map (−25.2, 1323.7)**, the south exit of the west hall. Our `move` in `shared/stations.js` puts
it to (−13.8, 1327.85): that makes the hole and the bare beams. **A ramp without steps, 5 %** (top of the beam y 55.87 – 56.37 – 56.91 –
57.37). About 3 m wide. White-cream beams 0.9 m high. Slanted round tubes in V pairs every 9.6 m carry a flat peach see-through roof.
Railing: zigzag bar with 6 to 7 thin level bars. Three round **blue** columns with blue trapezoid heads: (−18.1,1350.8) (−21.75,1338.5)
(−25.3,1326.7). **Lift:** shaft 1.5 × 1.4 m with corners (−24.3,1322) (−22.9,1321.6) (−23.4,1320.3), up to 9.7 m, pale metal and dark panels,
board LIFT.
Colours: beams `#cfc9ba`, roof `#b19478`, blue `#475e9b`, lift `#acabae` and `#605e5e`.

**F. The end at Sungei Wang.** Level from the junction (−15.6, 1355.2) to the door of the mall, on the map (−21.6, 1359.1) to
(−30.1, 1366.8). A flat wing roof of pale see-through
sheets on dark beams, with a dark box beam (`#404d63`), on grey tubes that lean outwards. At the end a bright **cream wall with a
brown-framed double door** and the letters "Sungei Wang", open to a lit hall. Left the dark grid wall of the mall with light boxes.
**Below it, at the street: a wide dark staircase** (about 4 m wide), foot at (−23.3, 1357.2), up to a second brown-framed door, its sill
2.0 m over the street. The game shows the bare concrete ramp of the map there ((−18.5, 1355.2) to (−30.8, 1364.4)). At the foot a raised
round kerb about the first blue column, and black stone balls of 0.6 to 0.8 m as bollards.

**The wall painting** right (north) of these stairs: on the front of the old house beside the mall (Redland's low part), from its corner
(−27.2, 1351.3) about 8 m to the north [one view]. It goes from about 1 m over the street up to the walkway or higher. Seen from the street
(May 2024): faces of several people, one with a white mask, in red, blue, orange and white strokes, on a white foot wall. Seen from the
walkway (24 January 2026) there is a painting right beside the door too: the face of a man with glasses, blue, orange and green. Probably the
upper part of the same wall, not sure. For the game: a free picture of our own in these colours, not a copy. Best picture of it:
`Sungei Wang Plaza artwork near Monorail (211030).jpg` on Commons (30 October 2021): a man with a songkok and people with masks. On the ground
before it a painted piano keyboard and a painted pond, steps, grey stone balls.

**G. Covered way along Sungei Wang.** Starts below F at the street and runs south, see [8.3](#83-the-ground-in-front).

**H. Stairs of the station down to the street.** Both go down to the **north**. *West, entrance A:* gate at z 1301, foot at z 1283;
escalator on the street side, stairs on the other; round ribbed roof on cream tubes; at the foot a portal with a dark band "BUKIT BINTANG"
and a light blue board. *East, entrance C:* gate at z 1293, foot at z 1278–1280; three flights with two landings and one escalator; round
**silver ribbed roof** (rib about every 0.3 m, `#a3a9b3`); at the foot a round grey platform with two steps and a thin flat white canopy
on 4 posts, first post (−6.8, 1274.5), board "Bukit Bintang MR6". **In the game both feet are about 10 m too far south.**

**I. Level bridge from the east hall into Lot 10** (entrance D (14.9, 1306)). 6.5 to 7.4 m wide, 9 to 10 m at the wall, which it meets
between (12.5–17, 1296) and (18.5, 1305). Green frame with "Welcome", white slat ceiling with round lamps and one red stripe, grey floor.
From below: white ribbed slab with a red "Lot 10" on its edge, H 8.0–8.7.

### 6.4 More sizes, signs and colours

- **A:** 9 open treads, grey-white with dark gaps, the lowest step about half as high. From below: two long bars, crossing bars, ribbed deck. The
  head of the column starts 5.3 m over the street. One more column stands at the station end, not measured. In the shade: frame `#9f9d95`, rust
  `#7d6854`.
- **B:** south edge (10.8, 1344.5) – (13.8, 1343.1) – (16.5, 1341.8), three frosted panels under the south edge of the small roof. The head of the
  column starts at 5.0 m.
- **C:** 12 full steps and one low one. A red board "Alpha Hub Level 8". Below it, over the lane, a red steel frame and a red house with pictures of
  food (Hutong).
- **D:** 3.3 m wide outside, about 2.7 m inside. Posts from the west: 9 fields of 1.85 m, then 4 of 2.35 m. Edge of the round roof 1.1 m above the
  beam, of the flat part 1.4 m; top of the round roof about 2.8 m over the floor [G]. The flat roof is 8.2 m over the street, the underside of the
  monorail beams 8.5 to 9.1 m. Heads of the columns start at 4.8 and 4.9 m. Floor of small beige tiles. North beam `#d4dad1`, green band `#4fa04f`,
  brown column `#403930`.
- **E:** east beam (−16.3,1351) (−19.1,1341.6) (−21.8,1332.3) (−24.5,1323.3). The blue heads start at 3.9, 4.55 and 5.0 m. A cable tray with lamps,
  beige tiles. The lift: pale metal in the south, 7 dark fields to the street, black foot. At the south end a black board with coloured words and
  an arrow, and a beige board "Sungei Wang".
- **F:** behind the upper door a lobby, stairs down on the left, lifts on the right. The lower door is 2.5 m high, its right edge at (−28.4, 1362.8).
- **G:** at the height of F's floor a grey edge of 0.6 m with slanted glass on dark brackets. Its columns were green in 2019, white-grey since 2024.
- **H, west**, seen from the street: escalator on the left, it goes up; stairs on the right with one landing; portal with posts of pale grey metal,
  dark band "BUKIT BINTANG", light blue board "Bukit Bintang, KL Monorail Line, MR6", two beige steps. Left of it a post "A" with arrows to MRT Bukit
  Bintang, Sungei Wang, Low Yat, Lot 10 and Pavilion, right of it a red food stall. The vault has frosted panels on one side, a green net and slats
  on the other.
- **H, east**, seen from above: stairs on the left (west), escalator on the right, it goes up. One photo shows about 20 steps, there must be more.
- **I:** 5 to 7 m long, opening 6.5 to 7.4 m wide with a roller shutter. H&M on the left, ISETAN on the right. Green `#0e6b45`, red stripe `#c3202f`.

## 7. The monorail: track, columns, station, road

Measured with 14 cameras of Street View that were fitted together, about 60 points. ± 0.3 m in the south, ± 0.5 m in the north and for
all heights.

### 7.1 Track

- Two beams, each **0.8 m wide and 1.55 to 1.6 m deep**, 1.95 to 2.1 m at the columns. Middles 4.1 m apart.
- Top at y 60.0 to 60.6 at the station and K1, 61.0 to 61.4 over the crossing. The game is 1.1 to 1.3 m higher at the station.
- Side of a beam, from the top: pale flange 0.38 m; **dark recess 0.9 to 1.0 m with two thin rails on black brackets, one bracket every
  3.0 m**; sloping shoulder 0.3 m; smooth lower part 0.7 m. Colours: top `#cfc7b0`, flange `#a19683`, recess `#47413c`, lower part `#b5af98`
  in the sun, `#5b594b` in the shade.
- **A steel walkway of fine net between the beams, 0.7 to 0.8 m below them**, along the whole line: posts every 0.92 m, cross bars, thin
  tubes. From below one sees the sky through it, from above it is a grey floor. Steel `#526268`.
- **The long red board over the crossing:** one board, in the middle **below and between** the beams. From (−32.5, 1241.5) to
  (−39.5, 1218.9), 23.7 m long, y 56.4 to 58.3, 0.6 m thick, black frame, **both ends black half circles**, dark red `#9e2430` with white
  words, lit at night. The game hangs it outside along the beams.

### 7.2 Columns

All stand **in the middle of the planted strip, right under the track**. The game has round ones beside the track, some where none is.

| Name | x, z | Looks |
| --- | --- | --- |
| KN, north of the crossing | (−40.8, 1213.8) | black coat, head 4.8 × 6 m (y 56.7–58.6), screens y 54.1–56.4, 1.4–2 m wide, 3.8 m along the track |
| K0, south of the crossing | (−27.8, 1253.2) | black coat, head 4.95 × 5.4 m (y 57–58.3), **cube of screens** y 53.5–56.4, 2.1 m wide, 4.4 m along the track |
| S4, S3 | (−20.3, 1278.9), (−15, 1295.8) | inside box 2 below the station |
| S2, S1 | (−8.8, 1315.9), (−3.7, 1332.6) | inside box 1, places by symmetry |
| K1, K2 | (3.9, 1359.6), (12, 1386) | advert coat 1.4 × 2.2 m, long side along the track |
| K3, K4 | (21.4, 1416.1), (30.5, 1444.8) | the same |

Head of K1 and K2: 4.95 m across, 1.96 m along the track, upright ends 0.8 m high, then it slopes in to the shaft; top y 58.3, foot of the
head y 56.7. Concrete `#c3c1bb`. Coats of K1 to K4: **yellow-orange, 5 to 6 m high** (June to December 2026).

### 7.3 Station

- **Roof:** a long, **low shell of dark grey metal**, no half barrel. 71 m long; 18.3 m wide at both fronts, 23.5 m at the widest places.
  Corners: south front (6.9, 1337.3) (−10.6, 1342.7); south side (6.5, 1327.4) (−15.4, 1334.2); north side (−9, 1275.9) (−31.4, 1282.8);
  north front (−13.6, 1269.3) (−31.2, 1274.7). Front corners y 64.6, side corners y 64.0, top of the bow at the fronts y 66.1–66.5,
  ridge in the middle y 68–70 [weak]. Standing seams across the track, a pale line along the west half. Above `#97999b`, edge
  `#3f434c`, below pale ribbed sheet `#d9d8d2`.
- Below the roof: white steel bows with small trusses, slanted round posts in V pairs, cream `#cfc8b8`, **their lower part orange-red**
  `#b5402f`. Both ends are open.
- **Platforms:** floor y 61.6. The ends are half round: grey mesh 0.7 m, above it **1.0 m of pale green glass** `#8fa3a0`, top y 63.3. They are
  open. The game has closed white tubs. Tiles dark blue-grey `#3b4254` with single cream ones `#cfc9b0`, yellow strip. Half-high gates with
  cream frames along the whole edge. Platform 1 = west, to Titiwangsa. Platform 2 = east, to KL Sentral.
- A grey steel bridge over the track joins the two platforms.
- **Two halls, not one.** The trough of the beams goes right through the middle. West hall (old) under platform 1, east hall (opened
  September 2014) under platform 2.
- **Deck:** 61.3 × 18.6 m, corners (5.8, 1332.4) (−12, 1337.9) (−12.2, 1273.7) (−29.8, 1279.3). Underside: a flat spine 7 m wide at
  y 56.4 with square lamps along its edges, and on both sides **15 cross ribs, one every 4.38 m**, 0.5 m wide, rising to y 57.45 at the
  outer edge. Dark brown-grey `#4a443c`.
- **Bands across both ends:** as wide as the deck, top y 58.4, lower edge a bow (57.4 at the sides, 56.4 in the middle). **Cream yellow
  `#e6cf7e`** (April to November 2026), in the middle a green plate 5.2 × 1.0 m `#5a9a32` with "Bukit Bintang". Black lamps below.
- Three round columns below the east side are painted purple, blue and red: (1.8, 1294), (4.5, 1302.2), (7.6, 1311.7) [M]. Boards "6.0 m" in a
  red ring hang at both ends.

### 7.4 The two long boxes in the strip

Plain walls round the columns below the station, with adverts. Box 1: (−4.3,1334.2) (−2.7,1333.7) (−8.1,1314.4) (−10.25,1314.8). Box 2:
(−15.6,1297.4) (−13.7,1296.7) (−19.6,1277.5) (−21.2,1277.5). y 50.5 to 55.6. In 2026: long sides cream yellow, north end bright green
`#3aa63a`. Between them 18 m of concrete with parked motorbikes.

### 7.5 The road

**Two one-way roads with a planted strip between them.** The Sungei Wang side runs north, the Lot 10 side runs south.

| Line | w | Example (x, z) |
| --- | --- | --- |
| kerb at Sungei Wang | −12.1 | (−20.6, 1321.5) |
| lane lines, Sungei Wang side (3 lanes, 10 m) | −8.25, −5.5 | (−14.7, 1327.4), (−12.2, 1326.4) |
| west kerb of the strip | −2.05 | (−9.0, 1325) |
| east kerb of the strip | +1.7 to +2.2 | (4.9, 1357.2) |
| lane line, Lot 10 side (2 lanes, 7.1 m) | +6.15 | (−0.5, 1324.8) |
| kerb of the Lot 10 pavement | +8.8 to +9.4 | (11.7, 1355.1), (2.3, 1322.8) |

The strip is about 4 m wide: kerbs painted black and white, striped yellow-green plants, rocks, at the north end fan palms and low hedges.

**The fault, checked against our map data:** the road on the Lot 10 side lies right **under the track** and counts as two-way, so it gets a
double white line and there is no room for the strip. Middle of the road at z 1264 / 1293 / 1328 / 1362 / 1400:

| | 1264 | 1293 | 1328 | 1362 | 1400 |
| --- | --- | --- | --- | --- | --- |
| Lot 10 road in the map | −26.8 | −17.7 | −6.6 | 4.1 | 16.1 |
| Lot 10 road, real | −20.1 | −11.1 | −0.3 | 10.3 | 22.0 |
| Sungei Wang road in the map | −35.3 | −27.2 | −17.3 | −6.6 | 5.4 |
| Sungei Wang road, real | −33.2 | −24.2 | −13.4 | −2.8 | 9.0 |

So the first has to go about 6 m to the east and become one-way, the second 2 to 4 m to the east.

### 7.6 More about track, platforms and halls

- **Beams over the crossing** are 2.0 m deep in the middle and 2.2 to 2.35 m at the columns; underside y 59.0 to 59.3, about 8 m over the road.
  Black loops of cable along the lower edge, dark upright streaks on the concrete.
- **In the station** the beams lie in a dark trough: floor `#44454e` with steps, light grey walls `#8c8f90` with white pilasters, a cable rail
  under the edge of the platform.
- **Spans:** K1 to K2 27.7 m, then 31.5 and about 30 m, over the crossing about 42 m. A bare column is about 0.9 × 1.7 m [weak], with grooves.
  The head of K2 is 0.3 m higher than that of K1.
- **The red board over the crossing:** east side: the southern quarter white, the rest dark red with white words, five people at the north end
  (2024 to August 2026). West side: white with a red name in 2024. At night a thin blue-white line of light below it.
- **Platforms:** hanging boards in green `#8fc13e` and `#2f8f4e`: "Platform 1 Titiwangsa", "Platform 2 KL Sentral", "Bukit Bintang MR6", "Keluar /
  EXIT" with an arrow. Red boards with running text, black screens, round fans on posts, a red signal at the north end of platform 1. Gates: cream
  frames `#d9d2b8`, blue-grey film above, yellow strip in the middle, cream boxes at the foot, dark lower half between the doors. Outer side: a rail
  with net, above it smooth grey metal; in the west level slats beside the stairs. Posts stand on shiny steel feet on a dark red base.
- **Bridge over the track:** grey floor, metal sides, a round landing with a red floor at each end. **Inside the station people change the side
  only here; outside they use the footbridges.**
- **East hall:** shiny cream tiles, gates in orange and steel, red ticket machines, cream round and square posts, ribbed white ceiling, a desk with
  a green board, cream doors. Wide light stairs go up, a second winding stair above them. Floor y 58.2 to 58.4, only 2.2 m below the top of the beams.
- **Below the deck:** a lamp every 5.5 to 6 m on the west side. The fields between the ribs are 1.0 to 1.3 m deep and have slanted sides. In the
  east, z about 1291 to 1315, a grid of beams stands on the painted columns. A white round column with a T-shaped head carries the stairs C.
- **Strip and road:** kerbs 0.18 m high, a white line 0.3 m beside them, a yellow line at w +8.2 to +8.8, red box for motorbikes `#8e2f3c`, asphalt
  `#6e6c6b`, red brick near z 1395 to 1400, a blue sign that shows the footbridge.
- **Trains:** their skirts cover the upper two thirds of the beam. White, blue and red; there are also red-white and yellow ones.
- **Night:** white lamps below ribs and spine, tubes on the platforms. The colours were not measured.

## 8. Sungei Wang and the lane north of it

The front runs from (17, 1479) in the south to (−34, 1362) in the north, 127 m, 27 m high. Heights and widths are scaled from photos with
exact dates, ± 1.5 m. The order of the parts is sure.

### 8.1 The front, from south to north

| Metres from the south corner | Part | Looks |
| --- | --- | --- |
| 0–32, (17,1479)→(6.3,1447) | **Triangles** (JUMPA), 12 to 27 m high | big triangles in a zigzag: yellow `#E6B33C`, orange `#E8803A`, white `#ECECEC`, grey-blue `#B8C2CE`. Letters "Jumpa @ Sungei Wang" in red, yellow, green and blue. Dark shops below |
| 24–33 | **Orange portal** | square thick frame `#E59A4C`, 8.5 to 12 m wide, 9 to 12 m high, dark glass inside |
| 33–66, (2.2,1438)→(−9.1,1406) | **Gold wall**, 12 to 27 m high | metal sheets with a fine pattern of holes, `#DDAE3A`, warm light from behind at night. A big screen in a black frame on it, between 13 × 9 and 17 × 12 m |
| 66–82, (−9.1,1406)→(−18.2,1388.5) | **Pale green glass tower**, 27 m | flat glass `#C5DCCD`, golden S `#C8902E`, letters "Plaza Sungei Wang" `#0E7A62` at 15 to 20 m. **At night the whole tower is a white light box** with green letters |
| at its foot | **Main entrance** | white-grey portal 16 to 18 m wide, soffit about 6 m with a brown-orange pattern, about 7 dark steps over the whole width, white wall with a golden S and letters inside |
| 82–88, near (−19,1386) | small gold wing | as the gold wall |
| 88–112, (−21,1380)→(−30,1367) | **Dark wall of a steel grid** | black frames with square windows, lit boards: Watsons (teal), Toys, Camp 5, Beast Park, a cyan screen |
| 112–127 | north end, lane | see 8.4 |

The podium (0 to 12 m) is dark grey, `#4A5058`, with glass and air conditioners.

### 8.2 What the game shows as a huge white slab

The map has two canopies: (−29.4,1367.4) (−20.7,1361.1) (−10,1386) (−18.2,1388.5) and (2.2,1438.2) (−9.1,1406) (−1,1403.2) (10.4,1435.4).
They are no slabs. In truth it is the **roof over the ground floor**, 6 to 7 m high and 5 to 10 m deep, as one sees it from the
bridge: a **strip of glass about 4 m wide** in grey-green steel along the road, and behind it a **wide dark grey ribbed metal roof**.

### 8.3 The ground in front

From the road: kerb in black and white blocks; a planted bed, 2 to 3 m wide, with shrubs, red flowers, palms and big grey rocks; a lay-by
for taxis and buses; pavement of red-brown tiles `#B07A6E`, about 4 m, with steel posts of 0.9 m at the entrance.

**The covered way** along the whole front (22–23 December 2026, walked from the south): a wide flat canopy with a grey edge of 0.6 m and a
white underside at 4.2 to 4.5 m; at the road side a strip of glass on beams; square columns, clad in big white panels, on a grey stone foot,
one about every 8 m; floor of cream tiles with a band of fine pebbles on each side. North end: 2 to 3 low steps with yellow-black edges,
blue columns, stalls with dates and juice, 7-Eleven. Boards "Gate A" and "Gate B". South of the mall: white wavy cloth roofs on bent grey
posts. In 2012 a covered walk of 132 m was opened here (The Star, 2013); it may be this one.

### 8.4 The lane and Redland

- **Redland** (before: Yayasan Selangor), at the corner of the crossing: cream concrete, 12 floors with long rows of windows, red letters
  REDLAND on the roof, a **very big black screen over the upper 8 floors round the corner**. At its foot **golden arches** `#D9AE3A`
  (columns 0.6 m wide, 5 m high, every 4 m) with green shining panels behind them, light blue boards "Redland Parade" and "Redland Parking".
- The lane between it and the station: grey stones, on the left a slanted **red-brown awning of ribbed metal** `#9A4A44`, 3 m wide, over
  the whole length; under it shops with red-white cloth awnings; at the end open concrete with black stone balls, a stall, orange cones.

**Must have:** the triangles with the orange portal, the gold wall with its screen, the green tower that turns white at night, the covered way
in place of the slab, the strip of glass with the ribbed roof, yellow coats on the columns of the monorail, the planted bed.

### 8.5 More details

- **Names on the front:** Watsons (teal), Toys, Hobbies, Beauty Salon, Camp 5, Beast Park, "Mobile & Tech" (cyan screen), Megastar Arena Kuala Lumpur
  (about 3 m wide, at the triangles), Gamers Arena and 3D Forger (dark shops below them), Mixue (left of the wide steps), Zaitoun, Kunafa Finger's,
  7-Eleven, Al-Sultan (lane and covered way).
- **Gold sheets:** holes of about 8 cm in a diamond pattern. **Orange portal:** a thin glass ledge with small lamps below. **Green tower:** 12 to 14 m
  wide, it stands a little forward; PLAZA small, Sungei Wang large, the S with an orange-red stripe. **Entrance hall** (January 2023): glass ceiling in
  a steel grid, white wall with a raised name.
- **Side to Jalan Bulan** (October 2021): gold wall with holes and large triangles cut out of it, the name with the S, a yellow beam, a dark ground
  floor with striped roller shutters and glass doors, about 5 floors.
- **Before the front:** the columns of the monorail are 18 to 20 m from the wall [R]. Across the road bus shelters with low white cloth roofs. Lamp
  posts with two arms, about 9 m high, blue direction signs. At night curtains of small lamps on the edge of the canopy, at Chinese New Year red
  lanterns.
- **Lane:** 5 to 6 m wide, 45 to 60 m long. One side: a low bench with blue-white tiles. Other side: cloth awnings at 3 m, 2.5 m deep. A steel net on
  trusses above. At the end a juice stall with a blue awning and a board "Redland Parking / Keluar".
- **Gate A and B:** pink-purple boards with white letters, glass roof at about 4 m, white columns, a yellow strip for blind people. A blue tour bus
  stops at Gate A.
- **Redland** (The Star, 16 October 2025): the 12 floors of Yayasan Selangor, empty for more than 10 years, become "Sinma Redland Mall": the first three
  floors from December 2025, all of it by early 2027. It touches Sungei Wang and the ground of the old Bukit Bintang Plaza. In November 2026 green nets
  still hung before the glass of the ground floor. The shining green panels behind the arches are about 3 × 6 m.

## 9. Fahrenheit 88

Newest day pictures: June, August and September 2026. Heights ± 1.5 m, with the known size of the screen as a ruler.

**The round corner** (139–151, 1126–1130), from below:

1. Shops behind glass, up to about 6 m, pieces of pale stone between them. A thin grey glass ledge on small steel arms at 6 to 7 m.
2. A second row of shop windows, up to about 8 m.
3. **The curved screen: 35.52 m long, 8.64 m high** (from the advertising firm), from about 8 to 16.5–17 m, thin black frame, over the whole
   bend and a piece of both sides.
4. A pale grey band `#D3D5D8` with a raised round top edge, up to about 21 m, red letters **fahrenheit** with a small 88 (`#D3202C`).

**Behind it stand two different buildings**, and the game has only one:

- a **dark corner tower**, about 54 m high, dark glass between pale ribs that go all the way up, one every 2.5 to 3 m, white blank top.
  Outline: (142.9,1129.4) (144.7,1128.6) (146.5,1128.4) (148.1,1129.1) (149.4,1130.5) (162.6,1147.2) (132.9,1170.2) (130.6,1167.3)
  (129.7,1168) (118.5,1153.7) (117.7,1152.2) (117.7,1150.2) (118.3,1148.8) (119.7,1147.5);
- **white flats with balconies**, 81 m high, further back: (207.4,1226.3) (198.4,1233.5) (196.9,1231.6) (193,1234.7) (167.8,1203.2)
  (147.5,1219) (162.6,1238.2) (150.4,1247.7) (98.3,1181.5) (107.9,1174.6) (110.6,1178) (115.7,1173.7) (138.9,1202.7) (155.3,1189.8)
  (139.6,1170.1) (153.8,1159).

**The front along Jalan Bukit Bintang**, from the corner to the south-west (76 m):

- 10 to 25 m: a dark frame with **boards, 2 rows of 4**, at 8 to 17 m: orange, white, yellow, white, maroon. On the pavement before it a low
  round pavilion, brown-gold (Coach); near the corner a black one with white wavy light lines (Sephora, December 2026).
- 10 to 45 m: **the long glass canopy** over the pavement: front edge at 8 to 10 m, at the wall 12 to 14 m, 4 to 6 m deep, thin silver steel,
  **white slats and slanted white arms**. On it a grid of grey level bars, 14 to 15 m long, with big red letters **fahrenheit** (at 11 to 15 m,
  the tallest letter about 2.5 m). At night its underside is warm yellow. Place of the letters: middle about (121, 1139) [M, one view].
- Above the canopy pale mint-green glass, up to 22 to 24 m. Main door about 5 m wide, with a high screen on each side.
- 55 to 76 m: a block with level bands, white and charcoal `#4a4d52`, each 1.2 to 1.5 m, round at its end.
- Side street (east): pale mint-green glass, 10 to 12 m, an entrance with a place for cars.

**Ground:** grey granite 0.6 × 0.3 m, at the corner darker small stones; 3 low round steps with yellow-black edges; steel posts of 0.9 m every
2 to 2.5 m; **red kerb with a yellow line**; in the south-west dark granite boxes with round shrubs, a few palms.

**Must have:** screen with crown and red name, the dark tower **and** the white flats, the canopy with its letters, the boards, the banded end.

**More details:**

- *Corner:* shops UNIQLO (white box, red letters), COACH, SWATCH. The crown is 3.5 to 5 m high and a little narrower than the screen, its tall letters
  about 1.6 m. The screen is on from 8:00 to 24:00. Our guess for its bend: 90 to 110 degrees with a radius of 18 to 22 m (35 m do not fit the corner of
  the map, which is 12 m).
- *Boards:* together 9 to 10 m wide and 8 m high: orange `#e8663a`, yellow `#f2a900`, maroon `#8a1f2e`. *Main door:* tall upright screens beside it, 1 to 3 m
  wide, 4 to 5 m high.
- *Canopy:* thin rods and glass fins, panes `#bcd6d4`, steel `#8a9094`, underside of metal with holes `#9ea3a6` and slots of light, the grid of the letters
  about 5 m high `#a9adb0`. A second, smaller glass roof near the main door. Mint glass above `#9ccfc6`.
- *Dark tower:* the corner is cut off and has bay windows, the white blank top is about 1.5 floors, white blank strips at both ends, windows `#5b4a3a`.
  *Flats:* about 25 floors [not sure], the top has two steps.
- *South-west end:* a flat grey canopy at 4.5 m `#7c8084`, a maroon awning (restaurant Al-Amar), tables. Behind it the round ANSA hotel with level
  white-grey bands.
- *Side street:* a low entrance, set back; upright boards of 4 m in black frames; a stand of the parking service; cobbles in a grey-white pattern.
- *Ground:* pavement 6 to 7 m. Granite boxes 0.9 × 0.9 × 4 to 5 m `#3d3f42` with shrubs of 1.2 m. In the south-west 3 broad dark steps down to a lawn. Palms
  of 6 to 8 m. Red kerb 0.8 m `#a33a36`, yellow line 15 cm `#e8b923`. Lamp posts of 8 m with a bent arm.

## 10. Starhill

Round corner (180,1136) … (173,1124) … (189,1106), front to (283.6, 1110). State since the rebuilding of 2019 to 2022; pictures to December 2026.

- Ground floor: high clear glass, warm light, round lanterns, round columns every 5 m, two white square door frames.
- **Two round white plates**, like brims of a hat, `#d6d4cf`: the lower one at 5 to 6 m, 0.6 m thick, about 4 m out over the pavement;
  the upper one at 9 to 10 m, narrower. Between them a terrace with a glass rail and shops.
- White letters **STARHILL**, 1.2 to 1.8 m high, wide apart, stand on the upper plate. At night blue-white.
- Above it, from about 11 to 27 m: **the crystal**: tall narrow triangles over the whole height, **dark blue-black glass `#3A4048` and pale
  pleated panels `#B9BCC0`**, a broken top edge with points; at the right end an open steel frame with the sky behind it. The game has rows of
  small facets and a brown-gold band.
- To the north-east: more pale triangles, a low wall with a square screen (about 6 × 6 m), a green hedge wall, shops in gold.
- Ground: small stones of 0.3 m, white, grey and black like a chessboard, darker towards the road.
- Behind it the JW Marriott: a teal-green glass tower with white upright lines, name on top.
- Sizes: columns 0.5 m thick, glass rail 1.1 m. Between 7 and 9 large triangles can be counted. The square screen has a white frame.
- Night: the triangles are lit from below in pink, violet and blue, the plates in warm white.
- JW Marriott: about 35 floors, about 130 m [not measured]. Beside it a gold-bronze glass tower with a round top.

## 11. Pavilion

Newest pictures: June to December 2026. Heights of the shop fronts are measured, the rest is estimated from people and doors, ± 1.5 m.

**From west to east along Jalan Bukit Bintang:**

1. **Canopy "PAVILION SUITES"**: flat, pale grey edge about 2 m high with the letters, about 9 m over the ground, 12 m out. **Below it about
   12 × 4 golden lamp fields** with dark lines. Dark marble walls behind. Beside it a second flat dark canopy "ELITE ENTRANCE" with silver slats.
2. **Coach corner:** black frames with 2 rows of 4 **golden glass brick fields**, each about 5 × 4 m (`#C98A3E` in the light, frames
   `#1B1B1B`). Above it a **very large screen round the corner**: 60.96 × 20.42 m (from the advertising firm), about 33 m on the left wall and
   28 m on the right.
3. A passage with a slanted roof of glass and steel and the name CONNECTION on its edge.
4. **Left block** (14 to 20 m wide): foot of pale stone, 11 m high, with **thin bright lines that cross** (`#E8E9EA`, lines `#B9BDC3`), name
   DIOR. Above it grey panels with **upright steel fins every 1.2 to 1.3 m** (`#8D9299`), and a dark band of windows.
5. **The gate** between the blocks. It is **not open**: a high wall of glass, set back about 20 m, with floors and lamps behind it. Over it
   a roof of glass and steel with slats at 18 to 21 m, and on its front edge the letters **PAVILION**, 1.5 to 2 m high. Width: 17 m on the map,
   12 m in photos. Use the map.
6. **Right block** (18 to 22 m): white foot, 11 m high, with a pattern of **rings that overlap** (`#E3E1DA`, at night gold `#D9A441`), name
   LOUIS VUITTON (since 24 July 2024; before: Armani). Above it the same fins. A low glass box at its right foot.
7. **Canopy "BUKIT BINTANG ENTRANCE"**: cream and gold, 18 m wide, about 7 m high, x 205 to 245.
8. **Long wall of grey-beige stone** `#A9A398`, x 245 to 380, without windows. Shop fronts below it are **10.5 to 10.8 m** high [M]: Cartier
   (gold, pleated), Balenciaga, Richard Mille, Burberry, Tiffany (mint), Celine, Gucci (cream), Prada (black), Bvlgari, Chopard, Loewe. High up a white
   board of about 20 × 13 m (its bottom at 18 m), a black sign ROLEX (bottom at 18.5 m, x 250–275), dark vents near the top at about 35 m.

- West end (x 60 to 120): black stone terraces with grass, palms. Low flat canopies on the map near (111, 1038) and (125, 1016). Towers behind:
  (117, 1071) 230 m, (259, 961) 150 m, (200, 921) 154 m.
- **Fountain** at (165, 1066): 3 bowls, dark red-brown outside, amber inside, **3.6 m high, the lowest 6 m wide** (from the owner's page), a round
  pool of about 10 m with a black edge of 0.5 m, a ring of steel posts with red ropes, thin arcs of water about 6 m high.
- **Ground:** dark grey stone `#55575B` with pale strips, one level, steel posts along the kerb every 2 to 3 m. In the east trees every 10 m, black
  boxes with screens, 2 to 5 steps up to the shops, hedges.
- **At night:** every fin is a thin line of white light, the crossing lines shine white, the rings shine gold. All through 2026 curtains of
  small white lights and lit pillars (about 8 m, every 40 m) stood along the road.

**Must have:** the two blocks with fins and the glazed gate between them, the left foot with lines, the right foot with rings, the name on the
roof of the gate, Coach's golden fields with the big screen, the two flat canopies, the stone wall. The game has silver walls and an open gate.

**More details, from west to east:**

- *West end:* terraces 1 to 2 m high; at Jalan Raja Chulan a curved wall of beige stone with a band of windows, and a closed footbridge at 8 to 9 m.
- *Elite Entrance:* two grey polished stone columns, underside at 8 to 9 m. West of it hedges in square black boxes, 1 m high, 0.8 m wide.
- *Coach corner:* about 25 m wide, 15 m high below the screen. *Left block:* a pair of grey doors, about 5 m high.
- *Gate:* panes 1.5 × 2 m `#5C6B72`; the word PAVILION about 11 m wide on a dark edge `#2A2D31`; a second, small name on the glass at about 12 m; a dark beam
  "MAIN ENTRANCE"; behind it a passage, 4 floors high, with a glass ceiling.
- *Right block:* white metal with holes; black letters 0.7 m high, 12 m long; a strip of clear glass under the top; the low glass box is 4 m high, 6 m wide.
- *Bukit Bintang Entrance:* columns in gold-brown metal.
- *Shops,* 10 to 13 m each: Cartier (pleated gold `#B8924A`), Balenciaga (grey), Richard Mille (black marble, gold), Burberry (beige), Tiffany (mint
  `#7FD0C0`), Celine, Gucci (cream, gold edge), Prada (black, ribbed), Bvlgari (stone and bronze, arched windows), Chopard (white, black awning), Loewe
  (white), a white box 13 m wide and 16 m high. In the east they stand 1 to 1.5 m above the pavement, behind 2 to 5 steps and cut hedges of 1 m. Vents
  in the wall: `#4F5358`, 3 × 1.5 m, in rows.
- *Fountain:* outside dark red-brown `#5A2A1E` or black with orange-red flowers, inside amber `#D9892B`; posts of 1 m every 1.5 m; more than 20 thin jets from
  a ring.
- *Place before the gate:* about 70 × 25 m (x 150 to 230, z 1060 to 1085), slabs 0.6 × 0.3 m, pale strips 0.5 m `#9A9C9F`, a yellow strip for blind people, a
  black round stone of 1.5 m near (195, 1078).
- *East pavement:* 10 m wide, black benches of 3 m, boxes with screens 1.2 × 2.2 m, lamps of 10 m with 2 to 4 heads, black-white kerb, a red strip on the
  road.
- *Lights over the road* (January, July and December 2026, not in June 2024): curtains 3 to 4 m long, pillars with a curled arch, white balls of 1 m at
  about 7 m.

## 12. The crossing

- **McDonald's corner** (north-west). December 2026: **one giant curved screen** round the whole corner, about 3 times as wide as high, from
  9 to 22 m, thin black frame. In August 2026 the frame was empty. Below it two floors of gold-yellow glass panels, a big M (we write
  the name), GIORDANO in white on black at the right end. The game has two bent screens above each other and flat ones beside them.
- Behind it a stepped red-brown tower, once HSBC (`redTower`).
- **WOLO** (north-east): foot of red-brown brick with pale stone bands and round arches, all behind large glass; a sharp black ledge at about
  13 m; above it a shining black glass tower; at the corner a strip of 3 screens on top of each other, each about 7 × 9 m.
- **Redland** (south-west): see [8.4](#84-the-lane-and-redland). **Lot 10** (south-east): see [5](#5-lot-10-and-the-ground-before-it).
- **Paint:** bars deep yellow `#E3B33A`, 0.6 m wide with gaps of about 0.6 m, at all four sides, and **two crossings go diagonally**, McDonald's to
  Lot 10 and WOLO to Redland. Red box for motorbikes with "ZON MOTOSIKAL". Islands with black and white kerbs. White round tubs with bushes. All of it was measured later: [12.1](#121-the-crossing-measured-on-29-december-2026).
- Traffic lights with numbers that count down. Ours have no numbers.
- **Older or small:** McDonald's in May 2024 had five wide steps, a low black stone box with a hedge, a red kerb with a yellow line. In August 2026 there was
  a building site with blue nets behind it. WOLO has a black frame, two floors high, with its name. At one corner the steps were painted red and yellow
  (August 2026, from above).

### 12.1 The crossing, measured on 29 December 2026

The owner stood on it and wrote: "look at real crossing road". Until then the stripes came from the footpaths of the map and the kerbs from its streets. Beside the photos this was wrong:

| What | Real [M] | Ours before |
| --- | --- | --- |
| The strip north of the crossing | 2 to 2.6 m wide, ends 13 m before the middle | 4 to 5 m wide, a grey tongue 10 m further into the middle, over two crossings |
| The strip south of it | a round end 4 m wide, where people wait | a slanted, bare end |
| Kerbs at McDonald's and at WOLO | | 3 to 4.5 m beside their place |
| The islands in front of Plaza Redland and WOLO | triangles with a kerb all around, behind them a lane that turns off | what the streets of the map left over |
| The bars | on the four sides they lie along the street, on the diagonals square to the way of who crosses | all square to the way, up to 5 m beside their place |
| How long they are | diagonals 2.2 to 2.5 m, north 3 m, the others 3.7 to 4.2 m | all 4.2 m |

**The photos** are free for everybody (CC0): [X1](https://commons.wikimedia.org/wiki/File:Bukit_Bintang_crossing_20260825.JPG), 25 August 2026, from the roof of Lot 10, sharp and with the whole crossing on it; [X2](https://commons.wikimedia.org/wiki/File:View_from_Lot_10_-_Forest_in_the_City_to_Bukti_Bintang_junction_1.jpg) and [X3](https://commons.wikimedia.org/wiki/File:Bukit_Bintang_junction_in_2024_2.jpg), both of 4 October 2024, from the roof of
Lot 10 and from the monorail station. They stay at Wikimedia Commons, nothing of them is in the repository. X1 counts where they differ. X2 and X3 show what is hidden there behind posts, people and the monorail.

**How it was measured.** Where the camera of X1 stood and where it looked was worked out from the black boxes on both columns of the monorail ([7.2](#72-columns)) and three corners of McDonald's, those of X2 and X3 from
about 20 points of the crossing that were found in X1. Then every dot of a photo was put where it lies on the ground of our city, and so each photo became a plan. The bars were found by their colour, and a straight line laid
through each side. Against each other all parts are right to about 0.1 m, far from the middle to 0.5 m. The whole can be as far off as the columns are.

- **Bars:** 0.6 m wide, one every 1.13 to 1.29 m. How many and how long: north 16 of 2.9 to 3 m (with a small bend), McDonald's to Lot 10 16 of 2.2 to 2.4 m, WOLO to Plaza Redland 25 of 2.5 m, south 8 and 5 of 4.1 m, west 10
  and east 10 of 4 to 4.1 m, over the two lanes 4 of 3.7 m and 3 of 3.8 m. The outer bars have a red end, 0.85 m long and round, like French fries in ketchup: not where the diagonal ends at Lot 10, and not over the lanes.
- **The grey field:** 3.6 × 2.3 m, in the diagonal from McDonald's to Lot 10, with a white figure that walks. North of it three lids in squares of concrete, 1.4 m wide.
- **Lights and lamps:** ten posts of traffic lights, two with a curved arm of 5 to 6 m. Four black lamp posts, 11 m high, each with four arms.
- **Seen and left out:** three small lights, 3.2 m high, at the lanes that turn off: (−31.6, 1206), (−25.9, 1199.9), (−48.9, 1263.1). Two low posts at (−26.6, 1200.4) and (−26.05, 1200.5). Yellow signs in the
  shape of a diamond at (−41.1, 1256.7) and (−20.6, 1239.4). Orange and white barriers. Wires on the lamp posts. McDonald's terrace: steps, plants, a grey wall, three more bars in yellow and red. A place to park behind the hedge
  of WOLO. Yellow stars and round marks in front of Plaza Redland. A red field on the pavement of Lot 10.
- **When the real one is painted anew:** change the numbers in `shared/crossing.js`. `tests/crossings.test.js` says whether the kerbs, the bars and the ways still fit together.

## 13. Pintu D

> **Out of date since 26 December 2026.** Two photos of the owner show that people do *not* walk in at the end towards Pavilion: the opening is in the
> long side and faces Lot 10, and at that end is the lift. What is built now stands in [places/bukitbintang.md](../places/bukitbintang.md), row "Pintu D".
> The owner looked at it on the same day: "Pintu D is right", "but the distance between pintu d and lot 10 wrong", there has to be plenty of place.

### The passage to Lot 10, measured on 26 December 2026

From two photos of 2017 with two different cameras, each by its straight lines; the joints of the paving, 0.6 m apart, give the scale. Both say the same within
0.2 m, and the people in the first one come out 1.62 to 1.70 m tall. Metres from the dark long wall of Pintu D (z -2.28 in the frame of `pintud.js`):

| What | Real [M] | In the game until `bf80710` | Now |
| --- | --- | --- | --- |
| Front of the high floor, on whose edge people sit | 2.4 to 2.6 | 1.5 | 1.5 |
| Wall of Lot 10, in 2017 straight along the whole opening | **7.3** | **3.9** | **7.3** |
| Free way between them | 4.8 | 2.4 | 5.8 |

**Built on the same day**, after a simple plan that the owner approved ("Plan 6 OK, build it"): the wall and the round corner are `TURN` in `lot10.js`; `corners` in `shared/stations.js` puts the
house of the map on the same line; `passage.js` lays the floor; `floors` keeps the footpath of the map out of it, which showed through the slabs from high up. `tests/lot10.test.js` checks it.
The plan leaves Pintu D as it is, also its high floor. The owner looked at it in the game on the same day: **"Distance is right"**.

- The second photo of the owner agrees: its camera stood 6.4 m from Pintu D. In the game that place was inside Lot 10.
- So 3.4 m were missing. It was the wall of Lot 10 that stood wrong, not Pintu D [G]: our wall was the outline of the map, and on the west side that outline is 3 to 6 m
  too far out as well (see the first row of "Lot 10" in places/bukitbintang.md).
- The high floor has its four steps at **both** ends, also towards the monorail.
- Ground: dark stone, 0.7 to 0.8 m wide along the house, up to 0.7 m before the high floor, and everywhere between the steps and the ramp; then pinkish granite in slabs of
  0.6 m up to the shops.
- Who came out of the opening in 2017 looked straight at a shop door of Lot 10 (ZARA): dark grey metal, tall windows, flat dark canopies. **That is gone.** Today the wall
  opens there to a bay with the door of the mall ([5.5](#55-north-front-to-jalan-bukit-bintang-measured-on-28-december-2026)). The 7.3 m hold for the straight wall on
  both sides of it. Built on 28 December 2026: `lot10door.js`, and `through` in `shared/stations.js` cuts the bay out of the house of the map.
- Between the wall with the adverts and the road stands a hedge.

The owner said that it was wrong. It was built new on 24 December and is in `main`: a long glass box beside Lot 10 at (3.57, 1219.42), turned by
2.49. People walk in from the pavement at the end towards Pavilion, below a white roof (`porch`), and see the escalator and the stairs. The
"floor" was the street, painted over the opening. In H7 of the overall handover it still stands as wrong. **So compare it once more.**

The real one (photos of 2021, August 2025, April 2026):

- A house of glass and steel with a flat dark roof edge and a slanted glass edge above it. The long side is **dark glass, covered with
  adverts**. It looks higher than ours: 6 to 7 m [G], in the game 4.3 m.
- Letter **D** on a tall dark grey post. A stone bed with bushes, a white fence of hoops, a low dark wall.
- Inside: stairs left, escalator right, white wall panels, dark ceiling with strips of light, a dark hanging board "Pintu D | Monorail Bukit
  Bintang". Another board names Jalan Bukit Bintang, Pavilion, JW Marriott, Fahrenheit 88 and Lot 10.
- Way out: turn right, Lot 10 is on the left, half a minute to the monorail.
- Look here: Street View 3.147138,101.711816 with heading 165, 205 and 230 · 3.146885,101.711474 · 3.146984,101.7116 · 3.1469,101.71135; the
  photos 54757660462 and 54758741388 on Flickr; the pages of KL Walk Guide of 2026/04 and 2025/08; video d-D8xe8sRhU at 16:00.

Not there yet: lifts at the entrances. Pintu B is not open in reality.

## 14. Runs and festivals

People stand in the middle of the road then, so these films show whole fronts. What is built for a day must not go into the game.

| When | What | Best film |
| --- | --- | --- |
| September 2026 | Sarong Music Run, by day | **gDNtwhiWRq4**: 25:48 passage to the fountain, 26:20 Starhill, 26:30 Fahrenheit 88's corner, 27:36–31:42 canopy of Pavilion Suites, 28:00 Coach, Dior, gate, rings, 32:00 the canopy from the west |
| 30 August 2026 | Malaysia Marathon, start before Pavilion (next one: 15 August 2027) | DnoF68E1V7M (0:00, 13:20 crossing by day), BCumVNG-o60, l-3_1ddJFtU, 1o92GFKMkdA (start at night), Zr8rUiVN6-k (the route) |
| October 2026 | KL Standard Chartered Marathon | _WzMPUT9xLU, AaKRUZFNkzQ, pmb4q_jcDrM: mostly faces |
| 1 February 2026 | Run for Visit Malaysia 2026, start at Pavilion | MBQR316Obs8, at dawn |
| 29 April to 2 May 2026 | Rain Rave, road closed | AS0q5URkyO0 (9:05 Fahrenheit 88 from the road, 49:00 Pavilion's screen, 98:00 empty road, 110:30 crossing), Xnf27PhRZQY (24:12 and 40:20 Fahrenheit's canopy at night) |
| 24 to 28 September 2026 | Autumn festival before Sungei Wang, road closed | WdBeMw-FfZw (1:43 from a drone, 4:06 by day) |
| 31 December 2025 | New Year | F0sT4pLNMYg, JHUdE1a_584 |
| January and February 2026 | Chinese New Year, by day | LVSvJVJRrBw (2:55 Fahrenheit 88, 23:20 beam, 29:10 Redland) |
| December 2026 | Christmas | HZYGb2eraKk, -RebUCwR9Dc, 0RL1fUkUhrk, cJFbJncGyp8 |

- **Always there, seen in several films:** the yellow bars and the diagonal one, the red kerb with its yellow line on Jalan Bukit Bintang, the
  long red board under the beams, the curved screen of Fahrenheit 88, the golden canopies of Pavilion, about five big screens round the crossing.
- **Only for a few days, leave out:** stages of steel, crowd barriers, white tents, portable toilets, water cannons, giant bears, ribbon trees and
  gift boxes before Fahrenheit 88, red lanterns, golden garlands, stars and balls over the road.
- Sunday mornings without cars: whether they pass this crossing is not known.

## 15. Sources

Videos: `https://www.youtube.com/watch?v=` + the letters. All dates are dates of the picture, as far as known.

### What changed over the years

So that nobody builds from an old photo what is gone:

| Place | What stood when |
| --- | --- |
| Lot 10, terrace | about 2004 a blue band, no white metal · 2017 and 2018 white corner with H&M, food houses with yellow frames, Starbucks below the bands · June 2024 green corrugated house, Jipinhe, PAYGOPLUS · 31 May 2026 bamboo wall and brick house |
| Lot 10, north front | 2017 a straight wall, a shop door of ZARA across from Pintu D · 30 October 2021 the green canopy, the round glass tower and the black board are there · December 2026 the bay with the door of the mall, green nets over the tower |
| Lot 10, corner | until June 2026 white folded metal · 9 October 2026 empty behind green boards · 22–23 December 2026 cloth and cream panels |
| Sungei Wang | covered walk 2012 · gold front and triangles 2018 to 2019 (opened September 2019) · November 2024 a printed board where the screen is since July 2026 |
| Bridge | February 2020 green glass roof and orange rails · since 2021 grey steel |
| Fahrenheit 88 | 2016 flat boards, no curved screen · screen there in June 2024 |
| Starhill | until 2019 the folded skin came down to the ground, sign STARHILL GALLERY · 2019 to 2022 its lower part was taken away |
| Pavilion | Dior since the end of 2020 · Armani until 2024, Louis Vuitton since 24 July 2024 |
| Station | only the west hall until September 2014 |
| Station, bands at the ends | white and red 2017–18 · green 2020 to June 2024 · white August 2025 · cream yellow since 27 April 2026 |
| Station, boxes in the strip | green 2021 to May 2024 · pink and green June 2024 · white August 2025 · yellow 2026 |
| Columns, coats | bare 2018 · black and white 2019–20 · purple June 2024 · yellow-orange June to December 2026 |
| Roof of the stairs A | green 2021 · silver April 2024 · cream April 2026 |
| McDonald's | 2018 one blue screen in three parts · May 2024 two screens above each other · August 2026 empty frame · December 2026 one giant curved screen |

Both streets were closed for the run of 1 February 2026 (paultan.org, 30 January 2026). The Twincity Marathon is not in the centre. Not searched: cycle
races, Le Tour de Langkawi, the parades of 31 August.

### Videos to start with

| Video | Date | What to look at |
| --- | --- | --- |
| **FbHauh5I8aA** | 22–23 December 2026, **the newest** | 16:00–19:24 along Sungei Wang, 18:48 its door, 19:36–20:24 lane and Redland, 21:06 McDonald's screen, 21:14 and 21:48 Lot 10's corner, 22:33–22:46 door of Lot 10 and the bay before it, 24:00 Fahrenheit 88 |
| **tp7C1zGHAPE** | 7 June 2026, **best walk by day** | 0:00–0:56 fountain, Starhill, Fahrenheit 88, 1:10–1:25 Pavilion, 1:40–2:30 Fahrenheit's front, 3:20–7:05 crossing and Lot 10, 6:55 red board from below, 7:37 entrance A, 8:40–9:56 lane and Gate A/B, 10:00–10:05 Lot 10's south side |
| **cPDGcFQH-Zw** | 31 May 2026, ride | 10:23–10:55 both platforms, 29:08–29:15 food houses from the train, 29:44 over the crossing |
| **FG-e_MfhKSM** | 6 December 2026, **the whole way on the bridges** | 0:00 door of Sungei Wang, 0:20 ramp, 0:42 bridge, 0:55 steps, 1:00 walkway with stairs, 1:39 way into Lot 10, 1:51 east stairs, 2:41 entrance C |
| **d6GFPoF8gLM** | August 2026, station outside and inside | 0:01 platform, 0:36 bridge over the track, **0:47 track from above**, 1:30 east hall, 1:58 walkways, 3:34 west hall and entrance A |
| **QcU9qGSqA6I** | 15 August 2026, day to night | 4:00–5:04 Starhill and Fahrenheit 88, 7:12–8:00 stones before Starhill, 7:26 Pavilion's east side, 12:26 Pintu D, 12:42 square of Lot 10, 13:46–14:29 crossing with red board, 14:50 WOLO |
| **d-D8xe8sRhU** | 20 December 2026 | 8:45, 10:12 Fahrenheit's canopy straight on, 13:06, 15:40–16:00 Pintu D, the painted wall of Lot 10 and the bay before its door, 17:27 Starhill, 27:36 |
| 0YTEeoRWCdc | 3 December 2026 | the crossing from above, speeded up |
| gRlbBJZUwHI | 15 December 2026 | the box of screens before Lot 10, from four sides |
| C1EMLprSt4c | 27 July 2026 | 0:03, 40:47, 47:03, 50:11, 59:35 |
| 1r7-XgbnjzQ | 5 February 2026 | 12:45–17:00 square of Lot 10, Molten, stairs C |
| CzgBOkUbkHw | August 2026 | 0:00 south end of the station, 0:11 escalator, 0:46 east hall, 1:20 platform 2 |
| QVm9CdQO320 | about 2022, from the cab | 2:16–2:58 track from above |
| 04kOBPm5E3A | 7 December 2026, night | 0:12 the screen of Redland |

### More videos that we opened

- **Walks:** BvEe81rcg7U (10 December 2026), T62qGwdnMkg, qtoEDbl0FbI, g4Si6IPcbOc, CGSMzlnDfFM, FNMRIrSqvXs, sjqj1cZ8Nmg, d6Nx3WnVWb0,
  _3dOUGGSlZI, HjHxT3t7ed4, GMYp6kWwIW4.
- **Drives:** H-cLt3R0TLE (2 July 2026: 2:40–4:25 lights over the road), al_USm1-maE (26 November 2026), u7TvipSPvgU, ppiEl_PmKEk,
  yyQqQkcH_qY, 2kYqLfUsYL0, cy_WdgGQXCw. Not useful: IKYdki5JInI, Vi4eWrSbuKY, wRVeznyLBAQ, NJcXlXMPVd8 (the wrong stretch).
- **Lot 10:** cYFHhB3x_YM (9 October 2026, night: the hoarding), pIyPjtPMOgc (16 July 2026, inside), PMuiFPgVpLo (13 September 2026, inside),
  i_ipUOJZy5Y (22 December 2026, inside), 8j6iC7iEI8g (inside), sFxugFccodU, u3JOeCzOXEM, ZvvaD3MKoTU.
- **Sungei Wang:** WdBeMw-FfZw (September 2026), MqCMPAOg1E0 (7 June 2026, 0:00 the wide steps), zhmUDepkzNc (2025, 1:24 the wall with the
  name), FpoxrvJaAdg (January 2026), tQjg0Knal-c, 5iTREgpY7fo, VV-uFgRyljY, ZDLVwyWlRfM, F41_Tnfj240, OoES-eLE7NM (6 April 2026), 2VsZQarwkYU,
  La7OV0ddghI, nyUsw9I5Rwc, yjxADpaQCWk, RGo9Og481ms, qb1ZXD1KzCk, P-jgJakgxds, ADsLI-35aEA, PfbNf-OXGtk, vCC6Vq9VMjg.
- **Station and bridges:** FqX0vpBOwGg (30 November 2026: lift, ramp, door of Sungei Wang), CWDzLVdmsEM (3 December 2026: the hall behind that
  door, 0:32), SQXtCCmAwBY (11 December 2026: east stairs, 0:10–0:20), rE_0f_KmPZc (3:50–4:35 entrance A), l8JtXB6ajt8 (night, 1:12 covered way,
  1:44 below the bridges, 3:44 entrance A), AZ5Gnm9J_lw and 4ousnJBaMJ0 (4 April 2023), 9tdsoLTZCkE (7:18–7:58), 1Q-pldfoVyM (10:12–11:28),
  r_LwZNth8Hk (19:20–21:30), AiprnCOriSg (cab, 12:39–13:02), xZd4L01myjM (22 April 2024).
- **Fahrenheit 88:** LjTRMM03X34 (8 June 2026, side street), j4bTVUtTb3g (November 2026, night, 1:15–1:45), 0RL1fUkUhrk (18 December 2026, 3:45),
  KVvhrYFPaes (inside), sQpz0X499XM, 6AcEHMIopAE, xRwYJ5ezSJw, cTYztRbBoZI, cJFbJncGyp8.
- **Pavilion:** EcKLA8JW0ew (August or September 2026, 0:00–0:15 fountain close), -RebUCwR9Dc (December 2026), _SQkbXwpeC4 (December 2026), oJDrToXrSbo
  (2 June 2026, 0:00 west side), XgJIGb9sNWU, N23Mv-rqDBs, 0JDrY-PjmQk, 7lQpDpai_uI, tknfJhXHnBQ, hAjPjwrUCcw.
- **Runs:** see [14](#14-runs-and-festivals), also w1M3bWiixeo and IHZV5eJCEhQ (news), Svu1ffrS6cU, WYeRjODCb6o.
- **Festivals:** see [14](#14-runs-and-festivals), also TbRTi0JtbPU, 91eG9EyGUK4, k3424ketcPY (all Rain Rave).

**Found but not opened:** hR2D3L1wmCM, Zk2Tf-Jz3rw, X4AAO0-23Wc, c1efY-pnsGE (runs); wpWoWHLsEvo, kf14DXxApis, YEoTLf93Gz4 (Sundays without
cars); MjHJlzmw_yw, hETN3BA-eXc, We2TMyYtIps (festivals); lX5IfXwLa1Y, BnJtrIqQ0VE (from drones); y0w5DjC46rQ (night); k9zgXfpZkgM, brDLkFy19F4,
S_VuHnQwZYY, zfVVRvOMWS4, jLK5URfVLKg, ISdloqlJTYU, oTh6TAjtSps, w-Voh5eiZrQ, 9NzGuFfWx-E, ETcyFfYR7Y8, IEbGFuu9r28, GiHXNMFHi7A, n-gH1ZX44lc,
EPiNeSVSZHc, 34mOZxo90dw, 0RAHxtxxd_I, BToZy6hSk24, TEWAt29vg1k, nlfRkoLZyJA, -9pgOYUj25k, JtzytI-gCWA, byAzJDPmqHM, dyx8VKxRVO8, oODaxIQgPY4,
TOhq67Wc98g, OqB8L_5nf-Y.

### Street View

Address with a picture id: `https://www.google.com/maps/@?api=1&map_action=pano&pano=ID&heading=H&pitch=P&fov=100`.

| Place | Date | Id | Good for (heading, pitch) |
| --- | --- | --- | --- |
| 3.1464866, 101.71146 | June 2024 | zvVsCDm4B9h5stO2nl8V1A | Lot 10's west wall and letters (60, 25), square (75, 5), east stairs (140) |
| 3.1467563, 101.7113706, corner of Lot 10 | June 2024 | Avvg1lAg5gB7hMaM9jfV6Q | the corner (110, 15) |
| 3.1469367, 101.7112778, crossing | June 2024 | bcWpUXZWctPt8KpNUL7R2g | the corner from the crossing (120, 15) |
| 3.1462243, 101.7115351 | June 2024 | recW2NLtquQOlgoAVbWvzQ | escalator, Molten (75, 5) |
| 3.1459699, 101.7116075 | June 2024 | L_hbQNXfrNfmuhX399U_xA | link to Lot 10 (70, 20), walkway A from below (115), (133), bridge (172) |
| 3.1458864, 101.7116301, before Lot 10 | June 2024 | WrIghN6-yx5oIQYN_vMc-A | screens, PAYGOPLUS (80, 20) |
| 3.1457222, 101.7116551 | June 2024 | FlJwzvTs57s3uzyI-pqoYA | steps of Lot 10 (65, 20), platform B (72) |
| 3.1456373, 101.7116791 | June 2024 | z2-7oQBMtcFn8IzRq2m6MA | bands from below (57, 22), roof (82, 36), pavement (120, 5), stairs C (46), K1 |
| 3.1455512, 101.7116077 | May 2024 | Yv1zm_56a7Qcjo2snOLdtA | bands and glass tower (70, 24), end at Sungei Wang (300) |
| 3.145483, 101.7117285 | June 2024 | -YcHfD3CS14KjuHBrF_Zrg | pavement with canopies (35, 15), (90, 2), bridge and roofs (2) |
| 3.1452808, 101.7117956 | June 2024 | jG420XAlF4sTwOYW3S5Cyg | glass tower (28, 22), (35, 5), stairs C from the side (354) |
| 3.1457296, 101.7115521 | May 2024 | CSluYtuqerdBzFYukw3PHg | walkway A (60), bridge (130), ramp E (235), (290) |
| 3.145815, 101.7115251 | May 2024 | ePrpjP8HSNMYgxKvz63N2A | walkway A broadside (62), stairs and wall painting at Sungei Wang (214), E (262) |
| 3.1459121, 101.7114959 | May 2024 | HUYG2z_7SeF9YBIv76jGQw | the whole ramp E (235), lift (315) |
| 3.1463808, 101.7112112 | August 2025 | u0BCg78mcw_1uhabsEPYTA | entrance A (150), white bands and boxes |
| 3.1448738, 101.7118218 | May 2024 | tjP4DmwuHlATTRaD3uB66g | Sungei Wang (290) |
| on the bridges: 3.1457854,101.711702 · 3.1458816,101.7116769 (stairs in A) · 3.1459881,101.7116543 · 3.1460796,101.7116422 · 3.1461728,101.7116042 | August 2025 | | the walkways from inside |
| inside, Lot 10 side | August 2025 | kgjYWE_KyskTjEEyQ6Jl9w, 3edDAVx9IptPif2ZDR1c5A | on foot on the walkway |
| back of Lot 10 | November 2018 | OfhLxvmN9e0XS06Haeay6w, -ZPMYKi1Oq14TQucXdPfMg, OutHWCEUQS0gS0vmFFvYbQ | glass tower from the east, spiral ramp |
| 3.1467551, 101.7112689 | April 2024 | | in the middle of the crossing |
| 3.1466068, 101.7110839 | April 2024 | | beam from the side |
| 3.1468982, 101.7111722 | May 2024 | | crossing from the north |
| 3.146226, 101.7113717 | May 2024 | | box 2, ribs below the station |
| 3.1448678,101.7119309 (June 2024) · 3.1451097,101.7118261 (November 2018) | | | columns K4 and K3 |
| 3.1476485, 101.7124607 | June 2024 | | Fahrenheit 88: canopy (145, 20), (125, 10), along the front (88, 22) |
| 3.14809, 101.71375 | June 2024 | | Pavilion's stone wall (340, 15), shops (20) |
| 3.14817, 101.71458 | June 2024 | | Pavilion's east part (0, 12) |
| 3.14795, 101.7124 | August 2025 | | Pavilion's west end |

**Good views of the station** (heading, pitch): 3.1464866,101.71146 (175, 30) its north end from below · 3.1462243,101.7115351 (253, 5) box 2 ·
3.1459699,101.7116075 (343, 25) ribs and box · 3.146226,101.7113717 (163, 20) box 2 and ribs · 3.1463808,101.7112112 (150, 25) ·
3.1468982,101.7111722 (165, 15) and 3.1467551,101.7112689 (160, 20) north end, K0 with its cube, strip. With a narrow angle (fov 40 to 50): 3.145483,101.7117285
(322, 20) and 3.1456373,101.7116791 (235, 45) the head of K1, 3.1452808,101.7117956 (313, 20) the head of K2. In the middle of the crossing in May 2024 (Google
calls it "75 Jln Sultan Ismail", about (−42, 1236)): 270 McDonald's, 180 Redland, 90 the side of Lot 10.

**True places of the cameras.** Google's places are up to 6 m wrong. These were calculated from points that several cameras see, ± 0.5 m, below the station
± 1 to 2 m. Use them when you measure in one of these pictures:

| Camera | x | z | y of the eye |
| --- | --- | --- | --- |
| Yv1zm… | 1.1 | 1365.2 | 52.0 |
| z2-7o… | 9.4 | 1355.8 | 52.1 |
| jG420… | 22.0 | 1395.2 | 51.2 |
| -YcHf… | 14.8 | 1372.9 | 51.7 |
| FlJwz… | 6.3 | 1346.7 | 52.1 |
| ePrpj… | −7.6 | 1336.1 | 52.6 |
| WrIgh… | −0.1 | 1332.6 | 52.4 |
| HUYG2… | −10.8 | 1325.5 | 52.6 |
| L_hbQ… | −3.4 | 1322.1 | 52.4 |
| recW2… | −11.4 | 1293.0 | 52.8 |
| zvVsC… | −19.9 | 1264.8 | 53.1 |
| 3.146226,101.7113717 | −25.3 | 1288.4 | 52.9 |
| u0BCg… | −42.4 | 1272.2 | 53.2 |
| 3.1468982,101.7111722 | −46.9 | 1215.4 | 54.2 |
| 3.1467551,101.7112689 | −35.9 | 1231.6 | 53.8 |
| 3.1466068,101.7110839 | −56.3 | 1247.8 | 54.1 |

Pictures of visitors: 3.1455718,101.7119535 (February 2020, lane behind the food houses) · 3.145889,101.7117 (November 2019, below walkway A) ·
3.145495,101.7117283 (July 2019) · 3.1464125,101.7112426 (August 2018) · 3.146139,101.7113617 (December 2019, platform) · 3.146518,101.7112617
(November 2019, square of Lot 10) · 3.1462641,101.7118372 (September 2019, lawn on Lot 10's roof) · 3.14792,101.71313 (August 2017, plaza of Pavilion) ·
3.14816,101.71305 (2016, the **old** corner of Fahrenheit 88) · 3.1470763,101.7115948 (April 2011, old corner of Lot 10).

### Photos

- **KL Walk Guide, the best still photos**, day and date on each page:
  [MRT to monorail, April 2026](https://www.klwalkguide.com/2026/04/mrt-bukit-bintang-to-monorail-bukit.html) (square of Lot 10, passage, Pintu D) ·
  [MRT to Lot 10](https://www.klwalkguide.com/2018/05/mrt-bukit-bintang-lot-10-1.html) (corner and entrance, photos of about 2023 to 2025) ·
  [MRT to Pavilion](https://www.klwalkguide.com/2022/12/mrt-bukit-bintang-station-to-pavilion.html) ·
  [MRT to LaLaport, August 2025](https://www.klwalkguide.com/2025/08/mrt-bukit-bintang-to-lalaport.html). Also
  [KLCC to Pavilion](https://www.klwalkguide.com/2025/10/lrt-klcc-to-pavilion.html),
  [TRX to Pavilion](https://www.klwalkguide.com/2024/09/the-exchange-trx-to-pavilion.html),
  [Hang Tuah to LaLaport](https://www.klwalkguide.com/2022/11/lrt-hang-tuah-station-to-lalaport-mall.html). Found there, not opened: "MRT Bukit Bintang to Sungei
  Wang" and "From MRT Bukit Bintang Station to Lot 10".
- **Wikimedia Commons**, `https://commons.wikimedia.org/wiki/Category:` + name: Bukit_Bintang (113 files), Lot_10 (31), Pavilion_Kuala_Lumpur (68),
  Bukit_Bintang_Monorail_Station (78), Sungei_Wang_Plaza (about 20), BB_Plaza, The_Starhill, Fahrenheit88. The most useful files:
  - Station: `Nov29 26 Bukit Bintang Monorail and Lot 10.png` (29 November 2026, **the roof from above**), `MR6 Bukit Bintang Monorail Exterior
    20260427 164318.jpg` and `… 164434.jpg` (27 April 2026, **the north end now**), `Nov 15 26 Redland and Bukit Bintang Monorail.jpg` (the lane),
    `Near Berjaya Monorail Feb26 A4.jpg` (24 January 2026, night: junction at Sungei Wang with the wall painting), `KL Monorail Train approaching
    Bukit Bintang` (5 December 2026, side of the beam), `Bukit Bintang Monorail Station entrance A / B / D / linkbridge / concourse exit 2 (211030).jpg`.
  - Sungei Wang: `Jul2626 Sungei Wang 1.jpg`, `2`, `3` (26 July 2026, **the whole front**), `Dec12 26 Sungei Wang.png` (12 December 2026, from the bridge),
    `A view of Park Royal Collection from Sungei Wang.jpg` (15 November 2026, the roof over the ground floor), `Near Berjaya Monorail Feb26 A2.jpg` and
    `A3.jpg` (24 January 2026, night), `Megastar Arena.jpg` (28 November 2024), `Sungei Wang Plaza entrance (230127).jpg`.
  - Pintu D and the passage: `Lot 10 Kuala Lumpur MRT Entrance.jpg` (9 September 2017, **the whole passage**, measured), `SBK Line Bukit Bintang Entrance D 4.jpg` (13 October
    2017, measured), `… D 1.jpg` to `3.jpg` (the same day), `Entrance D of Bukit Bintang MRT.jpg` (31 August 2017, straight at the opening), `Entrance D of Bukit Bintang MRT
    station.jpg` (29 July 2017, night).
  - Lot 10: `Lot 10 and BBMRT entrance D structure (211030).jpg`, `Lot 10 Kuala Lumpur View.jpg` (2017), `Outside Lot 10 Kuala Lumpur 1.jpg` and `2.jpg` (2017),
    `Bukitbintang2.jpg` (about 2004).
  - Crossing: `Bukit Bintang crossing 20260825.JPG` (25 August 2026, from the roof of Lot 10, **measured**), `View from Lot 10 - Forest in the City to Bukti Bintang junction 1.jpg` (**measured**),
    `Bukit Bintang junction in 2024 1.jpg`, `… 2.jpg` (**measured**), all three of 4 October 2024.
  - Fahrenheit 88: `Fahrenheit 88.jpg` (2016, whole corner by day), `Fahrenheit88 (230507) 01.jpg`, `Fahrenheit 88 shopping mall night view … 01.jpg`
    (18 January 2026), `Starhill Gallery 20110503.jpg` (the dark tower complete), `Bukit Bintang in Kuala Lumpur, Malaysia - 02.jpg` (12 January 2026).
  - Starhill: `Starhill Gallery (211030).jpg`, `The Starhill (230127).jpg`.
  - Pavilion: `Pavilion KL outview (211030).jpg`, `… 2`, `… 3`, `… panoramic (211030).jpg`, `Bukit Bintang in Kuala Lumpur, Malaysia - 03.jpg`, `04`, `06`
    (12 January 2026, night), `Pavilion Kuala Lumpur during Corona virus lockdown 2.jpg` (fountain close), `7`, `8`, `Nov 01 26 Pavilion Bukit Bintang.jpg`,
    `12Jul 26 Pavilion Bukit Bintang.jpg` (west side).
  - More, station: `MR6 Bukit Bintang Monorail Exterior 20221215 140649.jpg` (15 December 2022, east side from the lawn), `Bukit Bintang Monorail Station outview
    (211030).jpg` (from the north), `Bukit Bintang Monorail Station 2017.jpg` (south end from the street), `… monorail entering (211030).jpg` (south end from the
    platform), `Bukit Bintang 00.jpg` (14 August 2025, letters of Lot 10 and red board at dusk), `SBK Line Bukit Bintang Entrance F 2.jpg`.
  - More, Sungei Wang: `Sungei Wang Plaza artwork near Monorail (211030).jpg` (the wall painting), `KL - Sungei Wang Plaza 2022.jpg` (1 July 2022, front from a car),
    `Access to Sungei Wang Plaza from Bukit Bintang Monorail.jpg` (12 February 2020, the old bridge), `Sungei Wang Plaza alt (211030).jpg`, `Sungei Wang Plaza Monorail
    link bridge entrance (211030).jpg`, `Sungei Wang Plaza Jalan Bulan 1 entrance (211030).jpg`, `Old BB Plaza and Yayasan Selangor.jpg` (2017, the lane).
  - More, others: `Fahrenheit 88 (230127).jpg` (night), `Starhill Gallery.jpg` (2012), `10Jul 26 Pavilion Bukit Bintang.jpg` (night), `Bukit Bintang junction in
    2024.webm` (a film).
- **Flickr:** [Lot 10, newest first](https://www.flickr.com/search/?text=%22lot%2010%22%20bukit%20bintang&sort=date-posted-desc&view_all=1) (about 1,200 photos; only the
  first ones looked at). `https://www.flickr.com/photos/harisrahman/` + 54758854830, 54758746389, 54758746329 (1 September 2025, **from Lot 10's upper floor on
  the square and the crossing**), 54757660462, 54758741388 (1 September 2025, Pintu D), 54964354767, 54965503899 (30 November 2025, pavement beside Lot 10),
  55375720690 (5 July 2026). `https://www.flickr.com/photos/phalinn/` + 54677326881 (July 2025, **the stairs below "Welcome to Lot10" from inside**),
  54677653195, 54676494207, 54677324171, 54677329011, 54677328816, 54677544788, 54677544783, 54676490352, 54677650165. Not searched: Pavilion, Starhill, monorail.
- **TikTok:** `https://www.tiktok.com/discover/` + lot-10-bukit-bintang, sungei-wang-plaza, fahrenheit88, pavilion-bukit-bintang, bukit-bintang,
  malaysia-marathon-2026, bukit-bintang-christmas-2026. Good films, `https://www.tiktok.com/` + @gee_nafaro/video/7502723371289857285 (Lot 10's corner),
  @spaceandtimecube.my/video/7648896743861570837 (its door), @bongrithlim/video/7718005679612579080 (under cloth, with the beam),
  @monggie.q.on.tikt/video/7720610853036231956 and @clara.desita/video/7698707152604646676 (**crossing from above**), @nioopedia/video/7717192251352386837,
  @jasscchua/video/7581816571048348946 and @malaysia_834/video/7722849211242269958 (Pavilion), @kaite.homestay/video/7483326372786605330 and
  7444750846690118920, @malaysiapromoinfo/video/7697842281323203858, @fahrenheit88mall/video/7450302104062676231, @bestfoodmy/video/7300065433498012946
  (Fahrenheit 88), @mgaamlya5/video/7672951470500678933 (WOLO at night), @mir.aiyub5/video/7722441144981802248 (Starhill side, night),
  @malaysia_marathon/video/7679652344933436673 and 7679619073524780304, @klscmarathon/video/7692549255277432065 (runs), @unfiltered_niki/video/7647815027243650324,
  @salitsmee/video/7682635688138919188, @ezanimonoto/video/7701519472661761300, @nurhalawanie/video/7233798751612128513.
- **Facebook:** [Lot 10 at night, 13 August 2017](https://www.facebook.com/mrtkualalumpur/photos/a.253420458480914/262710210885272/?type=3) (the old corner). On X a
  post of 5 May 2026 by "Malaysia Shopping Mall" shows the Redland tower. [Threads: the run of 1 February 2026](https://www.threads.com/@thenewsmalaysia/post/DUAlfgzkwyO/).
- **Other blogs:** [Bukit Bintang, April 2019](https://visit-malaysia.yinteing.com/2019/04/bukit-bintang-sungai-wang-lot-10-fahrenheit-and-pavilion/) ·
  [Lot 10's roof garden, 2010](https://cwfoodtravel.blogspot.com/2010/11/kuala-lumpur-lot-10-rooftop-garden.html) ·
  [2015](https://kosublog.com/en/malaysia-brunei-day2-3-1509/) · [opening of Fahrenheit 88, 2010](https://rebeccasaw.com/the-launch-of-fahrenheit-88-bukit-bintang/).

### Pages with facts

- **Station and track:** [sizes of beams and columns](https://www.monorails.org/tMspages/TPMMfo.html) · [the new east hall, 28 September
  2014](https://railtravelstation.com/new-wing-of-bukit-bintang-monorail-station/) · [structurae](https://structurae.net/en/structures/kuala-lumpur-monorail) ·
  [mrt.com.my](https://mrt.com.my/kl_monorail/Bukit_Bintang.htm) · klia2.info: [MRT](https://www.klia2.info/rail/mrt-sbk/bukit-bintang-mrt-station/),
  [monorail](https://www.klia2.info/rail/kl-monorail/bukit-bintang-monorail-station/) · Wikipedia:
  [MRT](https://en.wikipedia.org/wiki/Bukit_Bintang_MRT_station), [monorail](https://en.wikipedia.org/wiki/Bukit_Bintang_Monorail_station) ·
  [bubiguide](https://bubiguide.com/public-transport-in-bukit-bintang/) · [kualalumpurcity](https://kualalumpurcity.my/?p=9612) ·
  [Malay Mail, 30 October 2017](https://www.malaymail.com/news/malaysia/2017/10/30/the-mrt-station-that-is-a-hopscotch-away-from-shops/1498223).
- **Fahrenheit 88 and Starhill:** [size of the screen](https://fooh.com/screens/fahrenheit88-3d-billboard) ·
  [advertising.com.my](https://www.advertising.com.my/rates/fahrenheit-mall-curve-screen-jalan-bukit-bintang) ·
  [brandavision](https://brandavision.com/en/ad-spaces/fahrenheit-88/) · [Absen, the screens round the crossing](https://www.absen.com/case/giant-screen-in-the-golden-triangle-of-kl/) ·
  [The Edge, 2021](https://theedgemalaysia.com/article/hijau-fahrenheit88-revitalised-retail-space-promotes-green-lifestyle) ·
  The Star, [January](https://www.thestar.com.my/business/business-news/2010/01/12/makna-invests-rm100m-in-kl-plaza-refurbishment) and
  [August 2010](https://www.thestar.com.my/business/business-news/2010/08/06/kl-plaza-to-reopen-as-farenheit88) ·
  [The Capital Journal](https://thecapitaljournal.com/fahrenheit-88-repricing-a-legacy-mall-in-bukit-bintang/) · forum:
  [rebuilding](https://www.skyscrapercity.com/threads/kuala-lumpur-kl-plaza-renovation-fahrenheit-88.1053693/),
  [page 5](https://www.skyscrapercity.com/threads/fahrenheit-88-formerly-kl-plaza-kuala-lumpur-bukit-bintang.1048847/page-5) · Wikipedia:
  [Fahrenheit 88](https://en.wikipedia.org/wiki/Fahrenheit_88), [The Starhill](https://en.wikipedia.org/wiki/The_Starhill) ·
  [the architects of the crystal](https://www.archdaily.com/1085045/starhill-gallery-renovation-spark) · photos:
  [Alamy](https://www.alamy.com/fahrenheit-88-is-a-shopping-centre-in-bukit-bintang-kuala-lumpur-malaysia-image570544303.html),
  [Tripadvisor](https://www.tripadvisor.com/LocationPhotoDirectLink-g298570-d8547068-i185704828-Fahrenheit88-Kuala_Lumpur_Wilayah_Persekutuan.html),
  [Foursquare](https://foursquare.com/v/fahrenheit-88/4c9b01789c6637044ea65dfd).
- **Sungei Wang:** The Edge: [the golden front, 2018](https://theedgemalaysia.com/article/sungei-wang-plaza-get-glistening-gold-look),
  [new block, 2019](https://theedgemalaysia.com/article/cmmts-sungei-wang-opens-new-annex-block-85-leasing-commitment),
  [plan](https://theedgemalaysia.com/article/cmmt-says-planning-sungei-wang-plaza-enhancement),
  [rebuilding](https://theedgemalaysia.com/article/refurbishment-will-not-affect-rentals), [674688](https://theedgemalaysia.com/node/674688) ·
  [The Star, 12 November 2013: the covered walk of 132 m](https://www.thestar.com.my/news/community/2013/11/12/shopping-made-easy-with-walkway-covered-pedestrian-path-in-bukit-bintang-a-boost-for-tourists-visi) ·
  [says.com](https://says.com/my/lifestyle/sungei-wang-plaza-getting-a-revamp) · [The Sun, 2026](https://thesun.my/lifestyle/sungei-wang-plaza-glow-up-raya-2026/) ·
  [StarProperty](http://www.starproperty.my/index.php/articles/property-news/sungei-wang-gets-a-facelift/) · forum Lowyat
  [2823012](https://forum.lowyat.net/topic/2823012/all), [4655894](https://forum.lowyat.net/topic/4655894/all) ·
  [Wikipedia](https://en.wikipedia.org/wiki/Sungei_Wang_Plaza). The Star of 16 October 2025 wrote about Redland (read, address not kept).
- **Pavilion:** [the owner's facts, with the size of the fountain](https://www.pavilion-kl.com/pavilion-kl-overview-and-factsheet/) ·
  [size of the screen](https://fooh.com/screens/pavilion-kl-3d-billboard/), [the owner on the screen](https://www.pavilion-kl.com/?p=167275) (60.8 × 21.5 m) ·
  [winter show at the fountain](https://www.pavilion-kl.com/?p=780140) · [Star, 19 December 2026: Christmas](https://www.thestar.com.my/metro/metro-news/2026/12/19/festive-surprises-in-klang-valley) ·
  [Star, 11 July 2009](https://www.thestar.com.my/news/community/2009/07/11/crystal-fountain-pride-of-mall) and
  [Jakarta Post, 2009](https://www.thejakartapost.com/news/2009/10/18/crystal-fountain-graces-pavilion.html) on the fountain ·
  [Tatler](https://www.tatlerasia.com/lifestyle/others/a-year-of-becoming-with-pavilion-kuala-lumpur-visit-malaysia-2026) ·
  [TGV](https://tgv.com.my/fun/blog/things-to-do-pavilion-kl/) · its screens in three dimensions:
  [Raya](https://www.tourism.gov.my/news/trade/view/pavilion-kuala-lumpur-unveils-a-spectacular-3d-raya-greeting-show),
  [Chinese New Year](https://www.marketing-interactive.com/Pavilion-KL-CNY-3D-ad), [Sephora](https://www.marketing-interactive.com/Sephora-Malaysia-unwraps-first-ever-3D-interactive-show) ·
  Christmas in the malls: [The Peak](https://thepeak.com.my/events/deck-the-malls-where-to-experience-christmas-in-kuala-lumpur/),
  [TheSmartLocal](https://thesmartlocal.my/christmas-mall-decor/),
  [Little Steps](https://www.littlestepsasia.com/kuala-lumpur/events/seasonal-events-guides/christmas-holiday-events-in-malaysia/).
- **Lot 10** (found, mostly not opened): [where2go](https://where2go.com.my/kuala-lumpur/shopping-malls/lot-10/) ·
  [wonderfulmalaysia](https://www.wonderfulmalaysia.com/lot10-shopping-mall-kuala-lumpur.htm) · [StarProperty](https://www.starproperty.my/insight/2823/lot-10) ·
  [Time Out](https://www.timeout.com/kuala-lumpur/shopping/lot-10) · [malls.com](https://www.malls.com/malls/lot-10/) ·
  [Tripadvisor](https://www.tripadvisor.com/Attraction_Review-g298570-d3522278-Reviews-Lot_10_Shopping_Centre-Kuala_Lumpur_Wilayah_Persekutuan.html) · [Wikipedia](https://en.wikipedia.org/wiki/Lot_10).
- **Runs and closed roads:** [Malaysia Marathon 2026](https://paultan.org/2026/08/27/malaysia-marathon-2026-on-aug-30-road-closures-in-kl-city-centre-have-started-flag-off-at-pavilion-finish-klcc/),
  [its route](https://www.plotaroute.com/route/3412707), [roads](https://klproperty.cc/malaysia-marathon-2026-kl-road-closures-this-weekend/) ·
  [Bernama](https://www.bernama.com/radio/news.php?id=2600753) · [Coway Run, 27 September 2026](https://klccc.dbkl.gov.my/acara-larian-coway-run-2026-27-9-2026/) ·
  [calendar of Bukit Bintang](https://www.bukit-bintang.com/calendar) · [Sundays without cars](https://klcarfreemorning.my/kl-car-free-bukit-bintang/) · Rain Rave:
  [paultan](https://paultan.org/2026/04/22/bukit-bintang-roads-to-be-closed-april-29-to-may-2-for-vmy-2026-celebrations-partial-closures-from-april-22/),
  [Malay Mail](https://www.malaymail.com/news/malaysia/2026/04/20/plan-accordingly-bukit-bintang-major-roads-to-be-closed-from-april-30-to-may-2-for-labour-day-rain-rave-water-music-festival-celebrations/217051),
  [Lowyat](https://www.lowyat.net/2026/390582/jalan-bukit-bintang-close-29-april-2-may/) ·
  [I Lite U](https://www.thestar.com.my/news/nation/2025/12/28/jalan-bukit-bintang-to-close-for-i-lite-u-festival-dry-run-on-jan-1) · New Year:
  [Bernama](https://www.bernama.com/en/general/news.php?id=2506804),
  [says.com](https://says.com/my/news/take-note-parts-of-jalan-bukit-bintang-closed-from-29-december-for-vm2026-countdown).
- **Not opened:** world-architects, architizer and archello on "The Starhill" (rebuilt 2019 to 2022, by Kokaistudios).
- **Read, address not kept:** Malay Mail, 23 September 2026 (the road before Sungei Wang closed from 24 to 28 September) · EdgeProp, October 2019, and Inside
  Retail Asia, 27 September 2019 (opening of JUMPA) · paultan.org, 30 January 2026 (roads closed for the run of 1 February).

### Raw notes, only on the MacBook

**Nobody needs them: what the next person needs stands in this file.** They are only a backup, and other devices cannot see them. In
`~/Library/Application Support/Claude/side-session-notes/*/bukit-bintang-study/` are the nine reports (`lot10.md`, `walkways.md`, `monorail.md`, `sungeiwang.md`,
`fahrenheit.md`, `pavilion.md`, `events.md`, `commons.md`, `mine.md`) and in `measuring/` the measured dots and scripts for Lot 10 and the monorail. The scripts
for the walkways are lost, only their results are left. The pictures that we looked at may be cleaned up one day. None of this belongs into the repository.

## 16. Open, in this order

Before you start: read [18](#18-traps), and raise the limits in `tests/stations.test.js:87` with a reason. The street of Bukit Bintang is full: `far` has 18,597 of
19,000 triangles, `near` 21,882 of 24,000. The whole picture at the crossing has about 1,000,000 on "high", so 20,000 more are 2 to 3 %. Our plan: `far` 40,000,
`near` 30,000 for strong devices; **weak devices stay at 8,000 to 10,000 each** (now 7,739 and 7,360), with `if (!t.plain)`. Then `npm run check:devices` before and after.

*Status on 25 December 2026: the numbers 1, 2, 3 and 5 to 9 are built on this branch (what matches and what does not: `docs/places/bukitbintang.md`). Number 4 is built on the branch
`bukit-bintang-monorail`, which has the shared code of session C: the roof, the underside of the deck, the two street stairs, the road and the columns (see the note under number 4). Number 10 was
done with the builder's own eyes, on one Mac. The limits of the street are raised (`far` 40,000, `near` 30,000, weak 10,000 each); `npm run check:devices` was not run.*

1. **Walkways** ([6](#6-the-walkways)). Files: `src/stations/bukitbintang/bridges.js` (`BRIDGES`, `STAIRS`, `PIERS`, `GAPS`, `ROOFS`, `ends`, `bridgeRails`), `links` and `move` in
   `shared/stations.js`, `MONO_AT` and `doors` in `src/stations/bukitbintang.js`.
   - Take the first line out of `move`, so that the ramp E ends at the real south exit (−25.2, 1323.7), and give the hall its door there. This closes the hole.
   - Heights: bridge 6.1, platform 6.7, stairs up to the hall. Steps 10 + 4 + 13, then the two narrow flights below the cream roof into an opening of Lot 10.
   - The level bridge from the east hall into Lot 10 in place of the plain stairs at (9, 1307.7).
   - Real doors at both ends of Sungei Wang, the wide staircase below; no ramp and no stairs of the map there.
   - Roof of D in pieces, low below the monorail. The feet of the two station stairs 10 m further north.
   - The guide and the walls people cannot walk through have to follow. Tests bind these shapes: "the steel footbridges lie where the map has them", "the monorail station
     and its bridges fit together", "nothing in the street stands in the way", "the guide finds a way from the crossing to every entrance".
2. **Lot 10 with the ground before it** ([5](#5-lot-10-and-the-ground-before-it)): `lot10` and `annex` in `look.js`. First the steps, the roof band and the round glass end; then the
   heights of the folded metal and the red strips; then food houses, wavy canopies, hedges, paving, kerb; then the square with Molten and the box of screens (today `cube`).
3. **Monorail, what the files of the station can do alone** ([7](#7-the-monorail-track-columns-station-road)): the two boxes in the strip, the red board below the beams (`ribbons`),
   the cubes of screens only at K0 and KN (`COLUMNS`, `wraps`), the bands with a bow at both ends, open platform ends with green glass, the net walkway between the beams.
4. **Monorail, what needs shared code.** Ask who works in `src/transit/` first.
   - A small switch "this station draws its own roof, deck and columns": `vaultRoof` (called at line 195), `hallShell` (197), `legs` (199), `walkwayShell` (202) in `src/transit/stations.js`.
   - The street ([7.5](#75-the-road)): `move` moves only **footpaths**. `mend()` in `shared/stations.js` needs a new field that moves the points of a road and makes it one-way. Then
     the 31 MB of map files need not be built again. After that the planted strip has room.
   - The columns along the line come from `beamColumns()` and `stationColumns()` in `scripts/lib/site.mjs` and are baked into `public/data/transit.bin`.
   - For the whole line: recess, rails and brackets on the beams, net walkway: `monorail()` in `src/transit/track.js:309`.
   - **Leave for later**, because stairs, footbridges and the guide hang on them: the floor of the hall is 2 m too low (y 56.35, in reality 58.3), there is one hall in place
     of two, beams and platforms are 1.1 to 1.3 m too high.
   - *Status on 25 December 2026, branch `bukit-bintang-monorail` (cut from `bukit-bintang-looks`, joined with `origin/shared-code`).* Built: the switch (`shell`, by session C), the road
     (`oneway` and `roads`) and the columns (`columns`) in the entry; the roof, the underside of the deck and the two street stairs in `src/stations/bukitbintang/shell.js`; the old round roofs
     and the lone column are out of `monorail()`. A robot walks both doors to both platforms and back (`tests/monorail.test.js`). **Seen in Street View on 25 December 2026:** north of the
     crossing the west carriageway of Jalan Sultan Ismail goes north (3 lanes) and the east one goes south (2 lanes, 5.3 to 5.8 m east of the axis of the track); OpenStreetMap has both north.
     The corner of Jalan Bukit Bintang slides 7.9 m along the street (ideal (−30.6, 1232.7), set (−29.7, 1232)). Left: the three painted columns east of the station and Lot 10's flat square
     canopy; the trusses of the roof; the hall floor, two halls; the foot of A (6 m too far south); the round grey platform at the foot of C.
5. **Sungei Wang** ([8](#8-sungei-wang-and-the-lane-north-of-it)): `sungei`, and the canopies of the map that look like a slab.
6. **Fahrenheit 88** ([9](#9-fahrenheit-88)): `fahrenheit`, the dark tower and the flats (the map draws one block today).
7. **Starhill** ([10](#10-starhill)): `starhill`. **Pavilion** ([11](#11-pavilion)): `pavilion`, `crystalFountain`.
8. **The crossing** ([12](#12-the-crossing)): `plaza` with one screen in place of two, `wolo`, `yayasan` becomes Redland, the diagonal crossing, lamps in the traffic lights.
9. **Pintu D** ([13](#13-pintu-d)): compare once more, higher box with adverts, the letter on a post.
10. Look at everything from all sides, by day, at dusk and by night, on "high" and "lowest", and walk every bridge.
11. Papers: describe `pictures` in `src/stations/README.md` *(done)*; `docs/places/bukitbintang.md` (what matches, what differs, from which picture) *(written on 25 December 2026)*;
    `docs/STATUS.md`, `docs/NEXT.md` *(not touched by this branch, they belong to the lead)*.
12. Ask the owner before the pull request. They held it back.

Every number above is one piece of work that can be looked at alone. Numbers 1 and 4 touch shared files. Numbers 2, 5, 6 and 7 were all in `look.js`: do them one after the other,
or split that file first. *(`look.js` is split since 25 December 2026, one file for each place in `src/stations/bukitbintang/`.)*

*The list had one more number in front until 25 December 2026, "Ask the owner about Lot 10's corner". It is answered ([2](#2-what-the-owner-wants)), so it is gone, and every number
after it is one lower than before.*

## 17. Known faults in the game

Seen on 25 December 2026, from all sides.

- **Walkways:** station to Lot 10 is level, without its stairs. Its start at (9, 1307.7) is plain concrete stairs with the foot in a shop window. The back of a hanging board at
  (11.2, 1330.7) is an empty black box. At Lot 10 a dark ledge cuts through the doorway, and stairs of the map come out of the wall below it. Loose ends of beams at (14.2, 1342.2).
  The west part meets the station with bare ends and an open hole at (−14, 1327). The door of Sungei Wang is flat black panels in a blank wall. Below it a bare concrete ramp.
- **Lot 10:** grey ribs at the south end where the green and pink steps should be, a gap to the glass part, the glass part is flat and 27 m high. Folded metal and red strip 3 to 4 m too low.
  Made-up shops of the city (KEDAI RUNCIT AZIZ, KOMPUTER & GAMES, OPTIK CAHAYA). Food houses with streaky wood. Bare brown ground.
- **Sungei Wang:** a huge white slab on thin posts at (−20, 1360–1420).
- **Monorail:** two smooth beams with nothing between them (the net walkway only over the crossing). The roof, the underside of the deck, the road and the stairs were built on the branch
  `bukit-bintang-monorail` and look like the real ones; the hall floor is still 2 m too low, so the underside hangs 2 m too low and the hall is a box below the platforms.
- **Fahrenheit 88:** pale panels, no dark tower, the screen is not bent. **Starhill:** rows of facets and a brown band. **Pavilion:** silver walls, open gate, no large canopy, no screen block.
- **McDonald's:** two screens above each other. **Traffic lights:** dark lamps; `green(j, g)` of `src/life/traffic.js` is not handed to the stations.
- The ground at Jalan Walter Grenier is about 2 m too high.

**Not sure, the sources differ:** height of the halls (west 57.5, east 58.4) · width of Pavilion's gate (12 or 17 m) · whether the 132 m walk is the way before Sungei Wang or that with Gate A/B ·
places of the food house roofs (± 3 m) · size of the screen on the gold wall · what hides below the cream block on the stairs to Lot 10 (an escalator?).

**Not known:** the finished corner of Lot 10 · height of its spiral ramp · ridge of the station roof (read off pictures, ±0.5 m) · number of steps of the two street stairs · lamps of the monorail at night
in numbers · how far the net walkway goes to the south · where the two narrow flights end inside Lot 10 · whether KUAFOOD and the screens of PAYGOPLUS still stood in December
2026 · the west side of the red board in 2026 · lifts inside the station · how the lower door of Sungei Wang joins the lobby above.

## 18. Traps

- `t.part(name)` gives five numbers. Hand the fifth on when you cut a piece out of a board.
- `move` in `SITES` moves footpaths only. `hide` takes a house away from the 2D map and from the guide too, so do not use it for a mall. `tall` sets the height of a house.
- The walls of map houses are flat; their shop fronts are drawn by the graphics chip. An opaque `clad()` from the ground up hides the made-up shops.
- There is no cut-out material for stations. Net, bars and grids have to be real pieces, glass, or a picture on a wall. Patterns are cheapest in `pictures`.
- A new material has to go through `tune()`. Never call `renderer.resetState()`. Pictures get their brush from `brushFor()`.
- Boards: corners go bottom left, bottom right, top right, top left, **as the reader sees them**. The wrong order gives mirrored letters.
- `clad()` takes its bands from the bottom to the top. Things that stand out need `out`; a ledge at eye height across a doorway is easy to miss.
- `GAPS` in `bridges.js` closes the wall beside the doors of the station, and since 29 December 2026 the west end of the wide bridge on both sides of the way to the hall ([corners.md](corners.md)). When the ends of the
  bridges move, these have to go.
- Roads: street lamps stand up through footbridges unless `under()` in `src/world/roads.js` keeps them away. Sharp bends of a raised path need a floor piece of their own (`lifts`).
- The picture of the street is painted with a faint brush. Holes over stairs need `g.fillStyle = '#000'` first, or the street stays over the stairs (`src/world/paint.js`). That was the "floor" at Pintu D.
- Railings and roofs along a bend: build them from the shared corner points (`pieces`), or there are gaps at each joint.
- The guide uses the lines of the map. A new way for the eyes only is not enough, people have to be sent over it too.
- In the browser tools a batch fails after its first tab was closed: ask for the tabs again.
- **The Blender tool on a Mac** (written by the lead session, who tried it; the builder of Bukit Bintang did not run Blender). Tried on 25 December 2026 at `b20b965`
  (MacBook Air M5, macOS 27.3.1, Blender 5.3.1): `npm run models -- shelter look` works, 3.8 s, 1,346 and 718 triangles as on Windows. A model made by hand works too, and a wrong
  material name gives a clear message. All 173 tests and the build pass. Compared with the file from Windows, 8 triangles in each form are different: the flat ends of pipes are cut along
  the other diagonal. Same points, same surface, nothing to see, but `npm run models -- all` on another computer changes files for nothing. Not looked at in the game on the Mac. The 1 MB
  for all models together is only checked once the branches are joined, so each place of B1 to B4 keeps to 150 KB. *Builder's result, 25 December 2026: `origin/blender` joined into this
  branch without a clash; `npm test` 175 of 175 and `npm run build` pass.*

## 19. Checked and not checked

**Checked on 25 December 2026, for the commit with this file:** `npm test` and `npm run build`. The crossing in the built-in browser of the Mac on "high" by day: shop windows, screens and
names are there, no error in the console. Numbers of the roads: compared with the map data by a script.

**Checked before, for the branch:** looked at by day and by night, on "high" and "lowest", in one browser on one Mac. A robot walked through the ticket hall to every exit.

**Checked on 25 December 2026 for the monorail station (branch `bukit-bintang-monorail`):** `npm test` (370) and `npm run build`; the station looked at by day from all four sides, from above, from
the street under the deck and from the platform, by night at A and on the platform, and on "lowest"; the robot of `tests/monorail.test.js` walks both doors to both platforms and back; Street View again for the road.
Not checked: `npm run check:devices`, a phone, the guide by hand in the game, the underside of the deck at night.

**Not checked:**

- `npm run check:devices` was **not** run for this branch, because other sessions worked on the same Mac. It has to be run before a pull request.
- No phone, no Safari, no Firefox, no Windows for what is new on this branch.
- The new bridges were looked at, but not walked with the guide from door to door after `79a74ff`.
- Pintu D was built again after photos of the owner on 26 December 2026, see [13](#13-pintu-d).
- Nobody but us has looked at the measured numbers. Two of the three measurings overlap at the bridge and at the station; there they agree within about 1 m.
- Two cameras below the station were 2 to 4 m wrong: L_hbQ… in both measurings, WrIgh… in that of Lot 10. What hung on them was calculated again on 25 December and stands corrected
  here: the screens, PAYGOPLUS, KUAFOOD, the first-floor columns of Lot 10 and the painted columns of the station. The north half of Lot 10 ([5.3](#53-west-side-north-half-z-1240-to-1305))
  was not calculated again. Its two cameras differ by 1 to 2 m between the measurings, so places along that wall are ± 2 m. Its heights hold.

## 20. Lines for the other pages

For `docs/NEXT.md`, job 7b, or H7 in the overall handover:

> **Bukit Bintang**, branch `bukit-bintang-looks`. The real place is studied and measured, most of it is not built. Read [docs/handover/bukitbintang.md](handover/bukitbintang.md), begin with
> "Open, in this order". The corner of Lot 10 is decided (the white metal, 25 December 2026). The street of the map lies under the monorail and needs a new field in `mend()`.

For `docs/STATUS.md`:

> Bukit Bintang: crossing, footbridges and house fronts are there, but do not match yet: walkways are level where the real ones have stairs, Lot 10 has no green and pink steps, the station has a
> white barrel roof, Sungei Wang a white slab. The list with sizes is in `docs/handover/bukitbintang.md`. The speed of this branch was not measured.

## 21. Measuring scripts

Plain JavaScript for Node, no packages. Save them outside of the repository.

**Fixed points for a new measuring**, [x, y, z], ± 0.3 m in the south, ± 0.5 m in the north. Pick those that your picture shows:

- Head of K1: top (6.9,58.3,1359.5) (2.2,58.3,1360.9) (6.3,58.3,1357.7); foot of the head (5.2,56.7,1360) (3.9,56.7,1360.5) (4.5,56.7,1357.9).
- Head of K2: top (15,58.6,1386.1) (10.3,58.6,1387.6); foot of the head (13.4,57,1386.7) (12,57.1,1387.2) (12.7,57,1384.7).
- Roof of the station: south front (6.9,64.6,1337.3) (−10.6,64.6,1342.7), side corner (6.5,64,1327.4); north front (−13.6,64.6,1269.3) (−31.2,64.7,1274.7), side
  corners (−9,64,1275.9) (−31.4,64,1282.8).
- Deck, top and foot of the bands: south (5.8, 58.4 and 57.4, 1332.4) (−12, 58.4 and 57.4, 1337.9); north (−12.2, 58.4 and 57.4, 1273.7) (−29.8, 58.5 and 57.4,
  1279.3). Green plate in the south, upper corners (−5.8,58.4,1335.8) (−1,58.4,1334.1).
- Boxes in the strip: corners in [7.4](#74-the-two-long-boxes-in-the-strip), y 50.5 to 55.6.

**From one picture of Street View**, camera known: dot → direction → place or height.

```js
const D = Math.PI / 180;
export const at = (lat, lon) => ({ x: (lon - 101.7116) * 111150, z: (3.1579 - lat) * 110574 });
// h, p = heading and pitch; px, py = the dot; [w, tall] = size of the window. Gives the heading of the dot, and how steep it is.
export function ray(h, p, px, py, [w, tall]) {
  const f = tall / 2, u = px - w / 2, v = tall / 2 - py, c = Math.cos(p * D), s = Math.sin(p * D), ahead = f * c - v * s, up = f * s + v * c;
  return { head: h + Math.atan2(u, ahead) / D, slope: up / Math.hypot(u, ahead) };
}
// Where something stands on the ground. H = height of the camera.
export const ground = (P, r, H = 2.3) => { const d = -H / r.slope; return { x: P.x + d * Math.sin(r.head * D), z: P.z - d * Math.cos(r.head * D), d }; };
// The place of one thing seen from two cameras P and Q, by its two headings.
export function cross(P, a, Q, b) {
  const ax = Math.sin(a * D), az = -Math.cos(a * D), bx = Math.sin(b * D), bz = -Math.cos(b * D), n = ax * -bz + bx * az, dx = Q.x - P.x, dz = Q.z - P.z;
  const s = (dx * -bz + bx * dz) / n;
  return { x: P.x + s * ax, z: P.z + s * az, d: s };
}
// Where a ray meets a wall through (x0, z0) with the direction (dx, dz); h = height over the camera.
export function plane(P, r, x0, z0, dx, dz) {
  const ax = Math.sin(r.head * D), az = -Math.cos(r.head * D), n = ax * -dz + dx * az, X = x0 - P.x, Z = z0 - P.z, s = (X * -dz + dx * Z) / n;
  return { x: P.x + s * ax, z: P.z + s * az, d: s, h: s * r.slope };
}
```

**From a frame of a video**, camera not known: pick 6 to 8 dots whose place you know (corners of houses, feet of columns), let it find the camera, then measure other dots.
Test it with a point that you did not use.

```js
// solve(points, start, size): points = [[x, y, z, px, py], ...], y = height over the street; start = { x, z, y, h, p, f }, a first guess
// (place, height, heading, pitch, focal length in dots; a phone: 0.75 x width); keep = names that stay, e.g. ['y'].
// The answer has the camera, and how many dots every point is off. Below 1 % of the width is good.
const D = Math.PI / 180;
export function project(c, [x, y, z], [w, tall]) {
  const a = c.h * D, dx = x - c.x, dz = z - c.z, dy = y - c.y, right = dx * Math.cos(a) + dz * Math.sin(a), ahead = dx * Math.sin(a) - dz * Math.cos(a);
  const p = c.p * D, fw = ahead * Math.cos(p) + dy * Math.sin(p), up = dy * Math.cos(p) - ahead * Math.sin(p);
  return fw < 0.05 ? [1e5 * Math.sign(right), 0] : [w / 2 + (c.f * right) / fw, tall / 2 - (c.f * up) / fw];
}
export function solve(points, start, size, { keep = [] } = {}) {
  const names = ['x', 'z', 'y', 'h', 'p', 'f'].filter((n) => !keep.includes(n)), step = { x: 0.01, z: 0.01, y: 0.01, h: 0.01, p: 0.01, f: 0.1 }, n = names.length;
  const off = (q) => points.flatMap((P) => { const [u, v] = project(q, P, size); return [u - P[3], v - P[4]].map((d) => Math.max(-3000, Math.min(3000, d))); });
  const sum = (e) => e.reduce((s, d) => s + d * d, 0);
  let c = { ...start }, lam = 1, e = off(c);
  for (let k = 0; k < 400; k++) {
    const J = names.map((m) => off({ ...c, [m]: c[m] + step[m] }).map((d, i) => (d - e[i]) / step[m]));
    const M = names.map((_, i) => [...names.map((__, j) => J[i].reduce((s, d, m) => s + d * J[j][m], 0) * (i === j ? 1 + lam : 1) + (i === j ? 1e-9 : 0)), -J[i].reduce((s, d, m) => s + d * e[m], 0)]);
    for (let i = 0; i < n; i++) {
      let b = i;
      for (let j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[b][i])) b = j;
      [M[i], M[b]] = [M[b], M[i]];
      for (let j = 0; j < n; j++) if (j !== i) { const q = M[j][i] / M[i][i]; for (let m = i; m <= n; m++) M[j][m] -= q * M[i][m]; }
    }
    const next = { ...c }; names.forEach((m, i) => (next[m] += M[i][n] / M[i][i]));
    const better = off(next);
    if (next.f > 50 && Number.isFinite(sum(better)) && sum(better) < sum(e)) { const gain = sum(e) - sum(better); c = next; e = better; lam = Math.max(1e-6, lam / 3); if (gain < 1e-6) break; }
    else if ((lam *= 4) > 1e9) break;
  }
  return { camera: c, off: points.map((_, i) => +Math.hypot(e[2 * i], e[2 * i + 1]).toFixed(1)) };
}
export function dot(c, [px, py], [w, tall]) { // a dot as a ray: { o: camera, d: direction }
  const u = px - w / 2, v = tall / 2 - py, p = c.p * D, a = c.h * D, ahead = c.f * Math.cos(p) - v * Math.sin(p), up = c.f * Math.sin(p) + v * Math.cos(p);
  return { o: [c.x, c.y, c.z], d: [ahead * Math.sin(a) + u * Math.cos(a), up, -ahead * Math.cos(a) + u * Math.sin(a)] };
}
// On a wall that stands on the line from a to b ([x, z]), and on a level plane: [x, height, z].
export function onWall(c, d2, size, a, b) { const { o, d } = dot(c, d2, size), ex = b[0] - a[0], ez = b[1] - a[1], k = ((a[0] - o[0]) * ez - (a[1] - o[2]) * ex) / (d[0] * ez - d[2] * ex); return o.map((v, i) => v + d[i] * k); }
export function onLevel(c, d2, size, y = 0) { const { o, d } = dot(c, d2, size), k = (y - o[1]) / d[1]; return o.map((v, i) => v + d[i] * k); }
```

## 22. The weight of the picture (issue 27)

Job of 25 December 2026, 23:00: the street before Lot 10 draws too much for weak devices. The lead measured **403,000 triangles on "medium"**
(306,000 before 25 December) and 22.9 ms on "lowest" on the Surface (19.0 ms). Aim: at most 330,000 triangles on "medium" at the street and at the
platform of the monorail, and clearly fewer on "lowest" (at most 20 ms on the Surface; only the lead can measure that).

### 22.1 How it was counted

One picture is drawn with `renderer.info.autoReset = false`, because the last step of a picture (one triangle) would reset the counts. Every call of
`renderBufferDirect` is logged for its object, and the objects are given to their owners: `streets.list[i].far/near.objects` (my files),
`stations.list[i].outer/inner.objects` (the shells and halls), the city by the lists of numbers its meshes have. The shadows of the sun
(`MeshDepthMaterial`) are a second pass of the same objects: **on "medium" and "high" every object of a street or station that throws a shadow is drawn
twice.** Both places are counted from eight directions (0°, 45°, … 315°). Street: x −60, z 1270, eye 1.7 m. Platform: the middle of the platform
(u 0, v −6.16 or 6.08), eye 2.75 m over the rails.

```js
// In the page, after the city has loaded. owners = what the street and station files made. Gives the triangles of one picture.
const tris = (g, o, grp) => { const n = g.index ? g.index.count : g.attributes.position.count, r = g.drawRange; let a = r.start, b = Math.min(r.start + r.count, n);
  if (grp) { a = Math.max(a, grp.start); b = Math.min(b, grp.start + grp.count); } return (Math.max(0, b - a) / 3) * (o.isInstancedMesh ? o.count : 1); };
const log = new Map(), R = game.renderer, was = R.renderBufferDirect;
R.renderBufferDirect = function (cam, scene, g, m, o, grp) { if (log.on) { const k = m.isMeshDepthMaterial ? 'shadow' : 'main', e = log.get(o) ?? log.set(o, { main: 0, shadow: 0 }).get(o); e[k] += tris(g, o, grp); } return was.call(this, cam, scene, g, m, o, grp); };
const owner = new Map();
for (const s of game.stations.streets.list) for (const p of ['far', 'near']) (s[p]?.objects ?? []).forEach((o) => owner.set(o, `street ${s.own.file.id} ${p}`));
for (const s of game.stations.list) for (const p of ['outer', 'inner']) (s[p]?.objects ?? []).forEach((o) => owner.set(o, `station ${s.name} ${p}`));
R.info.autoReset = false; game.render(); log.clear(); R.info.reset(); log.on = true; game.render(); log.on = false;
const by = {}; for (const [o, e] of log) { const k = owner.get(o) ?? 'city and the rest'; by[k] = (by[k] ?? 0) + e.main + e.shadow; }
console.log(R.info.render.triangles, R.info.render.calls, by);
```

To look in a direction, put the camera by hand (`game.still = true; camera.position.set(x, y, z); camera.lookAt(...)`): `game.follow.yaw` does not turn it.
The pace keeper makes the view shorter when the Mac is busy: hold it with `game.pace.change = () => {}; game.pace.work = 0; game.adapt()`.
**The city part moves by tens of thousands** with how far it has loaded and with the size of the page, so only the parts of Bukit Bintang are
exact, and the same every time. The totals below are from one page, one run, 23:40, 1024 × 768 (dpr 2), 11:00.

### 22.2 The state before: branch tip `9932d2f` (`main` of 17:24 with nothing changed)

One picture, mean of eight directions, main picture and shadows together (triangles):

| Level | Place | Total, biggest | Total, mean | Calls | far | near | station inner | station outer | city | avatar | rest |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| medium | street before Lot 10 | 353,413 | 340,071 | 134 | 54,498 | 50,029 | 18,102 | 5,752 | 143,319 | 6,512 | 61,845 |
| medium | platform, left | 373,669 | 344,895 | 132 | 54,498 | 50,029 | 21,982 | 8,366 | 141,172 | 11,576 | 57,257 |
| lowest | street before Lot 10 | 134,747 | 118,008 | 53 | 9,691 | 8,173 | 6,008 | 697 | 70,572 | 2,363 | 20,502 |
| lowest | platform, left | 148,322 | 121,142 | 57 | 9,691 | 8,173 | 9,948 | 1,856 | 68,659 | 2,363 | 20,450 |

- The right platform is the same as the left one within 1 %. The old version (`9fff47c`, same page, same way): on "lowest" the street had 126,479 at most
  (107,915 mean) and the platform 140,886 (112,719); on "medium" `far` 5,556 and `near` 7,014 triangles, each drawn twice.
- **What grew since 24 December:** `far` from about 5,600 to 27,687 and `near` from about 7,000 to 25,379 built triangles. On "medium" both are drawn twice
  (main picture and shadows), so they weigh 104,500 of one picture, 25,000 before: **+80,000 of the +97,000** that the lead saw. The new avatar adds
  5,600 and the station shells 1,000; the rest is in the city. On "lowest" there are no shadows, and `far` + `near` went from 5,900 to 17,900 (+12,000;
  the totals of the street went up by 10,800 on average).
- **A street or station mesh is drawn whole, in every direction.** It is one mesh with one ball round all of it, so it is never left out of the picture, and
  on "medium" it is always in the shadows too, whatever the sun does. Only the city is cut into tiles that can be left out.
- The sun's shadow picture is drawn at every picture (every second or third one when the device is struggling, `shade` in `src/core/looks.js`).
  The far shadows of the district (`CityLight`) are drawn only now and then and are not in these numbers.

Triangles that are built (made by `far(t)` and `near(t)`, counted in Node with the `Build` wrapped; "weak" is what `plain` makes, for "low" and "lowest"):

| Part | far full | far weak | near full | near weak |
| --- | ---: | ---: | ---: | ---: |
| the bridges | 8,240 | 2,720 | 2,782 | 790 |
| street (hedges, railings, lamps, Jalan Alor) | 0 | 0 | 10,062 | 3,260 |
| the file itself (signs, paving, posts, bus stops, bikes, stalls, platform plates) | 84 | 84 | 7,014 | 2,458 |
| the crossing | 6,175 | 2,099 | 320 | 280 |
| Lot 10 | 4,726 | 1,890 | 850 | 350 |
| Pavilion | 1,466 | 674 | 2,232 | 462 |
| Sungei Wang | 2,378 | 792 | 1,115 | 220 |
| Fahrenheit 88 | 2,580 | 562 | 540 | 144 |
| Starhill | 926 | 350 | 360 | 108 |
| monorail deck | 884 | 400 | 0 | 0 |
| monorail track | 228 | 120 | 104 | 104 |
| **All** | **27,687** | **9,691** | **25,379** | **8,176** |

The shell and the hall of the monorail station (`station Bukit Bintang`): 9,700 triangles built, of which 3,900 are in `shell.js` (roof 2,600, deck and
ways the rest) and 5,800 in `src/transit/stations.js` (railings of the platforms 1,560, escalators 900, the floors of the platforms and walkways).

### 22.3 What was done (25 and 26 December)

Two commits on `fix-street-lot10`: `2fba7cb` and `d836b54`. All in the files of this place. On "medium" and "high" nothing of the look is given up (see 22.5); weak
devices (`plain`: "low" and "lowest") lose some small things on purpose.

- **`cladding()`** in `bukitbintang/helpers.js` replaces `clad()` of `parts.js` for all the houses here. A band of one colour is one piece per wall, not one
  per panel (the panels had the same colour). A band whose colour changes from panel to panel is cut into panels only on "medium" and "high"; weak devices get
  the middle colour in one piece. The top of a ledge is made only where the band above does not reach as far out, the underside only where the band below does not.
  This alone took 4,400 triangles from `far`.
- **`lathe()`**: rings round an upright axis (`skin`), used for the lanterns of Jalan Alor: 6 sides, 5 on weak devices.
- **`bar()`**: a bar with four sides and open ends, 8 triangles where a `beam` has 12. For rails, posts, the bars of the bridges, the wires and poles of Alor,
  and the thin parts of the motorbikes. A bar with three sides was tried; it looked thinner and darker in the pictures, so it is not used.
- **`bikes.js`**: the motorbikes of this place have their own code, the shared `motorbikes()` of `parts.js` stays as it is: wheels with 8 sides (6 on weak
  devices), thin parts as bars, one plate for the lamp.
- **`shopBoard()`**: on weak devices a shop sign is the board only, without the hood over it.
- Weak devices also get: 4 strings of lanterns in Alor instead of 10 (3 lanterns each instead of 6), 3 stalls instead of 7, no leaning banners behind the hedges, and hedges and
  railings in longer pieces.

Triangles that are built, as in 22.2 (before in brackets: far full 27,687, far weak 9,691, near full 25,379, near weak 8,176):

| Part | far full | far weak | near full | near weak |
| --- | ---: | ---: | ---: | ---: |
| the bridges | 8,240 | 2,720 | 2,782 | 790 |
| street (hedges, railings, lamps, Jalan Alor) | 0 | 0 | 8,292 | 1,702 |
| the crossing | 4,075 | 1,727 | 320 | 280 |
| Pavilion | 1,418 | 674 | 2,232 | 462 |
| Sungei Wang | 2,374 | 788 | 1,115 | 220 |
| Lot 10 | 2,618 | 1,320 | 850 | 350 |
| the file itself (signs, paving, posts, bus stops, stalls, platform plates) | 84 | 84 | 3,174 | 1,442 |
| Fahrenheit 88 | 2,432 | 476 | 540 | 144 |
| motorbikes | 0 | 0 | 2,680 | 504 |
| Starhill | 926 | 350 | 360 | 108 |
| monorail deck | 884 | 400 | 0 | 0 |
| monorail track | 228 | 120 | 104 | 104 |
| **All** | **23,279 (−16 %)** | **8,659 (−11 %)** | **22,449 (−12 %)** | **6,106 (−25 %)** |

Before 25 December (`9fff47c`) it was 5,556 and 3,440 (far full and weak), 7,014 and 2,458 (near full and weak): 12,600 on "medium", 5,900 on weak devices. Now
it is 45,700 and 14,800. The test of the weight (`tests/stations.test.js`) has lower ceilings for this place: far 24,000 (weak 9,000), near 23,000 (weak 6,500).

The biggest things that are left (built, full): the red tower 1,346, the round roofs of the bridges 1,250 + 520 + 430, the lips of the bridges 750, the annex of
Lot 10 700, the roofs of the steps 710, the Alor stalls 2,800 (shared `stall()`), the lanterns of Alor 1,700, the wheels and bodies of the bikes 1,700. On weak
devices nothing is bigger than 440 any more; the rest is a long tail of 100 to 300 each.

### 22.4 What it brought (same page, same way as 22.2; the city part is the same to the triangle)

Eight directions, main picture and shadows together:

| Level | Place | | Total, biggest | Total, mean | Calls | far | near | station inner | station outer | city | avatar | rest |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| medium | street before Lot 10 | before | 353,413 | 340,071 | 134 | 54,498 | 50,029 | 18,102 | 5,752 | 143,319 | 6,512 | 61,845 |
| medium | street before Lot 10 | **after** | **326,391** | **311,342** | 123 | **45,682** | **44,169** | 10,354 | 5,752 | 143,319 | 11,576 | 50,474 |
| medium | platform, left | before | 373,669 | 344,895 | 132 | 54,498 | 50,029 | 21,982 | 8,366 | 141,172 | 11,576 | 57,257 |
| medium | platform, left | **after** | **350,477** | **317,980** | 127 | **45,682** | **44,169** | 21,822 | 8,366 | 141,172 | 6,512 | 50,242 |
| lowest | street before Lot 10 | before | 134,747 | 118,008 | 53 | 9,691 | 8,173 | 6,008 | 697 | 70,572 | 2,363 | 20,502 |
| lowest | street before Lot 10 | **after** | **131,645** | **114,474** | 52 | **8,659** | **6,103** | 6,008 | 697 | 70,572 | 2,363 | 20,070 |
| lowest | platform, left | before | 148,322 | 121,142 | 57 | 9,691 | 8,173 | 9,948 | 1,856 | 68,659 | 2,363 | 20,450 |
| lowest | platform, left | **after** | **144,458** | **115,210** | 54 | **8,659** | **6,103** | 9,788 | 1,856 | 68,659 | 295 | 19,848 |

- Only `far` and `near` are mine, and only they are exact. On "medium" they went from 104,527 to **89,851** (−14,700, −14 %); on "lowest" from 17,864 to **14,762**
  (−3,100, −17 %). The rest of the totals moves with what the page had loaded (`rest`, station `inner` of the street: the hall of another station was
  not loaded the second time) and with the pose of the avatar, so look at the columns, not at the totals.
- **On "medium" the aim of 330,000 is not met by these files alone** (the lead's own count was 403,000; −14,700 brings it to about 388,000). On "lowest" the street
  went from 134,747 to 131,645 (−2.3 %); the old main (`9fff47c`) had 126,479. Only the Surface can say what that does to the 22.9 ms.
- No mesh was added: `far` and `near` are 4 meshes each (solid, glass, signs, pictures), as before. The `calls` of the totals move with the load of the page.

### 22.5 The pictures (looked at, and compared pixel by pixel)

70 pictures per level (street 18, bridges 8, platform 6, each by day and by night, 960 × 600) at "medium", "lowest" and "high": the state before (`9932d2f`) against
`d836b54`. A picture counts a pixel as different when the three colours together differ by more than 30.

| Level | Street | Bridges | Platform |
| --- | ---: | ---: | ---: |
| medium | 0.47 % at most | 0.04 % | 0.09 % |
| high | 0.41 % | 0.04 % | 0.07 % |
| lowest | 22.7 % (view 12), next 7.4 % (view 16) | 0.12 % | 0.56 % |

On "medium" and "high" the few pixels are clouds, trees of the city and the thin bars of the rails. I looked at the sheets of "medium" by day (street, bridges,
platform) and at the street by night on "lowest": nothing is missing or in the wrong place. On "lowest" view 12 is the purple leaning banner behind a hedge that
stood in front of the camera and is gone on weak devices on purpose; view 16 is a tree of the city (it looks the same on both sides).

### 22.6 What is still too much, and a change for the shared code (not made: it is not in my files)

**Why the files of this place can not reach 330,000.** On "medium" a street mesh is drawn whole, in every direction, in the picture and in the shadows (22.2):
89,851 of the picture are the 45,700 triangles of `far` and `near`, twice. Every triangle taken out of the files saves two. The 7,300 taken out so far saved the
14,700 of 22.4. The lead's aim needs 73,000 less, so 36,500 of the 45,700 would have to go: the street would be as light as before 25 December (12,600), and
look like it.

**A change in `src/stations/index.js`, tested, applied on 27 December (chapter 23)** (with its own test). Since 28 December 2026 something better does the same for the whole
city, and `cutUp()` is gone: see [triangles](triangles.md).
When a street part is built on a level with the shadows of the sun ("medium", "high"), `cutUp()` cuts the lists of triangles in half again and again along
the longer side, until a piece has at most 2,500 triangles (16 pieces of about 1,400 for `far` and for `near` here). Every piece is a mesh with its own ball,
so the graphics code leaves out the pieces that are not in the picture and not in the shadow of the sun. Nothing is changed in the picture: 32 views (4 places,
8 directions), pieces against the whole, at the same time of day: of the pixels that stay the same from one picture to the next, at most 111 of 1.2 million
differ in a view.

What is drawn of `far` + `near` at the street on "medium" (mean of eight directions, main picture + shadow; at the platform it is within 1,400):

| | triangles | calls | main | shadow |
| --- | ---: | ---: | ---: | ---: |
| now (one mesh per part) | 89,851 | 9 | 44,900 | 44,900 |
| pieces of at most 4,000 | 60,572 | 27 | | |
| **pieces of at most 2,500** | **51,152** | 41 | 20,700 | 30,400 |
| the same, and `near` throws no shadow of the sun | 38,900 | 32 | 20,700 | 18,200 |

- At the platform (left) the same cut gives 52,541 (−37,300); `near` without shadows another −12,200.
- The calls are of both passes together. More calls cost on weak processors; 4,000 is the softer choice (−29,300 for 18 more calls).
- The cut costs 17 ms of work for `far` and 11 ms for `near` (in pieces, with `yield`), and 1 to 2.5 % more points, because the corners on the cut are made twice.
- On "low" and "lowest" there are no shadows, and the cut gives little: 12,300 instead of 14,800 drawn (the pieces are mostly all in the picture), for about
  4 more calls (the street, mean of eight directions). So the patch does not cut there; to try it on the Surface, take `quality.shadows ? ... : [b]` out of the line.
- Taking the shadows away from `near` (small things: stalls, railings, lanterns, bikes) is a change of the look and the decision of the lead; it is not in the patch.
- With the cut and a `near` without shadows the lead's count would be about 337,000 at the street (403,000 − 14,700 − 38,700 − 12,200), still 7,000 over the aim.
  Outside these files are: the avatar (6,500 to 11,600, drawn twice), the shells and halls of all stations (`transit/stations.js`: railings 1,560, escalators 900,
  also drawn twice) and the city.

### 22.7 Checked and not checked

Checked: `npm test` (985 tests) and `npm run build` pass; the test of the weight has the new ceilings; the pictures of 22.5; the numbers of 22.4 in a page, with the pace
held, Chrome of the Claude app, 1024 × 768 (dpr 2), 11:00; the patch of 22.6 in the same page (numbers) and with its own test.

**Not checked:** the time on the Surface or on any device (the Mac's chip timer shows no difference above the noise: 8.8 ms with the street meshes, 9.0 ms without);
`npm run check:devices`; old phones; Firefox and Safari; the look at 08:40 and at dusk (only 11:00 and the night); the pictures of the final test run on "low".
If the time on the Surface is not near 20 ms at "lowest" after this, the next step is a plainer weak level: the weak `far` is 8,700 triangles, of which the
bridges are 2,700, the crossing 1,700 and Lot 10 1,300; the old main had 3,400.

## 23. Joined with `main` of 27 December (issue 27)

`fix-street-lot10` is merged (Pintu D and the north wall of Lot 10 as `main` has them), and the patch of 22.6 is applied, so it is no longer a proposal.
**The aim of 330,000 triangles on "medium" is not met.** *(It is since 28 December 2026: at most 255,000 in the street and 317,000 on the platform, with the same look,
see [triangles](triangles.md).)*

Counted with `node scripts/weigh.mjs medium lowest` (1024 × 768, 11:00, pace held, in the cloud), main picture and shadows, biggest of eight directions.
The counts of 22 are from an older `main` and another computer.

| Level | Place | `main` (`0456809`) | with issue 27 |
| --- | --- | ---: | ---: |
| medium | street (x −60, z 1270) | 425,875 | 366,964 |
| medium | platform, left | 448,138 | 396,073 |
| medium | platform, right | 448,138 | 397,476 |
| lowest | street | 141,601 | 138,495 |
| lowest | platform, left and right | 155,628 | 152,522 |

- In the biggest direction the street parts of this place are 45,800 of the street picture and 52,700 to 54,100 of the platform picture. All the rest
  (the city about 267,000 to 277,000, the stations) is **321,000 at the street and 343,000 on the platform**: on the platform it is over the aim without any street.
- Tried, not kept: pieces of at most 1,200 instead of 2,500 triangles (street 362,000, platform 391,000 to 393,000, about 30 more calls); no shadow of the sun for
  `near` (street 355,000, platform 384,000 to 385,000, a change of the look).
- Pictures: `scripts/views/bukitbintang-street.json` (21 views), `main` against this branch, at 11:00 and 23:00. On "medium" at most 0.8 % of the dots of a view
  differ, on "lowest" at most 3.8 % (the leaning banners that weak devices no longer get).
- Ready to measure on the Surface ("lowest"). No time was measured.
