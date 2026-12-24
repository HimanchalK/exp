# Exp --- Product Requirements & Development Specification

> **Product:** Exp\
> **Tagline:** Your expenses. Your device. Your control.\
> **Document status:** MVP specification (v2, reviewed)\
> **Primary goal:** Build a simple, reliable, local-first personal
> expense tracker that feels like a mobile app.

---

## 1. Product overview

Exp is a personal expense tracker designed primarily for mobile use. It
should be installable as a Progressive Web App (PWA), work offline after
its first successful load, and store all expense data locally on the
user's device.

The user manually records expenses. The app makes it easy to add, view,
edit, search, filter, and delete them. It also provides CSV export for
selected date ranges and JSON backup/restore so the user can move or
recover their data.

### Product philosophy

- **Simple:** recording an expense should take only a few seconds.
- **Local-first:** expense data stays on the device; no account or
  cloud backend is required.
- **Offline-capable:** core functionality must work without an
  internet connection after the app has been loaded and installed.
- **Mobile-first:** design for a phone screen first, then adapt
  gracefully to desktop.
- **User-controlled:** the user can export and restore their own data
  at any time.

### Explicitly out of scope for the MVP

Do not build the following in the initial release:

- User registration, login, or authentication
- Cloud database or automatic cloud synchronization
- Multiple users, accounts, or wallets
- Expense categories
- Income tracking
- Budgets or spending limits
- Bank or payment-provider integrations
- AI financial advice
- Recurring transactions
- Complex charts or analytics

Do not add features merely because they are common in other finance
apps. Keep the product focused on manually recording and reviewing
expenses.

---

## 2. Target platform and technology

### Target experience

- Primary: Android mobile browser and installed PWA
- Secondary: desktop browser
- Hosting: Netlify
- Connectivity: internet required for the first visit/install; core
  app functionality should work offline afterwards

### Preferred technology

Area Preference

---

Framework Next.js (App Router), **static export** (`output: 'export'`)
Language TypeScript
Styling Tailwind CSS
Components shadcn/ui where appropriate
Local database IndexedDB
IndexedDB wrapper Dexie.js (recommended)
App type Progressive Web App
Hosting Netlify (static)
Currency Nepalese Rupee (NPR)
Time zone Asia/Kathmandu

Use compatible, actively maintained packages. Before adding a
dependency, check whether it is necessary and whether it works with the
selected Next.js version and offline/PWA requirements.

There must be **no application backend or remote database** for the MVP.
Netlify is only used to host the static/client application and its
assets; it must not receive users' expense records.

### Static export constraints

Because there is no backend, the app is built as a static export.
Consequences:

- No server components that need a runtime, no API routes, no
  server actions.
- **No dynamic routes such as `/expenses/[id]`.** Expense view, add,
  and edit open as a bottom sheet / modal / in-app panel, not as
  separate URL routes. Never put expense content in a URL.
- Navigation between Home, History, and Settings must work fully
  offline (see section 11).

### Framework fallback

The service-worker/PWA tooling for the newest Next.js versions (including
Turbopack) changes quickly. During planning, the implementer must verify what
actually works with the chosen Next.js version. If Next.js static export
cannot deliver reliable offline navigation without fragile workarounds,
propose **Vite + React + `vite-plugin-pwa`** as an alternative and wait
for approval before switching. Do not silently change the framework.

### Netlify configuration

Provide a `netlify.toml` that, at minimum:

- Publishes the static export directory.
- Serves the service worker file with `Cache-Control: no-cache`
  (so updates are never stuck behind a stale cached worker).
- Serves hashed static assets with long-lived immutable caching.
- Serves the manifest with the correct content type.

---

## 3. Core user experience and navigation

The interface should be calm, minimal, uncluttered, and easy to use with
one hand.

### Mobile navigation

Use a bottom navigation bar with three main destinations:

1.  **Home** --- dashboard and today's expenses
2.  **History** --- all expenses, search, and filters
3.  **Settings** --- backup, restore, export, and preferences

Provide a prominent, easy-to-reach **Add Expense** action. A floating
action button may be used if it does not obstruct content or navigation.

On larger screens, adapt the layout naturally. Do not simply stretch a
narrow mobile interface across the full desktop width.

