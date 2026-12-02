import * as React from "react"
import { makeModel, fmtClock } from "@/lib/newton"

type Props = {
  t: number[]
  E: number[]
  cap?: number | null
  q?: number | null
  draw?: number
  showCurve?: boolean
  showNodes?: boolean
  gaps?: boolean
  ghostGrid?: boolean
  band?: [number, number] | null
  extend?: boolean
  fillAbove?: boolean
  onQuery?: (t: number) => void
  className?: string
}

const W = 820
const H = 430
const ML = 54
const MR = 20
const MT = 24
const MB = 44

export function LoadChart({ t, E, cap = null, q = null, draw = 1, showCurve = true, showNodes = true, gaps = false, ghostGrid = false, band = null, extend = false, fillAbove = false, onQuery, className = "" }: Props) {
  const { P } = React.useMemo(() => makeModel(t, E), [t, E])
  const x0 = extend ? 0 : Math.min(...t)
  const x1 = extend ? 24 : Math.max(...t)
  const pts = React.useMemo(() => {
    const out: [number, number][] = []
    const N = 260
    for (let i = 0; i < N; i++) {
      const x = x0 + ((x1 - x0) * i) / (N - 1)
      out.push([x, P(x)])
    }
    return out
  }, [P, x0, x1])
  const yMax = React.useMemo(() => {
    const m = Math.max(...E, ...pts.map((p) => p[1]), cap ?? 0)
    return Math.max(500, Math.ceil((m + 20) / 100) * 100)
  }, [E, pts, cap])
  const sx = (x: number) => ML + (x / 24) * (W - ML - MR)
  const sy = (y: number) => MT + (1 - Math.max(0, Math.min(yMax, y)) / yMax) * (H - MT - MB)
  const tMin = Math.min(...t)
  const tMax = Math.max(...t)

  const inside = pts.filter((p) => p[0] >= tMin && p[0] <= tMax)
  const d = (arr: [number, number][]) => arr.map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join("")
  const left = pts.filter((p) => p[0] <= tMin)
  const right = pts.filter((p) => p[0] >= tMax)

  const area = React.useMemo(() => {
    if (cap == null) return ""
    const cy = sy(cap)
    const arr = inside.map((p) => `L${sx(p[0]).toFixed(1)},${Math.min(sy(p[1]), cy).toFixed(1)}`)
    return `M${sx(inside[0][0])},${cy}${arr.join("")}L${sx(inside[inside.length - 1][0])},${cy}Z`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cap, inside, yMax])

  const svgRef = React.useRef<SVGSVGElement>(null)
  const handle = (e: React.PointerEvent) => {
    if (!onQuery) return
    const r = svgRef.current!.getBoundingClientRect()
    const px = ((e.clientX - r.left) / r.width) * W
    const tv = ((px - ML) / (W - ML - MR)) * 24
    onQuery(Math.max(0, Math.min(24, tv)))
  }

  const qOut = q != null && (q < tMin || q > tMax)
  const yTicks: number[] = []
  for (let v = 0; v <= yMax; v += yMax > 600 ? 200 : 100) yTicks.push(v)

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${W} ${H}`}
      className={`w-full select-none ${onQuery ? "cursor-crosshair touch-none" : ""} ${className}`}
      onPointerMove={handle}
      onPointerDown={handle}
      role="img"
      aria-label="Interpolated electricity load curve"
    >
      <defs>
        <linearGradient id="lc-line" x1="0" x2="1">
          <stop offset="0" stopColor="#f5ba70" />
          <stop offset="1" stopColor="#ffd9a3" />
        </linearGradient>
        <clipPath id="lc-clip">
          <rect x={ML} y={MT} width={W - ML - MR} height={H - MT - MB} />
        </clipPath>
      </defs>

      {/* grid */}
      {yTicks.map((v) => (
        <g key={v}>
          <line x1={ML} x2={W - MR} y1={sy(v)} y2={sy(v)} stroke="rgba(245,239,226,.08)" />
          <text x={ML - 10} y={sy(v) + 4} textAnchor="end" fontSize="11" fill="rgba(245,239,226,.5)" fontFamily="JetBrains Mono, monospace">{v}</text>
        </g>
      ))}
      {Array.from({ length: 9 }, (_, i) => i * 3).map((h) => (
        <g key={h}>
          <line x1={sx(h)} x2={sx(h)} y1={MT} y2={H - MB} stroke="rgba(245,239,226,.05)" />
          <text x={sx(h)} y={H - MB + 20} textAnchor="middle" fontSize="11" fill="rgba(245,239,226,.5)" fontFamily="JetBrains Mono, monospace">{String(h).padStart(2, "0")}:00</text>
        </g>
      ))}
      <text x={14} y={MT + 4} fontSize="10" fill="rgba(245,239,226,.45)" fontFamily="JetBrains Mono, monospace">kW</text>

      {/* uniform ghost grid (what equal-interval methods would need) */}
      {ghostGrid &&
        Array.from({ length: 6 }, (_, i) => 1 + i * 4.5).map((x, i) => (
          <g key={i}>
            <line x1={sx(x)} x2={sx(x)} y1={MT} y2={H - MB} stroke="rgba(232,112,81,.55)" strokeDasharray="3 5" />
            <text x={sx(x)} y={MT + 12} textAnchor="middle" fontSize="9.5" fill="rgba(232,112,81,.85)" fontFamily="JetBrains Mono, monospace">h=4.5</text>
          </g>
        ))}

      {/* highlight band */}
      {band && (
        <rect x={sx(band[0])} y={MT} width={sx(band[1]) - sx(band[0])} height={H - MT - MB} fill="rgba(245,186,112,.12)" stroke="rgba(245,186,112,.5)" strokeDasharray="4 4" style={{ transition: "all .5s cubic-bezier(.2,.8,.2,1)" }} />
      )}

      {/* peak cap */}
      {cap != null && (
        <g>
          <line x1={ML} x2={W - MR} y1={sy(cap)} y2={sy(cap)} stroke="#e87051" strokeDasharray="6 5" />
          <text x={W - MR - 4} y={sy(cap) - 7} textAnchor="end" fontSize="11" fill="#e87051" fontFamily="JetBrains Mono, monospace">Peak Cap ({Math.round(cap)} kW)</text>
        </g>
      )}
      {fillAbove && area && <path d={area} fill="rgba(232,112,81,.28)" />}

      {/* curve */}
      {showCurve && (
        <g clipPath="url(#lc-clip)">
          {extend && left.length > 1 && <path d={d(left)} fill="none" stroke="#e87051" strokeWidth="1.8" strokeDasharray="4 5" opacity=".8" />}
          {extend && right.length > 1 && <path d={d(right)} fill="none" stroke="#e87051" strokeWidth="1.8" strokeDasharray="4 5" opacity=".8" />}
          <path d={d(inside)} fill="none" stroke="url(#lc-line)" strokeWidth="2.6" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} style={{ filter: "drop-shadow(0 0 6px rgba(245,186,112,.55))", transition: "stroke-dashoffset 1.8s cubic-bezier(.65,0,.25,1)" }} />
        </g>
      )}

      {/* gaps between nodes */}
      {gaps &&
        t.slice(0, -1).map((x, i) => (
          <g key={i}>
            <line x1={sx(x)} x2={sx(t[i + 1])} y1={H - MB - 10} y2={H - MB - 10} stroke="#e87051" strokeWidth="1.5" />
            <line x1={sx(x)} x2={sx(x)} y1={H - MB - 15} y2={H - MB - 5} stroke="#e87051" />
            <line x1={sx(t[i + 1])} x2={sx(t[i + 1])} y1={H - MB - 15} y2={H - MB - 5} stroke="#e87051" />
            <text x={(sx(x) + sx(t[i + 1])) / 2} y={H - MB - 18} textAnchor="middle" fontSize="11" fill="#e87051" fontFamily="JetBrains Mono, monospace">{(t[i + 1] - x).toFixed(1)}h</text>
          </g>
        ))}

      {/* query marker */}
      {q != null && (
        <g>
          <line x1={sx(q)} x2={sx(q)} y1={MT} y2={H - MB} stroke={qOut ? "#e87051" : "rgba(245,239,226,.5)"} strokeDasharray="3 4" />
          {showCurve && (
            <g transform={`translate(${sx(q)},${sy(P(q))})`}>
              <circle r="11" fill={qOut ? "rgba(232,112,81,.25)" : "rgba(245,239,226,.2)"} />
              <path d="M0,-8 L2.4,-2.5 8,-2.4 3.6,1.2 5,7 0,3.7 -5,7 -3.6,1.2 -8,-2.4 -2.4,-2.5Z" fill="#e87051" stroke="#f5efe2" strokeWidth=".8" />
            </g>
          )}
          {!showCurve && (
            <text x={sx(q)} y={sy(250)} textAnchor="middle" fontSize="28" fill="rgba(245,239,226,.8)" fontFamily="Newsreader, serif">?</text>
          )}
          <text x={sx(q)} y={H - 6} textAnchor="middle" fontSize="10.5" fill="#f5efe2" fontFamily="JetBrains Mono, monospace">{fmtClock(q)}</text>
        </g>
      )}

      {/* nodes */}
      {showNodes &&
        t.map((x, i) => (
          <g key={i}>
            <circle cx={sx(x)} cy={sy(E[i])} r="9" fill="rgba(245,239,226,.12)" />
            <circle cx={sx(x)} cy={sy(E[i])} r="4.6" fill="#f5efe2" stroke="#05070a" strokeWidth="1.2" />
          </g>
        ))}
    </svg>
  )
}
