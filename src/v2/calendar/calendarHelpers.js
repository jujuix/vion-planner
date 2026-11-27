const DAY_MS = 24 * 60 * 60 * 1000;

export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseDate(value) {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new RangeError(`Geçersiz takvim tarihi: ${value}`);
  }
  return date;
}

export function addCalendarDays(value, amount) {
  const date = parseDate(value);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

export function getDateDifferenceInDays(startDate, endDate) {
  return Math.round((parseDate(endDate).getTime() - parseDate(startDate).getTime()) / DAY_MS);
}

export function getWeekStart(value) {
  const date = parseDate(value);
  const mondayOffset = (date.getUTCDay() + 6) % 7;
  date.setUTCDate(date.getUTCDate() - mondayOffset);
  return date.toISOString().slice(0, 10);
}

export function getCalendarRange(view, selectedDate) {
  const date = parseDate(selectedDate);
  if (view === 'day') return { startDate: selectedDate, endDate: selectedDate };
  if (view === 'week') {
    const startDate = getWeekStart(selectedDate);
    return { startDate, endDate: addCalendarDays(startDate, 6) };
  }

  const firstOfMonth = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-01`;
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  const lastOfMonth = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
  const startDate = getWeekStart(firstOfMonth);
  const endDate = addCalendarDays(getWeekStart(lastOfMonth), 6);
  return { startDate, endDate };
}

export function shiftCalendarDate(view, selectedDate, direction) {
  if (!Number.isInteger(direction)) throw new TypeError('Takvim gezinme adımı tam sayı olmalı.');
  if (view === 'day') return addCalendarDays(selectedDate, direction);
  if (view === 'week') return addCalendarDays(selectedDate, direction * 7);

  const date = parseDate(selectedDate);
  const targetMonth = date.getUTCMonth() + direction;
  const firstOfTargetMonth = new Date(Date.UTC(date.getUTCFullYear(), targetMonth, 1));
  const lastDay = new Date(Date.UTC(firstOfTargetMonth.getUTCFullYear(), firstOfTargetMonth.getUTCMonth() + 1, 0)).getUTCDate();
  firstOfTargetMonth.setUTCDate(Math.min(date.getUTCDate(), lastDay));
  return firstOfTargetMonth.toISOString().slice(0, 10);
}

export function getCalendarDays(startDate, endDate) {
  const days = [];
  for (let date = startDate; date <= endDate; date = addCalendarDays(date, 1)) {
    days.push(date);
  }
  return days;
}

function getMonthlyOccurrenceDate(startDate, monthOffset) {
  const start = parseDate(startDate);
  const targetMonth = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + monthOffset, 1));
  const lastDay = new Date(Date.UTC(targetMonth.getUTCFullYear(), targetMonth.getUTCMonth() + 1, 0)).getUTCDate();
  targetMonth.setUTCDate(Math.min(start.getUTCDate(), lastDay));
  return targetMonth.toISOString().slice(0, 10);
}

function getOccurrenceDates(event, rangeStart, rangeEnd) {
  const startDate = event.startDate || event.date;
  if (!startDate) return [];
  parseDate(startDate);
  if (startDate > rangeEnd) return [];

  const recurrence = event.recurrence || 'none';
  if (recurrence === 'none') return startDate >= rangeStart ? [startDate] : [];

  const occurrences = [];
  if (recurrence === 'monthly') {
    const start = parseDate(startDate);
    const range = parseDate(rangeStart);
    const monthDifference = (range.getUTCFullYear() - start.getUTCFullYear()) * 12 + range.getUTCMonth() - start.getUTCMonth();
    let monthOffset = Math.max(0, monthDifference);
    let date = getMonthlyOccurrenceDate(startDate, monthOffset);
    while (date < rangeStart) {
      monthOffset += 1;
      date = getMonthlyOccurrenceDate(startDate, monthOffset);
    }
    while (date <= rangeEnd) {
      occurrences.push(date);
      monthOffset += 1;
      date = getMonthlyOccurrenceDate(startDate, monthOffset);
    }
    return occurrences;
  }

  let interval = 1;
  if (recurrence === 'weekly') interval = 7;
  if (recurrence === 'custom') {
    interval = Number(event.recurrenceInterval);
    if (!Number.isInteger(interval) || interval < 1 || interval > 365) {
      throw new RangeError('Etkinlik tekrar aralığı 1 ile 365 gün arasında olmalı.');
    }
  }

  if (recurrence === 'daily' || recurrence === 'weekly' || recurrence === 'custom') {
    const dayDifference = getDateDifferenceInDays(startDate, rangeStart);
    let occurrenceIndex = Math.max(0, Math.ceil(dayDifference / interval));
    let date = addCalendarDays(startDate, occurrenceIndex * interval);
    while (date <= rangeEnd) {
      occurrences.push(date);
      occurrenceIndex += 1;
      date = addCalendarDays(startDate, occurrenceIndex * interval);
    }
    return occurrences;
  }

  if (recurrence === 'weekdays') {
    let date = startDate < rangeStart ? rangeStart : startDate;
    while (date <= rangeEnd) {
      const weekday = parseDate(date).getUTCDay();
      if (weekday !== 0 && weekday !== 6) occurrences.push(date);
      date = addCalendarDays(date, 1);
    }
    return occurrences;
  }

  return startDate >= rangeStart ? [startDate] : [];
}

export function getEventOccurrences(events, rangeStart, rangeEnd) {
  const occurrences = [];
  for (const event of events) {
    if (event.archivedAt) continue;
    const eventStart = event.startDate || event.date;
    if (!eventStart) continue;
    const originalEnd = event.endDate || eventStart;
    const durationDays = Math.max(0, getDateDifferenceInDays(eventStart, originalEnd));
    const occurrenceRangeStart = addCalendarDays(rangeStart, -durationDays);
    for (const occurrenceStart of getOccurrenceDates(event, occurrenceRangeStart, rangeEnd)) {
      const occurrenceEnd = addCalendarDays(occurrenceStart, durationDays);
      if (occurrenceEnd < rangeStart) continue;
      const visibleStart = occurrenceStart < rangeStart ? rangeStart : occurrenceStart;
      const visibleEnd = occurrenceEnd > rangeEnd ? rangeEnd : occurrenceEnd;
      for (const date of getCalendarDays(visibleStart, visibleEnd)) {
        occurrences.push({
          event,
          date,
          occurrenceStart,
          occurrenceEnd,
          isStart: date === occurrenceStart,
          isEnd: date === occurrenceEnd,
        });
      }
    }
  }
  return occurrences.sort((a, b) =>
    a.date.localeCompare(b.date)
    || String(a.event.startTime || '').localeCompare(String(b.event.startTime || ''))
    || a.event.title.localeCompare(b.event.title, 'tr'),
  );
}

export function formatCalendarRange(view, selectedDate, locale = 'tr-TR') {
  const date = parseDate(selectedDate);
  if (view === 'day') {
    return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
  }
  if (view === 'month') {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date);
  }
  const { startDate, endDate } = getCalendarRange('week', selectedDate);
  const start = parseDate(startDate);
  const end = parseDate(endDate);
  const startLabel = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(start);
  const endLabel = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(end);
  return `${startLabel} – ${endLabel}`;
}

export function formatCalendarDay(value, options = {}) {
  return new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', ...options }).format(parseDate(value));
}
