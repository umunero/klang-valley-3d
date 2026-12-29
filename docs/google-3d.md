# Google's 3D city as a reference

Looked up on 29 December 2026. The owner asked whether Google's 3D buildings (Photorealistic 3D Tiles, seen in the glider [Luncur Dunia 3D](https://glidesim.pages.dev/)) can be used here,
and then: "no need, since it cannot copy and build on my code there". So they are **not built in**. They are a reference: **Google may make us ask "is this wrong?", but another source has to tell us "what is right".**

This is how we read [Google's rules for its tiles](https://developers.google.com/maps/documentation/tile/policies). It is not advice from a lawyer. The rules do not speak about comparing by eye.

| What | Allowed here? |
| --- | --- |
| Look at a place in Google Earth or Google Maps to get to know it | yes |
| See there that something in our city looks wrong, then look it up in another source and mend it from that one | yes, and name that source |
| Measure heights, places or shapes in it and put them into our map | no: that takes data out of it |
| Copy fronts, colours, textures or models from it | no: that makes something new out of Google's content |
| Let a program compare our city with their tiles | no: only showing them as a map is allowed |
| Save the tiles, or pictures of them, in the repository | no |

## Where the right answer comes from

- **Place and outline:** OpenStreetMap. Do not correct OpenStreetMap from Google either: it does not accept that.
- **Height:** a published height with its page, in `scripts/heights/towers.json`, see [handover/heights.md](handover/heights.md).
- **Fronts and entrances:** photos that the owner took.
- **Heights measured from satellites:** Google Open Buildings 2.5D Temporal, which the city already uses. It is another thing than the 3D tiles, with an open licence, see [NOTICE.md](../NOTICE.md).

Google's pictures can be old, too. A difference does not always mean that our city is wrong.

## Checking a place

1. Look whether Google has 3D buildings there: [map of the areas](https://developers.google.com/maps/documentation/javascript/3d/coverage). Malaysia is [on the list](https://developers.google.com/maps/documentation/tile/coverage),
   but not tried: KLCC, KL Sentral and Bukit Bintang.
2. Compare by eye: is a tower missing, much too high or too low, or turned the wrong way?
3. Write down only the question, such as "the tower beside the station looks too low". No numbers from Google.
4. Look for the answer in the sources above. If there is none, ask the owner for a photo.

## Why it is not the city itself

- It is made mostly from the air: good from above, blurred at eye level, and without the insides of stations.
- Houses, roads, trees and stations are one surface. Ours would stand in the middle of theirs.
- It needs a key with a payment account, and always the internet. On 29 December 2026: 1,000 starts a month are free, then 6 US dollars for 1,000 ([prices](https://developers.google.com/maps/billing-and-pricing/pricing)).

## Open: Street View

Some notes in [places/](places/) name Google Street View as a source for fronts and colours, for example [lalaport.md](places/lalaport.md), [timessquare.md](places/timessquare.md) and [cochrane.md](places/cochrane.md).
Street View is Google's content as well, so the same question stands there. Nothing was changed. The owner decides whether these places are checked again with other photos.
