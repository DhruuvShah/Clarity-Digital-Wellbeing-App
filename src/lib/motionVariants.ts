// Shared Framer Motion variant factories for the page-level
// stagger-container + fade-in-item pattern repeated (with page-specific
// timing) across most pages. Each page keeps its own tuning by passing
// its existing values through, so this is a pure de-duplication of the
// object-literal boilerplate, not a visual change.
const EASE_OUT: [number, number, number, number] = [0.25, 0.1, 0.25, 1];

export function staggerContainer(staggerChildren: number, opts: { fadeContainer?: boolean } = {}) {
  const { fadeContainer = true } = opts;
  return {
    hidden: fadeContainer ? { opacity: 0 } : {},
    visible: {
      opacity: fadeContainer ? 1 : undefined,
      transition: { staggerChildren },
    },
  };
}

export function fadeUpItem(offsetY = 16, duration = 0.25) {
  return {
    hidden: { opacity: 0, y: offsetY },
    visible: { opacity: 1, y: 0, transition: { duration, ease: EASE_OUT } },
  };
}

export function fadeSideItem(offsetX = -12, duration = 0.25) {
  return {
    hidden: { opacity: 0, x: offsetX },
    visible: { opacity: 1, x: 0, transition: { duration, ease: EASE_OUT } },
  };
}