### Visual direction

> The app is a khata, the red cloth ledger: paper, ruled margin, numbered
> entries and a date stamp. On Home the last 7 days fly above it as Dashain
> kites (`src/components/Changa.tsx`), higher for costlier days; the same
> numbers are always available as text.

- Minimal, modern personal-finance interface
- Clear typography and strong visual hierarchy
- Comfortable spacing and readable amounts
- Restrained use of accent colors
- Avoid excessive gradients, decorative cards, and unnecessary
  animations
- Use consistent icons and button styles
- Provide clear pressed, focused, disabled, loading, success, and
  error states
- Respect reduced-motion preferences
- Ensure touch targets are comfortably usable on mobile

Support light and dark themes. Default to the device's system
preference, and allow the user to select Light, Dark, or System in
Settings. Persist the preference locally. Apply the theme before first
paint so there is no flash of the wrong theme.

### Terminology: payment method vs. connectivity

"Offline" appears in two different meanings: the **payment method**
(Offline payment) and the **app's connectivity** (no internet). Keep
them visually and verbally distinct:

- Stored payment values remain exactly `online` / `offline`.
- Payment labels in the UI: **Online** (digital) and **Offline**
  (cash/in person), with a short helper text or icon so the meaning is
  unambiguous.
- The connectivity indicator must use different wording, such as
  **"No connection"**, never "Offline".

---

## 4. Date display, entry, and Nepali calendar

Showing both Nepali Bikram Sambat (BS) and Gregorian (AD) dates is a key
product feature.

### Display format

Show the date in Romanized Nepali and English, for example:

- **Mangsir 13, 2083**
- **November 29, 2026**

Use Romanized Nepali month names, not Devanagari script.

The month names should be spelled consistently. Use a verified
date-conversion library or a well-tested conversion utility that
supports the required date range. Do not implement conversion by
guessing month lengths or using a fixed number of days per Nepali month.

### Date entry (decided)

> **Superseded:** dates are now picked in BS with the owner's Nepali date
> picker (`src/nepali/`), with the AD date shown beneath. The rules below
> are the original MVP decision.

- The user selects a date from a **calendar picker** (AD). A native
  `<input type="date">` or a shadcn/ui calendar are both acceptable;
  propose one in the plan, favoring the best Android experience.
- Directly beneath the picker, show a **live BS preview** that updates
  immediately as the selected date changes (for example:
  `Mangsir 13, 2083`).
- The user does **not** type or pick BS dates in the MVP.
- The same picker + live BS preview pattern applies to the History
  filters and the CSV export range.
- If the selected date is outside the conversion library's supported
  range, show a clear inline message instead of crashing or showing a
  wrong BS date.

### Date rules

- Store each expense's calendar date in Gregorian/AD form using a
  consistent date-only representation such as `YYYY-MM-DD`.
- Convert to BS for display.
- Display both calendars wherever a date is important, especially on
  Home, History, expense details, and export screens.
- Use `Asia/Kathmandu` when determining the current local date and
  default current time.
- Avoid timezone bugs caused by parsing a date-only string as UTC and
  then displaying it in local time. Treat date-only values as plain
  strings/calendar dates, never as `new Date("YYYY-MM-DD")` instants.
- Allow users to record expenses against previous dates.
- Validate dates by **round-tripping** (for example, `2026-02-30` must
  be rejected, not rolled over to March).
- Handle dates outside the conversion library's supported range
  gracefully.
- **Midnight rollover:** "today" must be recomputed when the app
  returns to the foreground (`visibilitychange`) and when local
  midnight in `Asia/Kathmandu` passes, so the Home screen never shows
  stale "today" data if the app stays open overnight.

### Date library verification

Before implementation, identify a suitable maintained Nepali date
conversion package (or reuse an already-verified in-house conversion
utility if one fits). Verify: - AD-to-BS conversion - BS-to-AD conversion
if needed - Supported year range - Romanized month names - Leap-year and
month-boundary behavior - License and compatibility with the chosen
Next.js version

Do not trust the library to verify itself. Build a small set of
**anchor-date test fixtures** taken from an official Nepali calendar
source: at least 4--5 dates including month boundaries, a year boundary,
and the required example `November 29, 2026` = `Mangsir 13, 2083`.
Confirm the library matches every fixture.

