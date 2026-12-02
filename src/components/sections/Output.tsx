import * as React from "react"
import { AlertTriangle, RotateCcw, CheckCircle2 } from "lucide-react"
import { SectionShell, Sub } from "@/components/SectionShell"
import { Reveal } from "@/components/Reveal"
import { LoadChart } from "@/components/LoadChart"
import { DD_TABLE, SAMPLES } from "@/lib/content"
import { T_NODES, E_NODES, PEAK_CAP, analyse, fmtClock, makeModel } from "@/lib/newton"

const COEFFS = ["b0 = 112.0000", "b1 = 8.0000", "b2 = 4.9643", "b3 = -0.5800", "b4 = 0.01760", "b5 = 0.000481"]
const HEAD = ["t_i (h)", "E_i = f[t_i]", "Δ¹ DD", "Δ² DD", "Δ³ DD", "Δ⁴ DD", "Δ⁵ DD"]

const fmtInt = (n: number) => Math.round(n).toLocaleString("en-IN")

function Stat({ label, value, unit, tone = "cream" }: { label: string; value: string; unit?: string; tone?: "cream" | "amber" | "coral" }) {
  const c = tone === "amber" ? "text-amber" : tone === "coral" ? "text-coral" : "text-cream"
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
      <div className="font-mono text-[10px] uppercase tracking-[.16em] text-cream/50">{label}</div>
      <div className={`mt-2 font-display text-[clamp(28px,2.6vw,40px)] leading-none ${c}`}>
        {value}
        {unit && <span className="ml-1.5 font-sans text-[13px] font-medium text-cream/55">{unit}</span>}
      </div>
    </div>
  )
}

