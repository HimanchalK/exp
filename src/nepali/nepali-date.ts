import { format as formatGregorian } from "date-fns"

import {
  BS_MIN_YEAR,
  BS_MONTH_DAYS,
} from "./nepali-date-data"

/** A Bikram Sambat calendar day. */
export interface BSDate {
  year: number
  /** 0 (Baishakh) to 11 (Chaitra), like `Date.getMonth()`. */
  month: number
  day: number
}

export type NepaliLocale = "en" | "ne"

export { BS_MIN_YEAR }
export const BS_MAX_YEAR = BS_MIN_YEAR + BS_MONTH_DAYS.length - 1

// ---------------------------------------------------------------------------
// Conversion
//
// Months are numbered from 0 (Baishakh of BS_MIN_YEAR) and days from 0 (its
// first day), which turns all calendar maths into integer arithmetic.
// ---------------------------------------------------------------------------

const MS_PER_DAY = 86_400_000

/** MONTH_STARTS[i] is the first day of month i. The last entry is the total. */
const MONTH_STARTS = [0]
for (const days of BS_MONTH_DAYS.flat()) {
  MONTH_STARTS.push(MONTH_STARTS[MONTH_STARTS.length - 1] + days)
}

const MONTH_COUNT = MONTH_STARTS.length - 1
const DAY_COUNT = MONTH_STARTS[MONTH_COUNT]

/** 1 Baishakh 2081 BS was 13 April 2024. */
const EPOCH =
  Date.UTC(2024, 3, 13) / MS_PER_DAY - MONTH_STARTS[(2081 - BS_MIN_YEAR) * 12]

/**
 * Day number of a Date's own calendar day. Negative or past the end when the
 * date is out of range. Uses UTC maths, so DST can't shift the result.
 */
export function toDayNumber(date: Date): number {
  return (
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY -
    EPOCH
  )
}

/**
 * Day number of a day in month `index`. Days past the end of the month become
 * its last day; months out of range land just outside the supported range.
 */
export function monthDayNumber(index: number, day: number): number {
  if (index < 0) return -1
  if (index >= MONTH_COUNT) return DAY_COUNT
  return Math.min(MONTH_STARTS[index] + day, MONTH_STARTS[index + 1]) - 1
}

/** Converts a Gregorian Date to BS, or null if invalid or out of range. */
export function convertADToBS(date: Date): BSDate | null {
  const dayNumber = toDayNumber(date)
  if (!(dayNumber >= 0 && dayNumber < DAY_COUNT)) return null

  // Estimate the month from the average length, then correct by a step or two.
  let index = Math.min(Math.floor(dayNumber / 30.44), MONTH_COUNT - 1)
  while (MONTH_STARTS[index] > dayNumber) index--
  while (MONTH_STARTS[index + 1] <= dayNumber) index++

  return {
    year: BS_MIN_YEAR + Math.floor(index / 12),
    month: index % 12,
    day: dayNumber - MONTH_STARTS[index] + 1,
  }
}

/** Converts BS to a Date at local midnight, or null if it doesn't exist. */
export function convertBSToAD({ year, month, day }: BSDate): Date | null {
  const days = getDaysInBSMonth(year, month)
  if (!days || !Number.isInteger(day) || day < 1 || day > days) return null

  const index = (year - BS_MIN_YEAR) * 12 + month
  const utc = new Date((EPOCH + monthDayNumber(index, day)) * MS_PER_DAY)
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate())
}

