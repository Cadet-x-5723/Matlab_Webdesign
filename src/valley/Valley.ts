import * as THREE from "three"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js"

/**
 * Night Flower Valley — an interactive 3D valley of glowing point-sprite flowers.
 *  - thousands of flowers + leaves scattered over a periodic terrain; flowers bloom as the camera nears
 *  - camera flies along a baked sine path; scroll impulses move it, idle drift carries it on
 *  - the mouse pushes every point away in screen space, nearest points glow, camera tilts to the cursor
 *  - bloom + split-RGB + grain + a vignette that tightens with speed
 *  - startHoverTransition()/stopHoverTransition() ease the flight to a stop and disperse the flowers
 */

const PERIOD = 240

const TERRAIN_GLSL = /* glsl */ `
const float PERIOD = ${PERIOD.toFixed(1)};
const float TAU = 6.2831853;
float terrain(float x, float f){
  float a = f * TAU / PERIOD;
  float rolling = 1.7*sin(a*2.0 + x*0.07) + 1.0*sin(a*5.0 - x*0.13 + 1.3) + 0.45*sin(a*11.0 + x*0.31);
  float wall = 0.011 * x * x;
  return rolling + wall;
}
`

const terrainJS = (x: number, f: number) => {
  const a = (f * Math.PI * 2) / PERIOD
  return 1.7 * Math.sin(a * 2 + x * 0.07) + 1.0 * Math.sin(a * 5 - x * 0.13 + 1.3) + 0.45 * Math.sin(a * 11 + x * 0.31) + 0.011 * x * x
}
const pathX = (s: number) => 6 * Math.sin(((s * Math.PI * 2) / PERIOD) * 3) + 3 * Math.sin(((s * Math.PI * 2) / PERIOD) * 7 + 1)

const VERT = /* glsl */ `
attribute vec4 aData;   // x, z0, seed, hue
uniform float uS;
uniform float uTime;
uniform float uDisperse;
uniform float uPx;
uniform float uKind;    // 0 flower, 1 leaf, 2 dust
uniform vec2  uMouse;
uniform float uMouseOn;
uniform float uAspect;
varying vec3  vColor;
varying float vAlpha;
varying float vRot;
varying float vPetals;
varying float vGlow;
${TERRAIN_GLSL}

vec3 palette(float h){
  if (uKind > 0.5 && uKind < 1.5) {
    return mix(vec3(0.06,0.42,0.38), vec3(0.16,0.34,0.72), step(0.75,h)) * (0.55 + h*0.5);
  }
  if (h < 0.22) return vec3(1.00,0.34,0.62);
  if (h < 0.42) return vec3(0.86,0.22,0.92);
  if (h < 0.62) return vec3(0.24,0.68,1.00);
  if (h < 0.80) return vec3(1.00,0.48,0.18);
  if (h < 0.92) return vec3(1.00,0.82,0.62);
  return vec3(0.78,0.48,1.00);
}

void main(){
  float seed = aData.z;
  float d = mod(aData.y - uS, PERIOD);
  float f = uS + d;
  float x = aData.x;
  float h = terrain(x, f);
  float lift = uKind < 0.5 ? 0.55 + seed*1.7 : (uKind < 1.5 ? 0.1 + seed*0.55 : 0.6 + seed*7.0);
  vec3 p = vec3(x, h + lift, -d);

  // wind sway
  float sw = uKind < 1.5 ? 0.09 : 0.5;
  p.x += sin(uTime*0.8 + seed*40.0 + f*0.2) * sw;
  p.y += sin(uTime*0.6 + seed*23.0 + x*0.3) * sw * 0.55;
  if (uKind > 1.5) { p.x += sin(uTime*0.15 + seed*60.0) * 1.2; p.z += cos(uTime*0.12 + seed*80.0) * 1.2; }

  // dispersal: flowers drift outward into floating particles
  vec3 dir = normalize(vec3(sin(seed*91.7), abs(cos(seed*53.1))*0.9 + 0.25, cos(seed*37.3)));
  p += dir * uDisperse * (2.5 + seed*10.0);
  p.y += uDisperse * sin(uTime*0.5 + seed*30.0) * 0.8;

  vec4 mv = viewMatrix * vec4(p, 1.0);
  vec4 clip = projectionMatrix * mv;
  float dep = max(-mv.z, 0.01);

  // mouse push in screen space + glow near the cursor
  vec2 ndc = clip.xy / clip.w;
  vec2 dv = (ndc - uMouse) * vec2(uAspect, 1.0);
  float dist = length(dv);
  float influence = exp(-dist*dist*10.0) * uMouseOn;
  vec2 pushDir = dv / max(dist, 1e-4);
  ndc += (pushDir / vec2(uAspect, 1.0)) * influence * 0.2;
  clip.xy = ndc * clip.w;
  gl_Position = clip;

  // bloom-in with proximity
  float grow = uKind < 0.5 ? mix(0.06, 1.0, smoothstep(125.0, 26.0, d))
             : (uKind < 1.5 ? mix(0.0, 1.0, smoothstep(190.0, 70.0, d)) : 1.0);
  float base = uKind < 0.5 ? 0.62 + seed*0.55 : (uKind < 1.5 ? 0.55 + seed*0.4 : 0.07 + seed*0.1);
  float size = base * grow * (1.0 + influence*0.55);
  size *= mix(1.0, uKind > 1.5 ? 1.0 : 0.38, uDisperse);
  gl_PointSize = clamp(size * uPx / dep, 0.0, 150.0);

  float fog = exp(-pow(dep * 0.0125, 2.0));
  float fade = smoothstep(0.6, 3.0, dep) * smoothstep(PERIOD, PERIOD - 30.0, d);
  vec3 col = palette(aData.w);
  if (uKind > 1.5) col = vec3(0.55, 0.8, 1.0);
  float tw = 0.85 + 0.15*sin(uTime*1.7 + seed*50.0);
  vColor = col * fog * tw * (1.0 + influence*1.4 + uDisperse*0.35);
  vAlpha = fade * (uKind < 0.5 ? 1.0 : (uKind < 1.5 ? 0.6 : 0.55));
  vRot = seed * 6.2831 + uTime*0.05*(seed-0.5);
  vPetals = 5.0 + floor(fract(seed*13.0)*3.0);
  vGlow = influence;
}
`

