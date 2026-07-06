// Pure expiry logic for Renewal Reminder. Browser (window.RenewModel) and Node (module.exports).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.RenewModel = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function daysUntil(dateIso, todayIso) {
    var a = dateIso.split('-'), b = todayIso.split('-');
    var da = Date.UTC(+a[0], +a[1] - 1, +a[2]);
    var db = Date.UTC(+b[0], +b[1] - 1, +b[2]);
    return Math.round((da - db) / 86400000);
  }

  // bucket: overdue (<0), soon (0..soonDays), ok (>soonDays)
  function bucket(dateIso, todayIso, soonDays) {
    var d = daysUntil(dateIso, todayIso);
    if (d < 0) return 'overdue';
    if (d <= (soonDays == null ? 30 : soonDays)) return 'soon';
    return 'ok';
  }

  function sortByUrgency(items, todayIso) {
    return (items || []).slice().sort(function (a, b) {
      return daysUntil(a.expiry, todayIso) - daysUntil(b.expiry, todayIso);
    });
  }

  function summarize(items, todayIso, soonDays) {
    var s = { overdue: 0, soon: 0, ok: 0 };
    (items || []).forEach(function (it) { s[bucket(it.expiry, todayIso, soonDays)]++; });
    return s;
  }

  function validate(it) {
    var errs = [];
    if (!it.name || !String(it.name).trim()) errs.push('name');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(it.expiry || '')) errs.push('expiry');
    return errs;
  }

  function icsEscape(s) {
    return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }

  // All-day reminder event leadDays before expiry.
  function icsReminder(item, leadDays) {
    var lead = leadDays == null ? 14 : leadDays;
    var p = item.expiry.split('-');
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    d.setUTCDate(d.getUTCDate() - lead);
    var when = d.toISOString().slice(0, 10).replace(/-/g, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Renewal Reminder//Free Tools//EN', 'BEGIN:VEVENT',
      'UID:' + icsEscape(item.id || item.name) + '@renewal-reminder',
      'DTSTART;VALUE=DATE:' + when,
      'SUMMARY:' + icsEscape('Renew: ' + item.name + ' (expires ' + item.expiry + ')'),
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }

  function label(days) {
    if (days < -1) return Math.abs(days) + ' days overdue';
    if (days === -1) return '1 day overdue';
    if (days === 0) return 'expires today';
    if (days === 1) return 'expires tomorrow';
    return 'in ' + days + ' days';
  }

  return { daysUntil: daysUntil, bucket: bucket, sortByUrgency: sortByUrgency, summarize: summarize, validate: validate, icsReminder: icsReminder, label: label };
}));
