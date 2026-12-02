import * as React from "react"
import { Reveal } from "@/components/Reveal"

export function SectionShell({
  id,
  eyebrow,
  heading,
  intro,
  children,
  className = "",
}: {
  id: string
  eyebrow: string
  heading: React.ReactNode
  intro?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <section id={id} className={`relative px-5 py-[clamp(80px,11vw,160px)] md:px-10 ${className}`}>
      <div className="mx-auto max-w-[1280px]">
        <Reveal>
          <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[.22em] text-amber">
            <span className="h-px w-8 bg-amber/70" />
            {eyebrow}
          </div>
        </Reveal>
        <Reveal delay={80}>
          <h2 className="mt-5 max-w-[16em] font-serif text-[clamp(34px,5vw,74px)] font-light leading-[1] tracking-[-0.03em] text-cream">{heading}</h2>
        </Reveal>
        {intro && (
          <Reveal delay={160}>
            <p className="mt-6 max-w-[40em] text-[clamp(15px,1.2vw,18px)] leading-relaxed text-cream/70">{intro}</p>
          </Reveal>
        )}
        {children}
      </div>
    </section>
  )
}

/** inline math helpers */
export const Sub = ({ children }: { children: React.ReactNode }) => <sub className="text-[.7em]">{children}</sub>
export const Sup = ({ children }: { children: React.ReactNode }) => <sup className="text-[.7em]">{children}</sup>
export const Frac = ({ n, d }: { n: React.ReactNode; d: React.ReactNode }) => (
  <span className="mx-1 inline-flex flex-col items-center align-middle leading-tight">
    <span className="border-b border-cream/60 px-1.5 pb-0.5">{n}</span>
    <span className="px-1.5 pt-0.5">{d}</span>
  </span>
)
export const Mono = ({ children }: { children: React.ReactNode }) => (
  <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[.86em] text-amber">{children}</code>
)