If a library cannot reliably cover the required dates, explain the
limitation and propose a tested alternative before proceeding.

---

## 5. Home dashboard

The Home screen should answer two questions immediately:

1.  How much have I spent today?
2.  What did I spend it on?

### Required sections

#### A. Current date

Display today's date in both formats:

- Nepali BS date in Romanized Nepali
- Gregorian AD date in English

Example: `Mangsir 13, 2083 / November 29, 2026`

#### B. Today's summary

Display: - Total amount spent today - Number of expenses today - Total
paid Online - Total paid Offline

All totals must be calculated from locally stored expense records, not
hard-coded or separately maintained values that can become inconsistent.
Sum in integer paisa, never in floating-point rupees.

#### C. Current month's summary

Display the total amount spent in the **current Nepali (BS) month**
(for example, Mangsir 2083), calculated using the current date in
`Asia/Kathmandu`. Show the corresponding AD date range as a subtitle
(for example, `Nov 16 -- Dec 15, 2026`) so both calendars are visible.

A simple online/offline breakdown for the month may also be shown if it
fits the design without clutter.

> Design note: the BS month is the default because BS dates are the
> product's central feature. If this proves confusing in use, switching
> to the Gregorian month is a one-line change in the query helper;
> keep the month-boundary logic isolated in `lib/date/` so either choice
> is easy.

#### D. Today's expense list

Show today's expenses, newest first. Each item should display: - Expense
title - Amount - Online or Offline payment method - Time, when available

Selecting an expense should open its details or edit view.

#### E. Add expense action

Make the Add Expense action prominent and easy to reach.

### Empty state

When no expenses have been recorded today, show a friendly, useful empty
state and a clear Add Expense action. Do not show a blank list or
misleading zero-value transactions.

---

## 6. Expense management

Expense management is the central feature of Exp.

### 6.1 Expense fields

Field Type Required Default / behavior

---

Title Text Yes User enters a short description
Amount Decimal (NPR) Yes Must be greater than zero; max 2 decimal places
Payment method Online or Offline Yes User selects one
Date Date Yes Defaults to today's local date
Time Time No Pre-filled with current local time; user may clear it

Do not add categories.

### 6.2 Add expense form

The form should be quick and uncluttered, and optimized for entry speed.

- Field order: **Amount first**, then Title, Payment method, Date,
  Time. Auto-focus the Amount field when the form opens.
- Remember the last-used payment method and pre-select it.
- Amount: numeric input suitable for mobile keyboards (decimal
  keypad).
- Title: text input with a helpful placeholder, such as `Lunch`.
  Must allow Devanagari and other Unicode text.
- Payment method: two clearly selectable buttons, `Online` and
  `Offline`; avoid a small dropdown.
- Date: calendar picker, defaulting to today's date, with a **live BS
  preview** underneath (see section 4).
- Time: time input, pre-filled with the current local time.

Validation: - Title cannot be empty or whitespace only. - Amount must be
a valid finite number greater than zero, with at most two decimal
places. - Support decimal amounts (for example, `125.50`). - Payment
method must be exactly `online` or `offline`. - Date must be valid
(round-trip checked) and within the supported date-conversion range
since BS display is required. - Show validation feedback close to the
relevant field. - Prevent accidental double submission.

After a successful save: - Persist the expense to IndexedDB. - Show a
brief success confirmation. - Close the form or return to the previous
screen. - Refresh all affected summaries and lists immediately.

### 6.3 View expense

A user can open an expense and see all its details: - Title - Amount -
Payment method - Gregorian date - Nepali date - Time, if present

Provide clear Edit and Delete actions. Presented as a sheet/modal (no
dynamic route).

### 6.4 Edit expense

- All existing fields should be editable.
- Pre-fill the form with the saved values.
- Validate changes using the same rules as Add Expense.
- Persist updates immediately after confirmation/save.
- Update the dashboard, history, and totals without requiring a page
  reload.

### 6.5 Delete expense

