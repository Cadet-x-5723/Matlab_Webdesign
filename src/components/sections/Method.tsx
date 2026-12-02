import * as React from "react"
import { SectionShell, Sub, Frac, Mono } from "@/components/SectionShell"
import { Reveal } from "@/components/Reveal"
import { LoadChart } from "@/components/LoadChart"
import { T_NODES, E_NODES, makeModel } from "@/lib/newton"

const { P } = makeModel()

const STEPS = [
  {
    n: "01",
    title: "The Problem with Discrete Data",
    body: (
      <>
        Real engineering systems are sampled at discrete points{" "}
        <span className="eq text-amber">
          (t<Sub>0</Sub>, E<Sub>0</Sub>), …, (t<Sub>n-1</Sub>, E<Sub>n-1</Sub>)
        </span>
        . Estimating load at an unmeasured time like <Mono>11:30 AM</Mono> requires reconstructing the continuous curve passing through those observations.
      </>
    ),
    tag: "Six readings · one unknown",
  },
  {
    n: "02",
    title: "Why Forward & Backward Formulas Fail",
    body: (
      <>
        Newton’s Forward and Backward difference methods strictly require uniform spacing (
        <span className="eq text-amber">
          h = t<Sub>i+1</Sub> − t<Sub>i</Sub> = const
        </span>
        ). When campus logs arrive at <Mono>01:00</Mono>, <Mono>05:30</Mono>, <Mono>09:00</Mono>, <Mono>13:00</Mono>, <Mono>18:00</Mono>, and <Mono>23:30</Mono>, the step sizes (<Mono>4.5h, 3.5h, 4.0h, 5.0h, 5.5h</Mono>) are unequal—breaking equal-interval methods.
      </>
    ),
    tag: "Δt = 4.5h · 3.5h · 4.0h · 5.0h · 5.5h",
  },
  {
    n: "03",
    title: "The Divided Difference Advantage",
    body: (
      <>
        Dividing each difference by its corresponding time span generalizes finite differences to arbitrary spacing—and unlike Lagrange interpolation, adding a new reading only appends one diagonal column without recomputing previous coefficients.
      </>
    ),
    tag: "P₅(t) passes through every node",
  },
]

const Prod = () => (
  <span className="mx-1 inline-flex flex-col items-center align-middle text-[.8em] leading-none not-italic">
    <span className="text-[.62em]">
      <span className="eq">n−2</span>
    </span>
    <span className="text-[1.7em] leading-[.9]">∏</span>
    <span className="text-[.62em]">
      <span className="eq">m=0</span>
    </span>
  </span>
)

function EqCard({ label, children, delay }: { label: string; children: React.ReactNode; delay: number }) {
  return (
    <Reveal delay={delay}>
      <div className="h-full rounded-2xl border border-white/10 bg-white/[0.035] p-6 backdrop-blur-md">
        <div className="font-mono text-[10.5px] uppercase tracking-[.2em] text-amber">{label}</div>
        <div className="eq mt-5 overflow-x-auto text-[clamp(17px,1.6vw,23px)] leading-[2] text-cream scroll-hide">{children}</div>
      </div>
    </Reveal>
  )
}

