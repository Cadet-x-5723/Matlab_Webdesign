import * as React from "react"
import { X } from "lucide-react"
import { TEAM } from "@/lib/content"
import { TearCard } from "@/components/TearCard"

const files = import.meta.glob("/src/assets/team/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>

const norm = (s: string) => s.toLowerCase().replace(/\.[a-z]+$/, "").replace(/[^a-z0-9]/g, "")

function coverFor(name: string): string | null {
  const target = norm(name)
  const entries = Object.entries(files).map(([path, url]) => ({ key: norm(path.split("/").pop() || ""), url }))
  const exact = entries.find((e) => e.key === target)
  if (exact) return exact.url
  const loose = entries.find((e) => e.key.startsWith(target) || target.startsWith(e.key))
  return loose ? loose.url : null
}

export function TeamOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [shown, setShown] = React.useState(false)
  const [mounted, setMounted] = React.useState(open)

  React.useEffect(() => {
    if (open) {
      setMounted(true)
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
      return () => cancelAnimationFrame(id)
    }
    setShown(false)
    const t = setTimeout(() => setMounted(false), 700)
    return () => clearTimeout(t)
  }, [open])

  React.useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", k)
    return () => window.removeEventListener("keydown", k)
  }, [open, onClose])

  if (!mounted) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Team Astra"
      data-lenis-prevent
      className="fixed inset-0 z-[60] overflow-y-auto overflow-x-hidden"
      style={{
        background: "radial-gradient(90% 70% at 50% 0%, rgba(30,18,50,.88), rgba(2,4,8,.93) 70%)",
        backdropFilter: "blur(18px) saturate(1.2)",
        WebkitBackdropFilter: "blur(18px) saturate(1.2)",
        clipPath: shown ? "circle(150% at 50% 8%)" : "circle(0% at 50% 8%)",
        transition: "clip-path .8s cubic-bezier(.7,0,.2,1)",
      }}
    >
      <button
        onClick={onClose}
        aria-label="Close team overlay"
        className="fixed bottom-5 right-5 z-10 grid h-12 w-12 place-items-center rounded-full border border-white/25 bg-black/60 text-cream backdrop-blur transition hover:bg-cream hover:text-ink md:hidden"
      >
        <X size={18} />
      </button>

      <div className="mx-auto flex min-h-full max-w-[1500px] flex-col justify-center px-5 pb-12 pt-28 md:px-10 md:pt-24">
        <div className="mx-auto max-w-3xl text-center" style={{ opacity: shown ? 1 : 0, transform: shown ? "none" : "translateY(20px)", transition: "all .9s cubic-bezier(.2,.8,.2,1) .15s" }}>
          <div className="font-mono text-[11px] uppercase tracking-[.22em] text-amber">Team Astra · B.E. Computer Science &amp; Engineering</div>
          <h2 className="mt-4 font-serif text-[clamp(30px,4.2vw,58px)] font-light leading-[1.02] tracking-[-0.02em] text-cream">
            Built by five engineers, unified by one grid model.
          </h2>
          <p className="mt-3 font-mono text-[10.5px] uppercase tracking-[.18em] text-cream/45">Hover a card — tear the paper to reveal the contribution</p>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 lg:gap-5">
          {TEAM.map((m, i) => (
            <div key={m.name} className={i === 4 ? "col-span-2 mx-auto w-1/2 sm:col-span-1 sm:w-full" : ""}>
              <TearCard member={m} cover={coverFor(m.name)} index={i} visible={shown} />
            </div>
          ))}
        </div>

        <p className="mt-8 text-center font-mono text-[10px] uppercase tracking-[.18em] text-cream/35">
          Department of Computer Science &amp; Engineering · Atria Institute of Technology, Bengaluru (VTU)
        </p>
      </div>
    </div>
  )
}
