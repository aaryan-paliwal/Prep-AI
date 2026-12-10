
"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, Sparkles } from "lucide-react"

import { Button } from "@/components/ui/button"

export function BrandHeader() {
  const [hidden, setHidden] = useState(false)
  const [lastScrollY, setLastScrollY] = useState(0)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY

      // Header background effect
      setScrolled(currentScrollY > 20)

      // Don't hide at the very top
      if (currentScrollY < 80) {
        setHidden(false)
        setLastScrollY(currentScrollY)
        return
      }

      // Scrolling down → hide
      if (currentScrollY > lastScrollY + 5) {
        setHidden(true)
      }

      // Scrolling up → show
      if (currentScrollY < lastScrollY - 5) {
        setHidden(false)
      }

      setLastScrollY(currentScrollY)
    }

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    })

    return () => {
      window.removeEventListener("scroll", handleScroll)
    }
  }, [lastScrollY])

  return (
    <header
      className={`
        fixed left-0 right-0 top-0 z-[100]
        transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]
        ${
          hidden
            ? "-translate-y-[120%] opacity-0"
            : "translate-y-0 opacity-100"
        }
      `}
    >
      <div
        className={`
          mx-auto mt-3 flex h-14 max-w-7xl items-center justify-between
          rounded-2xl border px-4 transition-all duration-500
          md:h-16 md:px-5
          ${
            scrolled
              ? "border-zinc-800/80 bg-[#080808]/85 shadow-[0_10px_50px_rgba(0,0,0,0.35)] backdrop-blur-2xl"
              : "border-transparent bg-transparent"
          }
        `}
      >
        {/* Brand */}
        <Link
          href="/"
          className="group flex items-center gap-2.5"
        >
          <div className="relative flex size-8 items-center justify-center overflow-hidden rounded-xl border border-violet-500/20 bg-violet-500/10">
            <Sparkles className="relative z-10 size-4 text-violet-400 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110" />

            <span className="absolute inset-0 rounded-xl bg-violet-500/10 opacity-0 blur-md transition-opacity duration-500 group-hover:opacity-100" />

            <span className="absolute inset-0 rounded-xl border border-violet-400/0 transition-all duration-500 group-hover:scale-110 group-hover:border-violet-400/30" />
          </div>

          <span className="text-lg font-semibold tracking-[-0.04em] text-white">
            PrepAI.
          </span>
        </Link>

        {/* Navigation */}
        <nav className="hidden items-center gap-1 rounded-full border border-zinc-800/80 bg-zinc-950/70 p-1 shadow-lg backdrop-blur-xl md:flex">
          {[
            ["/", "Home"],
            ["#how", "How it works"],
            ["#signal", "Signal"],
            ["#why", "Why PrepAI"],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="
                relative rounded-full px-4 py-2 text-xs text-zinc-400
                transition-all duration-300
                hover:bg-violet-500/10
                hover:text-white
              "
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button
            asChild
            variant="ghost"
            className="
              hidden rounded-full px-4 text-xs
              text-zinc-400
              transition-all duration-300
              hover:bg-zinc-900
              hover:text-white
              md:inline-flex
            "
          >
            <Link href="/practice">
              Practice
            </Link>
          </Button>

          <Button
            asChild
            className="
              group rounded-full
              bg-violet-600 px-5 py-2.5
              text-xs font-semibold text-white
              shadow-[0_0_25px_rgba(139,92,246,0.25)]
              transition-all duration-300
              hover:-translate-y-0.5
              hover:bg-violet-500
              hover:shadow-[0_0_35px_rgba(139,92,246,0.45)]
            "
          >
            <Link href="/interview/analysis">
              Start Interview

              <ArrowRight
                className="
                  ml-2 size-3.5
                  transition-transform duration-300
                  group-hover:translate-x-1
                "
              />
            </Link>
          </Button>
        </div>
      </div>
    </header>
  )
}

