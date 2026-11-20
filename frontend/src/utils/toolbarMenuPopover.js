/**
 * Keep a single toolbar menu open.
 * Stacked ion-popover hosts are transparent outside `.popover-content`,
 * so a leftover sibling menu reads as a broken translucent background.
 *
 * Note: `popover.isOpen` stays false unless the overlay is in controlled
 * mode, so we key off the `overlay-hidden` class instead.
 */
export function dismissSiblingToolbarMenus(event) {
  const current = resolvePopover(event)
  if (!current || typeof document === 'undefined') return

  document.querySelectorAll('ion-popover.toolbar-menu-popover').forEach((popover) => {
    if (popover === current) return
    if (!popover.classList.contains('overlay-hidden')) {
      popover.dismiss()
    }
  })
}

function resolvePopover(event) {
  const candidates = [event?.target, event?.currentTarget]
  for (const node of candidates) {
    if (!node) continue
    if (node.tagName === 'ION-POPOVER') return node
    if (typeof node.closest === 'function') {
      const found = node.closest('ion-popover')
      if (found) return found
    }
  }
  return null
}
