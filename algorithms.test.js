'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {twoSum, twoSum2} = require('./TwoSum');
const {LruCache} = require('./lru');

function reference(nums, target) {
    for (let j = 1; j < nums.length; j++) {
        for (let i = 0; i < j; i++) {
            if (nums[i] + nums[j] === target) return [i, j];
        }
    }
}

test('compare both implementations with all short arrays over five integers', () => {
    let cases = 0;
    function visit(arr) {
        for (let target = -5; target <= 5; target++) {
            const expected = reference(arr, target);
            assert.deepEqual(twoSum(arr, target), expected);
            assert.deepEqual(twoSum2(arr, target), expected);
            cases++;
        }
        if (arr.length < 5) {
            for (let n = -2; n <= 2; n++) visit([...arr, n]);
        }
    }
    visit([]);
    assert.equal(cases, 42966);
});

for (const fn of [twoSum, twoSum2]) {
    test(fn.name + ' handles boundaries, duplicates and immutable input', () => {
        const m = Number.MAX_SAFE_INTEGER;
        assert.deepEqual(fn(Object.freeze([2, 2, 5]), 7), [0, 2]);
        assert.deepEqual(fn([m, -m], 0), [0, 1]);
        assert.equal(fn([m], -m), undefined);
        for (const bad of [NaN, 0.1, '1', m + 1, Infinity]) {
            assert.throws(() => fn([1, 2, bad], 3), TypeError);
            assert.throws(() => fn([], bad), TypeError);
        }
    });
}

test('reading a cached value refreshes its position', () => {
    const cache = new LruCache(2).set('A', 0).set('B', 2);
    assert.equal(cache.get('A'), 0);
    cache.set('C', 3);
    assert.equal(cache.has('A'), true);
    assert.equal(cache.has('B'), false);
});

test('presence checks leave order intact, writes refresh it', () => {
    const cache = new LruCache(2).set('A', 1).set('B', 2);
    cache.has('A');
    cache.set('C', 3);
    assert.equal(cache.has('A'), false);
    cache.set('B', 4).set('D', 5);
    assert.equal(cache.has('C'), false);
    assert.equal(cache.get('B'), 4);
    assert.equal(cache.size, 2);
});

test('capacity one, object identity and undefined values', () => {
    assert.throws(() => new LruCache(0), RangeError);
    const key = {};
    const cache = new LruCache(1).set(key, undefined);
    assert.equal(cache.has(key), true);
    assert.equal(cache.has({}), false);
    cache.set('other', 1);
    assert.equal(cache.has(key), false);
});
