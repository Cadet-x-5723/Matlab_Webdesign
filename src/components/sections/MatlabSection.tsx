import * as React from "react"
import { Copy, Check, Download } from "lucide-react"
import { SectionShell, Sub, Mono } from "@/components/SectionShell"
import { MATLAB_CODE, CODE_BLOCKS } from "@/lib/content"

const KEYWORDS = new Set(["clear", "clc", "close", "all", "if", "end", "for", "function", "else", "elseif", "while", "return"])
const BUILTINS = new Set([
  "length", "error", "zeros", "fprintf", "disp", "arrayfun", "warning", "min", "max", "linspace", "trapz", "figure", "plot", "yline", "sprintf", "grid", "xlabel", "ylabel", "title", "legend", "set", "gca", "hold", "on",
])

function tokenize(line: string): React.ReactNode[] {
  const out: React.ReactNode[] = []
  let i = 0
  let k = 0
  const push = (txt: string, cls?: string) => out.push(cls ? <span key={k++} className={cls}>{txt}</span> : <React.Fragment key={k++}>{txt}</React.Fragment>)
  while (i < line.length) {
    const c = line[i]
    if (c === "%") {
      push(line.slice(i), "text-cream/40 italic")
      break
    }
    if (c === "'") {
      // string literal (handles '' escapes); a quote right after an identifier/closing bracket is a transpose
      const prev = line[i - 1]
      if (!prev || /[\s(,=\[]/.test(prev)) {
        let j = i + 1
        while (j < line.length) {
          if (line[j] === "'" && line[j + 1] === "'") j += 2
          else if (line[j] === "'") break
          else j++
        }
        push(line.slice(i, j + 1), "text-[#9fd9a8]")
        i = j + 1
        continue
      }
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i
      while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) j++
      const w = line.slice(i, j)
      if (KEYWORDS.has(w)) push(w, "text-[#e87051]")
      else if (BUILTINS.has(w)) push(w, "text-[#8fc1ff]")
      else push(w)
      i = j
      continue
    }
    if (/[0-9]/.test(c)) {
      let j = i
      while (j < line.length && /[0-9.]/.test(line[j])) j++
      push(line.slice(i, j), "text-amber")
      i = j
      continue
    }
    push(c)
    i++
  }
  return out
}

const LINES = MATLAB_CODE.replace(/\n$/, "").split("\n")
const LINE_H = 24

export function MatlabSection() {
  const [block, setBlock] = React.useState(0)
  const [copied, setCopied] = React.useState(false)
  const refs = React.useRef<(HTMLDivElement | null)[]>([])
  const scroller = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setBlock(Number((e.target as HTMLElement).dataset.i))
        })
      },
      { rootMargin: "-45% 0px -45% 0px" },
    )
    refs.current.forEach((el) => el && io.observe(el))
    return () => io.disconnect()
  }, [])

  React.useEffect(() => {
    const el = scroller.current
    if (!el) return
    const first = CODE_BLOCKS[block].lines[0][0]
    el.scrollTo({ top: Math.max(0, (first - 3) * LINE_H), behavior: "smooth" })
  }, [block])

  const isActive = (n: number) => CODE_BLOCKS[block].lines.some(([a, b]) => n >= a && n <= b)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(MATLAB_CODE)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard unavailable */
    }
  }
  const download = () => {
    const url = URL.createObjectURL(new Blob([MATLAB_CODE], { type: "text/plain" }))
    const a = document.createElement("a")
    a.href = url
    a.download = "smart_campus_newton_dd.m"
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <SectionShell
      id="matlab"
      eyebrow="07 / MATLAB Implementation"
      heading={
        <>
          Modular, O(n<span className="eq">²</span>) table generation with O(n) Horner evaluation.
        </>
      }
    >
      <div className="mt-[clamp(40px,6vw,90px)] grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#05080c]/90 shadow-[0_40px_100px_-40px_rgba(0,0,0,.9)] backdrop-blur-md">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#e87051]" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#7fd1a0]" />
                <span className="ml-3 font-mono text-[12px] text-cream/70">smart_campus_newton_dd.m</span>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={copy} className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-mono text-[11px] text-cream/70 transition hover:bg-white/10 hover:text-cream" aria-label="Copy script">
                  {copied ? <Check size={14} className="text-[#7fd1a0]" /> : <Copy size={14} />}
                  {copied ? "Copied" : "Copy"}
                </button>
                <button onClick={download} className="rounded-md p-2 text-cream/70 transition hover:bg-white/10 hover:text-cream" aria-label="Download script">
                  <Download size={14} />
                </button>
              </div>
            </div>
            <div ref={scroller} data-lenis-prevent className="scroll-hide relative h-[min(62vh,560px)] overflow-auto">
              <pre className="min-w-max py-3 font-mono text-[12.5px]" style={{ lineHeight: `${LINE_H}px` }}>
                {LINES.map((l, idx) => {
                  const n = idx + 1
                  const on = isActive(n)
                  return (
                    <div
                      key={n}
                      className="flex pr-6 transition-colors duration-500"
                      style={{
                        height: LINE_H,
                        background: on ? "rgba(245,186,112,.10)" : "transparent",
                        boxShadow: on ? "inset 2px 0 0 #f5ba70" : "inset 2px 0 0 transparent",
                        opacity: on ? 1 : 0.38,
                      }}
                    >
                      <span className="w-12 shrink-0 select-none pr-4 text-right text-cream/30">{n}</span>
                      <code className="whitespace-pre text-cream/90">{tokenize(l)}</code>
                    </div>
                  )
                })}
              </pre>
            </div>
          </div>
        </div>

        <div>
          {CODE_BLOCKS.map((b, i) => (
            <div
              key={b.title}
              ref={(el) => {
                refs.current[i] = el
              }}
              data-i={i}
              className="flex min-h-[58vh] flex-col justify-center"
              style={{ opacity: block === i ? 1 : 0.28, transition: "opacity .5s" }}
            >
              <div className="font-mono text-[11px] uppercase tracking-[.2em] text-amber">
                Lines {b.lines.map(([a, z]) => `${a}–${z}`).join(" · ")}
              </div>
              <h3 className="mt-3 font-serif text-[clamp(24px,2.6vw,38px)] font-light leading-[1.08] tracking-[-0.02em]">{b.title}</h3>
              <p className="mt-4 text-[clamp(15px,1.1vw,17px)] leading-[1.7] text-cream/75">
                {b.body.split(/(P_\{n-1\}\(t\*\)|b = DD\(1, :\)|b\(n\)|b\(1\)|n >= 2|\[min\(t\), max\(t\)\]|trapz\(\)|warning\(\)|\b(?:t_query|peak_cap|DD|t|E)\b)/g).map((part, j) => {
                  if (!part) return null
                  if (part === "P_{n-1}(t*)")
                    return (
                      <span key={j} className="eq text-amber">
                        P<Sub>n-1</Sub>(t*)
                      </span>
                    )
                  if (/^(t_query|peak_cap|DD|trapz\(\)|warning\(\)|b\(n\)|b\(1\)|b = DD\(1, :\)|n >= 2|\[min\(t\), max\(t\)\]|t|E)$/.test(part)) return <Mono key={j}>{part}</Mono>
                  return <React.Fragment key={j}>{part}</React.Fragment>
                })}
              </p>
            </div>
          ))}
        </div>
      </div>
    </SectionShell>
  )
}
