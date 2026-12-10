
"use client"

import React, { useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"

import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Brain,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Clock3,
  Lightbulb,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  XCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"

import { interviewDB } from "@/lib/storage"
import type { Interview } from "@/models/Interview"

import { QuestionCard } from "@/components/QuestionCard"

// ============================================================
// PAGE
// ============================================================

export default function ResultsPage() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [interview, setInterview] =
    useState<Interview | null>(null)

  // ==========================================================
  // LOAD INTERVIEW
  // ==========================================================

  useEffect(() => {
    const interviewId =
      searchParams.get("interviewId")

    if (!interviewId) {
      router.push("/")
      return
    }

    const interviewData =
      interviewDB.getById(interviewId)

    if (!interviewData) {
      router.push("/")
      return
    }

    setInterview(interviewData)

    const hasPending = interviewData.questions.some(
      (q) => q.evaluationStatus === "pending"
    )
    if (!hasPending) return

    let attempts = 0
    const interval = window.setInterval(() => {
      attempts += 1
      const fresh = interviewDB.getById(interviewId)
      if (fresh) {
        setInterview(fresh)
        const stillPending = fresh.questions.some(
          (q) => q.evaluationStatus === "pending"
        )
        if (!stillPending || attempts >= 25) {
          window.clearInterval(interval)
        }
      } else if (attempts >= 25) {
        window.clearInterval(interval)
      }
    }, 800)

    return () => window.clearInterval(interval)
  }, [router, searchParams])

  // ==========================================================
  // LOADING
  // ==========================================================

  if (!interview) {
    return (
      <main className="min-h-screen bg-background">
        <div className="mx-auto flex min-h-screen max-w-5xl items-center justify-center px-6">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border bg-muted/50">
              <Brain className="h-5 w-5 animate-pulse text-primary" />
            </div>

            <p className="text-sm font-medium">
              Loading your results...
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              Preparing your interview analysis
            </p>
          </div>
        </div>
      </main>
    )
  }

  // ==========================================================
  // SCORE CALCULATIONS
  // ==========================================================

  const totalQuestions =
    interview.questions.length

  const totalScore =
    interview.questions.reduce(
      (sum, question) =>
        sum + (question.score || 0),
      0
    )

  const averageScore =
    totalQuestions > 0
      ? Math.round(
          totalScore / totalQuestions
        )
      : 0

  const excellentCount =
    interview.questions.filter(
      (question) =>
        (question.score || 0) >= 80
    ).length

  const goodCount =
    interview.questions.filter(
      (question) => {
        const score =
          question.score || 0

        return score >= 60 && score < 80
      }
    ).length

  const needsWorkCount =
    interview.questions.filter(
      (question) =>
        (question.score || 0) < 60
    ).length

  // ==========================================================
  // SCORE LABEL
  // ==========================================================

  const scoreLabel =
    averageScore >= 90
      ? "Outstanding"
      : averageScore >= 80
        ? "Excellent"
        : averageScore >= 70
          ? "Strong performance"
          : averageScore >= 60
            ? "Good foundation"
            : "Needs improvement"

  const scoreMessage =
    averageScore >= 80
      ? "You demonstrated strong technical understanding and communicated your answers effectively."
      : averageScore >= 60
        ? "You have a solid foundation. Focus on improving clarity, depth, and consistency."
        : "Use this session as a baseline. Reviewing the feedback below can help you improve quickly."

  // ==========================================================
  // BEST / LOWEST QUESTION
  // ==========================================================

  const bestQuestion =
    [...interview.questions].sort(
      (a, b) =>
        (b.score || 0) -
        (a.score || 0)
    )[0]

  const weakestQuestion =
    [...interview.questions].sort(
      (a, b) =>
        (a.score || 0) -
        (b.score || 0)
    )[0]

  // ==========================================================
  // SCORE CIRCLE
  // ==========================================================

  const scoreRadius = 72

  const circumference =
    2 * Math.PI * scoreRadius

  const scoreOffset =
    circumference -
    (averageScore / 100) *
      circumference

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <main className="min-h-screen bg-background">

      {/* ======================================================
          TOP NAV
      ====================================================== */}

      <header className="sticky top-0 z-50 border-b bg-background/85 backdrop-blur-xl">

        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">

          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              router.push("/")
            }
            className="-ml-2 gap-2"
          >
            <ArrowLeft className="h-4 w-4" />

            <span className="hidden sm:inline">
              Home
            </span>
          </Button>

          <div className="flex items-center gap-2">

            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Brain className="h-4 w-4" />
            </div>

            <span className="text-sm font-semibold">
              PrepAI
            </span>

          </div>

          <Badge
            variant="secondary"
            className="rounded-full"
          >
            Results
          </Badge>

        </div>

      </header>

      {/* ======================================================
          HERO
      ====================================================== */}

      <section className="relative overflow-hidden border-b">

        {/* background glow */}

        <div className="pointer-events-none absolute inset-0">

          <div className="absolute left-1/2 top-0 h-[420px] w-[700px] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />

          <div className="absolute left-0 top-40 h-64 w-64 rounded-full bg-primary/5 blur-3xl" />

          <div className="absolute right-0 top-20 h-64 w-64 rounded-full bg-primary/5 blur-3xl" />

        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">

          {/* TITLE */}

          <div className="mx-auto max-w-2xl text-center">

            <div className="mb-4 inline-flex items-center gap-2 rounded-full border bg-background/80 px-3 py-1.5 text-xs font-medium shadow-sm">

              <Sparkles className="h-3.5 w-3.5 text-primary" />

              Interview analysis complete

            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">

              Your interview
              <span className="text-primary">
                {" "}results
              </span>

            </h1>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">

              Here's how you performed across
              your technical interview, along with
              insights to help you improve.

            </p>

          </div>

          {/* ==================================================
              MAIN SCORE CARD
          ================================================== */}

          <div className="mx-auto mt-10 max-w-5xl">

            <div className="relative overflow-hidden rounded-3xl border bg-background/80 shadow-xl shadow-primary/5 backdrop-blur">

              <div className="grid lg:grid-cols-[360px_1fr]">

                {/* SCORE */}

                <div className="relative flex flex-col items-center justify-center border-b p-8 lg:border-b-0 lg:border-r sm:p-10">

                  <div className="absolute inset-0 bg-primary/[0.025]" />

                  <div className="relative">

                    <svg
                      width="190"
                      height="190"
                      viewBox="0 0 190 190"
                      className="-rotate-90"
                    >

                      <circle
                        cx="95"
                        cy="95"
                        r={scoreRadius}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="12"
                        className="text-muted"
                      />

                      <circle
                        cx="95"
                        cy="95"
                        r={scoreRadius}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="12"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={scoreOffset}
                        className="text-primary transition-all duration-1000"
                      />

                    </svg>

                    <div className="absolute inset-0 flex flex-col items-center justify-center">

                      <span className="text-5xl font-bold tracking-tight">
                        {averageScore}
                      </span>

                      <span className="text-xs font-medium text-muted-foreground">
                        out of 100
                      </span>

                    </div>

                  </div>

                  <div className="relative mt-5 text-center">

                    <div className="flex items-center justify-center gap-2">

                      <Trophy className="h-4 w-4 text-primary" />

                      <p className="font-semibold">
                        {scoreLabel}
                      </p>

                    </div>

                    <p className="mt-2 max-w-xs text-xs leading-5 text-muted-foreground">
                      {scoreMessage}
                    </p>

                  </div>

                </div>

                {/* PERFORMANCE */}
                
                <div className="p-6 sm:p-8">

                  <div className="flex items-center justify-between">

                    <div>

                      <p className="text-sm font-semibold">
                        Performance overview
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Breakdown of your answers
                      </p>

                    </div>

                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <BarChart3 className="h-4 w-4" />
                    </div>

                  </div>

                  {/* STATS */}

                  <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">

                    {/* EXCELLENT */}

                    <div className="rounded-2xl border bg-muted/20 p-4">

                      <div className="flex items-center justify-between">

                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500">
                          <CheckCircle2 className="h-4 w-4" />
                        </div>

                        <span className="text-xl font-bold">
                          {excellentCount}
                        </span>

                      </div>

                      <p className="mt-3 text-xs font-medium">
                        Excellent
                      </p>

                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        80+ score
                      </p>

                    </div>

                    {/* GOOD */}

                    <div className="rounded-2xl border bg-muted/20 p-4">

                      <div className="flex items-center justify-between">

                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <TrendingUp className="h-4 w-4" />
                        </div>

                        <span className="text-xl font-bold">
                          {goodCount}
                        </span>

                      </div>

                      <p className="mt-3 text-xs font-medium">
                        Good
                      </p>

                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        60–79 score
                      </p>

                    </div>

                    {/* NEEDS WORK */}

                    <div className="rounded-2xl border bg-muted/20 p-4">

                      <div className="flex items-center justify-between">

                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/10 text-orange-500">
                          <CircleAlert className="h-4 w-4" />
                        </div>

                        <span className="text-xl font-bold">
                          {needsWorkCount}
                        </span>

                      </div>

                      <p className="mt-3 text-xs font-medium">
                        Needs work
                      </p>

                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Below 60
                      </p>

                    </div>

                  </div>

                  {/* PROGRESS */}

                  <div className="mt-7">

                    <div className="mb-2 flex items-center justify-between">

                      <div className="flex items-center gap-2">

                        <Target className="h-3.5 w-3.5 text-muted-foreground" />

                        <span className="text-xs font-medium">
                          Overall performance
                        </span>

                      </div>

                      <span className="text-xs font-semibold">
                        {averageScore}%
                      </span>

                    </div>

                    <Progress
                      value={averageScore}
                      className="h-2"
                    />

                  </div>

                  {/* QUESTIONS */}

                  <div className="mt-6 flex items-center justify-between rounded-xl border bg-muted/20 px-4 py-3">

                    <div className="flex items-center gap-3">

                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-background">
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                      </div>

                      <div>

                        <p className="text-xs font-medium">
                          Questions completed
                        </p>

                        <p className="text-[11px] text-muted-foreground">
                          Full interview session
                        </p>

                      </div>

                    </div>

                    <span className="text-sm font-bold">
                      {totalQuestions}
                    </span>

                  </div>

                </div>

              </div>

            </div>

          </div>

        </div>

      </section>

      {/* ======================================================
          INSIGHTS
      ====================================================== */}

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">

        <div className="mb-6">

          <div className="flex items-center gap-2">

            <Sparkles className="h-4 w-4 text-primary" />

            <h2 className="text-xl font-bold">
              Performance insights
            </h2>

          </div>

          <p className="mt-1 text-sm text-muted-foreground">
            A quick look at where you performed best
            and where you can improve.
          </p>

        </div>

        <div className="grid gap-5 lg:grid-cols-2">

          {/* STRENGTH */}

          <div className="group rounded-2xl border bg-background p-6 transition-all hover:shadow-lg hover:shadow-primary/5">

            <div className="flex items-start gap-4">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                <Award className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">

                <div className="flex items-center justify-between gap-3">

                  <div>

                    <p className="text-sm font-semibold">
                      Strongest answer
                    </p>

                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Your highest-scoring response
                    </p>

                  </div>

                  {bestQuestion && (
                    <Badge
                      variant="secondary"
                      className="shrink-0"
                    >
                      {bestQuestion.score || 0}%
                    </Badge>
                  )}

                </div>

                {bestQuestion && (
                  <div className="mt-5 rounded-xl border bg-muted/20 p-4">

                    <p className="line-clamp-2 text-sm font-medium leading-6">
                      {bestQuestion.question}
                    </p>

                  </div>
                )}

              </div>

            </div>

          </div>

          {/* IMPROVEMENT */}

          <div className="group rounded-2xl border bg-background p-6 transition-all hover:shadow-lg hover:shadow-primary/5">

            <div className="flex items-start gap-4">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500/10 text-orange-500">
                <Lightbulb className="h-5 w-5" />
              </div>

              <div className="min-w-0 flex-1">

                <div className="flex items-center justify-between gap-3">

                  <div>

                    <p className="text-sm font-semibold">
                      Focus area
                    </p>

                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Answer that needs the most attention
                    </p>

                  </div>

                  {weakestQuestion && (
                    <Badge
                      variant="outline"
                      className="shrink-0"
                    >
                      {weakestQuestion.score || 0}%
                    </Badge>
                  )}

                </div>

                {weakestQuestion && (
                  <div className="mt-5 rounded-xl border bg-muted/20 p-4">

                    <p className="line-clamp-2 text-sm font-medium leading-6">
                      {weakestQuestion.question}
                    </p>

                  </div>
                )}

              </div>

            </div>

          </div>

        </div>

      </section>

      {/* ======================================================
          QUESTION BREAKDOWN
      ====================================================== */}

      <section className="border-t bg-muted/[0.18]">

        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">

          <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

            <div>

              <div className="flex items-center gap-2">

                <BarChart3 className="h-5 w-5 text-primary" />

                <h2 className="text-xl font-bold">
                  Question breakdown
                </h2>

              </div>

              <p className="mt-1 text-sm text-muted-foreground">
                Review every question and your AI-generated feedback.
              </p>

            </div>

            <Badge
              variant="outline"
              className="w-fit rounded-full"
            >
              {totalQuestions} questions
            </Badge>

          </div>

          <div className="space-y-5">

            {interview.questions.map(
              (question, index) => (
                <div
                  key={question.id}
                  className="rounded-2xl border bg-background p-1 shadow-sm transition-all hover:shadow-md"
                >

                  <QuestionCard
                    question={question}
                    index={index}
                  />

                </div>
              )
            )}

          </div>

        </div>

      </section>

      {/* ======================================================
          FINAL CTA
      ====================================================== */}

      <section className="border-t">

        <div className="mx-auto max-w-5xl px-4 py-14 text-center sm:px-6">

          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <TrendingUp className="h-5 w-5" />
          </div>

          <h2 className="mt-5 text-2xl font-bold">
            Keep improving your interview skills
          </h2>

          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">
            Practice again to improve your score,
            strengthen weak areas, and become more
            confident in technical interviews.
          </p>

          <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">

            <Button
              variant="outline"
              className="h-11 rounded-xl px-6"
              onClick={() =>
                router.push("/")
              }
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Home
            </Button>

            <Button
              className="h-11 rounded-xl px-6"
              onClick={() =>
                router.push("/practice")
              }
            >
              <RotateCcw className="mr-2 h-4 w-4" />
              Practice again
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>

          </div>

        </div>

      </section>

      {/* ======================================================
          FOOTER
      ====================================================== */}

      <footer className="border-t">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-6 text-[11px] text-muted-foreground sm:px-6 lg:px-8">

          <div className="flex items-center gap-2">

            <Brain className="h-3.5 w-3.5" />

            <span>
              PrepAI Practice
            </span>

          </div>

          <span>
            Keep learning. Keep improving.
          </span>

        </div>

      </footer>

    </main>
  )
}

