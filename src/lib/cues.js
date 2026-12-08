/**
 * Adds a scene's text cues to its scrubbed timeline. Each cue's characters
 * rise in one by one at `at[0]` and the line blurs away before `at[1]`.
 * Cue elements are found by data-cue="index".
 */
export function addCues(tl, q, cues, reduced) {
  cues.forEach((cue, index) => {
    const el = q(`[data-cue="${index}"]`)[0]
    if (!el) return
    const chars = el.querySelectorAll('[data-char]')
    const [start, end] = cue.at

    tl.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.001 }, start)
    if (reduced) {
      tl.fromTo(chars, { opacity: 0 }, { opacity: 1, duration: 0.03 }, start)
    } else {
      tl.fromTo(
        chars,
        { opacity: 0, yPercent: 80 },
        { opacity: 1, yPercent: 0, duration: 0.035, ease: 'power2.out', stagger: { amount: 0.05 } },
        start,
      )
    }
    tl.to(
      el,
      { autoAlpha: 0, y: reduced ? 0 : -24, filter: reduced ? 'none' : 'blur(10px)', duration: 0.04 },
      end - 0.04,
    )
  })
}
