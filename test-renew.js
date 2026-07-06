// Run with: node test-renew.js
const M = require('./renew-model.js');

let passed = 0, failed = 0;
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) passed++;
  else { failed++; console.error(`FAIL ${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`); }
}

const T = '2026-07-06';

check('daysUntil future', M.daysUntil('2026-07-20', T), 14);
check('daysUntil past', M.daysUntil('2026-07-01', T), -5);
check('daysUntil same', M.daysUntil(T, T), 0);
check('daysUntil year boundary', M.daysUntil('2027-01-01', '2026-12-31'), 1);

check('bucket overdue', M.bucket('2026-07-05', T), 'overdue');
check('bucket today = soon', M.bucket(T, T), 'soon');
check('bucket 30 = soon', M.bucket('2026-08-05', T), 'soon');
check('bucket 31 = ok', M.bucket('2026-08-06', T), 'ok');
check('bucket custom window', M.bucket('2026-07-10', T, 3), 'ok');

const items = [
  { name: 'ok', expiry: '2026-12-01' },
  { name: 'overdue', expiry: '2026-06-01' },
  { name: 'soon', expiry: '2026-07-15' }
];
check('sortByUrgency', M.sortByUrgency(items, T).map(i => i.name), ['overdue', 'soon', 'ok']);
check('sort no mutation', items[0].name, 'ok');
check('summarize', M.summarize(items, T), { overdue: 1, soon: 1, ok: 1 });

check('validate ok', M.validate({ name: 'License', expiry: '2026-09-01' }), []);
check('validate bad', M.validate({ name: '', expiry: '9/1/26' }), ['name', 'expiry']);

const ics = M.icsReminder({ id: 'r1', name: 'Car insurance', expiry: '2026-08-01' }, 14);
check('ics lead date', ics.indexOf('DTSTART;VALUE=DATE:20260718') > -1, true);
check('ics summary', ics.indexOf('SUMMARY:Renew: Car insurance (expires 2026-08-01)') > -1, true);
check('ics uid', ics.indexOf('UID:r1@renewal-reminder') > -1, true);
check('ics lead crosses month', M.icsReminder({ name: 'x', expiry: '2026-07-05' }, 14).indexOf('DTSTART;VALUE=DATE:20260621') > -1, true);

check('label overdue', M.label(-3), '3 days overdue');
check('label today', M.label(0), 'expires today');
check('label tomorrow', M.label(1), 'expires tomorrow');
check('label future', M.label(45), 'in 45 days');

console.log(`renewal-reminder: ${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
