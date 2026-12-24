import type { MouseEvent, PointerEvent } from "react"

type Select = HTMLSelectElement

/** The select a mouse button went down on, until it comes up. */
let pressed: Select | null = null

/** `showPicker` is newer than some browsers, and refused in foreign iframes. */
const canOpen = (select: Select) =>
  "showPicker" in select && window.self === window.top

/**
 * Props for a `<select>` that open its list on click instead of on press.
 *
 * A list with no room above or below opens under the pointer. Chromium on Linux
 * then takes the release of that same click as a choice: the list flashes and a
 * random option is selected. Touch and keyboard are left to the browser.
 */
export const openOnClick = {
  onPointerDown(event: PointerEvent<Select>) {
    const select = event.currentTarget
    const isClick = event.pointerType === "mouse" && event.button === 0
    pressed = isClick && canOpen(select) ? select : null
  },
  onMouseDown(event: MouseEvent<Select>) {
    if (pressed !== event.currentTarget) return
    event.preventDefault()
    pressed.focus()
  },
  onClick(event: MouseEvent<Select>) {
    // Clicking a label also sends a click here, but with nothing pressed.
    if (pressed !== event.currentTarget) return
    pressed = null
    event.currentTarget.showPicker()
  },
}
