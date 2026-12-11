'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {AvailabilityCache} = require('./availability');

function fixture() {
    let time = 0;
    const cache = new AvailabilityCache({capacity: 2, ttlMs: 10, now: () => time});
    return {cache, at: value => { time = value; }};
}

test('a late response cannot resurrect a slot after a calendar change', () => {
    const {cache} = fixture();
    const first = cache.begin('A');
    const next = cache.begin('A');
    assert.equal(next({revision: 3, available: false}), true);
    assert.equal(first({revision: 2, available: true}), false);
    assert.equal(cache.get('A'), false);
    cache.advance(1);
    assert.equal(cache.get('A'), false);
    cache.advance(4);
    assert.equal(cache.get('A'), undefined);
});

test('delay consumes lifetime, reads do not extend the deadline', () => {
    const {cache, at} = fixture();
    const save = cache.begin('A');
    at(8);
    assert.equal(save({revision: 0, available: true}), true);
    at(9);
    assert.equal(cache.get('A'), true);
    at(10);
    assert.equal(cache.get('A'), undefined);
    assert.equal(save({revision: 0, available: true}), false);
});

test('an expired new revision invalidates old data without supplying a fresh answer', () => {
    const {cache, at} = fixture();
    const slow = cache.begin('A');
    at(7);
    cache.begin('B')({revision: 4, available: true});
    at(10);
    assert.equal(slow({revision: 5, available: false}), false);
    assert.equal(cache.get('A'), undefined);
    assert.equal(cache.get('B'), undefined);
});

test('same-revision replies arriving in reverse order keep the fresher request', () => {
    const {cache, at} = fixture();
    const old = cache.begin('A');
    at(6);
    cache.begin('A')({revision: 8, available: true});
    assert.equal(old({revision: 8, available: true}), false);
    at(10);
    assert.equal(cache.get('A'), true);
    assert.throws(() => cache.begin('A')({revision: 8, available: false}), /Conflicting/);
});

test('LRU eviction cannot reset the revision', () => {
    const {cache} = fixture();
    const insert = key => cache.begin(key)({revision: 8, available: true});
    const late = cache.begin('B');
    insert('A');
    insert('B');
    assert.equal(cache.get('A'), true);
    insert('C');
    assert.equal(late({revision: 7, available: true}), false);
    assert.equal(cache.get('B'), undefined);
    assert.equal(cache.get('C'), true);
});

test('bad inputs leave known data untouched and clock regression is explicit', () => {
    const {cache, at} = fixture();
    assert.throws(() => new AvailabilityCache({capacity: 2, ttlMs: 0}), RangeError);
    const write = cache.begin('A');
    write({revision: 7, available: true});
    assert.throws(() => write({revision: 8, available: 'yes'}), TypeError);
    assert.throws(() => cache.advance(-1), RangeError);
    at(5);
    assert.equal(cache.get('A'), true);
    at(4);
    assert.throws(() => cache.get('A'), /backwards/);
});