- Ask for confirmation before deleting.
- Clearly identify the expense being deleted.
- Only delete after the user confirms.
- Refresh summaries and lists immediately.
- Do not silently delete an item when a user taps an ordinary list
  row.

---

## 7. History, search, and filters

The History screen provides access to all recorded expenses.

### Required behavior

- Show all expenses, newest first.
- Group expenses by date where that improves readability.
- Show both BS and AD dates for date headings or date details.
- Each expense row should show title, amount, payment method, and time
  when available.
- Selecting a row opens the expense details.

### Search

Allow searching by expense title. Search should: - Ignore
leading/trailing whitespace. - Be case-insensitive and Unicode-aware
(normalize text, so Devanagari titles match reliably). - Update results
as the user types, without making the interface feel sluggish. - Show a
clear empty state when no matches are found.

### Filters

Provide: - Start date and end date (calendar pickers with live BS
preview) - Payment method: All, Online, Offline

The date filter should be inclusive of both the selected start and end
dates. Validate that the end date is not earlier than the start date.

Provide a clear way to reset filters.

### Sorting

Default sorting: newest date and time first. If time is absent or equal,
use a deterministic secondary sort such as creation timestamp.

---

## 8. Local data storage

### Storage choice

Use IndexedDB for expense records, preferably through Dexie.js. Do not
use `localStorage` as the primary expense database.

### Data model

A suggested expense record:

```ts
type PaymentMethod = "online" | "offline";

interface Expense {
  id: string;
  title: string;
  amountPaisa: number; // integer paisa (1 NPR = 100 paisa), e.g. Rs. 125.50 -> 12550
  paymentMethod: PaymentMethod;
  date: string; // Gregorian date: YYYY-MM-DD
  time?: string; // Local time: HH:mm
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}
```

Implementation notes: - Generate a unique, stable ID for every
expense (for example `crypto.randomUUID()`). - **Store amounts as
integer paisa** to avoid floating-point errors; convert at the input and
display boundaries only. Validate before saving. - Never store a
formatted currency string as the amount. - Keep `date` separate from
`createdAt` because an expense may be entered after it happened. -
Update `updatedAt` whenever an expense is edited. - Use a Dexie schema
version from day one so future changes can be migrated safely. - Index
at least `id`, `date`, and a compound index for date + time ordering;
title search can be done in memory at this scale.

### Currency formatting

Format as `Rs. 1,250.00`. Use **lakh/crore digit grouping** as used in
Nepal (for example `Rs. 1,25,000.00`), e.g. via `Intl.NumberFormat` with
`en-IN`-style grouping and a manual `Rs.` prefix. Formatting is
display-only.

### Data integrity and persistence

- All CRUD operations must use IndexedDB.
- Do not keep the only copy of an expense in React state or memory.
- The UI should reflect successful database writes.
- Handle database errors visibly and avoid pretending a failed write
  succeeded.
- Consider requesting persistent browser storage using the Storage API
  (`navigator.storage.persist()`) where supported. Treat this as a
  best-effort request, not a guarantee.
- Do not claim that browser storage can never be cleared. Users can
  lose local data by clearing site data, uninstalling in some
  circumstances, or using browser/device cleanup tools.
- Make backup and restore easy to find.

---

## 9. JSON backup and restore

This is a critical feature because there is no cloud database.

### 9.1 Export backup

Provide an action in Settings to download a JSON backup containing all
expenses.

Suggested structure:

```json
{
  "app": "Exp",
  "backupVersion": 1,
  "createdAt": "2026-11-29T12:00:00.000+05:45",
  "expenses": [
    {
      "id": "example-unique-id",
      "title": "Lunch",
      "amountPaisa": 25000,
      "paymentMethod": "offline",
      "date": "2026-11-29",
      "time": "13:15",
      "createdAt": "2026-11-29T13:15:00.000+05:45",
      "updatedAt": "2026-11-29T13:15:00.000+05:45"
    }
  ]
}
```

The timestamps above are illustrative. Generate real timestamps at
runtime.

Requirements: - Include all expense records. - Include a backup format
version. - Include the backup creation timestamp. - Use a descriptive
filename, such as `exp-backup-2026-11-29.json`. - Use a JSON MIME type
and trigger a normal browser download. - Handle the case where there are
no expenses. - Show a clear success or failure message. - Record the
date of the last successful backup locally and show it in Settings
(see 9.5). - Never upload backup data to a server.

