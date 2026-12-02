import * as React from "react"
import { Home, Users, Target, BarChart3, Sigma, Building2, Code2, Table2, Zap } from "lucide-react"
import { LiquidNavbar, type LiquidNavItem } from "@/components/ui/liquid-glass-navbar"
import { LiquidGlassButton } from "@/components/ui/liquid-glass-button"
import { NAV_ITEMS } from "@/lib/content"

const ic = (el: React.ReactNode) => <span className="grid place-items-center">{el}</span>
const P = { size: 18, strokeWidth: 1.8 }

const ICONS: Record<(typeof NAV_ITEMS)[number], { icon: React.ReactNode; fx: LiquidNavItem["fx"] }> = {
  Home: { icon: ic(<Home {...P} />), fx: "glow" },
  Team: { icon: ic(<Users {...P} />), fx: "wave" },
  Objectives: { icon: ic(<Target {...P} />), fx: "pop" },
  Outcomes: { icon: ic(<BarChart3 {...P} />), fx: "drop" },
  Method: { icon: ic(<Sigma {...P} />), fx: "spin" },
  Application: { icon: ic(<Building2 {...P} />), fx: "plane" },
  MATLAB: { icon: ic(<Code2 {...P} />), fx: "spin" },
  Output: { icon: ic(<Table2 {...P} />), fx: "pop" },
}

const ITEMS: LiquidNavItem[] = NAV_ITEMS.map((label) => ({ label, ...ICONS[label] }))

export function SiteHeader({
  active,
  teamOpen,
  onSelect,
  onTeamToggle,
}: {
  active: number
  teamOpen: boolean
  onSelect: (label: string) => void
  onTeamToggle: () => void
}) {
  const [wide, setWide] = React.useState(() => typeof window !== "undefined" && window.matchMedia("(min-width: 1400px)").matches)
  React.useEffect(() => {
    const mq = window.matchMedia("(min-width: 1400px)")
    const on = () => setWide(mq.matches)
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])

  const teamIdx = NAV_ITEMS.indexOf("Team")
  const current = teamOpen ? teamIdx : active

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-[70] grid grid-cols-[1fr_auto_1fr] items-center px-4 pt-4 md:px-8 md:pt-5">
      <a href="#hero" onClick={(e) => { e.preventDefault(); onSelect("Home") }} className="pointer-events-auto flex items-center gap-2 justify-self-start text-cream max-md:hidden" aria-label="Smart Campus">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-amber to-coral text-ink">
          <Zap size={16} strokeWidth={2.4} />
        </span>
        <span className="text-[19px] font-semibold tracking-[-0.02em]">Smart Campus</span>
      </a>

      <div className="pointer-events-auto col-start-2 max-md:col-span-3 max-md:col-start-1 max-md:justify-self-center">
        <LiquidNavbar
          tone="dark"
          compact={!wide}
          active={current}
          items={ITEMS}
          onChange={(_, item) => onSelect(item.label)}
        />
      </div>

      <LiquidGlassButton
        onClick={onTeamToggle}
        variant="clear"
        ariaLabel={teamOpen ? "Close Team" : "Meet the Team"}
        className="pointer-events-auto col-start-3 hidden justify-self-end [&>button]:h-[46px] [&>button]:min-w-[188px] [&>button]:px-6 [&>button]:text-[13px] [&>button]:font-semibold [&>button]:uppercase [&>button]:tracking-[.14em] [&>button]:text-cream md:inline-flex"
      >
        {teamOpen ? "Close Team" : "Meet the Team"}
      </LiquidGlassButton>
    </header>
  )
}
