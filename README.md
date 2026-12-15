# Room availability cache · JavaScript

[Portfolio in one minute](https://simplyharbans.github.io/#overview) · [When an old decision stops applying](https://simplyharbans.github.io/blog/first-note/)

<a id="keep-an-older-reply-from-overwriting-new-availability"></a>

## What happens when yesterday’s answer arrives last?

The newer calendar says Birch is booked. An older reply arrives later and says it is free. I use a revision to decide which answer can win and an expiry to decide how long I can use it.

[Read the cache](availability.js) · [Check the race](availability.test.js) · [Compare with equipment forecasting](https://simplyharbans.github.io/ai-engineering/?events=delayed&logic=arrival#walkthrough)

An expired result is unknown. Reusing an older result would let transport timing decide what the coordinator promises.

[Generate the two schedules](https://github.com/SimplyHarbans/room-conflict-checker#reproduce-a-delayed-reply) · [Test a stale retrieval result](https://simplyharbans.github.io/lab/#cache)

## Reproduce the delayed reply

After both messages, revision 12 must win even when 11 arrived last. Once the clock passes expiry, availability must be unknown.

Run this offline [Timbre](https://github.com/SimplyHarbans/timbre-studio) example using Node.js 20 or later. It uses a simulated clock so you can reproduce the exact expiry without a network connection.

```sh
node desk.js
node --test
```

| Elapsed time | Calendar evidence | What the coordinator sees |
| --- | --- | --- |
| 200 ms | Revision 12 arrived first | Occupied. Offer another slot. |
| 400 ms | Revision 11 arrived late and said free | Occupied. Ignore the old reply. |
| 5,100 ms | Five seconds since the newer search began | Unknown. Refresh the calendar. |

## Replay a different calendar

The [Room Conflict Checker](https://github.com/SimplyHarbans/room-conflict-checker#reproduce-a-delayed-reply) generates the two [sample replies](examples) from dated room schedules. Run its query commands with the same room, start and duration against two revisions of the same calendar. Pass the older file first.

```sh
node desk.js examples/before.tsv examples/after.tsv
```

Each UTF-8 file holds one tab-separated row with revision, room, UTC start, duration in minutes and `true` or `false`. The replay rejects invalid timestamps, different slots or a non-increasing revision and exits with code 2. It trusts the caller to use the same calendar. It cannot detect a later booking until the caller supplies a change or the answer expires. Always ask the calendar again before committing a reservation.

## Use the cache directly

```js
const {AvailabilityCache} = require('./availability');
const desk = new AvailabilityCache({capacity: 50, ttlMs: 5000});
const slot = 'Loft/2026-09-18T09:00Z/60min';
const earlier = desk.begin(slot);
const later = desk.begin(slot);
later({revision: 12, available: false});
earlier({revision: 11, available: true}); // ignored
desk.get(slot); // false while fresh
desk.advance(13); // the server announces a calendar change
desk.get(slot); // undefined, request fresh data
```

The [availability cache](availability.js) wraps the LRU below. Use one instance per calendar, a stable key for every distinct query, and a single increasing revision shared by that calendar. A change discards all entries, even for other rooms. This conservative choice prevents an evicted key from accepting an older revision without keeping an unbounded list of previously seen keys.

Call `begin` as the request leaves the client. Expiry includes network delay. A cache miss returns `undefined`, so a known occupied slot remains distinct from an unknown one. Callers must discard replies the callback rejects. Always recheck the slot at reservation time. The [tests](availability.test.js) use an injected clock to reproduce arrivals out of order and expiry at the exact deadline.

## Pair lookup and eviction

A pair search needs the oldest matching index. A cache needs the most recently read key. In both problems the choice of *when to update the collection* determines the answer.

## Run locally

Use Node.js 20 or later. No package installation is required.

```sh
node --test
```

## Try the examples

```js
const {twoSum, twoSum2} = require('./TwoSum');
const {LruCache} = require('./lru');

twoSum([2, 2, 5], 7);   // [0, 2]
twoSum2([3, 3], 6);     // [0, 1]

const cache = new LruCache(2).set('A', 0).set('B', 2);
cache.get('A');         // 0, refreshes A
cache.set('C', 3);
cache.has('B');         // false
```

| Implementation | Decision | Cost |
| --- | --- | --- |
| [Two Sum](TwoSum.js) | Compare a Map of observed values to an object of needed complements. Preserve the earliest match. | Expected O(n) time and O(n) extra space |
| [Least recently used cache](lru.js) | Refresh on read and write. A presence check leaves the order unchanged. Evict the oldest entry on overflow. | Bounded by the requested number of entries |

The pair functions accept safe integers and return `undefined` when there is no pair. The cache accepts any Map key, including objects, and uses `has` to distinguish missing entries from stored undefined values. It is process-local and has no expiry policy.

[Tests](algorithms.test.js) compare both searches with a nested loop across 42,966 input and target combinations. They also check duplicate values, range limits, key identity and cache eviction order.

Explore the corresponding [Java](https://github.com/SimplyHarbans/room-conflict-checker) and [Python](https://github.com/SimplyHarbans/timbre-acceptance) examples.

---

[Harbans Singh Grewal](https://github.com/SimplyHarbans) · [Software Delivery Intelligence](https://simplyharbans.github.io/ai-engineering/#walkthrough) · [Studio architecture](https://simplyharbans.github.io/timbre/) · [All components](https://simplyharbans.github.io/#projects) · [Engineering blog](https://simplyharbans.github.io/blog/) · [CV](https://simplyharbans.github.io/cv/)
