'use strict';

// Limit inputs to integers whose representation is exact in a JS Number.
function validate(nums, target) {
    if (!Array.isArray(nums) || !Number.isSafeInteger(target)) {
        throw new TypeError('Expected an array and a safe integer target');
    }
    for (const value of nums) {
        if (!Number.isSafeInteger(value)) throw new TypeError('Expected safe integers');
    }
}

function twoSum(nums, target) {
    validate(nums, target);
    const seen = new Map();
    for (const [j, n] of nums.entries()) {
        const other = target - n;
        if (seen.has(other)) return [seen.get(other), j];
        if (!seen.has(n)) seen.set(n, j);
    }
    return undefined;
}

// Same result, with the lookup reversed. Keys are the numbers still needed.
function twoSum2(nums, target) {
    validate(nums, target);
    const needed = Object.create(null);
    for (const [j, n] of nums.entries()) {
        if (needed[n] !== undefined) return [needed[n], j];
        const other = target - n;
        if (needed[other] === undefined) needed[other] = j;
    }
    return undefined;
}

if (typeof module !== 'undefined') module.exports = {twoSum, twoSum2};