### 9.2 Import / restore backup

Allow the user to select a previously exported JSON file.

Before changing the database: 1. Read the selected file locally. 2.
Parse the JSON safely (reject files that are unreasonably large). 3.
Validate the backup format and version. 4. Validate every expense record
and required field. 5. Check IDs for duplicates within the backup. 6.
Show a preview with the number of valid expenses and any invalid
records. 7. Explain the selected restore mode. 8. Ask for explicit
confirmation.

Never partially modify the database before validation and confirmation
are complete.

### 9.3 Restore modes

Provide two modes:

**Replace existing data** - Replace all currently stored expenses with
the validated backup records. - Clearly warn that current records will
be replaced. - **Before replacing, offer (or automatically trigger) a
safety backup download of the current data.** - Require confirmation.

**Merge with existing data** - Keep current records and add records from
the backup. - Use expense IDs to prevent duplicate imports. - Do not
silently overwrite an existing record with the same ID. - Report three
counts: imported, skipped as exact duplicates, and skipped because the
same ID has different content ("conflict").

Use a database transaction where appropriate so a failed restore does
not leave the database half-updated.

### 9.4 Backup safety

- Explain that JSON backup files contain personal expense information.
- Do not send backup contents to analytics, logging, or remote
  services.
- Do not automatically restore a file simply because it was selected.
- Keep backup and restore actions clearly separated.

### 9.5 Backup awareness

Because browser-local data can be lost, make backups hard to forget
without being annoying:

- Show "Last backed up: <date>" (BS and AD) in Settings, or "Never".
- After a sensible threshold (for example, 14 days since the last
  backup, or many new expenses since then), show a gentle, dismissible
  reminder. Do not nag repeatedly.
- Optionally offer the Web Share API (where supported) as an extra way
  to send the backup file to Drive, WhatsApp, etc. The normal download
  must always remain available.

---

## 10. CSV export

CSV export is for opening expense records in spreadsheet applications.

### User flow

1.  Open Settings or the export area.
2.  Choose a start date (calendar picker with live BS preview).
3.  Choose an end date (calendar picker with live BS preview).
4.  Optionally choose a payment method (All, Online, Offline), if
    included without complicating the flow.
5.  Preview the number of matching expenses.
6.  Tap Export CSV.
7.  Download the CSV file.

### Required columns

Column Description

---

Date (AD) Gregorian date, preferably `YYYY-MM-DD`
Date (BS) Romanized Nepali date
Title Expense title
Amount Numeric amount in NPR (e.g. `125.50`)
Payment Method Online or Offline
Time Expense time, if available

### CSV requirements

- Include only expenses in the selected inclusive date range.
- Use UTF-8 encoding **with a BOM** so Excel reads Devanagari and
  other non-ASCII titles correctly.
- Escape commas, quotes, and line breaks correctly.
- **Prevent spreadsheet formula injection:** if a title begins with
  `=`, `+`, `-`, or `@` (or a tab/carriage return), neutralize it (for
  example, prefix with an apostrophe) so it is never evaluated as a
  formula.
- Use a descriptive filename, such as
  `exp-expenses-2026-11-01-to-2026-11-29.csv`.
- Amounts must remain plain numbers when opened in spreadsheet
  software: no `Rs.` prefix, no thousands separators, dot as decimal
  separator.
- Do not export internal IDs unless there is a clear reason.
- Show a useful message if no expenses match the selected range.
- Generate the file locally in the browser; do not send expense data
  to a server.

---

## 11. PWA and offline requirements

Exp should feel like an installed mobile app.

### Installability

Provide: - A valid web app manifest - App name and short name -
Appropriate app icons in required sizes (including a maskable icon) -
Theme and background colors - `standalone` display mode - A suitable
start URL and scope

The app should be installable on supported Android browsers. Provide a
simple install prompt or installation guidance when appropriate, without
repeatedly pestering the user.

### Offline support

After the first successful load: - The application shell should be
available offline. - Core screens should open offline. - Add, view,
edit, and delete should work offline. - Search and filtering should work
offline. - JSON backup/restore and CSV export should work offline. -
Expense records should remain in IndexedDB.

