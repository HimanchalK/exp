"use client"

import * as React from "react"
import { cx as cn } from "../components/ui"
import { format } from "date-fns"
import { enUS } from "date-fns/locale"
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "lucide-react"
import {
  DayPicker,
  type CustomComponents,
  type DayPickerProps,
  type Labels,
} from "react-day-picker"

import {
  BS_MAX_YEAR,
  BS_MIN_YEAR,
  convertBSToAD,
  formatBSDate,
  type NepaliLocale,
} from "./nepali-date"
import { nepaliDateLib } from "./nepali-date-lib"
import { openOnClick } from "./open-on-click"

// Omit on each member, so `selected` and `onSelect` still follow `mode`.
type WithoutLocale<T> = T extends unknown
  ? Omit<T, "locale" | "dateLib">
  : never

export type NepaliCalendarProps = WithoutLocale<DayPickerProps> & {
  /** Language of the calendar: English or Nepali. */
  locale?: NepaliLocale
  /** Show the Gregorian (AD) dates in small print. */
  showGregorian?: boolean
}

const FIRST_MONTH = convertBSToAD({ year: BS_MIN_YEAR, month: 0, day: 1 })!
const LAST_MONTH = convertBSToAD({ year: BS_MAX_YEAR, month: 11, day: 1 })!

/** Only the code is read (by nepaliDateLib and for the `lang` attribute). */
const NE_LOCALE = { ...enUS, code: "ne" }

const NE_LABELS: Partial<Labels> = {
  labelDayButton: (date, modifiers) =>
    (modifiers.today ? "आज, " : "") +
    formatBSDate(date, "PPPP", "ne") +
    (modifiers.selected ? ", चयन गरिएको" : ""),
  labelGridcell: (date, modifiers) =>
    (modifiers?.today ? "आज, " : "") + formatBSDate(date, "PPPP", "ne"),
  labelMonthDropdown: () => "महिना छान्नुहोस्",
  labelYearDropdown: () => "वर्ष छान्नुहोस्",
  labelNext: () => "अर्को महिना",
  labelPrevious: () => "अघिल्लो महिना",
}

const NAV_BUTTON =
  "inline-flex size-8 items-center justify-center rounded-md outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring aria-disabled:pointer-events-none aria-disabled:opacity-40"

const CLASS_NAMES = {
  months: "relative flex flex-col gap-6 md:flex-row",
  month: "flex flex-col gap-3",
  month_caption: "flex min-h-11 items-start pr-18",
  caption_label:
    "flex items-center gap-1 text-lg leading-tight font-semibold [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
  dropdowns: "flex items-center gap-3",
  dropdown_root:
    "relative flex min-h-6 items-center rounded-sm hover:text-saturday has-focus-visible:ring-2 has-focus-visible:ring-ring",
  dropdown:
    "absolute inset-0 cursor-pointer bg-popover text-popover-foreground opacity-0",
  nav: "absolute top-0 right-0 z-10 flex gap-1",
  button_previous: NAV_BUTTON,
  button_next: NAV_BUTTON,
  month_grid: "border-collapse",
  weekdays: "flex",
  weekday: "w-(--cell-size) flex-1 pb-1.5 text-center text-sm font-medium",
  week_number_header: "w-8",
  week_number:
    "flex w-8 items-center justify-center text-xs text-muted-foreground",
  weeks: "block border-t border-l",
  week: "flex",
  day: "relative min-w-(--cell-size) flex-1 border-r border-b text-center",
  range_start: "bg-primary/10",
  range_middle: "bg-primary/10",
  range_end: "bg-primary/10",
  today: "bg-muted",
  outside: "",
  disabled: "",
  hidden: "invisible",
}

/** The Gregorian months a BS month covers, as printed on a patro. */
function gregorianMonths(month: Date) {
  const end = nepaliDateLib.endOfMonth!(month)
  const sameYear = month.getFullYear() === end.getFullYear()
  return `${format(month, sameYear ? "MMM" : "MMM yyyy")}/${format(end, "MMM yyyy")}`
}

/** The loop people draw around a date on a paper calendar. */
function PenRing() {
  return (
    <svg
      viewBox="0 0 46 40"
      fill="none"
      aria-hidden
      className="pointer-events-none absolute top-[45%] left-1/2 aspect-[46/40] h-[78%] max-w-full -translate-1/2 group-data-[gregorian=false]/calendar:top-1/2 text-primary"
    >
      <path
        d="M36 4C24-1 5 5 3 19c-2 13 12 19 24 17 12-1 18-10 16-19C41 7 28 2 11 9"
        pathLength={1}
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeDasharray={1}
        className="transition-[stroke-dashoffset] duration-300 ease-out [stroke-dashoffset:0] motion-reduce:transition-none starting:[stroke-dashoffset:1]"
      />
    </svg>
  )
}

