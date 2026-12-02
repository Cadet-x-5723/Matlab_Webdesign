import * as React from "react"
import type { Member } from "@/lib/content"

/**
 * TearCard — 3D axis-tilt card whose photo cover is a sheet of "paper".
 * Hovering tears the paper open (ragged, healing holes follow the cursor and a base hole opens in the
 * middle) to reveal the member's project contribution underneath. Tear shader is a tiny hand-written
 * WebGL fragment shader, one per card, only running while the card is active.
 */

const MAX_T = 14

const VERT = `attribute vec2 a; varying vec2 vUv; void main(){ vUv = a*.5+.5; gl_Position = vec4(a,0.,1.); }`
const FRAG = `precision highp float;
varying vec2 vUv;
uniform sampler2D uTex; uniform float uImgA; uniform float uAspect; uniform float uOpen; uniform float uTime;
uniform vec2 uPar; uniform vec3 uT[${MAX_T}];
float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<4;i++){ v+=a*vn(p); p=p*2.03+vec2(7.1,3.7); a*=.5; } return v; }
float smx(float a,float b,float k){ float h=clamp(.5+.5*(a-b)/k,0.,1.); return mix(b,a,h)+k*h*(1.-h); }
void main(){
  vec2 p = (vUv-.5)*vec2(uAspect,1.);
  // base hole (opens on hover)
  vec2 bp = p - vec2(0.,0.075); bp.x /= 0.9;
  float r0 = 0.335*uOpen;
  float field = r0 - length(bp) - (1.-smoothstep(0.,.08,uOpen))*.25 + (fbm(p*3.4+2.3)-.5)*.14*smoothstep(0.,.2,uOpen);
  for(int i=0;i<${MAX_T};i++){
    float s = uT[i].z;
    if(s>0.001){ field = smx(field, s - length(p-uT[i].xy), .045); }
  }
  // ragged edges
  field += (fbm(p*13.)-.5)*.1 + (vn(p*42.)-.5)*.044 + (vn(p*120.)-.5)*.012;

  // cover-fitted texture
  vec2 uv = vUv-.5; float ar = uAspect/uImgA;
  uv = ar>1. ? vec2(uv.x, uv.y/ar) : vec2(uv.x*ar, uv.y);
  vec3 tex = texture2D(uTex, uv*.96 + .5 + uPar).rgb;

  vec3 col; float a = 1.;
  float w = mix(.006,.019,vn(p*30.));
  if(field > 0.){
    col = vec3(0.); a = .62*(1.-smoothstep(0.,.085,field));
  } else if(field > -w){
    float fib = vn(p*180.)*.5 + vn(p*60.)*.5;
    col = vec3(.985,.975,.945) - fib*.07 - smoothstep(-w*.4,0.,field)*.1;
  } else {
    float lip = smoothstep(.05+w, w, -field);
    col = tex*(1.-.16*lip) + vec3(.9)*.12*smoothstep(w+.012,w,-field);
  }
  // film grain
  col += (hash(gl_FragCoord.xy + fract(uTime)*60.)-.5)*.02;
  gl_FragColor = vec4(col*a, a);
}`

function makeFallbackCover(m: Member): HTMLCanvasElement {
  const c = document.createElement("canvas")
  c.width = 640
  c.height = 880
  const g = c.getContext("2d")!
  const grd = g.createLinearGradient(0, 0, 640, 880)
  grd.addColorStop(0, `hsl(${m.hue} 55% 20%)`)
  grd.addColorStop(1, `hsl(${(m.hue + 50) % 360} 60% 5%)`)
  g.fillStyle = grd
  g.fillRect(0, 0, 640, 880)
  for (let i = 0; i < 3; i++) {
    const rg = g.createRadialGradient(120 + i * 200, 260 + i * 120, 10, 120 + i * 200, 260 + i * 120, 320)
    rg.addColorStop(0, `hsla(${(m.hue + i * 40) % 360} 90% 60% / .35)`)
    rg.addColorStop(1, "transparent")
    g.fillStyle = rg
    g.fillRect(0, 0, 640, 880)
  }
  g.strokeStyle = `hsla(${m.hue} 80% 75% / .12)`
  g.lineWidth = 1
  for (let y = 0; y < 880; y += 22) {
    g.beginPath()
    g.moveTo(0, y)
    g.bezierCurveTo(200, y - 30, 420, y + 30, 640, y)
    g.stroke()
  }
  g.font = "700 420px Antonio, 'Arial Narrow', sans-serif"
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillStyle = `hsla(${m.hue} 85% 78% / .92)`
  g.shadowColor = `hsla(${m.hue} 100% 70% / .8)`
  g.shadowBlur = 60
  g.fillText(m.initials, 320, 380)
  return c
}

type Tear = { x: number; y: number; t0: number; life: number; rad: number }

