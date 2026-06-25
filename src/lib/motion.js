// Motion-capability checks. Read at effect time, not module load, so they
// respond if the user changes OS settings between visits.
const mq = (q) => typeof window !== 'undefined' && window.matchMedia && window.matchMedia(q).matches

export const prefersReducedMotion = () => mq('(prefers-reduced-motion: reduce)')
export const canHover = () => mq('(hover: hover) and (pointer: fine)')
