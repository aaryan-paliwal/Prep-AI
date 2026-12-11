"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import {
  ArrowRight,
  LayoutDashboard,
  LogIn,
  LogOut,
  Mic,
  Moon,
  Sparkles,
  Sun,
  User as UserIcon,
  UserPlus,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { authDB } from "@/lib/db"
import type { User } from "@/models/User"

export function BrandHeader() {
  const router = useRouter()
  const pathname = usePathname()
  const isLanding = pathname === "/"
  const isInterview = pathname === "/interview"
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [user, setUser] = useState<User | null>(null)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    setMounted(true)
    try {
      const current = authDB.getCurrentUser()
      if (current) {
        setUser(current)
      } else {
        const raw = localStorage.getItem("ia:user")
        if (raw) {
          const parsed = JSON.parse(raw) as { email?: string; name?: string }
          if (parsed.email) {
            setUser({
              id: "local",
              email: parsed.email,
              name: parsed.name || parsed.email.split("@")[0],
              role: "interview",
              createdAt: "",
            })
          }
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [])

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }

    handleScroll()
    window.addEventListener("scroll", handleScroll, {
      passive: true,
    })

    return () => {
      window.removeEventListener("scroll", handleScroll)
    }
  }, [])

  const isDark = mounted ? resolvedTheme === "dark" : false

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark")
  }

  const handleLogout = () => {
    authDB.logout()
    try {
      localStorage.removeItem("ia:user")
    } catch {}
    setUser(null)
    router.push("/login")
  }

  const initials = user?.name
    ? user.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((n) => n[0]?.toUpperCase())
        .join("")
    : ""

  if (isInterview) {
    return null
  }

  return (
    <header className="fixed left-0 right-0 top-0 z-[100] transition-all duration-300">
      <div
        className={`
          mx-auto flex h-14 max-w-7xl items-center justify-between
          px-4 transition-all duration-300
          md:h-16 md:px-5
          mt-2.5 rounded-2xl border backdrop-blur-2xl
          ${
            scrolled
              ? "border-white/35 bg-white/70 shadow-[0_8px_32px_rgba(15,23,42,0.12)] dark:border-white/15 dark:bg-zinc-900/75 dark:shadow-[0_8px_32px_rgba(0,0,0,0.45)]"
              : "border-white/25 bg-white/50 shadow-[0_8px_32px_rgba(15,23,42,0.06)] dark:border-white/10 dark:bg-zinc-900/45 dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
          }
        `}
      >
        {/* Brand */}
        <Link href="/" className="group flex items-center gap-2.5">
          <div className="relative flex size-8 items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-white shadow-sm">
            <img
              src="/logo.jpg"
              alt="PrepAI"
              className="size-full object-cover transition-transform duration-500 group-hover:scale-110"
            />
          </div>

          <span className="text-lg font-semibold tracking-[-0.04em] text-foreground">
            PrepAI.
          </span>
        </Link>

        {/* Navigation (Landing page only) */}
        {isLanding && (
          <nav className="hidden items-center gap-1 rounded-full border border-white/30 bg-white/45 p-1 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-zinc-900/45 md:flex">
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
                  relative rounded-full px-4 py-2 text-xs text-muted-foreground
                  transition-all duration-300
                  hover:bg-violet-500/10
                  hover:text-foreground
                "
              >
                {label}
              </Link>
            ))}
          </nav>
        )}

        {/* Actions + Theme Toggle + Circular User Profile */}
        <div className="flex items-center gap-2">
          {isLanding && (
            <>
              <Button
                asChild
                variant="ghost"
                className="
                  hidden rounded-full px-4 text-xs
                  text-muted-foreground
                  transition-all duration-300
                  hover:bg-accent
                  hover:text-foreground
                  md:inline-flex
                "
              >
                <Link href="/practice">Practice</Link>
              </Button>

              <Button
                asChild
                className="
                  group rounded-full
                  bg-violet-500 px-4 py-2
                  text-xs font-semibold text-white
                  shadow-sm
                  transition-all duration-300
                  hover:-translate-y-0.5
                  hover:bg-violet-400
                  sm:px-5 sm:py-2.5
                "
              >
                <Link href="/interview/analysis">
                  Start Interview
                  <ArrowRight className="ml-1.5 size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              </Button>
            </>
          )}

          {/* Light / Dark Mode Toggle */}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="size-9 rounded-full border-white/30 bg-white/50 text-foreground backdrop-blur-xl transition hover:bg-accent dark:border-white/10 dark:bg-zinc-900/50"
          >
            {mounted ? (
              isDark ? (
                <Sun className="size-4 text-amber-400" />
              ) : (
                <Moon className="size-4 text-violet-600" />
              )
            ) : (
              <Moon className="size-4 text-violet-600" />
            )}
          </Button>

          {/* Far-Right Circular User Profile Button */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="User profile menu"
                title={user ? user.name : "Account"}
                className="size-9 rounded-full border-white/30 bg-white/50 p-0 text-foreground backdrop-blur-xl transition hover:bg-accent dark:border-white/10 dark:bg-zinc-900/50"
              >
                <span className="flex size-7 items-center justify-center rounded-full bg-violet-600 text-[11px] font-semibold text-white">
                  {initials || <UserIcon className="size-3.5" />}
                </span>
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56">
              {user ? (
                <>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{user.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {user.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push("/dashboard")}>
                    <LayoutDashboard className="mr-2 size-4" />
                    Interviewer Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/interview/analysis")}>
                    <Sparkles className="mr-2 size-4" />
                    Resume Analysis
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/practice")}>
                    <Mic className="mr-2 size-4" />
                    Practice Mode
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="text-destructive focus:text-destructive"
                  >
                    <LogOut className="mr-2 size-4" />
                    Log out
                  </DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuLabel>Account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push("/login")}>
                    <LogIn className="mr-2 size-4" />
                    Sign in
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/register")}>
                    <UserPlus className="mr-2 size-4" />
                    Create account
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
