export const TASK_WORKSPACES = [
  { id: 'personal', label: 'Kişisel' },
  { id: 'education', label: 'Eğitim' },
  { id: 'work', label: 'İş' },
  { id: 'sport', label: 'Spor' },
  { id: 'hobby', label: 'Hobi' },
];

export const TASK_PRIORITIES = [
  { id: 'high', label: 'Yüksek' },
  { id: 'medium', label: 'Orta' },
  { id: 'low', label: 'Düşük' },
];

export const TASK_RECURRENCES = [
  { id: 'none', label: 'Tekrar yok' },
  { id: 'daily', label: 'Her gün' },
  { id: 'weekdays', label: 'Hafta içi' },
  { id: 'weekly', label: 'Her hafta' },
  { id: 'monthly', label: 'Her ay' },
  { id: 'custom', label: 'Belirli gün aralığı' },
];

export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getNextDueDate(task, today = getLocalDateString()) {
  const baseDate = task.dueDate && task.dueDate >= today ? task.dueDate : today;
  const nextDate = new Date(`${baseDate}T00:00:00.000Z`);
  if (Number.isNaN(nextDate.getTime())) {
    throw new RangeError('Tekrarlanan görevin tarihi geçerli değil.');
  }

  switch (task.recurrence) {
    case 'daily':
      nextDate.setUTCDate(nextDate.getUTCDate() + 1);
      break;
    case 'weekdays':
      nextDate.setUTCDate(nextDate.getUTCDate() + 1);
      while (nextDate.getUTCDay() === 0 || nextDate.getUTCDay() === 6) {
        nextDate.setUTCDate(nextDate.getUTCDate() + 1);
      }
      break;
    case 'weekly':
      nextDate.setUTCDate(nextDate.getUTCDate() + 7);
      break;
    case 'monthly': {
      const day = nextDate.getUTCDate();
      nextDate.setUTCDate(1);
      nextDate.setUTCMonth(nextDate.getUTCMonth() + 1);
      const lastDay = new Date(Date.UTC(nextDate.getUTCFullYear(), nextDate.getUTCMonth() + 1, 0)).getUTCDate();
      nextDate.setUTCDate(Math.min(day, lastDay));
      break;
    }
    case 'custom': {
      const interval = Number(task.recurrenceInterval);
      if (!Number.isInteger(interval) || interval < 1 || interval > 365) {
        throw new RangeError('Tekrar aralığı 1 ile 365 gün arasında olmalı.');
      }
      nextDate.setUTCDate(nextDate.getUTCDate() + interval);
      break;
    }
    default:
      return null;
  }

  return nextDate.toISOString().slice(0, 10);
}

export function getTaskPriorityRank(priority) {
  return TASK_PRIORITIES.findIndex(option => option.id === priority);
}
