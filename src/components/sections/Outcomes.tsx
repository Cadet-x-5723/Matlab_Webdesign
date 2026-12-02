import * as React from "react"
import { ShieldAlert } from "lucide-react"
import { SectionShell, Sub } from "@/components/SectionShell"
import { Reveal, useInView } from "@/components/Reveal"

/** Odometer-style rolling digits */
function Rolling({ value, run }: { value: string; run: boolean }) {
  return (
    <span className="inline-flex items-baseline tabular-nums" aria-label={value}>
      {value.split("").map((ch, i) => {
        if (!/\d/.test(ch)) return <span key={i}>{ch}</span>
        const n = Number(ch)
        return (
          <span key={i} className="relative inline-block h-[1em] w-[.58em] overflow-hidden" aria-hidden>
            <span
              className="absolute left-0 top-0 flex w-full flex-col"
              style={{
                transform: `translateY(${run ? -n * 10 : 0}%)`,
                transition: `transform ${1.4 + i * 0.12}s cubic-bezier(.16,1,.3,1) ${i * 60}ms`,
              }}
            >
              {Array.from({ length: 10 }, (_, k) => (
                <span key={k} className="block h-[1em] text-center leading-[1]">{k}</span>
              ))}
            </span>
            <span className="invisible block h-[1em] text-center leading-[1]">{ch}</span>
          </span>
        )
      })}
    </span>
  )
}

