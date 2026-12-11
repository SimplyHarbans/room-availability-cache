'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {parseReply, replay} = require('./desk');

const fixture = name => readFileSync(join(__dirname, 'examples', name + '.tsv'), 'utf8');
const first = fixture('before');
const last = fixture('after');

test('a late free reply cannot reopen a newly occupied room', () => {
    const report = replay(first, last);
    assert.equal(report.room, 'Birch');
    assert.deepEqual(report.log.map(item => item.accepted), [true, false, null]);
    assert.match(report.log[0].message, /^Occupied/);
    assert.equal(report.log[0].message, report.log[1].message);
    assert.equal(report.log[2].elapsedMs, 5100);
    assert.match(report.log[2].message, /^Unknown/);
});

test('a cancellation can reopen a room but cannot promise a reservation', () => {
    const {log} = replay(first.replace('true', 'false'), last.replace('false', 'true'));
    assert.match(log[1].message, /Free.*Recheck/);
    assert.match(log[2].message, /^Unknown/);
});

test('different resources, dates or durations are different questions', () => {
    for (const reply of [last.replace('Birch', 'Cedar'), last.replace('09-18', '09-19'),
        last.replace('60', '30')]) {
        assert.throws(() => replay(first, reply), /different slots/);
    }
    assert.throws(() => replay(last, first), /older revision/);
    assert.throws(() => replay(last, last), /older revision/);
});

test('a malformed, partial or ambiguous reply must not be displayed', () => {
    for (const reply of [first + first, first + '\n', first.replace('11', '9007199254740992'),
        first.replace('11', '011'), first.replace('Birch', 'Birch '), first.replace('09-18', '02-30'),
        first.replace('08:00', '24:00'), first.replace('Z', ''), first.replace('60', '0'),
        first.replace('60', '1441'), first.replace('true', 'yes'), '']) {
        assert.throws(() => parseReply(reply), TypeError);
    }
    assert.deepEqual(parseReply(first.replace('\n', '\r\n')), parseReply(first));
});