export function TearCard({ member, cover, index, visible }: { member: Member; cover: string | null; index: number; visible: boolean }) {
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const cardRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const sheenRef = React.useRef<HTMLDivElement>(null)
  const api = React.useRef<{ enter: () => void; leave: () => void; move: (x: number, y: number) => void; kick: () => void }>({
    enter() {},
    leave() {},
    move() {},
    kick() {},
  })
  const [touchOpen, setTouchOpen] = React.useState(false)

  React.useEffect(() => {
    const canvas = canvasRef.current!
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false })
    if (!gl) return
    const sh = (t: number, s: string) => {
      const o = gl.createShader(t)!
      gl.shaderSource(o, s)
      gl.compileShader(o)
      return o
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, "a")
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const U = (n: string) => gl.getUniformLocation(prog, n)
    const uImgA = U("uImgA"), uAspect = U("uAspect"), uOpen = U("uOpen"), uTime = U("uTime"), uPar = U("uPar"), uT = U("uT")

    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const upload = (src: CanvasImageSource, w: number, h: number) => {
      // NPOT-safe: draw into a power-of-two canvas
      const p2 = (n: number) => Math.pow(2, Math.ceil(Math.log2(Math.max(2, n))))
      const tw = Math.min(1024, p2(w)), th = Math.min(1024, p2(h))
      const cc = document.createElement("canvas")
      cc.width = tw
      cc.height = th
      cc.getContext("2d")!.drawImage(src, 0, 0, tw, th)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cc)
      gl.uniform1f(uImgA, w / h)
    }
    const fb = makeFallbackCover(member)
    upload(fb, fb.width, fb.height)
    let dead = false
    if (cover) {
      const img = new Image()
      img.crossOrigin = "anonymous"
      img.onload = () => {
        if (dead) return
        upload(img, img.naturalWidth, img.naturalHeight)
        api.current.kick()
      }
      img.src = cover
    }
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

    let W = 1, H = 1, aspect = 0.72
    const resize = () => {
      const r = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      W = Math.max(1, Math.round(r.width * dpr))
      H = Math.max(1, Math.round(r.height * dpr))
      canvas.width = W
      canvas.height = H
      aspect = r.width / Math.max(1, r.height)
      gl.viewport(0, 0, W, H)
      gl.uniform1f(uAspect, aspect)
      kick()
    }
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    const tears: Tear[] = []
    let hover = false
    let prog01 = 0
    let open = 0
    let cursor = { x: 0, y: 0, on: false, s: 0 }
    let lastTear = { x: 1e3, y: 1e3 }
    let par = { x: 0, y: 0 }
    let raf = 0
    let last = performance.now()
    let time = 0
    const arr = new Float32Array(MAX_T * 3)

    const ease = (x: number) => 1 - Math.pow(1 - x, 4) * (1 - 0.0) // quartic ease-out
    const sstep = (a: number, b: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
      return t * t * (3 - 2 * t)
    }

    function frame(now: number) {
      raf = 0
      const dt = Math.min((now - last) / 1000, 1 / 24)
      last = now
      time += dt
      prog01 = Math.min(1, Math.max(0, prog01 + dt * (hover ? 1 / 1.0 : -1 / 0.9)))
      const e = reduce ? (hover ? 1 : 0) : ease(prog01)
      open = hover ? e * (1 + 0.04 * Math.sin(Math.min(1, prog01) * Math.PI)) : e
      cursor.s += ((cursor.on && hover ? 1 : 0) - cursor.s) * Math.min(1, dt * 14)
      par.x += (-(cursor.x / aspect) * 0.012 * (cursor.on ? 1 : 0) - par.x) * Math.min(1, dt * 4)
      par.y += (-cursor.y * 0.012 * (cursor.on ? 1 : 0) - par.y) * Math.min(1, dt * 4)
      let n = 0
      arr.fill(0)
      for (let i = tears.length - 1; i >= 0; i--) {
        const t = tears[i]
        const age = (performance.now() - t.t0) / 1000
        if (age > t.life) {
          tears.splice(i, 1)
          continue
        }
        const k = age / t.life
        const s = t.rad * Math.min(1, k / 0.07) * (1 - sstep(0, 1, k))
        if (n < MAX_T - 1) {
          arr[n * 3] = t.x
          arr[n * 3 + 1] = t.y
          arr[n * 3 + 2] = s
          n++
        }
      }
      if (cursor.s > 0.01) {
        arr[n * 3] = cursor.x
        arr[n * 3 + 1] = cursor.y
        arr[n * 3 + 2] = 0.07 * cursor.s
      }
      gl!.clearColor(0, 0, 0, 0)
      gl!.clear(gl!.COLOR_BUFFER_BIT)
      gl!.uniform1f(uOpen, open)
      gl!.uniform1f(uTime, time)
      gl!.uniform2f(uPar, par.x, par.y)
      gl!.uniform3fv(uT, arr)
      gl!.drawArrays(gl!.TRIANGLES, 0, 3)
      const busy = hover || prog01 > 0 || tears.length > 0 || cursor.s > 0.01
      if (busy) raf = requestAnimationFrame(frame)
    }
    function kick() {
      if (!raf) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    }

    api.current = {
      enter: () => {
        hover = true
        kick()
      },
      leave: () => {
        hover = false
        cursor.on = false
        kick()
      },
      move: (px: number, py: number) => {
        const r = canvas.getBoundingClientRect()
        const x = (px / r.width - 0.5) * aspect
        const y = 0.5 - py / r.height
        cursor = { ...cursor, x, y, on: true }
        if (Math.hypot(x - lastTear.x, y - lastTear.y) > 0.05) {
          lastTear = { x, y }
          tears.push({ x, y, t0: performance.now(), life: 2.6, rad: 0.055 + Math.random() * 0.04 })
          if (tears.length > MAX_T - 2) tears.shift()
        }
        kick()
      },
      kick,
    }
    kick()
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      ro.disconnect()
      gl.deleteTexture(tex)
      gl.deleteProgram(prog)
      gl.deleteBuffer(buf)
    }
  }, [cover, member])

  // 3D axis tilt + light sheen
  const onMove = (e: React.PointerEvent) => {
    const wrap = wrapRef.current!
    const card = cardRef.current!
    const r = wrap.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    card.style.transform = `rotateX(${(0.5 - py) * 16}deg) rotateY(${(px - 0.5) * 18}deg) scale(1.035)`
    if (sheenRef.current) {
      sheenRef.current.style.opacity = "1"
      sheenRef.current.style.background = `radial-gradient(circle at ${px * 100}% ${py * 100}%, rgba(255,255,255,.55), rgba(255,255,255,0) 55%)`
    }
    const cr = canvasRef.current!.getBoundingClientRect()
    api.current.move(e.clientX - cr.left, e.clientY - cr.top)
  }
  const onEnter = () => api.current.enter()
  const onLeave = () => {
    const card = cardRef.current!
    card.style.transform = ""
    if (sheenRef.current) sheenRef.current.style.opacity = "0"
    api.current.leave()
  }

  return (
    <div
      ref={wrapRef}
      className="relative"
      style={{
        perspective: 900,
        opacity: visible ? 1 : 0,
        transform: visible ? "none" : "translateY(40px)",
        transition: `opacity .9s cubic-bezier(.2,.8,.2,1) ${0.25 + index * 0.09}s, transform .9s cubic-bezier(.2,.8,.2,1) ${0.25 + index * 0.09}s`,
      }}
      onPointerEnter={onEnter}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      onClick={(e) => {
        if ((e as React.MouseEvent).nativeEvent instanceof PointerEvent && (e.nativeEvent as PointerEvent).pointerType === "mouse") return
        setTouchOpen((v) => {
          if (v) api.current.leave()
          else api.current.enter()
          return !v
        })
      }}
    >
      <div
        ref={cardRef}
        className="relative aspect-[3/4.25] w-full overflow-hidden rounded-2xl ring-1 ring-white/15 shadow-[0_30px_80px_-30px_rgba(0,0,0,.9)]"
        style={{ transformStyle: "preserve-3d", transition: "transform .35s cubic-bezier(.2,.8,.2,1)", background: "#07090d" }}
        data-open={touchOpen}
      >
        {/* underneath: the project contribution */}
        <div
          className="absolute inset-0 flex flex-col justify-center px-[17%] pb-[26%] pt-[12%]"
          style={{
            background: `radial-gradient(120% 90% at 50% 30%, hsl(${member.hue} 55% 16%), #05070a 70%)`,
          }}
        >
          <span className="font-mono text-[9px] uppercase tracking-[.2em]" style={{ color: `hsl(${member.hue} 90% 72%)` }}>
            Module 0{index + 1} · Contribution
          </span>
          <h3 className="mt-2 font-serif text-[clamp(15px,1.45vw,21px)] leading-[1.08] text-cream">{member.title}</h3>
          <p className="mt-2.5 text-[clamp(10.5px,.85vw,12.5px)] leading-[1.45] text-cream/70">{member.copy}</p>
        </div>

        {/* the paper */}
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" aria-hidden="true" />

        {/* name plate, always on top */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent px-4 pb-4 pt-12" style={{ transform: "translateZ(30px)" }}>
          <span className="inline-block rounded-full border border-white/25 bg-black/30 px-2.5 py-1 font-mono text-[8.5px] uppercase leading-none tracking-[.14em] text-amber backdrop-blur-sm">
            {member.tag}
          </span>
          <div className="mt-2 font-display text-[clamp(22px,2.1vw,30px)] uppercase leading-none tracking-wide text-cream">{member.name}</div>
        </div>

        <div className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/45 px-2.5 py-1 font-mono text-[8.5px] uppercase tracking-[.16em] text-cream/80 backdrop-blur-sm">
          Hover · tear
        </div>

        <div ref={sheenRef} className="sheen pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300" />
      </div>
    </div>
  )
}
