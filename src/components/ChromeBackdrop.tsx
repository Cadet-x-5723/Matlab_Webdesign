import * as React from "react"
import { ChromeArcs } from "@/components/ui/chrome-arcs"

/**
 * Fixed-feel chrome-arc backdrop for every section after the hero, with a smooth parallax:
 * the stack drifts slower than the page, scales and rotates slightly as you scroll, and the pointer
 * (forwarded from the window, since content sits on top) slides the light along the arcs.
 */
export function ChromeBackdrop() {
  const wrap = React.useRef<HTMLDivElement>(null)
  const layer = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const el = wrap.current
    const inner = layer.current
    if (!el || !inner) return
    let raf = 0
    let cur = 0
    let target = 0
    const tick = () => {
      raf = 0
      cur += (target - cur) * 0.075
      const p = cur // 0..1 progress through the content area
      const vh = window.innerHeight
      inner.style.transform = `translate3d(0, ${((0.5 - p) * 0.17 * vh).toFixed(2)}px, 0) scale(${(1.2 + Math.sin(p * Math.PI) * 0.08).toFixed(3)}) rotate(${(-2.5 + p * 5).toFixed(3)}deg)`
      if (Math.abs(target - cur) > 0.0002) raf = requestAnimationFrame(tick)
    }
    const onScroll = () => {
      const top = el.getBoundingClientRect().top + window.scrollY
      const span = Math.max(1, el.offsetHeight - window.innerHeight)
      target = Math.min(1, Math.max(0, (window.scrollY - top) / span))
      if (!raf) raf = requestAnimationFrame(tick)
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)

    // forward pointer to the arcs (content layers cover the canvas)
    const onMove = (e: PointerEvent) => {
      const target = inner.querySelector("canvas") ?? inner
      target.dispatchEvent(new PointerEvent("pointermove", { clientX: e.clientX, clientY: e.clientY, bubbles: true }))
    }
    window.addEventListener("pointermove", onMove, { passive: true })
    return () => {
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      window.removeEventListener("pointermove", onMove)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div ref={wrap} className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <div ref={layer} className="absolute inset-x-0 -top-[10vh] h-[120vh] will-change-transform">
          <ChromeArcs className="h-full w-full" tint={["#ffb870", "#6b9bff"]} intensity={0.95} speed={0.6} />
        </div>
        {/* readability veil */}
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(0,0,0,.55), rgba(0,0,0,.38) 40%, rgba(0,0,0,.5))" }} />
        <div className="absolute inset-0" style={{ background: "radial-gradient(120% 90% at 50% 50%, transparent 40%, rgba(0,0,0,.6))" }} />
      </div>
      {/* seam with the hero */}
      <div className="absolute inset-x-0 top-0 h-[28vh] bg-gradient-to-b from-black to-transparent" />
    </div>
  )
}
