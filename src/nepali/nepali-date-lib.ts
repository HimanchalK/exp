import {
  addDays,
  endOfDay,
  endOfWeek,
  format,
  startOfDay,
} from "date-fns"
import type { DateLib } from "react-day-picker"

import {
  BS_MAX_YEAR,
  BS_MIN_YEAR,
  convertADToBS,
  formatBSDate,
  monthDayNumber,
  toDayNumber,
} from "./nepali-date"

const LAST_MONTH = (BS_MAX_YEAR - BS_MIN_YEAR + 1) * 12 - 1

/** Month number (see nepali-date.ts) and day. Clamped to the supported range. */
function locate(date: Date) {
  const bs = convertADToBS(date)
  if (bs) return { month: (bs.year - BS_MIN_YEAR) * 12 + bs.month, day: bs.day }
  return toDayNumber(date) < 0
    ? { month: 0, day: 1 }
    : { month: LAST_MONTH, day: 32 }
}

/** Month number, or one past either end when the date is out of range. */
function monthNumber(date: Date) {
  const { month } = locate(date)
  if (convertADToBS(date)) return month
  return month === 0 ? -1 : LAST_MONTH + 1
}

/**
 * Moves a date to another BS day. Going through addDays keeps the time of day
 * and the time zone of the original (including DayPicker's TZDate).
 */
function moveTo(date: Date, month: number, day: number) {
  return addDays(date, monthDayNumber(month, day) - toDayNumber(date))
}

function addMonths(date: Date, amount: number) {
  const { month, day } = locate(date)
  return moveTo(date, month + amount, day)
}

function startOfMonth(date: Date) {
  return startOfDay(moveTo(date, locate(date).month, 1))
}

function endOfMonth(date: Date) {
  return endOfDay(moveTo(date, locate(date).month, 32))
}

function firstMonthOfYear(date: Date) {
  const { month } = locate(date)
  return month - (month % 12)
}

function eachMonth({ start, end }: { start: Date; end: Date }, step: number) {
  const first = step === 12 ? firstMonthOfYear(start) : locate(start).month
  const last = locate(end).month
  const months: Date[] = []
  for (let month = first; month <= last; month += step) {
    months.push(startOfDay(moveTo(start, month, 1)))
  }
  return months
}

/**
 * Bikram Sambat calendar for React DayPicker's `dateLib` prop. Dates stay
 * ordinary Date objects; only month and year boundaries and names change.
 * Everything not listed (days, weeks, comparisons) is the same in both
 * calendars and falls through to date-fns.
 */
export const nepaliDateLib: Partial<DateLib> = {
  addMonths,
  addYears: (date, amount) => addMonths(date, amount * 12),
  startOfMonth,
  endOfMonth,
  startOfYear: (date) => startOfDay(moveTo(date, firstMonthOfYear(date), 1)),
  endOfYear: (date) => endOfDay(moveTo(date, firstMonthOfYear(date) + 11, 32)),
  getMonth: (date) => locate(date).month % 12,
  getYear: (date) => BS_MIN_YEAR + Math.floor(locate(date).month / 12),
  setMonth: (date, month) =>
    moveTo(date, firstMonthOfYear(date) + month, locate(date).day),
  setYear: (date, year) => {
    const { month, day } = locate(date)
    return moveTo(date, (year - BS_MIN_YEAR) * 12 + (month % 12), day)
  },
  isSameMonth: (a, b) => monthNumber(a) === monthNumber(b),
  isSameYear: (a, b) =>
    Math.floor(monthNumber(a) / 12) === Math.floor(monthNumber(b) / 12),
  differenceInCalendarMonths: (a, b) => monthNumber(a) - monthNumber(b),
  eachMonthOfInterval: (interval) =>
    eachMonth(interval as { start: Date; end: Date }, 1),
  eachYearOfInterval: (interval) =>
    eachMonth(interval as { start: Date; end: Date }, 12),
  // Week 1 is the week containing 1 Baishakh.
  getWeek: (date, options) => {
    const weekEnd = endOfWeek(date, options)
    const yearStart = monthDayNumber(firstMonthOfYear(weekEnd), 1)
    return Math.ceil((toDayNumber(weekEnd) - yearStart + 1) / 7)
  },
  // Leading and trailing days of the very first and last month are out of range.
  format: (date, pattern, options) => {
    const { code } = (options?.locale ?? {}) as { code?: string }
    return (
      formatBSDate(date, pattern, code === "ne" ? "ne" : "en") ||
      format(date, pattern)
    )
  },
}