const FRAG = /* glsl */ `
precision highp float;
uniform float uKind;
uniform float uDisperse;
varying vec3  vColor;
varying float vAlpha;
varying float vRot;
varying float vPetals;
varying float vGlow;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float ca = cos(vRot), sa = sin(vRot);
  c = mat2(ca, -sa, sa, ca) * c;
  float r = length(c) * 2.0;
  if (r > 1.0) discard;
  float soft = exp(-r*r*5.5);
  vec3 col; float a;
  if (uKind > 1.5) {
    col = vColor; a = soft;
  } else if (uKind > 0.5) {
    float rr = length(vec2(c.x*3.4, c.y*1.15)) * 2.0;
    float m = smoothstep(1.0, 0.55, rr);
    float vein = 0.6 + 0.4*smoothstep(0.0, 0.12, abs(c.x*2.0));
    float shape = m * vein;
    col = vColor * (1.0 + vGlow*0.8); a = mix(shape, soft, uDisperse);
  } else {
    float ang = atan(c.y, c.x);
    float edge = (0.52 + 0.48*abs(cos(ang * vPetals * 0.5))) * 0.96;
    float m = smoothstep(edge, edge - 0.14, r);
    float shade = 0.5 + 0.5*(1.0 - r/edge);
    float core = exp(-r*r*26.0);
    vec3 petal = vColor * m * shade * 1.15;
    petal += vec3(1.0, 0.9, 0.62) * core * 1.2;
    float halo = exp(-r*r*3.2) * 0.22;
    petal += vColor * halo;
    float shapeA = clamp(m + core + halo, 0.0, 1.0);
    col = mix(petal, vColor * soft * 1.3 + vec3(1.0,0.92,0.75)*core*0.6, uDisperse);
    a = mix(shapeA, soft, uDisperse);
  }
  gl_FragColor = vec4(col * a, a * vAlpha);
}
`