const DayButton: CustomComponents["DayButton"] = ({
  day,
  modifiers,
  className,
  children,
  ...props
}) => {
  const ref = React.useRef<HTMLButtonElement>(null)
  React.useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  const muted = modifiers.outside || modifiers.disabled
  return (
    <button
      ref={ref}
      className={cn(
        "relative flex h-(--cell-height) w-full items-center justify-center pb-1 text-lg leading-none outline-none group-data-[gregorian=false]/calendar:pb-0 hover:bg-accent hover:text-accent-foreground focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none",
        muted
          ? "text-muted-foreground"
          : day.date.getDay() === 6
            ? "font-medium text-saturday hover:text-saturday"
            : "font-medium",
        modifiers.disabled && "line-through opacity-60",
        modifiers.selected && "font-bold",
        className
      )}
      {...props}
    >
      {modifiers.selected && !modifiers.range_middle && <PenRing />}
      {children}
      <span
        aria-hidden
        data-slot="gregorian-day"
        className="absolute right-1 bottom-0.5 text-[0.625rem] font-normal text-muted-foreground group-data-[gregorian=false]/calendar:hidden"
      >
        {day.date.getDate()}
      </span>
    </button>
  )
}

const MonthCaption: CustomComponents["MonthCaption"] = ({
  calendarMonth,
  children,
  className,
}) => (
  <div className={className}>
    <div>
      {children}
      <p
        data-slot="gregorian-months"
        className="text-xs text-muted-foreground group-data-[gregorian=false]/calendar:hidden"
      >
        {gregorianMonths(calendarMonth.date)}
      </p>
    </div>
  </div>
)

const Chevron: CustomComponents["Chevron"] = ({ orientation, className }) => {
  const Icon =
    orientation === "left"
      ? ChevronLeftIcon
      : orientation === "right"
        ? ChevronRightIcon
        : ChevronDownIcon
  return <Icon className={cn("size-4", className)} />
}

const Select: CustomComponents["Select"] = (props) => (
  <select {...props} {...openOnClick} />
)

const COMPONENTS = { DayButton, MonthCaption, Chevron, Select }

/**
 * A Bikram Sambat calendar styled after the Nepali wall patro. Takes React
 * DayPicker's props and ordinary Date objects; only what is displayed is in BS.
 */
export function NepaliCalendar(props: NepaliCalendarProps) {
  // DayPicker reads the current date. Next.js with cacheComponents only allows
  // that inside a Suspense boundary, and leaves it out of the prerendered page.
  return (
    <React.Suspense fallback={null}>
      <Calendar {...props} />
    </React.Suspense>
  )
}

function Calendar({
  locale = "en",
  showGregorian = true,
  className,
  classNames,
  components,
  formatters,
  labels,
  ...props
}: NepaliCalendarProps) {
  const isNepali = locale === "ne"
  // With a year dropdown, DayPicker picks its own default (the last 100 years).
  const hasYearDropdown =
    props.captionLayout === "dropdown" ||
    props.captionLayout === "dropdown-years"
  const weekEndsOnSaturday =
    !props.weekStartsOn && !props.ISOWeek && !props.broadcastCalendar

  return (
    <DayPicker
      showOutsideDays
      startMonth={hasYearDropdown ? undefined : FIRST_MONTH}
      endMonth={hasYearDropdown ? undefined : LAST_MONTH}
      {...(props as DayPickerProps)}
      data-slot="calendar"
      data-gregorian={showGregorian}
      className={cn(
        "group/calendar w-fit p-3 [--cell-height:--spacing(11)] [--cell-size:--spacing(10)]",
        className
      )}
      classNames={{
        ...CLASS_NAMES,
        weekday: cn(
          CLASS_NAMES.weekday,
          weekEndsOnSaturday && "last:text-saturday"
        ),
        ...classNames,
      }}
      components={{ ...COMPONENTS, ...components }}
      dateLib={nepaliDateLib}
      locale={isNepali ? NE_LOCALE : enUS}
      numerals={isNepali ? "deva" : "latn"}
      labels={isNepali ? { ...NE_LABELS, ...labels } : labels}
      formatters={formatters}
    />
  )
}
