# Room availability cache · JavaScript

<a id="keep-an-older-reply-from-overwriting-new-availability"></a>

<a id="what-happens-when-yesterdays-answer-arrives-last"></a>

## Can a late reply reopen a booked room?

A coordinator checks Birch for an hour at 08:00 UTC. Revision 12 says the room is occupied. Revision 11 arrives later and says it is free. The cache keeps the newer answer until it expires, then tells the coordinator to refresh.

[Try the Studio booking demo](https://simplyharbans.github.io/workspace/#/demo) · [Explore all demos](https://simplyharbans.github.io/#demos) · [Compare a late equipment event](https://simplyharbans.github.io/ai-engineering/?events=delayed&logic=arrival#walkthrough)

## Reproduce the delayed reply

Run this standalone study from the repository root with Node.js 20 or later. It uses a simulated clock and needs no dependencies or network connection.

```sh
node desk.js
node --test
```

| Elapsed | Calendar event | Desk decision |
| --- | --- | --- |
| 200 ms | Revision 12 arrives | Occupied. Offer another slot. |
| 400 ms | Revision 11 arrives | Ignore it. Birch stays occupied. |
| 5,100 ms | Five seconds since the newer query started | Unknown. Refresh the calendar. |

## Why keep a revision and an expiry?

A revision settles which reply wins. Expiry limits how long the desk can rely on it. The newer request starts at 100 ms, so 100 ms of its lifetime has already elapsed when its reply arrives. Reading the entry refreshes its place in the eviction queue without extending the deadline.

One [test](availability.test.js) sends an **expired reply with a higher revision**. The desk learns that the calendar changed, even though the reply is too old to display. It discards every older answer and leaves both rooms unknown. Clearing unrelated slots costs extra reads, but one calendar-wide revision still protects evicted keys from late replies.

## Replay a different calendar

Use the [Java calendar checker](https://github.com/SimplyHarbans/room-conflict-checker#reproduce-a-delayed-reply) to generate two replies to the same query. Pass the older file first. The [replay](desk.js) delivers it last.

```sh
node desk.js examples/before.tsv examples/after.tsv
```

Each [sample](examples) contains one UTF-8 tab-separated row with revision, room, UTC start, minutes and availability. Mismatched slots, invalid timestamps and revisions that fail to increase cause exit 2. The caller must use the same calendar for both files.

## Use the cache directly

Use one [AvailabilityCache](availability.js) per calendar. Include room, start and duration in each key. All changes to that calendar must share an increasing revision.

```js
const {AvailabilityCache} = require('./availability');
const desk = new AvailabilityCache({capacity: 50, ttlMs: 5000});
const slot = 'Birch/2026-09-18T08:00Z/60min';
const earlier = desk.begin(slot);
const later = desk.begin(slot);
later({revision: 12, available: false});   // true, accepted
earlier({revision: 11, available: true});  // false, ignored
desk.get(slot);                           // false, occupied
desk.advance(13);
desk.get(slot);                           // undefined, refresh
```

The callback reports whether the cache accepted the reply. Only `get` reports availability. A cached `true` still requires a fresh check when reserving the room.

## Pair lookup and eviction

The underlying [LRU](lru.js) evicts the least recently used entry. Reads and writes refresh the key, while `has` leaves its position unchanged. The [pair searches](TwoSum.js) preserve the earliest matching index instead. The [tests](algorithms.test.js) compare both searches against a nested loop over 42,966 input and target combinations.

---

[Booking service](https://github.com/SimplyHarbans/timbre-studio) · [Independent checks](https://github.com/SimplyHarbans/timbre-acceptance) · [Try scoped answer caching](https://simplyharbans.github.io/lab/#cache)

[Portfolio in one minute](https://simplyharbans.github.io/#overview) · [When an old decision stops applying](https://simplyharbans.github.io/blog/first-note/)

[Harbans Singh Grewal](https://github.com/SimplyHarbans) · [Software Delivery Intelligence](https://simplyharbans.github.io/ai-engineering/#walkthrough) · [Studio architecture](https://simplyharbans.github.io/timbre/) · [All components](https://simplyharbans.github.io/#projects) · [Engineering blog](https://simplyharbans.github.io/blog/) · [CV](https://simplyharbans.github.io/cv/)
