import * as React from "react"
import { ArrowDown } from "lucide-react"
import { ambient } from "@/valley/ambient"
import { ShaderAnimation } from "@/components/ui/shader-animation"
import { PROJECT_TITLE } from "@/lib/content"

export function Hero({ onExplore }: { onExplore: () => void }) {
  const sectionRef = React.useRef<HTMLElement>(null)
  const [loaded, setLoaded] = React.useState(false)
  const [uiOn, setUiOn] = React.useState(false)
  const [playing, setPlaying] = React.useState(false)

  React.useEffect(() => {
    let alive = true
    const frame = requestAnimationFrame(() => {
      if (!alive) return
      setLoaded(true)
      requestAnimationFrame(() => alive && setUiOn(true))
    })
    return () => {
      alive = false
      cancelAnimationFrame(frame)
    }
  }, [])

  const toggleSound = async () => {
    const p = await ambient.toggle()
    setPlaying(p)
  }

  return (
    <section ref={sectionRef} id="hero" className="relative h-[100svh] min-h-[560px] w-full overflow-hidden bg-black">
      <ShaderAnimation />

      <div className={`hero-ui pointer-events-none absolute inset-0 ${uiOn ? "on" : ""}`}>
        <div className="absolute inset-x-0 top-1/2 flex -translate-y-[47%] flex-col items-center px-5 text-center">
          <span className="rounded-full border border-cream/30 bg-black/25 px-4 py-2 font-mono text-[clamp(9px,.85vw,12px)] uppercase tracking-[.2em] text-cream/90 backdrop-blur-md">
            Engineering Mathematics · MATLAB Numerical Computing
          </span>

          <h1 className="hero-title mt-[clamp(14px,2.4vh,30px)] text-cream text-[length:min(30vw,24vh)] sm:text-[length:min(21.5vw,34vh)]">
            <span className="block sm:inline">TEAM</span>
            <span className="hidden sm:inline">&nbsp;</span>
            <span className="block bg-gradient-to-b from-cream via-cream to-amber bg-clip-text text-transparent sm:inline" style={{ textShadow: "none", filter: "drop-shadow(0 0 28px rgba(0,0,0,.45))" }}>ASTRA</span>
          </h1>

          <div className="mt-[clamp(10px,2vh,26px)] font-serif text-[clamp(16px,1.6vw,24px)] italic text-amber" style={{ textShadow: "0 0 20px rgba(0,0,0,.6)" }}>
            Power, predicted.
          </div>
          <p className="mt-3 max-w-[min(92vw,820px)] text-[clamp(10.5px,.95vw,14px)] leading-[1.55] tracking-[.02em] text-cream/80" style={{ textShadow: "0 1px 14px rgba(0,0,0,.8)" }}>
            {PROJECT_TITLE}
          </p>

          <button
            onClick={onExplore}
            aria-label="Explore Project"
            onPointerEnter={() => {
              ambient.muffle(true)
            }}
            onPointerLeave={() => {
              ambient.muffle(false)
            }}
            className="group pointer-events-auto mt-[clamp(18px,3.4vh,40px)] flex items-center gap-4 text-cream"
          >
            <span className="grid h-[clamp(52px,4.4vw,64px)] w-[clamp(52px,4.4vw,64px)] place-items-center rounded-full border-[1.5px] border-cream transition-colors duration-300 group-hover:bg-cream group-hover:text-ink">
              <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-none stroke-current" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 12h16M14 6l6 6-6 6" />
              </svg>
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[.2em]">Explore Project</span>
          </button>
        </div>

        {/* bottom-left live telemetry */}
        <div className="absolute bottom-[clamp(22px,4vh,44px)] left-[clamp(18px,2.8vw,44px)] flex items-center gap-3 font-mono text-[clamp(10px,.85vw,12.5px)] font-medium uppercase tracking-[.16em]">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-coral opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-coral" />
          </span>
          <span>13:30 IST · 450.9 kW · <span className="text-coral">PEAK</span></span>
        </div>

        {/* bottom-right prompt + audio */}
        <div className="absolute bottom-[clamp(22px,4vh,44px)] right-[clamp(18px,2.8vw,44px)] flex items-center gap-[18px] font-mono text-[clamp(10px,.85vw,12.5px)] font-medium uppercase tracking-[.16em]">
          <span className="flex items-center gap-2 max-sm:hidden">
            Scroll to explore <ArrowDown size={14} className="animate-bounce" />
          </span>
          <i className="h-[26px] w-px bg-cream/45 max-sm:hidden" />
          <SoundButton playing={playing} onClick={toggleSound} />
        </div>
      </div>

      <div className={`loader absolute inset-0 z-[5] grid place-items-center bg-black ${loaded ? "gone" : ""}`}>
        <span className="pulse-dot h-[9px] w-[9px] rounded-full bg-cream" />
      </div>
    </section>
  )
}

function SoundButton({ playing, onClick }: { playing: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={playing} aria-label="Ambient sound" className="sound-btn pointer-events-auto grid h-7 w-7 place-items-center text-cream">
      <svg viewBox="0 0 24 24" className="h-full w-full fill-none stroke-current" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9.5v5h3.5L12 18V6L7.5 9.5Z" />
        <path className="w" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
        <path className="x" d="m16 10 4 4m0-4-4 4" />
      </svg>
    </button>
  )
}