Use a service worker and a suitable caching strategy for the app shell
and static assets. Precache all routes and the assets they need,
including the data/payload files Next.js requests during client-side
navigation. **Client-side navigation while offline is the single biggest
technical risk** and must be tested explicitly, not assumed. Do not
cache sensitive user data in a remote cache or send it to a server.

Handle service-worker updates carefully: never force-activate a new
service worker while the user is mid-session or has an unsaved form.
Show a small "Update available -- reload" prompt and apply the update
only when the user chooses (or on next launch).

### Offline indicator

A small, unobtrusive indicator may show whether the device currently has
a connection. Use the wording "No connection" (not "Offline", see
section 3). Do not block core functionality merely because the device is
offline.

### PWA verification

Test: - First online visit - Install flow on Android where available -
Launch from the home screen - Reload while offline - Navigate between
screens while offline - Create and edit expenses while offline - Export
a backup while offline - Receive and apply a service-worker update
without losing an open form

---

## 12. Settings screen

Keep Settings straightforward.

Required sections:

### Appearance

- Theme: System, Light, Dark

### Data and backup

- Export JSON backup (with "Last backed up" date)
- Import / restore JSON backup
- Export expenses as CSV
- Explain that data is stored on this device and should be backed up
  regularly

### App information

- App name and version (read from `package.json` at build time)
- A short privacy statement: expense data is stored locally and is not
  synced to a server

Do not add unnecessary settings in the MVP.

---

## 13. Privacy and security

- No login or user account.
- No remote expense database.
- No analytics that collect expense content.
- No third-party service should receive expense titles, amounts,
  dates, or payment methods.
- Do not put expense data in URLs, query strings, or console logs.
- Validate imported JSON as untrusted input.
- Render user-entered titles as text; do not inject them as HTML.
- Neutralize spreadsheet formulas in CSV export (section 10).
- Keep dependencies limited and review their purpose.
- Clearly explain the limitations of browser-local storage.

The application should not claim to provide encrypted financial storage.
IndexedDB data is local browser storage, not a substitute for a secure
encrypted vault.

---

## 14. Accessibility and usability

- Use semantic HTML and accessible labels.
- All actions must be keyboard accessible on desktop.
- Provide visible focus states.
- Use sufficient text/background contrast.
- Do not communicate Online/Offline payment status by color alone;
  include text or an icon with an accessible label.
- Use appropriately sized touch targets.
- Ensure dialogs and sheets can be operated with a keyboard and
  dismissed safely.
- Associate validation messages with their form fields.
- Respect system reduced-motion preferences.
- Use readable currency formatting, for example `Rs. 1,250.00`
  (lakh/crore grouping for larger amounts).

---

## 15. Error handling and edge cases

Handle these cases intentionally:

- No expenses have been recorded.
- No expenses match a search or filter.
- User submits an empty title.
- User enters zero, a negative amount, more than two decimals, or
  invalid amount text.
- User selects an end date earlier than the start date.
- User imports an invalid or unsupported JSON backup.
- Backup contains duplicate IDs.
- Backup contains malformed dates or unsupported payment methods.
- Merge finds the same ID with different content.
- IndexedDB is unavailable or a database operation fails.
- Browser storage quota is reached.
- User cancels a file picker.
- CSV export has no matching records.
- CSV title starts with a formula character.
- App is opened offline before its first successful load.
- The Nepali date library does not support a selected date.
- App stays open across midnight.
- User refreshes or closes the app after saving an expense.

Show helpful messages. Do not silently discard data or show success when
an operation failed.

---

## 16. Suggested application structure

This is a suggested organization, not a requirement to create every file
exactly as shown.

```text
exp/
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── history/
│   │   └── page.tsx
│   └── settings/
│       └── page.tsx
├── components/
│   ├── dashboard/
│   ├── expenses/
│   ├── history/
│   ├── navigation/
│   ├── settings/
│   └── ui/
├── lib/
│   ├── db/
│   │   ├── database.ts
│   │   └── expenses.ts
│   ├── date/
│   │   └── nepali-date.ts
│   ├── money/
│   │   └── npr.ts          # paisa <-> rupees, formatting, summing
│   ├── export/
│   │   ├── csv.ts
│   │   └── backup.ts
│   ├── validation/
│   └── utils.ts
├── public/
│   ├── icons/
│   └── manifest.json
├── tests/
├── netlify.toml
└── ...
```

