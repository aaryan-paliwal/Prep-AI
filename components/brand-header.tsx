"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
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

  return (
    <header className="fixed left-0 right-0 top-0 z-[100] transition-all duration-300">
      <div
        className={`
          mx-auto flex h-14 max-w-7xl items-center justify-between
          px-4 transition-all duration-300
          md:h-16 md:px-5
          ${
            scrolled
              ? "mt-3 rounded-2xl border border-border/80 bg-background/85 shadow-lg backdrop-blur-2xl"
              : "mt-0 rounded-none border border-transparent bg-transparent"
          }
        `}
      >
        {/* Brand */}
        <Link href="/" className="group flex items-center gap-2.5">
          <div className="relative flex size-8 items-center justify-center overflow-hidden rounded-xl border border-violet-500/25 bg-violet-500/10">
            <Sparkles className="relative z-10 size-4 text-violet-500 dark:text-violet-400 transition-transform duration-500 group-hover:rotate-12 group-hover:scale-110" />
            <span className="absolute inset-0 rounded-xl bg-violet-500/10 opacity-0 blur-md transition-opacity duration-500 group-hover:opacity-100" />
            <span className="absolute inset-0 rounded-xl border border-violet-400/0 transition-all duration-500 group-hover:scale-110 group-hover:border-violet-400/30" />
          </div>

          <span className="text-lg font-semibold tracking-[-0.04em] text-foreground">
            PrepAI.
          </span>
        </Link>

        {/* Navigation */}
        <nav className="hidden items-center gap-1 rounded-full border border-border/80 bg-card/80 p-1 shadow-lg backdrop-blur-xl md:flex">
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

        {/* Actions + Theme Toggle + Circular User Profile */}
        <div className="flex items-center gap-2">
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
              bg-violet-600 px-4 py-2
              text-xs font-semibold text-white
              shadow-[0_0_25px_rgba(139,92,246,0.25)]
              transition-all duration-300
              hover:-translate-y-0.5
              hover:bg-violet-500
              hover:shadow-[0_0_35px_rgba(139,92,246,0.45)]
              sm:px-5 sm:py-2.5
            "
          >
            <Link href="/interview/analysis">
              Start Interview
              <ArrowRight className="ml-1.5 size-3.5 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </Button>

          {/* Light / Dark Mode Toggle */}
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            title={isDark ? "Switch to light mode" : "Switch to dark mode"}
            className="size-9 rounded-full border-border/80 bg-card/80 text-foreground backdrop-blur-xl transition hover:bg-accent"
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
                className="size-9 rounded-full border-border/80 bg-card/80 p-0 text-foreground backdrop-blur-xl transition hover:bg-accent"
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
