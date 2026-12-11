'use strict';
const {LruCache} = require('./lru');

function checkNumber(value, name) {
    if (!Number.isSafeInteger(value) || value < 0) {
        throw new RangeError(name + ' must be a nonnegative safe integer');
    }
}

/** A bounded view of one calendar. The server assigns a new revision on every change. */
class AvailabilityCache {
    #entries;
    #ttl;
    #now;
    #revision = -1;
    #lastTime = 0;

    constructor({capacity, ttlMs, now = () => Math.floor(performance.now())}) {
        this.#entries = new LruCache(capacity);
        checkNumber(ttlMs, 'ttlMs');
        if (!ttlMs) throw new RangeError('ttlMs must be positive');
        if (typeof now !== 'function') throw new TypeError('now must be a function');
        this.#ttl = ttlMs;
        this.#now = now;
    }

    #time() {
        const time = this.#now();
        checkNumber(time, 'Clock');
        if (time < this.#lastTime) throw new RangeError('Clock moved backwards');
        this.#lastTime = time;
        return time;
    }

    // Keep one high-water mark even after the LRU evicts a slot.
    advance(revision) {
        checkNumber(revision, 'Revision');
        if (revision > this.#revision) {
            this.#entries.clear();
            this.#revision = revision;
        }
    }

    // Capture elapsed time locally. A slow response must spend part of its lifetime in transit.
    begin(key) {
        const started = this.#time();
        return ({revision, available}) => {
            if (typeof available !== 'boolean') throw new TypeError('Expected a boolean');
            const time = this.#time();
            this.advance(revision);
            if (revision < this.#revision || time - started >= this.#ttl) return false;
            const previous = this.#entries.peek(key);
            if (previous && previous.started > started) return false;
            if (previous && previous.available !== available) {
                throw new Error('Conflicting availability at the same calendar revision');
            }
            this.#entries.set(key, {started, available});
            return true;
        };
    }

    get(key) {
        const time = this.#time();
        const entry = this.#entries.peek(key);
        if (!entry) return undefined;
        if (time - entry.started >= this.#ttl) {
            this.#entries.delete(key);
            return undefined;
        }
        return this.#entries.get(key).available;
    }
}

module.exports = {AvailabilityCache};