/** Number of days in a BS month, or null for an unknown year or month. */
export function getDaysInBSMonth(year: number, month: number): number | null {
  return BS_MONTH_DAYS[year - BS_MIN_YEAR]?.[month] ?? null
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

export const BS_MONTHS: Record<NepaliLocale, readonly string[]> = {
  en: [
    "Baishakh",
    "Jestha",
    "Asar",
    "Shrawan",
    "Bhadra",
    "Aswin",
    "Kartik",
    "Mangsir",
    "Poush",
    "Magh",
    "Falgun",
    "Chaitra",
  ],
  ne: [
    "वैशाख",
    "जेष्ठ",
    "असार",
    "श्रावण",
    "भाद्र",
    "असोज",
    "कार्तिक",
    "मङ्सिर",
    "पौष",
    "माघ",
    "फागुन",
    "चैत्र",
  ],
}

const WEEKDAYS_NE = [
  { long: "आइतबार", short: "आइत", min: "आ" },
  { long: "सोमबार", short: "सोम", min: "सो" },
  { long: "मङ्गलबार", short: "मङ्गल", min: "मं" },
  { long: "बुधबार", short: "बुध", min: "बु" },
  { long: "बिहिबार", short: "बिहि", min: "बि" },
  { long: "शुक्रबार", short: "शुक्र", min: "शु" },
  { long: "शनिबार", short: "शनि", min: "श" },
]

/** Expansions of the localized tokens P, PP, PPP and PPPP. */
const LONG_FORMATS: Record<NepaliLocale, readonly string[]> = {
  en: ["yyyy/MM/dd", "MMM d, y", "MMMM do, y", "EEEE, MMMM do, y"],
  ne: ["yyyy/MM/dd", "y MMM d", "y MMMM d", "y MMMM d, EEEE"],
}

const DEVANAGARI_ZERO = 0x0966

export function toDevanagariDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) =>
    String.fromCharCode(DEVANAGARI_ZERO + Number(d))
  )
}

export function fromDevanagariDigits(value: string): string {
  return value.replace(/[०-९]/g, (d) =>
    String(d.charCodeAt(0) - DEVANAGARI_ZERO)
  )
}

/**
 * Formats a Date in BS with date-fns tokens: `formatBSDate(date, "PPP")` gives
 * "Baishakh 1st, 2081". Time tokens such as "HH:mm" work too.
 * Returns "" when the date is missing, invalid or out of range.
 */
export function formatBSDate(
  date: Date | null | undefined,
  pattern = "PPP",
  locale: NepaliLocale = "en"
): string {
  const bs = date && convertADToBS(date)
  if (!bs) return ""

  const formatted = pattern.replace(
    /''|'(?:''|[^'])+'|P{1,4}|do|([A-Za-z])\1*/g,
    (token) => {
      const width = token.length
      switch (token[0]) {
        case "'":
          return token === "''" ? "'" : token.slice(1, -1).replace(/''/g, "'")
        case "P":
          return formatBSDate(date, LONG_FORMATS[locale][width - 1], locale)
        case "y":
          return width === 2
            ? String(bs.year).slice(-2)
            : String(bs.year).padStart(width, "0")
        case "M":
        case "L": {
          if (width < 3) return String(bs.month + 1).padStart(width, "0")
          const name = BS_MONTHS[locale][bs.month]
          return width === 3 && locale === "en" ? name.slice(0, 3) : name
        }
        case "d":
          if (token === "do") {
            return locale === "en" ? ordinal(bs.day) : String(bs.day)
          }
          return String(bs.day).padStart(width, "0")
        case "E":
        case "c":
          if (locale === "ne") {
            const name = WEEKDAYS_NE[date.getDay()]
            return width < 4 ? name.short : width === 4 ? name.long : name.min
          }
      }
      return formatGregorian(date, token)
    }
  )
  return locale === "ne" ? toDevanagariDigits(formatted) : formatted
}

function ordinal(n: number): string {
  const suffix = n > 10 && n < 20 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")
  return n + suffix
}

/**
 * Parses a BS date written as "2081-01-15" or "2081/1/15", in ASCII or
 * Devanagari digits. Returns null unless it is a real, supported date.
 */
export function parseBSDate(value: string): Date | null {
  const match = /^\s*(\d{4})[-/](\d{1,2})[-/](\d{1,2})\s*$/.exec(
    fromDevanagariDigits(value)
  )
  if (!match) return null
  const [year, month, day] = match.slice(1).map(Number)
  return convertBSToAD({ year, month: month - 1, day })
}
