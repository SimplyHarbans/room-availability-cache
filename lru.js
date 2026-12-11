'use strict';

/** A capacity bound is about memory. Expiration and persistence are separate policies. */
class LruCache {
    #items = new Map();
    #capacity;

    constructor(capacity) {
        if (!Number.isSafeInteger(capacity) || capacity < 1) {
            throw new RangeError('Expected a positive integer capacity');
        }
        this.#capacity = capacity;
    }

    get size() { return this.#items.size; }
    has(key) { return this.#items.has(key); }
    peek(key) { return this.#items.get(key); }
    delete(key) { return this.#items.delete(key); }
    clear() { this.#items.clear(); }

    get(key) {
        if (!this.has(key)) return undefined;
        const value = this.#items.get(key);
        this.#items.delete(key);
        this.#items.set(key, value);
        return value;
    }

    set(key, value) {
        this.#items.delete(key);
        this.#items.set(key, value);
        if (this.size > this.#capacity) {
            this.#items.delete(this.#items.keys().next().value);
        }
        return this;
    }
}

module.exports = {LruCache};
