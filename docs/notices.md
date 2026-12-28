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
3. Press "Commit changes". The site shows it about two minutes later, an open page within some minutes more, when a trip is looked up.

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
