import type { RecurringRule } from '../types/finance.ts';

function toDateParts(value: string): [number, number, number] | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const month = String(monthIndex + 1).padStart(2, '0');
  const date = String(day).padStart(2, '0');
  return `${year}-${month}-${date}`;
}

export function nextMonthlySalaryDate(today: string, payday: number): string {
  const parts = toDateParts(today);
  if (!parts || !Number.isInteger(payday) || payday < 1 || payday > 31) return today;
  const [year, month, currentDay] = parts;
  const monthEnd = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const dueDay = Math.min(payday, monthEnd);
  if (currentDay <= dueDay) return toIsoDate(year, month - 1, dueDay);

  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const nextMonthEnd = new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate();
  return toIsoDate(nextYear, nextMonth - 1, Math.min(payday, nextMonthEnd));
}

export function nextRecurringDate(rule: RecurringRule, currentDate: string): string {
  const parts = toDateParts(currentDate);
  if (!parts) return currentDate;
  const [year, month, day] = parts;
  if (rule.frequency === 'monthly') {
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    const targetDay = rule.dayOfMonth ?? day;
    const monthEnd = new Date(Date.UTC(nextYear, nextMonth, 0)).getUTCDate();
    return toIsoDate(nextYear, nextMonth - 1, Math.min(targetDay, monthEnd));
  }

  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + (rule.frequency === 'weekly' ? 7 : 1));
  return toIsoDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}
