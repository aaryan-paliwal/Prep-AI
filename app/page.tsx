
"use client"

import React, {
  useEffect,
  useRef,
  useState,
} from "react"

import { useRouter } from "next/navigation"

import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

import {
  Activity,
  ArrowRight,
  BarChart3,
  Brain,
  Check,
  Clock3,
  Headphones,
  MessageSquare,
  Mic,
  Play,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Video,
  Zap,
} from "lucide-react"
import { BrandHeader } from "@/components/brand-header"

gsap.registerPlugin(ScrollTrigger)

/* =========================================================
   BRAND
========================================================= */

function Brand() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex size-7 items-center justify-center rounded-lg border border-violet-500/20 bg-violet-500/10">
        <Sparkles className="size-3.5 text-violet-400" />
      </div>

      <span className="text-lg font-semibold tracking-[-0.04em] text-white">
        PrepAI.
      </span>
    </div>
  )
}

/* =========================================================
   MAGNETIC BUTTON
========================================================= */

function MagneticButton({
  children,
  onClick,
  className = "",
}: {
  children: React.ReactNode
  onClick?: () => void
  className?: string
}) {
  const ref = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    const button = ref.current

    if (!button) return

    const move = (event: MouseEvent) => {
      const rect = button.getBoundingClientRect()

      const x =
        event.clientX -
        rect.left -
        rect.width / 2

      const y =
        event.clientY -
        rect.top -
        rect.height / 2

      gsap.to(button, {
        x: x * 0.14,
        y: y * 0.14,
        duration: 0.35,
        ease: "power3.out",
        overwrite: true,
      })
    }

    const leave = () => {
      gsap.to(button, {
        x: 0,
        y: 0,
        duration: 0.7,
        ease: "elastic.out(1, 0.45)",
        overwrite: true,
      })
    }

    button.addEventListener("mousemove", move)
    button.addEventListener("mouseleave", leave)

    return () => {
      button.removeEventListener("mousemove", move)
      button.removeEventListener("mouseleave", leave)
      gsap.killTweensOf(button)
    }
  }, [])

  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      className={className}
    >
      {children}
    </button>
  )
}

/* =========================================================
   WAVEFORM
========================================================= */

function Waveform({
  count = 40,
}: {
  count?: number
}) {
  return (
    <div className="flex h-full items-center justify-center gap-[3px] overflow-hidden">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className="wave-bar w-1 rounded-full bg-violet-500/80"
          style={{
            height: `${20 + ((i * 17) % 70)}%`,
            animationDelay: `${i * 45}ms`,
          }}
        />
      ))}
    </div>
  )
}

/* =========================================================
   PARTICLES
========================================================= */

function Particles() {
  return (
    <div className="absolute inset-0 overflow-hidden">
      {Array.from({ length: 22 }).map((_, i) => (
        <span
          key={i}
          className="particle absolute size-1 rounded-full bg-violet-400/30"
          style={{
            left: `${(i * 37) % 100}%`,
            top: `${(i * 53) % 100}%`,
            animationDelay: `${i * 0.3}s`,
            animationDuration: `${5 + (i % 5)}s`,
          }}
        />
      ))}
    </div>
  )
}

/* =========================================================
   LANDING PAGE
========================================================= */