const POST = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uSpeed: { value: 0 },
    uAspect: { value: 1 },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime; uniform float uSpeed; uniform float uAspect;
    varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 c = vUv - 0.5;
      float rr = length(c * vec2(uAspect, 1.0));
      vec2 dir = normalize(c + 1e-5);
      float split = 0.0009 + rr*rr*0.006 + uSpeed*0.0022;
      float r = texture2D(tDiffuse, vUv + dir*split).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - dir*split).b;
      vec3 col = vec3(r,g,b);
      float vig = smoothstep(0.98 - uSpeed*0.28, 0.22, rr);
      col *= mix(0.25, 1.0, vig);
      col += (hash(vUv*vec2(1920.0,1080.0) + fract(uTime)*91.0) - 0.5) * 0.028;
      gl_FragColor = vec4(col, 1.0);
    }`,
}

export class Valley {
  private container: HTMLElement
  private renderer!: THREE.WebGLRenderer
  private composer!: EffectComposer
  private bloom!: UnrealBloomPass
  private post!: ShaderPass
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(58, 1, 0.1, 400)
  private mats: THREE.ShaderMaterial[] = []
  private stars!: THREE.Points
  private raf = 0
  private last = 0
  private time = 0
  private s = 0
  private vel = 0
  private impulseV = 0
  private disperse = 0
  private disperseTarget = 0
  private speedFactor = 1
  private mouse = new THREE.Vector2(0, 0)
  private mouseSmooth = new THREE.Vector2(0, 0)
  private mouseOn = 0
  private mouseOnTarget = 0
  private tilt = new THREE.Vector2(0, 0)
  private active = true
  private frames = 0
  private fov = 58
  private pr = 1
  private onLoaded: () => void
  private onIntroDone: () => void
  private cleanups: Array<() => void> = []
  private reduce = false

  constructor(container: HTMLElement, onLoaded: () => void, onIntroDone: () => void) {
    this.container = container
    this.onLoaded = onLoaded
    this.onIntroDone = onIntroDone
    this.reduce = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    this.init()
  }

  private init() {
    const mobile = Math.min(window.innerWidth, window.innerHeight) < 700
    this.pr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75)
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" })
    this.renderer.setPixelRatio(this.pr)
    this.renderer.setClearColor(0x01020a, 1)
    this.scene.background = new THREE.Color(0x01020a)
    const el = this.renderer.domElement
    el.style.display = "block"
    this.container.appendChild(el)

    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.95, 0.65, 0.12)
    this.composer.addPass(this.bloom)
    this.post = new ShaderPass(POST)
    this.composer.addPass(this.post)

    this.buildPoints(0, mobile ? 26000 : 52000)
    this.buildPoints(1, mobile ? 22000 : 46000)
    this.buildPoints(2, mobile ? 900 : 2100)
    this.buildStars()
    this.resize()

    const onResize = () => this.resize()
    window.addEventListener("resize", onResize)
    const onMove = (e: PointerEvent) => {
      this.mouse.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1)
      this.mouseOnTarget = 1
    }
    const onLeave = () => { this.mouseOnTarget = 0 }
    window.addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("pointerleave", onLeave)
    this.cleanups.push(
      () => window.removeEventListener("resize", onResize),
      () => window.removeEventListener("pointermove", onMove),
      () => document.removeEventListener("pointerleave", onLeave),
    )

    this.last = performance.now()
    this.raf = requestAnimationFrame(this.tick)
  }

  private buildPoints(kind: number, count: number) {
    const geo = new THREE.BufferGeometry()
    const data = new Float32Array(count * 4)
    const pos = new Float32Array(count * 3) // unused, required for draw count
    for (let i = 0; i < count; i++) {
      const side = Math.random() < 0.5 ? -1 : 1
      const spread = kind === 2 ? 22 : 48
      const x = side * spread * Math.pow(Math.random(), kind === 2 ? 1 : 1.35)
      data[i * 4] = x
      data[i * 4 + 1] = Math.random() * PERIOD
      data[i * 4 + 2] = Math.random()
      data[i * 4 + 3] = Math.random()
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3))
    geo.setAttribute("aData", new THREE.BufferAttribute(data, 4))
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5)
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uS: { value: 0 },
        uTime: { value: 0 },
        uDisperse: { value: 0 },
        uPx: { value: 800 },
        uKind: { value: kind },
        uMouse: { value: new THREE.Vector2() },
        uMouseOn: { value: 0 },
        uAspect: { value: 1 },
      },
    })
    const pts = new THREE.Points(geo, mat)
    pts.frustumCulled = false
    pts.renderOrder = kind === 1 ? 0 : kind === 0 ? 1 : 2
    this.scene.add(pts)
    this.mats.push(mat)
  }

  private buildStars() {
    const n = 900
    const p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const u = Math.random() * Math.PI * 2
      const v = Math.random() * 0.9 + 0.05
      const y = v
      const r = Math.sqrt(1 - y * y)
      p[i * 3] = Math.cos(u) * r * 300
      p[i * 3 + 1] = y * 300
      p[i * 3 + 2] = Math.sin(u) * r * 300
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(p, 3))
    this.stars = new THREE.Points(
      g,
      new THREE.PointsMaterial({ color: 0x9fc4ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.55, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false }),
    )
    this.stars.frustumCulled = false
    this.stars.renderOrder = -1
    this.scene.add(this.stars)
  }

  private resize() {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth)
    const h = Math.max(1, this.container.clientHeight || window.innerHeight)
    this.renderer.setSize(w, h)
    this.composer.setSize(w, h)
    this.camera.aspect = w / h
    this.camera.fov = w / h < 0.8 ? 70 : 58
    this.fov = this.camera.fov
    this.camera.updateProjectionMatrix()
    const px = (h * this.pr) / (2 * Math.tan((this.fov * Math.PI) / 360))
    this.mats.forEach((m) => {
      m.uniforms.uPx.value = px
      m.uniforms.uAspect.value = w / h
    })
    this.post.uniforms.uAspect.value = w / h
  }

  /** Scroll/touch impulse in px; moves the camera forward along the path. */
  impulse(px: number) {
    this.impulseV += px * 0.045
  }

  setActive(a: boolean) {
    if (a === this.active) return
    this.active = a
    if (a) {
      this.last = performance.now()
      if (!this.raf) this.raf = requestAnimationFrame(this.tick)
    }
  }

  startHoverTransition() { this.disperseTarget = 1 }
  stopHoverTransition() { this.disperseTarget = 0 }

  private tick = (now: number) => {
    this.raf = 0
    if (!this.active) return
    const dt = Math.min((now - this.last) / 1000, 1 / 20)
    this.last = now
    this.update(dt)
    this.composer.render(dt)
    this.frames++
    if (this.frames === 3) setTimeout(this.onLoaded, 250)
    if (this.frames > 40) this.onIntroDone()
    this.raf = requestAnimationFrame(this.tick)
  }

  private update(dt: number) {
    this.time += dt
    // flight: idle drift + impulses, eased to a stop on hover
    this.speedFactor += ((this.disperseTarget > 0.5 ? 0 : 1) - this.speedFactor) * Math.min(1, dt * 2.2)
    this.impulseV *= Math.pow(0.08, dt)
    const idle = this.reduce ? 0 : 2.6
    this.vel = (idle + this.impulseV * 6) * this.speedFactor
    this.s += this.vel * dt

    this.disperse += (this.disperseTarget - this.disperse) * Math.min(1, dt * 1.6)
    this.mouseOn += (this.mouseOnTarget - this.mouseOn) * Math.min(1, dt * 3)
    this.mouseSmooth.lerp(this.mouse, Math.min(1, dt * 10))
    this.tilt.lerp(this.mouse, Math.min(1, dt * 2.2))

    const s = this.s
    const cx = pathX(s)
    const cy = terrainJS(cx, s) + 2.3
    this.camera.position.set(cx, cy, 0)
    const tx = pathX(s + 14)
    const ty = terrainJS(tx, s + 14) + 2.6
    this.camera.lookAt(tx, ty, -14)
    this.camera.rotateY(-this.tilt.x * 0.07)
    this.camera.rotateX(this.tilt.y * 0.045)
    this.stars.position.copy(this.camera.position)

    const speedN = Math.min(1, this.vel / 14)
    for (const m of this.mats) {
      const u = m.uniforms
      u.uS.value = s
      u.uTime.value = this.time
      u.uDisperse.value = this.disperse
      u.uMouse.value.copy(this.mouseSmooth)
      u.uMouseOn.value = this.mouseOn
    }
    this.post.uniforms.uTime.value = this.time
    this.post.uniforms.uSpeed.value = speedN
    this.bloom.strength = 0.82 + this.disperse * 0.45
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.active = false
    this.cleanups.forEach((c) => c())
    this.scene.traverse((o) => {
      const m = o as THREE.Points
      if (m.geometry) m.geometry.dispose()
      if (m.material) (m.material as THREE.Material).dispose()
    })
    this.composer.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
