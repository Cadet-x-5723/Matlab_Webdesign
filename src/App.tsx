import * as React from "react"
import Lenis from "lenis"
import { Hero } from "@/components/Hero"
import { SiteHeader } from "@/components/SiteHeader"
import { TeamOverlay } from "@/components/TeamOverlay"
import { ChromeBackdrop } from "@/components/ChromeBackdrop"
import { Objectives } from "@/components/sections/Objectives"
import { Outcomes } from "@/components/sections/Outcomes"
import { Method } from "@/components/sections/Method"
import { Application } from "@/components/sections/Application"
import { MatlabSection } from "@/components/sections/MatlabSection"
import { Output } from "@/components/sections/Output"
import { NAV_ITEMS, NAV_TARGETS } from "@/lib/content"

const SECTION_IDS = ["hero", "objectives", "outcomes", "method", "application", "matlab", "output"]
// nav index for each section (nav has an extra "Team" item at index 1)
const SECTION_TO_NAV = SECTION_IDS.map((id) => NAV_ITEMS.findIndex((n) => NAV_TARGETS[n] === id))

export default function App() {
  const lenis = React.useRef<Lenis | null>(null)
  const [teamOpen, setTeamOpen] = React.useState(false)
  const [section, setSection] = React.useState(0)

  React.useEffect(() => {
    const l = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true })
    lenis.current = l
    let raf = 0
    const loop = (t: number) => {
      l.raf(t)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      l.destroy()
      lenis.current = null
    }
  }, [])

  // active section tracking
  React.useEffect(() => {
    const on = () => {
      const probe = window.innerHeight * 0.4
      let idx = 0
      SECTION_IDS.forEach((id, i) => {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= probe) idx = i
      })
      setSection(idx)
    }
    on()
    window.addEventListener("scroll", on, { passive: true })
    return () => window.removeEventListener("scroll", on)
  }, [])

  const scrollTo = React.useCallback((id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    if (lenis.current) lenis.current.scrollTo(el, { duration: 1.6, easing: (t: number) => 1 - Math.pow(1 - t, 4) })
    else el.scrollIntoView({ behavior: "smooth" })
  }, [])

  const onSelect = React.useCallback(
    (label: string) => {
      if (label === "Team") {
        setTeamOpen(true)
        return
      }
      setTeamOpen(false)
      const id = NAV_TARGETS[label]
      if (id) scrollTo(id)
    },
    [scrollTo],
  )

  return (
    <div className="relative min-h-screen bg-black text-cream">
      <SiteHeader active={SECTION_TO_NAV[section]} teamOpen={teamOpen} onSelect={onSelect} onTeamToggle={() => setTeamOpen((v) => !v)} />
      <TeamOverlay open={teamOpen} onClose={() => setTeamOpen(false)} />

      <main>
        <Hero onExplore={() => scrollTo("objectives")} />
        <div className="relative">
          <ChromeBackdrop />
          <div className="relative z-10">
            <Objectives />
            <Outcomes />
            <Method />
            <Application />
            <MatlabSection />
            <Output />
          </div>
        </div>
      </main>
    </div>
  )
}
