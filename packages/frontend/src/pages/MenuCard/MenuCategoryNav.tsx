import { cn } from '@/lib/utils'
import { MutableRefObject, useEffect, useRef, useState } from 'react'

// Sticky category quick-jump bar for the public menu (/menu).
// The menu scrolls the window (not a container like the admin layout), so the
// active category is tracked via window scroll. `sectionRefs` is filled by
// MenuCard with one element per category section.
const MenuCategoryNav = ({
  categories,
  sectionRefs,
}: {
  categories: string[]
  sectionRefs: MutableRefObject<Map<string, HTMLElement>>
}) => {
  const [active, setActive] = useState<string | null>(null)
  const navRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const chipRefs = useRef(new Map<string, HTMLButtonElement>())
  // While a jump's smooth scroll runs, keep the clicked chip highlighted.
  const jumpingUntil = useRef(0)
  const categoryKey = categories.join('|')

  useEffect(() => {
    const nav = navRef.current
    if (!nav || !categoryKey) return

    const update = () => {
      if (Date.now() < jumpingUntil.current) return
      const limit = nav.getBoundingClientRect().bottom + 16
      const names = categoryKey.split('|')
      let current: string | null = names[0] ?? null
      for (const category of names) {
        const el = sectionRefs.current.get(category)
        if (el && el.getBoundingClientRect().top <= limit) current = category
      }
      // At the very bottom the last (short) sections can't reach the top.
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4
      if (atBottom) current = names[names.length - 1] ?? current
      setActive(current)
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [categoryKey, sectionRefs])

  // Keep the active chip visible in the horizontally scrolling bar.
  useEffect(() => {
    const bar = barRef.current
    const chip = active ? chipRefs.current.get(active) : null
    if (!bar || !chip) return
    const left = chip.offsetLeft - bar.offsetLeft
    if (
      left < bar.scrollLeft ||
      left + chip.offsetWidth > bar.scrollLeft + bar.clientWidth
    ) {
      bar.scrollTo({ left: left - 16, behavior: 'smooth' })
    }
  }, [active])

  const jumpTo = (category: string) => {
    const section = sectionRefs.current.get(category)
    if (!section) return
    section.style.scrollMarginTop = `${(navRef.current?.offsetHeight ?? 0) + 8}px`
    jumpingUntil.current = Date.now() + 800
    section.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setActive(category)
  }

  if (categories.length < 2) return null

  return (
    <div
      ref={navRef}
      className="bg-background/95 supports-[backdrop-filter]:bg-background/80 sticky top-0 z-40 mt-4 border-b backdrop-blur"
    >
      <div
        ref={barRef}
        className="container flex gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            ref={(el) => {
              if (el) chipRefs.current.set(category, el)
              else chipRefs.current.delete(category)
            }}
            onClick={() => jumpTo(category)}
            className={cn(
              'shrink-0 whitespace-nowrap rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
              active === category
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card hover:bg-muted',
            )}
          >
            {category}
          </button>
        ))}
      </div>
    </div>
  )
}

export default MenuCategoryNav