export default function LandingPage() {
  const router = useRouter()

  const [scrollProgress, setScrollProgress] = useState(0)

  const pageRef = useRef<HTMLDivElement | null>(null)
  const heroRef = useRef<HTMLElement | null>(null)
  const statsRef = useRef<HTMLElement | null>(null)
  const howRef = useRef<HTMLElement | null>(null)
  const signalRef = useRef<HTMLElement | null>(null)
  const whyRef = useRef<HTMLElement | null>(null)
  const ctaRef = useRef<HTMLElement | null>(null)

  /* =====================================================
     START INTERVIEW
  ===================================================== */

  const startInterview = () => {
    router.push("/interview/analysis")
  }

  /* =====================================================
     SCROLL PROGRESS
  ===================================================== */

  useEffect(() => {
    const handleScroll = () => {
      const documentHeight =
        document.documentElement.scrollHeight -
        window.innerHeight

      const progress =
        documentHeight > 0
          ? (window.scrollY / documentHeight) * 100
          : 0

      setScrollProgress(
        Math.min(100, Math.max(0, progress))
      )
    }

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    })

    handleScroll()

    return () => {
      window.removeEventListener(
        "scroll",
        handleScroll
      )
    }
  }, [])

  /* =====================================================
     GSAP
  ===================================================== */

  useEffect(() => {
    const root = pageRef.current

    if (!root) return

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia()

      mm.add(
        {
          desktop: "(min-width: 1024px)",
          reduceMotion:
            "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const conditions =
            context.conditions as {
              desktop: boolean
              reduceMotion: boolean
            }

          const {
            desktop,
            reduceMotion,
          } = conditions

          if (reduceMotion) {
            return
          }

          /* =================================================
             HERO ENTRANCE
          ================================================= */

          const heroTimeline = gsap.timeline({
            defaults: {
              ease: "power4.out",
            },
          })

          heroTimeline
            .from(".hero-badge", {
              y: 25,
              opacity: 0,
              duration: 0.7,
            })
            .from(
              ".hero-title",
              {
                y: 80,
                opacity: 0,
                duration: 1.1,
              },
              "-=0.35"
            )
            .from(
              ".hero-copy",
              {
                y: 30,
                opacity: 0,
                duration: 0.7,
              },
              "-=0.65"
            )
            .from(
              ".hero-actions",
              {
                y: 25,
                opacity: 0,
                duration: 0.7,
              },
              "-=0.45"
            )
            .from(
              ".hero-trust",
              {
                y: 20,
                opacity: 0,
                duration: 0.6,
              },
              "-=0.4"
            )
            .from(
              ".hero-card",
              {
                x: 120,
                y: 40,
                opacity: 0,
                rotateY: 15,
                rotateX: 6,
                duration: 1.3,
              },
              "-=0.8"
            )

          /* =================================================
             HERO PARALLAX
          ================================================= */

/* =================================================
   HERO PARALLAX
================================================= */

if (desktop) {
  // Keep the title in its normal layout position.
  // Moving it with transform causes it to overlap
  // the paragraph below while scrolling.

  gsap.to(".hero-card", {
    y: -150,
    rotate: 2,
    scale: 0.95,
    ease: "none",
    scrollTrigger: {
      trigger: heroRef.current,
      start: "top top",
      end: "bottom top",
      scrub: 1,
    },
  })

  gsap.to(".hero-glow", {
    x: 150,
    y: -100,
    scale: 1.35,
    ease: "none",
    scrollTrigger: {
      trigger: heroRef.current,
      start: "top top",
      end: "bottom top",
      scrub: 1,
    },
  })
}

          /* =================================================
             GENERAL REVEALS
          ================================================= */

          gsap
            .utils
            .toArray<HTMLElement>(".gsap-reveal")
            .forEach((element) => {
              gsap.fromTo(
                element,
                {
                  y: 55,
                  opacity: 0,
                },
                {
                  y: 0,
                  opacity: 1,
                  duration: 0.9,
                  ease: "power3.out",
                  scrollTrigger: {
                    trigger: element,
                    start: "top 88%",
                    toggleActions:
                      "play none none reverse",
                  },
                }
              )
            })

          /* =================================================
             HOW CARDS
          ================================================= */

          gsap.fromTo(
            ".how-card",
            {
              y: 80,
              opacity: 0,
              rotateX: 10,
            },
            {
              y: 0,
              opacity: 1,
              rotateX: 0,
              duration: 1,
              stagger: 0.15,
              ease: "power3.out",
              scrollTrigger: {
                trigger: howRef.current,
                start: "top 72%",
              },
            }
          )

          /* =================================================
             TILT CARDS
          ================================================= */

          if (desktop) {
            gsap
              .utils
              .toArray<HTMLElement>(".tilt-card")
              .forEach((card) => {
                const move = (
                  event: MouseEvent
                ) => {
                  const rect =
                    card.getBoundingClientRect()

                  const x =
                    event.clientX -
                    rect.left -
                    rect.width / 2

                  const y =
                    event.clientY -
                    rect.top -
                    rect.height / 2

                  gsap.to(card, {
                    rotateY: x / 30,
                    rotateX: -y / 30,
                    duration: 0.5,
                    ease: "power3.out",
                    overwrite: true,
                  })
                }

                const leave = () => {
                  gsap.to(card, {
                    rotateY: 0,
                    rotateX: 0,
                    duration: 0.8,
                    ease: "elastic.out(1, 0.5)",
                    overwrite: true,
                  })
                }

                card.addEventListener(
                  "mousemove",
                  move
                )

                card.addEventListener(
                  "mouseleave",
                  leave
                )

                context.add(() => {
                  card.removeEventListener(
                    "mousemove",
                    move
                  )

                  card.removeEventListener(
                    "mouseleave",
                    leave
                  )
                })
              })
          }

          /* =================================================
             SIGNAL ORBIT
          ================================================= */

          gsap.to(".signal-orbit", {
            rotate: 360,
            duration: 18,
            repeat: -1,
            ease: "none",
          })

          /* =================================================
             SIGNAL BEAM
          ================================================= */

          gsap.to(".signal-beam", {
            xPercent: 140,
            duration: 2.2,
            repeat: -1,
            ease: "power1.inOut",
          })

          /* =================================================
             SIGNAL CORE
          ================================================= */

          gsap.to(".signal-core", {
            scale: 1.08,
            boxShadow:
              "0 0 100px rgba(139,92,246,0.35)",
            duration: 2,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          })

          /* =================================================
             STATS
          ================================================= */

          gsap.fromTo(
            ".stat-item",
            {
              y: 30,
              opacity: 0,
            },
            {
              y: 0,
              opacity: 1,
              duration: 0.7,
              stagger: 0.1,
              scrollTrigger: {
                trigger: statsRef.current,
                start: "top 85%",
              },
            }
          )

          /* =================================================
             CTA
          ================================================= */

          gsap.fromTo(
            ctaRef.current,
            {
              y: 70,
              opacity: 0,
              scale: 0.96,
            },
            {
              y: 0,
              opacity: 1,
              scale: 1,
              duration: 1,
              ease: "power3.out",
              scrollTrigger: {
                trigger: ctaRef.current,
                start: "top 80%",
              },
            }
          )

          /* =================================================
             FLOATING ORB
          ================================================= */

          gsap.to(".floating-orb", {
            y: -35,
            x: 25,
            duration: 4,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          })

          /* =================================================
             FLOATING PARTICLES
          ================================================= */

          gsap
            .utils
            .toArray<HTMLElement>(".particle")
            .forEach((particle, index) => {
              gsap.to(particle, {
                y:
                  -40 -
                  (index % 4) * 15,
                x:
                  (index % 2 ? 1 : -1) *
                  25,
                opacity: 0.7,
                duration:
                  4 + (index % 4),
                repeat: -1,
                yoyo: true,
                ease: "sine.inOut",
                delay: index * 0.15,
              })
            })

          /* =================================================
             AURORA
          ================================================= */

          gsap.to(".aurora-one", {
            x: 180,
            y: 80,
            scale: 1.2,
            duration: 8,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          })

          gsap.to(".aurora-two", {
            x: -150,
            y: -60,
            scale: 1.25,
            duration: 10,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut",
          })
        }
      )

      return () => {
        mm.revert()
      }
    }, root)

    return () => {
      ctx.revert()
    }
  }, [])

  /* =====================================================
     MOUSE GLOW
  ===================================================== */

  useEffect(() => {
    const glow = document.querySelector(
      ".mouse-glow"
    ) as HTMLElement | null

    if (!glow) return

    const move = (event: MouseEvent) => {
      gsap.to(glow, {
        x: event.clientX,
        y: event.clientY,
        duration: 0.7,
        ease: "power3.out",
        overwrite: true,
      })
    }

    window.addEventListener(
      "mousemove",
      move,
      { passive: true }
    )

    return () => {
      window.removeEventListener(
        "mousemove",
        move
      )

      gsap.killTweensOf(glow)
    }
  }, [])

  return (
    <div
      ref={pageRef}
      className="landing-root relative min-h-screen overflow-x-clip bg-background text-foreground"
    >

       {/* =====================================================
        NAVBAR / HEADER
    ===================================================== */}

   
<BrandHeader/>
  
      {/* =====================================================
          SCROLL PROGRESS
      ===================================================== */}

      <div className="fixed left-0 top-0 z-[150] h-[2px] w-full">
        <div
          className="h-full bg-gradient-to-r from-violet-600 via-fuchsia-500 to-violet-400 shadow-[0_0_20px_rgba(139,92,246,0.9)] transition-[width] duration-100"
          style={{
            width: `${scrollProgress}%`,
          }}
        />
      </div>

      {/* =====================================================
          MOUSE GLOW
      ===================================================== */}

      <div
        aria-hidden="true"
        className="mouse-glow pointer-events-none fixed left-0 top-0 z-[1] size-80 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/[0.035] blur-[90px]"
      />

      {/* =====================================================
          BACKGROUND
      ===================================================== */}

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
      >
        {/* Grid */}
        <div className="grid-mask absolute inset-0 opacity-[0.09] [background-image:linear-gradient(to_right,rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:64px_64px]" />

        {/* Noise */}
        <div className="noise absolute inset-0 opacity-60" />

        {/* Aurora */}
        <div className="aurora aurora-one absolute left-[10%] top-[10%] size-[500px] rounded-full bg-violet-700/[0.07]" />

        <div className="aurora aurora-two absolute right-[5%] top-[35%] size-[450px] rounded-full bg-fuchsia-600/[0.045]" />

        {/* Floating orb */}
        <div className="floating-orb absolute right-[5%] top-[25%] size-40 rounded-full bg-fuchsia-500/[0.05] blur-[80px]" />

        {/* Particles */}
        <Particles />
      </div>

      {/* =====================================================
          MAIN
      ===================================================== */}

      <main className="relative z-10">

        {/* ===================================================
            HERO
        =================================================== */}

        <section
          ref={heroRef}
          id="home"
          className="relative mx-auto flex min-h-screen max-w-7xl items-center px-6 py-24 lg:px-8"
        >
          <div className="hero-glow pointer-events-none absolute right-[-100px] top-20 size-[550px] rounded-full bg-violet-600/[0.1] blur-[130px]" />

          <div className="grid w-full items-center gap-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">

            {/* HERO COPY */}

            <div className="relative z-10">

              <div className="hero-badge mb-7 inline-flex items-center gap-2 rounded-full border border-violet-500/20 bg-violet-500/[0.06] px-3.5 py-1.5 text-xs text-violet-300 backdrop-blur-xl">
                <span className="relative flex size-2">
                  <span className="pulse-ring absolute inset-0 rounded-full bg-violet-400" />

                  <span className="relative size-2 rounded-full bg-violet-400 shadow-[0_0_12px_rgba(139,92,246,1)]" />
                </span>

                AI-powered interview practice

                <span className="ml-1 rounded-full bg-violet-500/10 px-2 py-0.5 text-[9px] text-violet-400">
                  LIVE
                </span>
              </div>

              <h1 className="hero-title glow-text max-w-3xl text-balance text-5xl font-semibold leading-[0.95] tracking-[-0.07em] sm:text-6xl lg:text-8xl">
                Practice the

                <span className="block text-zinc-600">
                  interview.
                </span>

                <span className="mt-2 block bg-gradient-to-r from-violet-300 via-violet-500 to-fuchsia-400 bg-clip-text text-transparent">
                  Master the signal.
                </span>
              </h1>

              <p className="hero-copy mt-8 max-w-xl text-base leading-7 text-zinc-400 sm:text-lg">
                A realistic PrepAI that adapts
                to your experience, listens to how you
                answer, and shows exactly where your
                communication can improve.
              </p>

              {/* ACTIONS */}

              <div className="hero-actions mt-9 flex flex-wrap gap-3">
                <MagneticButton
                  onClick={startInterview}
                  className="group flex items-center gap-3 rounded-full bg-violet-600 px-7 py-4 text-sm font-semibold text-white shadow-[0_0_40px_rgba(139,92,246,0.3)] transition hover:bg-violet-500"
                >
                  <Zap className="size-4" />

                  Start an interview

                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                </MagneticButton>

                <a
                  href="#how"
                  className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/60 px-6 py-4 text-sm text-zinc-300 backdrop-blur-xl transition hover:border-violet-500/30 hover:bg-violet-500/[0.04] hover:text-white"
                >
                  <Play className="size-4 fill-current" />

                  See how it works
                </a>
              </div>

              {/* TRUST */}

              <div className="hero-trust mt-9 flex flex-wrap gap-x-7 gap-y-3 text-xs text-zinc-500">
                {[
                  "Adaptive questions",
                  "Voice practice",
                  "Instant feedback",
                ].map((item) => (
                  <span
                    key={item}
                    className="flex items-center gap-2"
                  >
                    <Check className="size-3.5 text-violet-400" />

                    {item}
                  </span>
                ))}
              </div>
            </div>

            {/* HERO INTERFACE */}

            <div className="hero-card perspective-1000 relative hidden lg:block">

              {/* Floating Signal Badge */}

              <div className="absolute -right-8 -top-10 z-30 rounded-2xl border border-violet-500/20 bg-[#0b0b0b]/90 p-4 shadow-2xl backdrop-blur-xl">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-violet-500/10">
                    <Activity className="size-4 text-violet-400" />
                  </div>

                  <div>
                    <p className="text-[10px] text-zinc-500">
                      LIVE SIGNAL
                    </p>

                    <p className="mt-0.5 text-sm font-medium text-white">
                      82% clear
                    </p>
                  </div>
                </div>
              </div>

              {/* Main Card */}

              <div className="card-glow relative overflow-hidden rounded-[2rem] border border-zinc-800 bg-[#090909]/95 p-6 shadow-[0_40px_120px_rgba(0,0,0,0.6)] backdrop-blur-xl">

                <div className="absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-violet-500/10 to-transparent" />

                {/* Header */}

                <div className="relative mb-6 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex size-11 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-400">
                      <Headphones className="size-5" />
                    </div>

                    <div>
                      <p className="text-sm font-medium text-white">
                        Live interview
                      </p>

                      <p className="text-xs text-zinc-500">
                        AI is listening
                      </p>
                    </div>
                  </div>

                  <span className="flex items-center gap-1.5 rounded-full border border-violet-500/20 bg-violet-500/10 px-3 py-1.5 text-[10px] text-violet-300">
                    <span className="size-1.5 animate-pulse rounded-full bg-violet-400" />
                    Listening
                  </span>
                </div>

                {/* Question */}

                <div className="relative rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
                  <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.16em] text-violet-400">
                    <Sparkles className="size-3" />

                    PrepAI

                    <span className="ml-auto flex gap-1">
                      <span className="size-1 animate-bounce rounded-full bg-violet-400" />
                      <span className="size-1 animate-bounce rounded-full bg-violet-400 [animation-delay:150ms]" />
                      <span className="size-1 animate-bounce rounded-full bg-violet-400 [animation-delay:300ms]" />
                    </span>
                  </div>

                  <p className="mt-4 text-lg font-medium leading-7 tracking-[-0.02em] text-white">
                    Tell me about a difficult technical
                    tradeoff you had to make.
                  </p>

                  <div className="mt-5 flex items-center gap-2 text-xs text-zinc-500">
                    <Clock3 className="size-3.5" />
                    Take your time
                  </div>
                </div>

                {/* Waveform */}

                <div className="mt-4 h-28 rounded-2xl border border-zinc-800 bg-zinc-950/70 px-5 py-4">
                  <Waveform count={40} />
                </div>

                {/* Metrics */}

                <div className="mt-4 grid grid-cols-3 gap-2">
                  {[
                    ["Questions", "06"],
                    ["Difficulty", "Adaptive"],
                    ["Feedback", "Live"],
                  ].map(([label, value]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 transition hover:border-violet-500/20 hover:bg-violet-500/[0.04]"
                    >
                      <p className="text-[10px] text-zinc-500">
                        {label}
                      </p>

                      <p className="mt-1 text-sm font-medium text-white">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================
            STATS
        ===================================================== */}

        <section
          ref={statsRef}
          className="border-y border-zinc-900 bg-zinc-950/50 backdrop-blur-xl"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-2 md:grid-cols-4">
            {[
              ["6+", "Adaptive questions"],
              ["3×", "Answer dimensions"],
              ["82%", "Signal clarity"],
              ["1", "Focused session"],
            ].map(([value, label]) => (
              <div
                key={label}
                className="stat-item group border-r border-zinc-900 px-5 py-9 text-center transition hover:bg-violet-500/[0.025] last:border-r-0"
              >
                <p className="text-3xl font-semibold tracking-[-0.05em] text-white transition group-hover:text-violet-300">
                  {value}
                </p>

                <p className="mt-2 text-[10px] uppercase tracking-[0.14em] text-zinc-600">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* =====================================================
            HOW IT WORKS
        ===================================================== */}

        <section
          id="how"
          ref={howRef}
          className="border-b border-zinc-900 px-6 py-28 lg:px-8 lg:py-40"
        >
          <div className="mx-auto max-w-7xl">

            <div className="gsap-reveal max-w-2xl">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-violet-400">
                How it works
              </p>

              <h2 className="mt-4 text-4xl font-semibold tracking-[-0.055em] text-white sm:text-6xl">
                A practice loop built around

                <span className="text-zinc-600">
                  {" "}
                  real interviews.
                </span>
              </h2>

              <p className="mt-5 max-w-xl text-sm leading-7 text-zinc-500">
                No memorized scripts. No generic quizzes.
                Just realistic questions, natural answers,
                and feedback you can actually use.
              </p>
            </div>

            <div className="mt-16 grid gap-5 md:grid-cols-3">
              {[
                {
                  step: "01",
                  icon: Video,
                  title: "Enter the room",
                  desc: "Choose your role, experience level, and interview focus.",
                },
                {
                  step: "02",
                  icon: MessageSquare,
                  title: "Answer naturally",
                  desc: "Speak through technical and behavioral questions like a real interview.",
                },
                {
                  step: "03",
                  icon: TrendingUp,
                  title: "Understand your signal",
                  desc: "See where your clarity, confidence, and structure can improve.",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className="how-card tilt-card card-glow group relative overflow-hidden rounded-[2rem] border border-zinc-800 bg-zinc-950/80 p-7 [transform-style:preserve-3d]"
                >
                  <div className="absolute -right-20 -top-20 size-48 rounded-full bg-violet-600/5 blur-[70px] transition duration-700 group-hover:bg-violet-600/20" />

                  <div className="relative flex items-center justify-between">
                    <div className="flex size-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-400 transition group-hover:scale-110 group-hover:bg-violet-500/20">
                      <item.icon className="size-5" />
                    </div>

                    <span className="font-mono text-xs text-zinc-700">
                      {item.step}
                    </span>
                  </div>

                  <h3 className="relative mt-8 text-lg font-medium text-white">
                    {item.title}
                  </h3>

                  <p className="relative mt-3 text-sm leading-6 text-zinc-500">
                    {item.desc}
                  </p>

                  <div className="relative mt-8 flex items-center gap-2 text-xs text-violet-400">
                    Explore

                    <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                  </div>

                  <div className="absolute bottom-0 left-0 h-px w-0 bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-700 group-hover:w-full" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================
            SIGNAL
        ===================================================== */}

        <section
          id="signal"
          ref={signalRef}
          className="relative overflow-hidden border-b border-zinc-900 bg-zinc-950/40 px-6 py-28 lg:px-8 lg:py-40"
        >
          <div className="pointer-events-none absolute left-[-200px] top-1/2 size-[500px] -translate-y-1/2 rounded-full bg-violet-700/[0.06] blur-[120px]" />

          <div className="mx-auto max-w-7xl">
            <div className="grid gap-16 lg:grid-cols-2 lg:items-center">

              {/* COPY */}

              <div className="gsap-reveal">
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-violet-400">
                  The signal
                </p>

                <h2 className="mt-4 text-4xl font-semibold tracking-[-0.055em] text-white sm:text-6xl">
                  Your answer is more than

                  <span className="text-zinc-600">
                    {" "}
                    what you say.
                  </span>
                </h2>

                <p className="mt-6 max-w-xl text-sm leading-7 text-zinc-500">
                  PrepAI looks beyond the final sentence.
                  It helps you understand whether your thinking
                  is clear, structured, confident, and easy to follow.
                </p>

                <div className="mt-10 space-y-3">
                  {[
                    {
                      number: "01",
                      title: "Your words",
                      desc: "What you actually communicated.",
                    },
                    {
                      number: "02",
                      title: "Your structure",
                      desc: "How clearly your thinking connects.",
                    },
                    {
                      number: "03",
                      title: "Your signal",
                      desc: "What an interviewer is likely to remember.",
                    },
                  ].map((item, index) => (
                    <div
                      key={item.number}
                      className={`gsap-reveal rounded-2xl border px-5 py-4 transition duration-500 hover:-translate-y-1 ${
                        index === 2
                          ? "border-violet-500/30 bg-violet-500/[0.08] shadow-[0_0_40px_rgba(139,92,246,0.08)]"
                          : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center gap-4">
                        <span
                          className={`flex size-9 shrink-0 items-center justify-center rounded-full font-mono text-xs ${
                            index === 2
                              ? "bg-violet-600 text-white"
                              : "bg-zinc-900 text-zinc-500"
                          }`}
                        >
                          {item.number}
                        </span>

                        <div>
                          <p className="text-sm font-medium text-white">
                            {item.title}
                          </p>

                          <p className="mt-1 text-xs text-zinc-600">
                            {item.desc}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* SIGNAL UI */}

              <div className="gsap-reveal relative">
                <div className="relative overflow-hidden rounded-[2rem] border border-zinc-800 bg-black p-7 shadow-[0_30px_100px_rgba(0,0,0,0.5)]">

                  <div className="absolute inset-0 opacity-20 [background-image:linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:32px_32px]" />

                  <div className="relative z-10">

                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase tracking-[0.18em] text-zinc-600">
                        Live signal map
                      </span>

                      <span className="flex items-center gap-2 rounded-full bg-violet-500/10 px-3 py-1 text-[10px] text-violet-400">
                        <span className="size-1.5 animate-pulse rounded-full bg-violet-400" />

                        ANALYZING
                      </span>
                    </div>

                    {/* CORE */}

                    <div className="my-12 flex flex-col items-center">
                      <div className="relative flex size-44 items-center justify-center">

                        <div className="signal-orbit absolute inset-0 rounded-full border border-dashed border-violet-500/20" />

                        <div className="absolute inset-5 rounded-full border border-violet-500/10" />

                        <div className="absolute inset-10 rounded-full bg-violet-500/10 blur-xl" />

                        <div className="signal-core relative flex size-28 items-center justify-center rounded-full border border-violet-500/30 bg-zinc-950 shadow-[0_0_60px_rgba(139,92,246,0.18)]">
                          <div className="text-center">
                            <p className="text-4xl font-semibold tracking-[-0.06em] text-white">
                              82
                            </p>

                            <p className="mt-1 text-[9px] uppercase tracking-[0.15em] text-zinc-600">
                              signal
                            </p>
                          </div>
                        </div>
                      </div>

                      <p className="mt-5 flex items-center gap-2 text-sm text-zinc-400">
                        <span className="size-1.5 animate-pulse rounded-full bg-violet-400" />

                        Strong ownership detected
                      </p>
                    </div>

                    {/* BEAM */}

                    <div className="relative h-px overflow-hidden bg-zinc-800">
                      <div className="signal-beam absolute left-[-30%] top-0 h-full w-1/3 bg-gradient-to-r from-transparent via-violet-400 to-transparent" />
                    </div>

                    {/* WAVEFORM */}

                    <div className="mt-8 h-24">
                      <Waveform count={32} />
                    </div>

                    {/* SCORES */}

                    <div className="mt-8 grid grid-cols-3 gap-3">
                      {[
                        {
                          label: "Clarity",
                          value: 88,
                        },
                        {
                          label: "Confidence",
                          value: 79,
                        },
                        {
                          label: "Structure",
                          value: 80,
                        },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="group rounded-2xl border border-zinc-800 bg-zinc-900/50 px-3 py-4 text-center transition hover:-translate-y-1 hover:border-violet-500/30"
                        >
                          <p className="text-[9px] uppercase tracking-[0.12em] text-zinc-600">
                            {item.label}
                          </p>

                          <p className="mt-2 text-2xl font-semibold text-white">
                            {item.value}
                          </p>

                          <div className="mx-auto mt-2 h-1 w-12 overflow-hidden rounded-full bg-zinc-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500 transition-all duration-1000"
                              style={{
                                width: `${item.value}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================
            WHY PrepAI
        ===================================================== */}

        <section
          id="why"
          ref={whyRef}
          className="border-b border-zinc-900 px-6 py-28 lg:px-8 lg:py-40"
        >
          <div className="mx-auto max-w-7xl">

            <div className="gsap-reveal mx-auto max-w-2xl text-center">
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-violet-400">
                Why PrepAI
              </p>

              <h2 className="mt-4 text-4xl font-semibold tracking-[-0.055em] text-white sm:text-6xl">
                Practice with a system,

                <span className="text-zinc-600">
                  {" "}
                  not a script.
                </span>
              </h2>
            </div>

            <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  icon: Brain,
                  title: "Adaptive",
                  desc: "Questions change with your answers.",
                },
                {
                  icon: Mic,
                  title: "Voice-first",
                  desc: "Practice speaking instead of typing.",
                },
                {
                  icon: BarChart3,
                  title: "Measurable",
                  desc: "Turn vague feedback into clear scores.",
                },
                {
                  icon: ShieldCheck,
                  title: "Private",
                  desc: "Your practice stays focused on you.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="gsap-reveal tilt-card card-glow group rounded-[1.75rem] border border-zinc-800 bg-zinc-950/70 p-6 transition duration-500 hover:-translate-y-2 hover:border-violet-500/30 hover:bg-violet-500/[0.025]"
                >
                  <div className="flex size-11 items-center justify-center rounded-2xl bg-zinc-900 text-violet-400 transition group-hover:scale-110 group-hover:bg-violet-500/10">
                    <item.icon className="size-5" />
                  </div>

                  <h3 className="mt-7 text-sm font-medium text-white">
                    {item.title}
                  </h3>

                  <p className="mt-2 text-xs leading-5 text-zinc-600">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* =====================================================
            CTA
        ===================================================== */}

        <section
          ref={ctaRef}
          className="relative overflow-hidden px-6 py-32 lg:px-8 lg:py-44"
        >
          <div className="pointer-events-none absolute left-1/2 top-1/2 size-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-600/[0.08] blur-[140px]" />

          <div className="relative mx-auto max-w-3xl text-center">

            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-violet-500/20 bg-violet-500/10 text-violet-400 shadow-[0_0_40px_rgba(139,92,246,0.15)]">
              <Sparkles className="size-6" />
            </div>

            <h2 className="mt-7 text-4xl font-semibold tracking-[-0.06em] text-white sm:text-7xl">
              Your next interview

              <span className="block text-zinc-600">
                starts here.
              </span>
            </h2>

            <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-zinc-500">
              Stop wondering whether you are ready.
              Practice once. See your signal. Practice again.
            </p>

            <MagneticButton
              onClick={startInterview}
              className="group mt-9 inline-flex items-center gap-3 rounded-full bg-violet-600 px-8 py-4 text-sm font-semibold text-white shadow-[0_0_45px_rgba(139,92,246,0.35)] transition hover:bg-violet-500"
            >
              <Zap className="size-4" />

              Start practicing

              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </MagneticButton>

            <p className="mt-5 text-[11px] text-zinc-700">
              No account required · Free practice session
            </p>
          </div>
        </section>
      </main>

      {/* =====================================================
          FOOTER
      ===================================================== */}

      <footer className="border-t border-zinc-900 px-6 py-8 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

          <Brand />

          <div className="flex items-center gap-5 text-[11px] text-zinc-600">
            <span>
              Practice with intention.
            </span>

            <span>
              © 2026 PrepAI
            </span>
          </div>
        </div>
      </footer>
    </div>
  )
}

