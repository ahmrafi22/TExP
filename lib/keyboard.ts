/** True while the user is typing, so single-key shortcuts must stay out of the way. */
export function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null
  if (!el || typeof el.tagName !== "string") return false
  return el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable
}

/** Canvas shortcuts (Space, Delete, …) shouldn't reach the studio behind an open dialog or menu. */
export function blocksCanvasShortcut(target: EventTarget | null): boolean {
  return isTypingTarget(target) || !!document.querySelector('[role="dialog"][data-state="open"], [role="menu"][data-state="open"]')
}
