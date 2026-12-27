# Doors of malls: bridges and tunnels that begin in the ticket hall

For [issue 35](https://github.com/umunero/klang-valley-3d/issues/35), 27 December 2026.

A trip to one of these places leads through a door of the ticket hall, not down to the street:

| From | By | To |
| --- | --- | --- |
| Bukit Bintang, monorail | bridge | Lot 10 |
| Bukit Bintang, monorail | bridge | Sungei Wang |
| Abdullah Hukum | bridge | KL Eco City, and on to Mid Valley |
| Bandar Utama | bridge | 1 Utama |
| Bandar Utama | bridge | 1 Powerhouse |
| Cochrane | tunnel | MyTOWN, and on to IKEA Cheras |
| KLCC | tunnel | Suria KLCC |
| KLCC | door in the hall | Avenue K |

## How it works

- **The list** is `shared/doors.js`: the station, the name of the door, the way, and circles around the places behind it. A trip ends at the door
  when its goal lies in such a circle. So a food court in Lot 10 and a click on the map work too.
- **Planner:** `byDoor()` makes one leg for it, `part: 'out'` with `to.door` (the number of the door) in place of `to.exit`. There is no leg in the street after it.
- **Lesson:** the last step says "Do not go out to the street. Take the bridge to Lot 10", and the door is on the sign with the exits, to be chosen.
- **Guide:** `toMall()` leads through a hall above the street and over the bridge (the points are from `toMall()` in `src/transit/stations.js`), `Hall.next()` through
  a hall below it. Who is on the wrong bridge is led back through the hall. Who is down in the street gets a way through the street.
- **Search:** the names of the places are found also where the map has none ("Mid Valley" gave a bus stop before).
- **Test:** `tests/malls.test.js` walks each way from every platform, between the real walls.

A new one: put it into the list. In a hall above the street its door has to be in `doors` of the file of the station and its bridge in `links`.

## What is open

- The game ends at the doors: one cannot go into a mall. To Mid Valley the guide stops at KL Eco City and says "Go on through the building".
- **The way back:** a trip that begins at a mall still begins in the street. A trip that is only a walk, from the street in front of the station, goes through the street too.
- The circles of KL Eco City, Mid Valley and 1 Utama are drawn by eye. The 220 m from KL Eco City to Mid Valley are the corridor (144 m) and the second bridge
  (76 m) of [places/abdullahhukum.md](../places/abdullahhukum.md).
- Not in the list: the link from Hang Tuah to LaLaport and the bridge from Maluri to Sunway Velocity.
