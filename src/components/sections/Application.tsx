import * as React from "react"
import { Building2, FlaskConical, Library, BedDouble, Sun, ArrowRight } from "lucide-react"
import { SectionShell, Sub } from "@/components/SectionShell"
import { Reveal } from "@/components/Reveal"
import { LoadChart } from "@/components/LoadChart"
import { ZONES } from "@/lib/content"
import { T_NODES, E_NODES, PEAK_CAP } from "@/lib/newton"

const ICONS = [Building2, FlaskConical, Library, BedDouble, Sun]
const CAP_WINDOW: [number, number] = [10.53, 17.52]

const LOOP = [
  "Irregular Smart-Meter Logs",
  "Newton DD Curve P_5(t)",
  "Detect >380 kW Window (10:32–17:31)",
  "Pre-Cool HVAC + Stagger Pumps/Labs",
  "Lower Peak Demand Penalty",
]

export function Application() {
  const [active, setActive] = React.useState<number | null>(null)
  const band = active == null ? CAP_WINDOW : ZONES[active].window

  return (
    <SectionShell
      id="application"
      eyebrow="06 / Campus Grid Application"
      heading="From abstract polynomial to real campus power decisions."
      intro="A college campus is a microgrid with conflicting thermal and occupancy schedules. Hovering each zone reveals how interpolated load forecasting guides optimization:"
    >
      <div className="mt-[clamp(40px,6vw,90px)] grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
        <ul className="flex flex-col gap-3" onPointerLeave={() => setActive(null)}>
          {ZONES.map((z, i) => {
            const Icon = ICONS[i]
            const on = active === i
            return (
              <Reveal key={z.name} delay={i * 60} as="li">
                <button
                  className="group w-full rounded-2xl border p-5 text-left backdrop-blur-md transition-colors duration-500"
                  style={{
                    borderColor: on ? "rgba(245,186,112,.6)" : "rgba(255,255,255,.1)",
                    background: on ? "rgba(245,186,112,.09)" : "rgba(255,255,255,.035)",
                  }}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onClick={() => setActive(i)}
                  aria-expanded={on}
                >
                  <div className="flex items-center gap-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full border transition-colors duration-500" style={{ borderColor: on ? "#f5ba70" : "rgba(255,255,255,.2)", color: on ? "#f5ba70" : "rgba(245,239,226,.7)", background: on ? "rgba(245,186,112,.12)" : "transparent" }}>
                      <Icon size={19} strokeWidth={1.6} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[10px] uppercase tracking-[.18em] text-cream/45">Zone 0{i + 1}</div>
                      <div className="font-serif text-[clamp(18px,1.7vw,24px)] leading-tight">{z.name}</div>
                    </div>
                  </div>
                  <div className="grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ gridTemplateRows: on ? "1fr" : "0fr", opacity: on ? 1 : 0 }}>
                    <div className="overflow-hidden">
                      <div className="pl-[60px] pt-3">
                        <div className="inline-block rounded-full border border-amber/50 px-3 py-1 font-mono text-[10.5px] uppercase tracking-[.12em] text-amber">{z.label}</div>
                        <p className="mt-3 text-[14.5px] leading-relaxed text-cream/75">{z.body}</p>
                      </div>
                    </div>
                  </div>
                </button>
              </Reveal>
            )
          })}
        </ul>

        <div className="lg:sticky lg:top-28 lg:self-start">
          <Reveal>
            <div className="rounded-3xl border border-white/10 bg-black/40 p-4 backdrop-blur-md md:p-6">
              <div className="mb-3 flex items-center justify-between gap-3 font-mono text-[10.5px] uppercase tracking-[.16em]">
                <span className="text-cream/55">
                  <span className="eq normal-case tracking-normal">P<Sub>5</Sub>(t)</span> · load vs zone window
                </span>
                <span className="text-amber">{active == null ? "Detected >380 kW · 10:32–17:31" : ZONES[active].short}</span>
              </div>
              <LoadChart t={T_NODES} E={E_NODES} cap={PEAK_CAP} fillAbove band={band} />
              <p className="mt-3 border-t border-white/10 pt-3 text-[13px] leading-relaxed text-cream/60">
                Shaded region = interpolated demand above the <span className="font-mono text-amber">380 kW</span> cap. The highlighted band follows the zone you hover.
              </p>
            </div>
          </Reveal>
        </div>
      </div>

      <div className="mt-[clamp(48px,7vw,100px)]">
        <Reveal>
          <div className="mb-6 font-mono text-[11px] uppercase tracking-[.22em] text-cream/55">Actionable optimization loop</div>
        </Reveal>
        <div className="flex flex-col items-stretch gap-3 lg:flex-row lg:items-center">
          {LOOP.map((l, i) => (
            <React.Fragment key={l}>
              <Reveal delay={i * 90} className="flex-1">
                <div className="loop-chip h-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4 text-center text-[13.5px] leading-snug text-cream backdrop-blur-md" style={{ animationDelay: `${i * 0.9}s` }}>
                  <div className="mb-1 font-mono text-[10px] text-amber">0{i + 1}</div>
                  {l === "Newton DD Curve P_5(t)" ? (
                    <>
                      Newton DD Curve <span className="eq">P<Sub>5</Sub>(t)</span>
                    </>
                  ) : (
                    l
                  )}
                </div>
              </Reveal>
              {i < LOOP.length - 1 && <ArrowRight className="mx-auto shrink-0 rotate-90 text-amber/70 lg:rotate-0" size={20} />}
            </React.Fragment>
          ))}
        </div>
      </div>
    </SectionShell>
  )
}
