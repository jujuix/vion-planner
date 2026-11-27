import assert from 'node:assert/strict';
import test from 'node:test';
import { getNextDueDate } from '../taskHelpers.js';

test('calculates daily and weekday recurrence using calendar dates', () => {
  assert.equal(getNextDueDate({ dueDate: '2026-11-27', recurrence: 'daily' }, '2026-11-27'), '2026-11-28');
  assert.equal(getNextDueDate({ dueDate: '2026-11-27', recurrence: 'weekdays' }, '2026-11-27'), '2026-11-30');
});

test('calculates weekly, monthly, and custom recurrence', () => {
  assert.equal(getNextDueDate({ dueDate: '2026-11-27', recurrence: 'weekly' }, '2026-11-27'), '2026-12-04');
  assert.equal(getNextDueDate({ dueDate: '2026-01-31', recurrence: 'monthly' }, '2026-01-01'), '2026-02-28');
  assert.equal(getNextDueDate({ dueDate: '2026-11-27', recurrence: 'custom', recurrenceInterval: 3 }, '2026-11-27'), '2026-11-30');
});

test('schedules a late recurring task from today instead of creating another overdue task', () => {
  assert.equal(getNextDueDate({ dueDate: '2026-11-20', recurrence: 'daily' }, '2026-11-27'), '2026-11-28');
});

test('validates custom recurrence intervals and ignores disabled recurrence', () => {
  assert.equal(getNextDueDate({ dueDate: '2026-11-27', recurrence: 'none' }, '2026-11-27'), null);
  assert.throws(
    () => getNextDueDate({ dueDate: '2026-11-27', recurrence: 'custom', recurrenceInterval: 0 }, '2026-11-27'),
    /1 ile 365 gün/,
  );
});
