import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatCalendarRange,
  getCalendarDays,
  getCalendarRange,
  getEventOccurrences,
  shiftCalendarDate,
} from '../calendarHelpers.js';

test('calculates day, Monday-based week, and complete month grid ranges', () => {
  assert.deepEqual(getCalendarRange('day', '2026-11-27'), {
    startDate: '2026-11-27',
    endDate: '2026-11-27',
  });
  assert.deepEqual(getCalendarRange('week', '2026-11-27'), {
    startDate: '2026-11-23',
    endDate: '2026-11-29',
  });
  assert.deepEqual(getCalendarRange('month', '2026-11-27'), {
    startDate: '2026-10-26',
    endDate: '2026-12-06',
  });
  assert.equal(formatCalendarRange('month', '2026-11-27'), 'Kasım 2026');
});

test('moves the calendar by view and keeps month navigation within valid dates', () => {
  assert.equal(shiftCalendarDate('day', '2026-11-27', 1), '2026-11-28');
  assert.equal(shiftCalendarDate('week', '2026-11-27', -1), '2026-11-20');
  assert.equal(shiftCalendarDate('month', '2026-01-31', 1), '2026-02-28');
});

test('expands recurrence rules only inside the requested date range', () => {
  const events = [
    { id: 'daily', title: 'Daily', startDate: '2026-11-01', recurrence: 'daily', startTime: '09:00' },
    { id: 'weekdays', title: 'Weekdays', startDate: '2026-11-01', recurrence: 'weekdays', startTime: '10:00' },
    { id: 'weekly', title: 'Weekly', startDate: '2026-11-02', recurrence: 'weekly', startTime: '11:00' },
    { id: 'monthly', title: 'Monthly', startDate: '2026-10-31', recurrence: 'monthly', startTime: '12:00' },
    { id: 'custom', title: 'Custom', startDate: '2026-11-01', recurrence: 'custom', recurrenceInterval: 3, startTime: '13:00' },
  ];

  const occurrences = getEventOccurrences(events, '2026-11-02', '2026-11-04');
  assert.deepEqual(
    occurrences.filter(item => item.date === '2026-11-02').map(item => item.event.id),
    ['daily', 'weekdays', 'weekly'],
  );
  assert.equal(occurrences.filter(item => item.event.id === 'monthly').length, 0);
  assert.equal(occurrences.filter(item => item.event.id === 'daily').length, 3);
  assert.deepEqual(
    occurrences.filter(item => item.date === '2026-11-04').map(item => item.event.id),
    ['daily', 'weekdays', 'custom'],
  );
});

test('shows multi-day events across each calendar date and skips archived events', () => {
  const events = [
    { id: 'trip', title: 'Trip', startDate: '2026-11-01', endDate: '2026-11-03', recurrence: 'none' },
    { id: 'archived', title: 'Archived', startDate: '2026-11-02', endDate: '2026-11-02', recurrence: 'none', archivedAt: '2026-11-01' },
  ];
  const occurrences = getEventOccurrences(events, '2026-11-02', '2026-11-03');
  assert.deepEqual(occurrences.map(item => [item.date, item.isStart, item.isEnd]), [
    ['2026-11-02', false, false],
    ['2026-11-03', false, true],
  ]);
  assert.deepEqual(getCalendarDays('2026-11-02', '2026-11-04'), ['2026-11-02', '2026-11-03', '2026-11-04']);
});

test('rejects invalid custom recurrence intervals', () => {
  assert.throws(
    () => getEventOccurrences([
      { id: 'broken', title: 'Broken', startDate: '2026-11-01', recurrence: 'custom', recurrenceInterval: 0 },
    ], '2026-11-02', '2026-11-03'),
    /1 ile 365 gün/,
  );
});

test('rejects invalid calendar dates instead of normalizing them silently', () => {
  assert.throws(() => getCalendarRange('day', '2026-02-31'), /Geçersiz takvim tarihi/);
});
