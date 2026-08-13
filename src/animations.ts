export const globalTransitions = {
  default: { type: "spring", stiffness: 300, damping: 30 },
  smooth: { type: "tween", ease: "easeInOut", duration: 0.3 },
  page: { duration: 0.4, ease: [0.22, 1, 0.36, 1] }
};

export const hoverAnimation = {
  scale: 1.02,
  transition: globalTransitions.default
};

export const tapAnimation = {
  scale: 0.95,
  transition: globalTransitions.default
};

export const pageTransitionVariants = {
  initial: { opacity: 0, y: 10, filter: "blur(4px)" },
  animate: { opacity: 1, y: 0, filter: "blur(0px)", transition: globalTransitions.page },
  exit: { opacity: 0, y: -10, filter: "blur(4px)", transition: globalTransitions.page }
};

export const sidebarTransition = {
  transition: globalTransitions.smooth
};
