import React, { useCallback, useEffect, useId, useRef, useState } from "react"
import { Play } from "lucide-react"

export type LiquidGlassVariant = "regular" | "clear" | "tinted"
export type LiquidGlassSize = "default" | "icon"

export interface LiquidGlassButtonProps {
  children?: React.ReactNode
  variant?: LiquidGlassVariant
  size?: LiquidGlassSize
  tintColor?: string
  onClick?: () => void
  className?: string
  ariaLabel?: string
}

interface SpringState {
  tx: number
  ty: number
  vx: number
  vy: number
  deformX: number
  vDeformX: number
  deformY: number
  vDeformY: number
  lift: number
  vLift: number
}

function createConvexPillMap(width = 280, height = 112, isCircle = false): string {
  if (typeof document === "undefined") return ""
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) return ""
  const img = ctx.createImageData(width, height)
  const data = img.data
  const cx = width / 2
  const cy = height / 2
  const hx = width / 2
  const hy = height / 2
  const r = Math.min(hx, hy)
  const bevel = isCircle ? r * 0.72 : r * 0.4
  const power = isCircle ? 1.65 : 2.3

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x - cx
      const dy = y - cy
      const ax = Math.abs(dx)
      const ay = Math.abs(dy)
      const qx = ax - (hx - r)
      const qy = ay - (hy - r)
      const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0))
      const inside = Math.min(Math.max(qx, qy), 0)
      const sdf = outside + inside - r
      let rChan = 128
      let gChan = 128
      if (sdf <= 0) {
        const edgeDist = -sdf
        if (edgeDist < bevel) {
          const t = 1 - edgeDist / bevel
          const curve = Math.pow(t, power)
          let nx = 0
          let ny = 0
          if (isCircle) {
            const dist = Math.hypot(dx, dy) || 1
            nx = dx / dist
            ny = dy / dist
          } else if (qx > 0 && qy > 0) {
            const len = Math.hypot(qx, qy) || 1
            nx = (Math.sign(dx) * qx) / len
            ny = (Math.sign(dy) * qy) / len
          } else if (qx > qy) nx = Math.sign(dx)
          else ny = Math.sign(dy)
          rChan = Math.round(128 - nx * curve * 124)
          gChan = Math.round(128 - ny * curve * 124)
        }
      }
      const idx = (y * width + x) * 4
      data[idx] = rChan
      data[idx + 1] = gChan
      data[idx + 2] = 128
      data[idx + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL("image/png")
}

function rubberBand(value: number, maxLimit: number, resistance: number): number {
  const sign = value < 0 ? -1 : 1
  return sign * maxLimit * (1 - Math.exp(-Math.abs(value) / resistance))
}