Keep database operations, date conversion, money handling, validation,
and file export logic separate from UI components. Avoid putting all
business logic in page components.

---

## 17. Testing requirements

Test the application as a real local-first app, not just as a collection
of screens.

### Tooling

- **Vitest** for pure logic: date conversion, money, validation, CSV,
  backup parsing.
- **fake-indexeddb** for database-layer tests (CRUD, restore
  transactions).
- **Playwright** for end-to-end flows, including offline mode and
  service-worker behavior (Playwright can simulate going offline).
- Manual verification on a real Android device for install and
  standalone launch.

### Expense CRUD

- Add an expense with valid values.
- Reject invalid values.
- View an expense.
- Edit title, amount, payment method, date, and time.
- Delete after confirmation.
- Verify changes remain after refresh and browser restart.

### Money

- Amounts convert to and from paisa exactly (for example `125.50`,
  `0.10 + 0.20`).
- Totals are exact across many records.
- Lakh/crore formatting is correct.

### Dashboard and history

- Today's total is correct.
- Current BS-month total is correct, including at BS month boundaries.
- Online/offline totals are correct.
- Expense count is correct.
- History sorts newest first.
- Search is case-insensitive and works with Devanagari titles.
- Date range is inclusive.
- Payment method filter works.
- Clearing filters restores the full list.

### Date handling

- Verify the required example date: `November 29, 2026` corresponds to
  `Mangsir 13, 2083`, using a reliable date conversion source/library.
- Verify all anchor-date fixtures from an official calendar source.
- Test dates around Nepali month boundaries and year boundaries.
- Test dates around midnight in `Asia/Kathmandu`, including the
  midnight rollover of "today".
- Confirm date-only values do not shift by one day due to timezone
  conversion.
- Confirm invalid dates (for example `2026-02-30`) are rejected.
- Confirm the live BS preview updates when the selected date changes,
  and degrades gracefully outside the supported range.

### Backup and restore

- Export valid JSON.
- Import a valid backup.
- Replace existing data after confirmation (and safety-backup offer).
- Merge without duplicate IDs; report imported / duplicate / conflict
  counts.
- Reject malformed or unsupported backups.
- Confirm a failed import does not partially modify stored data.
- "Last backed up" date updates after a successful export.

### CSV

- Export a selected date range.
- Confirm start and end dates are inclusive.
- Verify all required columns.
- Test titles containing commas, quotes, and line breaks.
- Test titles beginning with `=`, `+`, `-`, `@`.
- Confirm Devanagari titles display correctly in Excel (BOM) and
  Google Sheets, and amounts are numeric.

### PWA and offline

- Verify manifest and icons.
- Verify installation where supported.
- Reload and navigate offline after initial caching.
- Add and edit expenses offline.
- Export files offline.
- Verify a fresh first visit without internet is handled gracefully.
- Verify a service-worker update does not interrupt an open form.

### Responsive and accessibility

- Test narrow Android-sized screens.
- Test tablet and desktop layouts.
- Test keyboard navigation.
- Test light, dark, and system themes.
- Check contrast, focus states, and touch target sizes.

---

## 18. MVP acceptance criteria

The MVP is ready when all of the following are true:

- [ ] The app has a polished, mobile-first interface.
- [ ] The app can be installed as a PWA on supported devices.
- [ ] Core functionality works offline after initial caching,
      including navigation between screens.
- [ ] No login or backend is required.
- [ ] Expense records are stored in IndexedDB, with amounts as integer
      paisa.
- [ ] A user can add, view, edit, and delete expenses.
- [ ] Expense fields are title, amount, payment method, date, and
      optional time.
- [ ] Payment method is Online or Offline, and the UI never confuses
      it with connectivity status.
- [ ] Dates are chosen from a calendar with a live BS preview.
- [ ] The app displays both Romanized BS and English AD dates.
- [ ] Today's total, count, Online total, and Offline total are
      correct.
