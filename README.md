# JavaScript collections · lookup and eviction

A pair search needs the oldest matching index. A cache needs the most recently read key. In both problems the choice of *when to update the collection* determines the answer.

## Run locally

Use Node.js 20 or later. No package installation is required.

```sh
node --test algorithms.test.js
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

Explore the corresponding [Java](https://github.com/SimplyHarbans/DataStructures_DesignPatterns_Java) and [Python](https://github.com/SimplyHarbans/DataStructures_DesignPatterns_Python3) examples.
