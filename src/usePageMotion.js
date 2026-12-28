import { useLayoutEffect, useRef } from 'react'

// Only read positions around an actual edit. Skip the animation on long lists
// and respect the device motion setting in addition to the CSS media query.
export function usePageMotion(pages) {
  const grid = useRef(null)
  const before = useRef(null)
  function capture() {
    if (!grid.current || pages.length > 160 || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return
    const positions = new Map()
    for (const node of grid.current.children) {
      const rect = node.getBoundingClientRect()
      if (rect.bottom > 0 && rect.top < innerHeight) positions.set(node.dataset.page, rect)
    }
    before.current = positions
  }
  useLayoutEffect(() => {
    const first = before.current
    before.current = null
    if (!first || !grid.current) return
    const changes = []
    for (const node of grid.current.children) {
      const previous = first.get(node.dataset.page)
      if (!previous) continue
      const next = node.getBoundingClientRect()
      const dx = previous.left - next.left,
        dy = previous.top - next.top
      if ((dx || dy) && next.bottom > 0 && next.top < innerHeight) changes.push({ node, dx, dy })
    }
    for (const { node, dx, dy } of changes) {
      node.animate?.([{ translate: dx + 'px ' + dy + 'px' }, { translate: '0 0' }], {
        duration: 255,
        easing: 'cubic-bezier(.18,.8,.3,1)',
      })
    }
  }, [pages])
  return { grid, capture }
}