export function LiquidGlassButton({
  children,
  variant = "regular",
  size = "default",
  tintColor = "#e11d2e",
  onClick,
  className = "",
  ariaLabel = "Liquid Glass Button",
}: LiquidGlassButtonProps) {
  const [lensUrl, setLensUrl] = useState("")
  const [isPressed, setIsPressed] = useState(false)
  const [isHovered, setIsHovered] = useState(false)
  const [spot, setSpot] = useState({ x: 50, y: 50 })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const innerRef = useRef<HTMLSpanElement>(null)
  const filterId = useId().replace(/:/g, "")
  const isIcon = size === "icon"
  const pointerOriginRef = useRef<{ x: number; y: number } | null>(null)
  const targetRef = useRef({ tx: 0, ty: 0, deformX: 0, deformY: 0, lift: 0 })
  const springRef = useRef<SpringState>({
    tx: 0, ty: 0, vx: 0, vy: 0, deformX: 0, vDeformX: 0,
    deformY: 0, vDeformY: 0, lift: 0, vLift: 0,
  })
  const rafRef = useRef<number | null>(null)
  const lastTimeRef = useRef<number | null>(null)

  useEffect(() => {
    setLensUrl(isIcon ? createConvexPillMap(128, 128, true) : createConvexPillMap(280, 112, false))
  }, [isIcon])

  const runSpringLoop = useCallback(() => {
    if (rafRef.current !== null) return
    lastTimeRef.current = performance.now()
    const step = (now: number) => {
      const prev = lastTimeRef.current ?? now
      const dt = Math.min(0.032, Math.max(0.001, (now - prev) / 1000))
      lastTimeRef.current = now
      const s = springRef.current
      const t = targetRef.current
      const dragging = pointerOriginRef.current !== null
      const stiffness = dragging ? 420 : 260
      const damping = dragging ? 28 : 16.5

      s.vx += ((t.tx - s.tx) * stiffness - s.vx * damping) * dt
      s.vy += ((t.ty - s.ty) * stiffness - s.vy * damping) * dt
      s.tx += s.vx * dt
      s.ty += s.vy * dt
      s.vDeformX += ((t.deformX - s.deformX) * stiffness - s.vDeformX * damping) * dt
      s.vDeformY += ((t.deformY - s.deformY) * stiffness - s.vDeformY * damping) * dt
      s.deformX += s.vDeformX * dt
      s.deformY += s.vDeformY * dt
      s.vLift += ((t.lift - s.lift) * stiffness - s.vLift * damping) * dt
      s.lift += s.vLift * dt

      const btn = buttonRef.current
      const inner = innerRef.current
      if (btn) {
        const baseScale = 1 + s.lift * 0.07
        btn.style.transform = `translate3d(${s.tx.toFixed(2)}px, ${s.ty.toFixed(2)}px, 0) scale(${(baseScale * Math.exp(s.deformX)).toFixed(4)}, ${(baseScale * Math.exp(s.deformY)).toFixed(4)})`
      }
      if (inner) {
        inner.style.transform = `scale(${Math.exp(-s.deformX * 0.35).toFixed(4)}, ${Math.exp(-s.deformY * 0.35).toFixed(4)})`
      }

      const settled =
        !dragging &&
        Math.abs(t.tx - s.tx) < 0.02 && Math.abs(t.ty - s.ty) < 0.02 &&
        Math.abs(t.deformX - s.deformX) < 0.0004 && Math.abs(t.deformY - s.deformY) < 0.0004 &&
        Math.abs(t.lift - s.lift) < 0.0005 && Math.abs(s.vx) < 0.04 &&
        Math.abs(s.vy) < 0.04 && Math.abs(s.vDeformX) < 0.004 &&
        Math.abs(s.vDeformY) < 0.004 && Math.abs(s.vLift) < 0.004
      if (settled) {
        s.tx = t.tx
        s.ty = t.ty
        s.deformX = t.deformX
        s.deformY = t.deformY
        s.lift = t.lift
        s.vx = s.vy = s.vDeformX = s.vDeformY = s.vLift = 0
        if (btn) btn.style.transform = `translate3d(${t.tx}px, ${t.ty}px, 0) scale(${1 + t.lift * 0.07})`
        if (inner) inner.style.transform = "none"
        rafRef.current = null
        return
      }
      rafRef.current = requestAnimationFrame(step)
    }
    rafRef.current = requestAnimationFrame(step)
  }, [])

  useEffect(() => () => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
  }, [])

  const updatePointerSpot = (clientX: number, clientY: number) => {
    const el = buttonRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    setSpot({
      x: Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * 100,
      y: Math.min(1, Math.max(0, (clientY - rect.top) / rect.height)) * 100,
    })
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    pointerOriginRef.current = { x: e.clientX, y: e.clientY }
    updatePointerSpot(e.clientX, e.clientY)
    setIsPressed(true)
    targetRef.current = { tx: 0, ty: 0, deformX: 0, deformY: 0, lift: 1 }
    runSpringLoop()
  }
  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    updatePointerSpot(e.clientX, e.clientY)
    const origin = pointerOriginRef.current
    if (!origin) return
    const dx = e.clientX - origin.x
    const dy = e.clientY - origin.y
    const tx = rubberBand(dx, 16, 34)
    const ty = rubberBand(dy, 16, 34)
    const excessX = Math.max(0, Math.abs(dx) - 5)
    const excessY = Math.max(0, Math.abs(dy) - 5)
    const pullX = rubberBand(excessX, 0.22, 46)
    const pullY = rubberBand(excessY, 0.28, 46)
    targetRef.current = { tx, ty, deformX: pullX - pullY * 0.82, deformY: pullY - pullX * 0.88, lift: 1 }
    runSpringLoop()
  }
  const handlePointerRelease = () => {
    if (!pointerOriginRef.current && !isPressed) return
    pointerOriginRef.current = null
    setIsPressed(false)
    targetRef.current = { tx: 0, ty: 0, deformX: 0, deformY: 0, lift: isHovered ? 0.22 : 0 }
    runSpringLoop()
  }

  const baseRefraction = isIcon ? (isPressed ? 24 : 18) : (isPressed ? 18 : 13)
  const isClear = variant === "clear"
  const isTinted = variant === "tinted"
  const filterIdFull = `wwdc25-glass-${filterId}`

  return (
    <div className={`relative inline-flex items-center justify-center select-none ${className}`}>
      {lensUrl && (
        <svg className="pointer-events-none absolute h-0 w-0" aria-hidden="true">
          <defs>
            <filter id={filterIdFull} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feImage href={lensUrl} x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="lensMap" />
              <feDisplacementMap in="SourceGraphic" in2="lensMap" scale={baseRefraction * 1.14} xChannelSelector="R" yChannelSelector="G" result="dispR" />
              <feColorMatrix in="dispR" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="redOnly" />
              <feDisplacementMap in="SourceGraphic" in2="lensMap" scale={baseRefraction} xChannelSelector="R" yChannelSelector="G" result="dispG" />
              <feColorMatrix in="dispG" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="greenOnly" />
              <feDisplacementMap in="SourceGraphic" in2="lensMap" scale={baseRefraction * 0.86} xChannelSelector="R" yChannelSelector="G" result="dispB" />
              <feColorMatrix in="dispB" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="blueOnly" />
              <feBlend in="redOnly" in2="greenOnly" mode="screen" result="rg" />
              <feBlend in="rg" in2="blueOnly" mode="screen" />
            </filter>
          </defs>
        </svg>
      )}
      <button
        ref={buttonRef}
        type="button"
        aria-label={ariaLabel}
        aria-pressed={isPressed}
        onClick={onClick}
        onPointerEnter={() => { setIsHovered(true); if (!pointerOriginRef.current) { targetRef.current.lift = 0.22; runSpringLoop() } }}
        onPointerLeave={() => { setIsHovered(false); if (!pointerOriginRef.current) { targetRef.current.lift = 0; runSpringLoop() } }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerRelease}
        onPointerCancel={handlePointerRelease}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative inline-flex cursor-pointer touch-none items-center justify-center overflow-hidden rounded-full text-[17px] font-medium tracking-[-0.015em] will-change-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${isIcon ? "h-[54px] w-[54px] p-0" : "h-[54px] min-w-[146px] gap-2 px-7"} ${isTinted || isClear ? "text-white" : "text-zinc-900 dark:text-white"}`}
        style={{
          backdropFilter: lensUrl
            ? `url(#${filterIdFull}) blur(${isClear ? 1.2 : isTinted ? 2.5 : 8}px) saturate(${isPressed ? 1.85 : 1.65}) brightness(${isClear ? (isPressed ? 1.12 : 1.06) : isPressed ? 1.08 : 1.03})`
            : `blur(${isClear ? 4 : 12}px) saturate(1.5)`,
          WebkitBackdropFilter: lensUrl
            ? `url(#${filterIdFull}) blur(${isClear ? 1.2 : isTinted ? 2.5 : 8}px) saturate(${isPressed ? 1.85 : 1.65}) brightness(${isClear ? (isPressed ? 1.12 : 1.06) : isPressed ? 1.08 : 1.03})`
            : `blur(${isClear ? 4 : 12}px) saturate(1.5)`,
          boxShadow: isPressed
            ? "0 18px 36px -10px rgba(0, 0, 0, 0.36), 0 4px 12px -2px rgba(0, 0, 0, 0.16)"
            : "0 10px 26px -10px rgba(0, 0, 0, 0.26), 0 2px 6px -1px rgba(0, 0, 0, 0.1)",
          transition: "box-shadow 0.24s ease",
        }}
      >
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full transition-opacity duration-200"
          style={isTinted
            ? { backgroundColor: tintColor, opacity: isPressed ? 0.84 : 0.74, mixBlendMode: "multiply" }
            : isClear
              ? { backgroundColor: isPressed ? "rgba(255, 255, 255, 0.2)" : "rgba(255, 255, 255, 0.12)" }
              : { backgroundColor: isPressed ? "rgba(255, 255, 255, 0.36)" : "rgba(255, 255, 255, 0.24)" }} />
        {isTinted && <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full" style={{ backgroundColor: tintColor, opacity: isPressed ? 0.48 : 0.38 }} />}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full"
          style={{ padding: "1.5px", background: "linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.22) 38%, rgba(255,255,255,0.08) 62%, rgba(255,255,255,0.8) 100%)", WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)", WebkitMaskComposite: "xor", maskComposite: "exclude", opacity: isPressed ? 1 : 0.9 }} />
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full" style={{ boxShadow: "inset 0 1.5px 2px rgba(255, 255, 255, 0.55), inset 0 -1.5px 2px rgba(0, 0, 0, 0.16)" }} />
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full"
          style={{ opacity: isPressed ? 0.95 : isHovered ? 0.4 : 0, transition: isPressed ? "opacity 0.12s ease-out" : "opacity 0.28s ease", background: `radial-gradient(circle at ${spot.x}% ${spot.y}%, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0.24) 34%, transparent 68%)`, mixBlendMode: "screen" }} />
        <span ref={innerRef} className={`relative z-10 flex items-center justify-center gap-2 will-change-transform ${isTinted || isClear ? "drop-shadow-[0_1px_2px_rgba(0,0,0,0.28)]" : ""}`}>
          {children ?? <><Play className="h-4 w-4 fill-current" /><span>Play</span></>}
        </span>
      </button>
    </div>
  )
}

export default LiquidGlassButton
