import * as React from "react"
import { SectionShell, Sub } from "@/components/SectionShell"
import { OBJECTIVES } from "@/lib/content"

function Rich({ text }: { text: string }) {
  const parts = text.split(/(P_\{n-1\}\(t\)|\d[\d.,]*\s?(?:kW|kWh|IST)|O\(n\))/g)
  return (
    <>
      {parts.map((p, i) => {
        if (p === "P_{n-1}(t)")
          return (
            <span key={i} className="eq text-amber">
              P<Sub>n-1</Sub>(t)
            </span>
          )
        if (/^(\d[\d.,]*\s?(kW|kWh|IST)|O\(n\))$/.test(p)) return <span key={i} className="font-mono text-[.88em] text-amber">{p}</span>
        return <React.Fragment key={i}>{p}</React.Fragment>
      })}
    </>
  )
}

export function Objectives() {
  const rows = React.useRef<(HTMLLIElement | null)[]>([])

  React.useEffect(() => {
    let raf = 0
    const update = () => {
      raf = 0
      const vh = window.innerHeight
      rows.current.forEach((el) => {
        if (!el) return
        const r = el.getBoundingClientRect()
        const c = r.top + r.height / 2
        const d = Math.abs(c - vh * 0.52) / vh
        const p = Math.max(0, Math.min(1, 1 - d * 2.3))
        el.style.setProperty("--p", p.toFixed(3))
      })
    }
    const on = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    update()
    window.addEventListener("scroll", on, { passive: true })
    window.addEventListener("resize", on)
    return () => {
      window.removeEventListener("scroll", on)
      window.removeEventListener("resize", on)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <SectionShell
      id="objectives"
      eyebrow="03 / Project Objectives"
      heading="Turning irregular meter logs into continuous energy intelligence."
      intro="Campus electrical meters rarely log at uniform intervals due to shift handovers, sensor drops, and event-driven polling. Our project addresses four concrete engineering goals:"
    >
      <ol className="mt-[clamp(48px,7vw,110px)] border-t border-white/10">
        {OBJECTIVES.map((o, i) => (
          <li
            key={o.n}
            ref={(el) => {
              rows.current[i] = el
            }}
            className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-3 border-b border-white/10 py-[clamp(28px,4.5vw,64px)] md:grid-cols-[auto_1fr_1.1fr] md:gap-x-10"
            style={{
              opacity: "calc(.18 + var(--p, 0) * .82)",
              transform: "translateX(calc((1 - var(--p, 0)) * 26px))",
              transition: "opacity .25s linear, transform .25s linear",
            }}
          >
            <span
              className="font-display text-[clamp(52px,8vw,128px)] leading-[.85]"
              style={{ color: "color-mix(in srgb, #f5ba70 calc(var(--p, 0) * 100%), rgba(245,239,226,.35))", textShadow: "0 0 calc(var(--p,0) * 40px) rgba(245,186,112,.45)" }}
            >
              {o.n}
            </span>
            <h3 className="self-center font-serif text-[clamp(22px,2.6vw,38px)] font-light leading-[1.08] tracking-[-0.02em]">{o.title}</h3>
            <p className="col-span-2 text-[clamp(14px,1.1vw,17px)] leading-[1.65] text-cream/70 md:col-span-1 md:self-center">
              <Rich text={o.body} />
            </p>
          </li>
        ))}
      </ol>
    </SectionShell>
  )
}