export function Output() {
  const [E, setE] = React.useState<number[]>(E_NODES)
  const [q, setQ] = React.useState(13.5)
  const [cap, setCap] = React.useState(PEAK_CAP)
  const { P } = React.useMemo(() => makeModel(T_NODES, E), [E])
  const res = React.useMemo(() => analyse(T_NODES, E, cap), [E, cap])
  const est = P(q)
  const outside = q < 1 || q > 23.5
  const dirty = E.some((v, i) => v !== E_NODES[i]) || cap !== PEAK_CAP
  const monthly = res.excess * 30 * 2.5
  const yearly = res.excess * 365 * 2.5

  return (
    <SectionShell id="output" eyebrow="08 / Verified Output & Live Workbench" heading="Inspect every coefficient. Stress-test the curve live.">
      {/* DD table */}
      <Reveal>
        <div className="mt-[clamp(40px,6vw,90px)] overflow-hidden rounded-3xl border border-white/10 bg-black/40 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
            <span className="font-mono text-[11px] uppercase tracking-[.2em] text-cream/60">Verified divided difference table</span>
            <div className="flex flex-wrap gap-2">
              {COEFFS.map((c) => (
                <span key={c} className="rounded-full border border-amber/40 bg-amber/10 px-2.5 py-1 font-mono text-[10.5px] text-amber">{c}</span>
              ))}
            </div>
          </div>
          <div className="scroll-hide overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-right font-mono text-[13.5px]">
              <thead>
                <tr className="text-cream/55">
                  {HEAD.map((h, i) => (
                    <th key={h} className="border-b border-white/10 px-5 py-3.5 text-[11px] font-medium uppercase tracking-[.12em]">
                      {i === 0 ? (
                        <>
                          t<Sub>i</Sub> (h)
                        </>
                      ) : i === 1 ? (
                        <>
                          E<Sub>i</Sub> = f[t<Sub>i</Sub>]
                        </>
                      ) : (
                        h
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DD_TABLE.map((row, r) => (
                  <tr key={r} className="group transition-colors hover:bg-white/[0.04]">
                    {row.map((cell, c) => (
                      <td
                        key={c}
                        className={`border-b border-white/[0.06] px-5 py-3 ${r === 0 && c > 0 ? "bg-amber/[0.09] font-semibold text-amber" : c === 0 ? "text-cream/60" : cell ? "text-cream/85" : "text-cream/25"}`}
                      >
                        {cell ?? "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Reveal>

      {/* sample estimates */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SAMPLES.map((s, i) => {
          const extrap = s.t < 1 || s.t > 23.5
          return (
            <Reveal key={s.label} delay={i * 60}>
              <button
                onClick={() => setQ(s.t)}
                className="group h-full w-full rounded-2xl border bg-white/[0.035] p-5 text-left backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/[0.07]"
                style={{ borderColor: Math.abs(q - s.t) < 0.005 ? "rgba(245,186,112,.7)" : extrap ? "rgba(232,112,81,.4)" : "rgba(255,255,255,.1)" }}
              >
                <div className="font-mono text-[11px] uppercase tracking-[.1em] text-cream/55">{s.label}</div>
                <div className="mt-3 flex items-baseline gap-2 font-display text-[40px] leading-none text-cream">
                  {s.kw}
                  <span className="font-sans text-[13px] text-amber">kW</span>
                </div>
                <div className={`mt-2 text-[13.5px] ${extrap ? "text-coral" : "text-cream/65"}`}>{s.note}</div>
              </button>
            </Reveal>
          )
        })}
      </div>

      {/* workbench */}
      <Reveal>
        <div className="mt-[clamp(40px,6vw,90px)] rounded-3xl border border-white/12 bg-black/45 p-4 backdrop-blur-md md:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[.2em] text-amber">Live workbench</div>
              <div className="mt-1 text-[14px] text-cream/60">Drag across the plot, move the sliders, or edit any meter reading — every coefficient is recomputed instantly.</div>
            </div>
            <button
              onClick={() => {
                setE(E_NODES)
                setCap(PEAK_CAP)
                setQ(13.5)
              }}
              disabled={!dirty && q === 13.5}
              className="flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 font-mono text-[11px] uppercase tracking-[.12em] text-cream/80 transition hover:bg-cream hover:text-ink disabled:opacity-35"
            >
              <RotateCcw size={13} /> Reset
            </button>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <div>
              <LoadChart t={T_NODES} E={E} cap={cap} q={q} fillAbove extend onQuery={setQ} />
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <div className="flex justify-between font-mono text-[11px] uppercase tracking-[.14em] text-cream/55">
                    <span>
                      Query t<Sub>*</Sub>
                    </span>
                    <span className="text-amber">{q.toFixed(2)} h · {fmtClock(q)} IST</span>
                  </div>
                  <input type="range" min={0} max={24} step={0.01} value={q} onChange={(e) => setQ(Number(e.target.value))} className="mt-2 w-full accent-[#f5ba70]" />
                </label>
                <label className="block">
                  <div className="flex justify-between font-mono text-[11px] uppercase tracking-[.14em] text-cream/55">
                    <span>Peak cap</span>
                    <span className="text-coral">{cap} kW</span>
                  </div>
                  <input type="range" min={200} max={460} step={1} value={cap} onChange={(e) => setCap(Number(e.target.value))} className="mt-2 w-full accent-[#e87051]" />
                </label>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <div className="rounded-2xl border p-5 transition-colors" style={{ borderColor: outside ? "rgba(232,112,81,.6)" : "rgba(245,186,112,.4)", background: outside ? "rgba(232,112,81,.08)" : "rgba(245,186,112,.06)" }}>
                <div className="font-mono text-[10.5px] uppercase tracking-[.16em] text-cream/55">
                  <span className="eq normal-case tracking-normal">P<Sub>5</Sub>(t<Sub>*</Sub>)</span> at {q.toFixed(2)} h
                </div>
                <div className="mt-2 font-display text-[clamp(52px,5vw,76px)] leading-none text-cream">
                  {est.toFixed(2)} <span className="font-sans text-[16px] font-medium text-amber">kW</span>
                </div>
                <div className={`mt-3 flex items-start gap-2 text-[13px] leading-snug ${outside ? "text-coral" : "text-[#8fd6a8]"}`}>
                  {outside ? <AlertTriangle size={16} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={16} className="mt-0.5 shrink-0" />}
                  {outside ? `Query time ${q.toFixed(2)} h is outside [1.00, 23.50] h (Extrapolation).` : "Interpolation — inside the measured range [1.0, 23.5] h."}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Stat label="Interpolated peak" value={res.maxKW.toFixed(2)} unit="kW" tone="amber" />
                <Stat label="Peak at" value={fmtClock(res.maxT)} unit="IST" />
                <Stat label="Daily energy" value={res.daily.toLocaleString("en-IN", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} unit="kWh" />
                <Stat label={`Shiftable > ${cap} kW`} value={res.excess.toFixed(1)} unit="kWh" tone="coral" />
                <Stat label="ToU saving / month" value={`₹${fmtInt(monthly)}`} />
                <Stat label="ToU saving / year" value={`₹${(yearly / 1e5).toFixed(2)}L`} />
              </div>
              {res.windowStart != null && (
                <div className="font-mono text-[11px] uppercase tracking-[.12em] text-cream/55">
                  Window above cap: <span className="text-amber">{fmtClock(res.windowStart)} → {fmtClock(res.windowEnd!)} IST</span>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-white/10 pt-5">
            <div className="mb-3 font-mono text-[10.5px] uppercase tracking-[.18em] text-cream/55">Meter readings E<Sub>i</Sub> (kW) — edit to stress-test</div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {T_NODES.map((t, i) => (
                <label key={t} className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
                  <div className="font-mono text-[10px] text-cream/50">{fmtClock(t)} · t<Sub>{i}</Sub> = {t.toFixed(1)}</div>
                  <input
                    type="number"
                    value={E[i]}
                    step={5}
                    onChange={(e) => {
                      const v = Number(e.target.value)
                      setE((prev) => prev.map((x, k) => (k === i ? (Number.isFinite(v) ? v : x) : x)))
                    }}
                    className="mt-1 w-full bg-transparent font-mono text-[17px] text-cream outline-none focus:text-amber"
                  />
                </label>
              ))}
            </div>
            <p className="mt-3 text-[12.5px] text-cream/45">Tip: raise a single reading by 100+ kW to watch Runge-style oscillation appear between nodes of a high-degree global polynomial.</p>
          </div>
        </div>
      </Reveal>

      {/* closing banner */}
      <Reveal>
        <div className="relative mt-[clamp(48px,7vw,100px)] overflow-hidden rounded-3xl border border-amber/30 p-8 md:p-14" style={{ background: "linear-gradient(120deg, rgba(245,186,112,.14), rgba(232,112,81,.08) 55%, rgba(5,7,10,.55))" }}>
          <div className="font-mono text-[11px] uppercase tracking-[.22em] text-amber">Summary</div>
          <p className="mt-5 max-w-4xl font-serif text-[clamp(22px,2.8vw,40px)] font-light leading-[1.2] tracking-[-0.015em] text-cream">
            Continuous interpolation turns 6 sparse readings into a <span className="text-amber">6,273.4 kWh</span> daily energy map, isolating <span className="text-amber">338.4 kWh/day</span> of shiftable peak load (<span className="text-amber">₹25,376/month</span> illustrative savings) with exact zero-residual fit at every sensor node.
          </p>
        </div>
      </Reveal>

      <footer className="mt-16 flex flex-col items-center justify-between gap-2 border-t border-white/10 pt-6 text-center font-mono text-[10.5px] uppercase tracking-[.16em] text-cream/40 md:flex-row md:text-left">
        <span>Team Astra · Smart Campus Energy Optimization</span>
        <span>Dept. of Computer Science &amp; Engineering · Atria Institute of Technology, Bengaluru (VTU)</span>
      </footer>
    </SectionShell>
  )
}