function Card({ className = "", delay = 0, children }: { className?: string; delay?: number; children: (run: boolean) => React.ReactNode }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.3)
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`)
  }
  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      className={`spot reveal ${inView ? "in" : ""} group overflow-hidden rounded-3xl border border-white/10 bg-white/[0.035] p-7 backdrop-blur-md md:p-9 ${className}`}
      style={{ ["--d" as string]: `${delay}ms` }}
    >
      {children(inView)}
    </div>
  )
}

const Label = ({ n, children }: { n: string; children: React.ReactNode }) => (
  <div className="flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[.2em] text-cream/55">
    <span>{children}</span>
    <span className="text-amber">{n}</span>
  </div>
)

const Hl = ({ children }: { children: React.ReactNode }) => <span className="font-mono text-[.88em] text-amber">{children}</span>

export function Outcomes() {
  return (
    <SectionShell id="outcomes" eyebrow="04 / Expected Outcomes" heading="Measurable deliverables, mathematically verified.">
      <div className="mt-[clamp(40px,6vw,90px)] grid gap-4 md:grid-cols-12 md:gap-5">
        {/* 1 */}
        <Card className="md:col-span-5" delay={0}>
          {(run) => (
            <>
              <Label n="01">Exact Node Fidelity</Label>
              <div className="mt-8 font-display text-[clamp(64px,8.5vw,128px)] leading-none text-cream">
                <Rolling value="0.00" run={run} />
                <span className="text-amber">%</span>
              </div>
              <div className="mt-2 font-serif text-xl italic text-cream/85">Residual Error at Measured Nodes</div>
              <div className="mt-6 flex items-center gap-2">
                {[1, 5.5, 9, 13, 18, 23.5].map((t, i) => (
                  <span key={t} className="relative grid h-7 w-7 place-items-center rounded-full border border-amber/50" style={{ transition: `all .6s ${i * 120 + 600}ms`, background: run ? "rgba(245,186,112,.25)" : "transparent" }}>
                    <span className="h-1.5 w-1.5 rounded-full bg-amber" />
                  </span>
                ))}
              </div>
              <p className="mt-6 text-[15px] leading-relaxed text-cream/65">
                Guarantees <span className="eq text-amber">P<Sub>5</Sub>(t<Sub>i</Sub>) = E<Sub>i</Sub></span> identically across all six unequally spaced smart-meter timestamps (<Hl>Δt = 3.5h</Hl> to <Hl>5.5h</Hl>).
              </p>
            </>
          )}
        </Card>

        {/* 2 */}
        <Card className="md:col-span-7" delay={90}>
          {(run) => (
            <>
              <Label n="02">Interpolated Peak Detection</Label>
              <div className="mt-8 flex items-end gap-3 font-display text-[clamp(64px,8.5vw,128px)] leading-none text-cream">
                <Rolling value="452.8" run={run} />
                <span className="pb-[.12em] font-sans text-[clamp(18px,2vw,28px)] font-medium text-amber">kW</span>
              </div>
              <div className="mt-2 font-serif text-xl italic text-cream/85">Hidden Peak at 14:03 IST</div>
              <div className="mt-6 flex h-16 items-end gap-1.5" aria-hidden>
                {[112, 148, 315, 446, 452.8, 439.83, 362, 145].map((v, i) => (
                  <span key={i} className="flex-1 rounded-t-sm" style={{ height: run ? `${(v / 452.8) * 100}%` : "4%", background: i === 4 ? "#f5ba70" : "rgba(245,239,226,.22)", boxShadow: i === 4 ? "0 0 18px rgba(245,186,112,.7)" : "none", transition: `height 1.1s cubic-bezier(.16,1,.3,1) ${i * 70 + 300}ms` }} />
                ))}
              </div>
              <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-cream/65">
                Captures the <Hl>6.8 kW</Hl> overshoot occurring 63 minutes after the <Hl>13:00</Hl> meter reading (<Hl>446 kW</Hl>).
              </p>
            </>
          )}
        </Card>

        {/* 3 */}
        <Card className="md:col-span-7" delay={0}>
          {(run) => (
            <>
              <Label n="03">Shiftable Peak Load</Label>
              <div className="mt-8 flex flex-wrap items-end gap-x-3 font-display text-[clamp(64px,8.5vw,128px)] leading-none text-cream">
                <Rolling value="338.4" run={run} />
                <span className="pb-[.12em] font-sans text-[clamp(18px,2vw,28px)] font-medium text-amber">kWh/day</span>
              </div>
              <div className="mt-2 font-serif text-xl italic text-cream/85">Demand Above 380 kW Cap</div>
              <div className="mt-6">
                <div className="relative h-2.5 overflow-hidden rounded-full bg-white/10">
                  <span className="absolute inset-y-0 left-[43.9%] rounded-full bg-gradient-to-r from-amber to-coral" style={{ width: run ? "29.1%" : "0%", transition: "width 1.6s cubic-bezier(.16,1,.3,1) .5s", boxShadow: "0 0 14px rgba(232,112,81,.7)" }} />
                </div>
                <div className="mt-2 flex justify-between font-mono text-[10px] uppercase tracking-[.14em] text-cream/45">
                  <span>00:00</span>
                  <span className="text-coral">10:32 → 17:31</span>
                  <span>24:00</span>
                </div>
              </div>
              <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-cream/65">
                Isolates <Hl>5.39%</Hl> of the <Hl>6,273.4 kWh</Hl> daily energy envelope concentrated between <Hl>10:32</Hl> and <Hl>17:31 IST</Hl>.
              </p>
            </>
          )}
        </Card>

        {/* 4 */}
        <Card className="md:col-span-5" delay={90}>
          {(run) => (
            <>
              <Label n="04">Illustrative Cost Impact</Label>
              <div className="mt-8 flex flex-wrap items-end gap-x-1 font-display text-[clamp(56px,7vw,108px)] leading-none text-cream">
                <span className="text-amber">₹</span>
                <Rolling value="25,376" run={run} />
                <span className="pb-[.12em] font-sans text-[clamp(16px,1.6vw,24px)] font-medium text-amber">/mo</span>
              </div>
              <div className="mt-2 font-serif text-xl italic text-cream/85">Modeled ToU Tariff Saving</div>
              <div className="mt-6 flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[.1em]">
                <span className="rounded-full border border-coral/60 px-3 py-1.5 text-coral">₹8.50/kWh peak</span>
                <span className="text-cream/50">→</span>
                <span className="rounded-full border border-amber/60 px-3 py-1.5 text-amber">₹6.00/kWh off-peak</span>
              </div>
              <p className="mt-6 text-[15px] leading-relaxed text-cream/65">
                Projected savings (~<Hl>₹3.09 Lakh/yr</Hl>) when shifting <Hl>338.4 kWh/day</Hl> from peak (<Hl>₹8.50/kWh</Hl>) to off-peak (<Hl>₹6.00/kWh</Hl>) windows.
              </p>
            </>
          )}
        </Card>
      </div>

      <Reveal delay={100}>
        <div className="mt-5 flex items-start gap-4 rounded-2xl border border-coral/30 bg-coral/[0.07] p-5 backdrop-blur-sm md:p-6">
          <ShieldAlert className="mt-0.5 shrink-0 text-coral" size={22} />
          <p className="text-[14.5px] leading-relaxed text-cream/75">
            <span className="font-mono text-[11px] uppercase tracking-[.18em] text-coral">Outcome safeguard · </span>
            Built-in guardrails automatically flag extrapolation outside <Hl>[1.0h, 23.5h]</Hl> and warn against Runge’s oscillation if high-degree global polynomials (<Hl>n ≥ 8</Hl>) are entered.
          </p>
        </div>
      </Reveal>
    </SectionShell>
  )
}
