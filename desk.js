'use strict';

const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {AvailabilityCache} = require('./availability');

// The Java calendar emits one row per successful query. Reject extra records.
function parseReply(text) {
    const fields = text.replace(/\r?\n$/, '').split('\t');
    const [version, room, start, duration, flag] = fields;
    const revision = Number(version);
    const minutes = Number(duration);
    if (fields.length !== 5 || !/^(0|[1-9]\d*)$/.test(version) || !Number.isSafeInteger(revision) ||
        !/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(room) ||
        !/^[1-9]\d{0,3}$/.test(duration) || minutes > 1440 ||
        !['true', 'false'].includes(flag)) {
        throw new TypeError('Expected revision, room, UTC start, minutes and availability in one TSV row');
    }
    if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:00Z$/.test(start) || !Number.isFinite(Date.parse(start)) ||
        new Date(start).toISOString() !== start.replace('Z', '.000Z')) {
        throw new TypeError('Expected a valid UTC time at minute precision');
    }
    return {revision, room, start, minutes, available: flag === 'true'};
}

function keyFor({room, start, minutes}) {
    return JSON.stringify([room, start, minutes]);
}

function display(value) {
    if (value === undefined) return 'Unknown. Refresh the calendar.';
    return value ? 'Free in this snapshot. Recheck before confirming.' : 'Occupied. Offer another slot.';
}

// Both requests are in flight when the calendar changes. Replay arrivals in reverse order.
function replay(earlierText, laterText) {
    const earlier = parseReply(earlierText);
    const later = parseReply(laterText);
    const slot = keyFor(earlier);
    if (keyFor(later) !== slot) throw new Error('Replies describe different slots');
    if (earlier.revision >= later.revision) throw new Error('Provide the older revision first');
    let t = 0;
    const cache = new AvailabilityCache({capacity: 2, ttlMs: 5000, now: () => t});
    const log = [];
    function record(event, accepted = null) {
        log.push({elapsedMs: t, event, accepted, message: display(cache.get(slot))});
    }
    const oldReply = cache.begin(slot);
    t = 100;
    const newReply = cache.begin(slot);
    t = 200;
    record('Revision ' + later.revision + ' arrived', newReply(later));
    t = 400;
    record('Late revision ' + earlier.revision + ' arrived', oldReply(earlier));
    t = 5100;
    record('The five-second window closed');
    return {room: later.room, start: later.start, minutes: later.minutes, log};
}

if (require.main === module) {
    const args = process.argv.slice(2);
    try {
        if (args.length !== 0 && args.length !== 2) throw Error('Usage: node desk.js [BEFORE.tsv AFTER.tsv]');
        const inputs = args.length ? args : ['before', 'after'].map(name => join(__dirname, 'examples', name + '.tsv'));
        const report = replay(...inputs.map(path => readFileSync(path, 'utf8')));
        console.log(report.room + ' · ' + report.start + ' · ' + report.minutes + ' min');
        for (const row of report.log) {
            const decision = row.accepted === null ? '' : row.accepted ? ' (accepted)' : ' (ignored)';
            console.log(row.elapsedMs + ' ms · ' + row.event + decision + ' · ' + row.message);
        }
    } catch (error) {
        console.error('Cannot replay availability. ' + error.message);
        process.exitCode = 2;
    }
}

module.exports = {parseReply, replay};
