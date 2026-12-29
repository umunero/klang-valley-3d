# Notices about real trains

Klang Valley 3D can say that a train is down or that there is maintenance. **Nothing is shown until the owner puts it into
[public/notices.json](../public/notices.json).** There is no official feed for disruptions that could be read by itself (looked for on 28 December 2026):
Rapid KL announces them on its social media and in the app MyRapid PULSE.

| Kind | Where it comes from | What travellers see |
|---|---|---|
| `official` | an announcement of Rapid KL or Express Rail Link, always with its link | "Official", the time and the link. From 7 days before it starts |
| `report` | a traveller, by "Report a problem on GitHub" | "Reported by travellers, not confirmed" and when it was seen |

They stand on the start page, and at every trip that uses that part of the line, in the lesson and in the route planner. Trips and times stay as they are:
the planner does not lead around a disruption.

## Show a notice

1. A report comes in as an [issue](https://github.com/umunero/klang-valley-3d/issues) that starts with `[Report]`. Check it first.
2. Open [notices.json on GitHub](https://github.com/umunero/klang-valley-3d/edit/main/public/notices.json) and write the notice between the brackets. Several have a comma in between.
3. Read it through once more: **it also wakes the phones** that asked for [notifications](notifications.md) about this line. When the words or times are corrected later, they are woken again.
4. Press "Commit changes". The site shows it about two minutes later, an open page within some minutes more, when a trip is looked up.

Or tell Claude: "show report 90".

An example, not a real notice:

```json
{
  "notices": [
    {
      "kind": "official",
      "what": "maintenance",
      "line": "KJ",
      "stations": ["KJ10", "KJ15"],
      "text": "No trains on this part. Free buses run.",
      "from": "2027-01-03 23:00",
      "to": "2027-01-04 05:00",
      "link": "https://myrapid.com.my"
    },
    {
      "kind": "report",
      "what": "down",
      "line": "AG",
      "text": "A train stands still, long wait.",
      "from": "2027-01-03 08:15"
    }
  ]
}
```

| Word | Meaning |
|---|---|
| `what` | `maintenance`, `down`, `delay`, `crowded`, `lift`, `closed` or `other` |
| `line` | `KJ`, `AG`, `SP`, `SA`, `KG`, `PY`, `MR` or `KT` |
| `stations` | one code, or the first and the last one of a part. Leave it out for the whole line |
| `text` | up to 300 letters. No names of people |
| `from`, `to` | time in Malaysia. Without `to` a report goes away after 2 hours, an official notice after 24 hours |
| `link` | the announcement. An official notice needs it |

A notice goes away by itself when its time is over. To take it away earlier, delete it from the file.

If something is wrong in the file, GitHub does not publish it, the site stays as it was, and the run under "Actions" says what is wrong.
The same check on a computer: `node --test tests/notices.test.js`.

## Saved trips

"Save this trip" stands in the lesson and at each way in the route planner. Up to 8 trips are kept, **only on the device of the traveller**, and whoever clears the data of the browser loses them.
They stand on the start page, with a button to delete each. Nothing is sent anywhere, unless the traveller switches notifications on: then our server gets the lines of these trips and an address that
wakes the device, but not the trips, see [what it knows](notifications.md#how-it-works).

- **The pop-up** comes when Klang Valley 3D is opened, or comes back to the front, and a notice touches a saved trip on the way that was chosen. It tells each notice once when it is announced, and
  once more when it begins. A notice whose words or times were changed counts as new.
- The start page shows "See the notice" at the trip as long as the notice lasts.
- The way back is another trip: who rides both ways saves both.
- For news while Klang Valley 3D is closed, see [notifications.md](notifications.md).

The code: `src/transit/saved.js` and `src/ui/trips.js`.