- [ ] Current month's (BS) total is correct.
- [ ] History supports search and date/payment-method filters.
- [ ] JSON backup exports all expenses.
- [ ] JSON restore supports Replace (with safety backup) and Merge
      modes.
- [ ] Settings shows when the last backup was made.
- [ ] CSV export supports a selected date range, is Excel-safe
      (BOM, formula-neutralized), and keeps amounts numeric.
- [ ] Amounts display with Nepali lakh/crore grouping.
- [ ] Data remains available after refresh and normal browser
      restarts.
- [ ] Errors and empty states are handled clearly.
- [ ] No expense data is sent to a remote server.

---

## 19. Implementation instructions

Before writing application code, follow this workflow. Create a
rules file at the project root that records the out-of-scope list
(section 1), the final product principle (section 20), the "no expense
data in URLs/logs/servers" rule, and the money-in-paisa rule, so these
constraints persist across sessions. Commit to git after each
implementation stage so any stage can be reverted cleanly.

### Step 1 --- Read the required skill

Use the requested mobile-native skill:

```bash
npx skills@latest add emilkowalski/skills --skill mobile-native
```

Read the installed skill instructions and apply relevant guidance to the
mobile experience. If the skill is already installed, inspect and use
the existing installation rather than creating unnecessary duplicates.

### Step 2 --- Inspect the project

- Inspect the existing repository and its current state.
- Check the installed Node.js and package-manager versions.
- Check the existing Next.js version and project conventions.
- Do not overwrite or remove existing work without explaining why.
- If this is a new project, propose a clean setup compatible with the
  available environment.

### Step 3 --- Review the requirements

Read this entire specification. Identify: - Any ambiguities or
contradictions - Suitable libraries for IndexedDB and Nepali date
conversion - PWA/service-worker approach compatible with the Next.js
version, static export, and Netlify (and whether the Vite fallback in
section 2 is warranted) - Risks around offline behavior (especially
client-side navigation), browser storage, and data restoration

Do not invent unsupported date-conversion behavior or claim offline
support without testing it.

### Step 4 --- Present a plan before implementation

First present: 1. Proposed architecture 2. Proposed dependencies and why
each is needed 3. Data model and IndexedDB schema (paisa amounts) 4.
Date-conversion approach, supported range, and anchor-date fixtures 5.
PWA and offline caching strategy, including how client-side navigation
and updates are handled 6. Main screens and user flows (sheets/modals
instead of dynamic routes; calendar picker with live BS preview) 7.
Testing strategy (Vitest, fake-indexeddb, Playwright) 8. Any decisions
that require clarification

**Wait for the user's approval before implementing.** Do not immediately
generate the entire application.

### Step 5 --- Implement incrementally after approval

Implement in small, verifiable stages:

1.  Project setup, design foundation, and app navigation
2.  IndexedDB schema, money utilities, and expense CRUD
3.  Dashboard calculations and history
4.  BS/AD date display, calendar picker with live BS preview, and date
    handling
5.  JSON backup and restore (including safety backup and last-backup
    tracking)
6.  CSV export
7.  PWA installation and offline support
8.  Responsive polish, accessibility, and testing

After each stage: - Run relevant checks and tests. - Fix errors before
moving forward. - Summarize what changed and what was verified. - Commit
the stage. - Do not replace working functionality with mock data. - Do
not leave critical MVP actions as non-functional placeholder buttons.

### Step 6 --- Final verification

Before declaring the MVP complete: - Run linting, type checks, and
available tests. - Build the production application. - Verify Netlify
deployment compatibility (`netlify.toml`, service worker headers). -
Test the production PWA and offline behavior. - Test backup/restore and
CSV export with realistic data. - Document how to install, run, build,
and deploy the app.

---

## 20. Final product principle

When making implementation or design decisions, prioritize this order:

1.  **Data safety and correctness**
2.  **Fast, effortless expense entry**
3.  **Reliable local storage and backup/restore**
4.  **Correct BS/AD date handling**
5.  **Offline and installable PWA experience**
6.  **Clear, minimal visual design**

If a proposed feature makes the app more complicated without materially
improving these goals, leave it out of the MVP.