export function Method() {
  const [step, setStep] = React.useState(0)
  const refs = React.useRef<(HTMLDivElement | null)[]>([])
  const [draw, setDraw] = React.useState(0)

  React.useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.i))
        })
      },
      { rootMargin: "-45% 0px -45% 0px" },
    )
    refs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  React.useEffect(() => {
    if (step === 2) {
      const id = setTimeout(() => setDraw(1), 80)
      return () => clearTimeout(id)
    }
    setDraw(0)
  }, [step])

  return (
    <SectionShell id="method" eyebrow="05 / Applied Mathematics" heading="Why Newton’s Divided Difference beats standard formulas here.">
      <div className="mt-[clamp(40px,6vw,90px)] grid gap-10 lg:grid-cols-[1.05fr_1fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:h-[calc(100vh-9rem)] lg:self-start">
          <div className="rounded-3xl border border-white/10 bg-black/40 p-4 backdrop-blur-md md:p-6">
            <div className="mb-3 flex items-center justify-between font-mono text-[10.5px] uppercase tracking-[.18em]">
              <span className="text-cream/55">Campus load · kW vs time of day</span>
              <span className="text-amber">Step {STEPS[step].n}</span>
            </div>
            <LoadChart
              t={T_NODES}
              E={E_NODES}
              q={11.5}
              showCurve={step === 2}
              draw={draw}
              gaps={step === 1}
              ghostGrid={step === 1}
            />
            <div className="mt-3 flex min-h-[44px] items-center justify-between gap-4 border-t border-white/10 pt-3 text-[13px] text-cream/70">
              <span className="font-mono text-[11px] uppercase tracking-[.1em] text-cream/60">{STEPS[step].tag}</span>
              <span className="font-mono text-[12px] text-amber" style={{ opacity: step === 2 ? 1 : 0, transition: "opacity .6s .9s" }}>
                P₅(11.5) = {P(11.5).toFixed(2)} kW
              </span>
            </div>
          </div>
        </div>

        <div>
          {STEPS.map((s, i) => (
            <div
              key={s.n}
              ref={(el) => {
                refs.current[i] = el
              }}
              data-i={i}
              className="flex min-h-[62vh] flex-col justify-center"
              style={{ opacity: step === i ? 1 : 0.28, transition: "opacity .5s" }}
            >
              <div className="font-mono text-[11px] uppercase tracking-[.2em] text-amber">Step {s.n}</div>
              <h3 className="mt-3 font-serif text-[clamp(26px,3vw,44px)] font-light leading-[1.05] tracking-[-0.02em]">{s.title}</h3>
              <p className="mt-5 text-[clamp(15px,1.15vw,17.5px)] leading-[1.7] text-cream/75">{s.body}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-[clamp(40px,6vw,90px)]">
        <Reveal>
          <div className="mb-6 font-mono text-[11px] uppercase tracking-[.22em] text-cream/55">Core equations</div>
        </Reveal>
        <div className="grid gap-4 md:grid-cols-6">
          <div className="md:col-span-2">
            <EqCard label="First-Order" delay={0}>
              f[t<Sub>i</Sub>, t<Sub>i+1</Sub>] ={" "}
              <Frac
                n={
                  <>
                    E<Sub>i+1</Sub> − E<Sub>i</Sub>
                  </>
                }
                d={
                  <>
                    t<Sub>i+1</Sub> − t<Sub>i</Sub>
                  </>
                }
              />
            </EqCard>
          </div>
          <div className="md:col-span-4">
            <EqCard label="k-th Order Recursion" delay={80}>
              f[t<Sub>i</Sub>, …, t<Sub>i+k</Sub>] ={" "}
              <Frac
                n={
                  <>
                    f[t<Sub>i+1</Sub>, …, t<Sub>i+k</Sub>] − f[t<Sub>i</Sub>, …, t<Sub>i+k−1</Sub>]
                  </>
                }
                d={
                  <>
                    t<Sub>i+k</Sub> − t<Sub>i</Sub>
                  </>
                }
              />
            </EqCard>
          </div>
          <div className="md:col-span-6">
            <EqCard label="Newton Polynomial" delay={140}>
              <div className="whitespace-nowrap">
                P<Sub>n−1</Sub>(t) = b<Sub>0</Sub> + b<Sub>1</Sub>(t−t<Sub>0</Sub>) + b<Sub>2</Sub>(t−t<Sub>0</Sub>)(t−t<Sub>1</Sub>) + … + b<Sub>n−1</Sub>
                <Prod />
                (t−t<Sub>m</Sub>), <span className="text-cream/60">where</span> b<Sub>k</Sub> = f[t<Sub>0</Sub>,…,t<Sub>k</Sub>]
              </div>
            </EqCard>
          </div>
        </div>
      </div>
    </SectionShell>
  )
}
