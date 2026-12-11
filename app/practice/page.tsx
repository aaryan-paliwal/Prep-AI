"use client"

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import { useRouter } from "next/navigation"
import Link from "next/link"
import { BrandHeader } from "@/components/brand-header"

import {
  authDB,
  candidateDB,
  interviewDB,
  generateId,
} from "@/lib/storage"

import type {
  Interview,
  ChatMessage,
} from "@/models/Interview"

import type { Candidate } from "@/models/Candidate"

import PracticeSession from "@/components/practice/PracticeSession"

import { Button } from "@/components/ui/button"

import {
  Activity,
  ArrowRight,
  BarChart3,
  Brain,
  Check,
  Clock3,
  FileQuestion,
  MessageSquare,
  Mic,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  Trophy,
  Volume2,
  Wand2,
  X,
  Zap,
} from "lucide-react"

// ============================================================
// TYPES
// ============================================================

interface CustomQuestion {
  id: string
  text: string
  difficulty: "easy" | "medium" | "hard"
  timeLimit: number
}

interface EvaluationResponse {
  score?: number | string
  correction?: string
  feedback?: string
  summary?: string
}

interface EvaluationResult {
  score: number
  correction: string
  feedback: string
}

// ============================================================
// DIFFICULTY CONFIG
// ============================================================

const difficultyConfig = {
  easy: {
    label: "Easy",
    description: "Fundamental concepts",
    className:
      "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    dot: "bg-emerald-500",
  },

  medium: {
    label: "Medium",
    description: "Practical problem solving",
    className:
      "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    dot: "bg-amber-500",
  },

  hard: {
    label: "Hard",
    description: "Advanced reasoning",
    className:
      "border-red-500/20 bg-red-500/10 text-red-600 dark:text-red-400",
    dot: "bg-red-500",
  },
} as const

// ============================================================
// MAIN PAGE
// ============================================================

export default function PracticePage() {
  const router = useRouter()

  // ==========================================================
  // STATE
  // ==========================================================

  const [, setCandidate] = useState<Candidate | null>(null)

  const [interview, setInterview] =
    useState<Interview | null>(null)

  const [currentQuestion, setCurrentQuestion] =
    useState("")

  const [answer, setAnswer] =
    useState("")

  const [isSpeaking, setIsSpeaking] =
    useState(false)

  const [isRecording, setIsRecording] =
    useState(false)

  const [isPaused, setIsPaused] =
    useState(false)

  const [loading, setLoading] =
    useState(false)

  const [error, setError] =
    useState("")

  const [started, setStarted] =
    useState(false)

  const [customQuestions, setCustomQuestions] =
    useState<CustomQuestion[]>([])

  const [summary, setSummary] =
    useState("")

  const [newQuestion, setNewQuestion] =
    useState("")

  const [newDifficulty, setNewDifficulty] =
    useState<"easy" | "medium" | "hard">("medium")

  const [newTimeLimit, setNewTimeLimit] =
    useState(120)

  // ==========================================================
  // REFS
  // ==========================================================

  const mountedRef = useRef(false)

  const speechTimeoutRef =
    useRef<ReturnType<typeof setTimeout> | null>(null)

  const speechRequestIdRef =
    useRef(0)

  const processingRef =
    useRef(false)

  const isSpeakingRef =
    useRef(false)

  const isPausedRef =
    useRef(false)

  // ==========================================================
  // SYNC REFS
  // ==========================================================

  useEffect(() => {
    isSpeakingRef.current = isSpeaking
  }, [isSpeaking])

  useEffect(() => {
    isPausedRef.current = isPaused
  }, [isPaused])

  // ==========================================================
  // AUTH + CLEANUP
  // ==========================================================

  useEffect(() => {
    mountedRef.current = true

    const user = authDB.getCurrentUser()

    if (!user) {
      router.push("/login")
      return
    }

    const candidateData =
      candidateDB.getById(user.id)

    if (candidateData) {
      setCandidate(candidateData)
    }

    return () => {
      mountedRef.current = false

      speechRequestIdRef.current += 1

      if (speechTimeoutRef.current) {
        clearTimeout(
          speechTimeoutRef.current
        )

        speechTimeoutRef.current = null
      }

      if (
        typeof window !== "undefined" &&
        "speechSynthesis" in window
      ) {
        window.speechSynthesis.cancel()
      }

      isSpeakingRef.current = false
      isPausedRef.current = false
      processingRef.current = false
    }
  }, [router])

  // ==========================================================
  // STOP SPEECH
  // ==========================================================

  const stopSpeech = useCallback(() => {
    speechRequestIdRef.current += 1

    if (speechTimeoutRef.current) {
      clearTimeout(
        speechTimeoutRef.current
      )

      speechTimeoutRef.current = null
    }

    if (
      typeof window !== "undefined" &&
      "speechSynthesis" in window
    ) {
      window.speechSynthesis.cancel()
    }

    isSpeakingRef.current = false

    if (mountedRef.current) {
      setIsSpeaking(false)
    }
  }, [])

  // ==========================================================
  // SPEAK QUESTION
  // ==========================================================

  const speakQuestion = useCallback(
    (
      text: string,
      delay = 0
    ) => {
      const cleanText = text.trim()

      if (!cleanText) {
        return
      }

      if (
        typeof window === "undefined" ||
        !("speechSynthesis" in window)
      ) {
        console.warn(
          "Speech synthesis is not supported."
        )

        return
      }

      const requestId =
        ++speechRequestIdRef.current

      window.speechSynthesis.cancel()

      if (speechTimeoutRef.current) {
        clearTimeout(
          speechTimeoutRef.current
        )

        speechTimeoutRef.current = null
      }

      const startSpeech = () => {
        if (!mountedRef.current) {
          return
        }

        if (
          requestId !==
          speechRequestIdRef.current
        ) {
          return
        }

        if (isPausedRef.current) {
          return
        }

        const utterance =
          new SpeechSynthesisUtterance(
            cleanText
          )

        const voices = window.speechSynthesis.getVoices()
        const naturalVoice =
          voices.find(
            (v) =>
              v.lang.startsWith("en") &&
              /natural|neural/i.test(v.name)
          ) ||
          voices.find(
            (v) =>
              v.lang.startsWith("en-US") &&
              /google/i.test(v.name)
          ) ||
          voices.find(
            (v) =>
              v.lang.startsWith("en") &&
              /google|samantha|aria|jenny|guy|davis/i.test(v.name)
          ) ||
          voices.find((v) => v.lang.startsWith("en-US")) ||
          voices.find((v) => v.lang.startsWith("en"))

        if (naturalVoice) {
          utterance.voice = naturalVoice
        }

        utterance.lang = naturalVoice?.lang || "en-US"
        utterance.rate = 0.98
        utterance.pitch = 1
        utterance.volume = 1

        utterance.onstart = () => {
          if (
            requestId !==
            speechRequestIdRef.current
          ) {
            return
          }

          isSpeakingRef.current = true

          if (mountedRef.current) {
            setIsSpeaking(true)
          }
        }

        utterance.onend = () => {
          if (
            requestId !==
            speechRequestIdRef.current
          ) {
            return
          }

          isSpeakingRef.current = false

          if (mountedRef.current) {
            setIsSpeaking(false)
          }
        }

        utterance.onerror = event => {
          console.warn(
            "Speech synthesis error:",
            event.error
          )

          if (
            requestId !==
            speechRequestIdRef.current
          ) {
            return
          }

          isSpeakingRef.current = false

          if (mountedRef.current) {
            setIsSpeaking(false)
          }
        }

        try {
          window.speechSynthesis.speak(
            utterance
          )
        } catch (speechError) {
          console.error(
            "Unable to start speech:",
            speechError
          )

          isSpeakingRef.current = false

          if (mountedRef.current) {
            setIsSpeaking(false)
          }
        }
      }

      if (delay > 0) {
        speechTimeoutRef.current =
          setTimeout(() => {
            speechTimeoutRef.current = null
            startSpeech()
          }, delay)
      } else {
        startSpeech()
      }
    },
    []
  )

  // ==========================================================
  // API
  // ==========================================================

  const callInterviewAPI =
    useCallback(
      async (
        body: Record<string, unknown>
      ): Promise<unknown> => {
        const response =
          await fetch(
            "/api/interview",
            {
              method: "POST",

              headers: {
                "Content-Type":
                  "application/json",
              },

              body: JSON.stringify(body),
            }
          )

        let data: unknown = null

        try {
          data =
            await response.json()
        } catch {
          throw new Error(
            "Invalid response received from interview API."
          )
        }

        if (!response.ok) {
          let errorMessage =
            "Interview API request failed."

          if (
            typeof data === "object" &&
            data !== null &&
            "error" in data
          ) {
            const possibleError =
              (
                data as {
                  error?: unknown
                }
              ).error

            if (
              typeof possibleError ===
              "string"
            ) {
              errorMessage =
                possibleError
            }
          }

          throw new Error(
            errorMessage
          )
        }

        return data
      },
      []
    )

  // ==========================================================
  // EVALUATE ANSWER
  // ==========================================================

  const evaluateAnswer =
    useCallback(
      async (
        question: string,
        answerText: string
      ): Promise<EvaluationResult> => {
        try {
          const rawData =
            await callInterviewAPI({
              action:
                "evaluateAnswer",

              role:
                "Practice Interview",

              question,

              answer:
                answerText,
            })

          const data =
            rawData as EvaluationResponse

          const parsedScore =
            Number(data.score)

          const score =
            Number.isFinite(
              parsedScore
            )
              ? Math.max(
                  0,
                  Math.min(
                    10,
                    parsedScore
                  )
                )
              : 0

          return {
            score,

            correction:
              data.correction?.trim() ||
              answerText,

            feedback:
              data.feedback?.trim() ||
              data.summary?.trim() ||
              "Answer evaluated successfully.",
          }
        } catch (evaluationError) {
          console.error(
            "AI evaluation failed:",
            evaluationError
          )

          return {
            score: 0,

            correction:
              "AI evaluation was unavailable for this answer.",

            feedback:
              "AI evaluation failed temporarily. Your interview will continue.",
          }
        }
      },
      [callInterviewAPI]
    )

  // ==========================================================
  // ADD QUESTION
  // ==========================================================

  const handleAddQuestion =
    useCallback(() => {
      const text =
        newQuestion.trim()

      if (!text) {
        setError(
          "Write a question before adding it."
        )

        return
      }

      if (text.length < 5) {
        setError(
          "Question should contain at least 5 characters."
        )

        return
      }

      const question: CustomQuestion = {
        id: generateId(),

        text,

        difficulty:
          newDifficulty,

        timeLimit:
          newTimeLimit,
      }

      setCustomQuestions(
        previous => [
          ...previous,
          question,
        ]
      )

      setNewQuestion("")
      setError("")
    }, [
      newQuestion,
      newDifficulty,
      newTimeLimit,
    ])

  // ==========================================================
  // REMOVE QUESTION
  // ==========================================================

  const handleRemoveQuestion =
    useCallback(
      (id: string) => {
        setCustomQuestions(
          previous =>
            previous.filter(
              question =>
                question.id !== id
            )
        )
      },
      []
    )

  // ==========================================================
  // START INTERVIEW
  // ==========================================================

  const handleStart =
    useCallback(async () => {
      if (
        customQuestions.length === 0
      ) {
        setError(
          "Add at least one interview question first."
        )

        return
      }

      const user =
        authDB.getCurrentUser()

      if (!user) {
        router.push("/login")
        return
      }

      stopSpeech()

      processingRef.current = false
      isPausedRef.current = false
      isSpeakingRef.current = false

      setError("")
      setSummary("")
      setAnswer("")
      setIsPaused(false)
      setIsRecording(false)
      setIsSpeaking(false)
      setLoading(false)

      const questions =
        customQuestions.map(
          question => ({
            id: question.id,

            text: question.text,

            difficulty:
              question.difficulty,

            timeLimit:
              question.timeLimit,

            prompt:
              question.text,

            seconds:
              question.timeLimit,
          })
        )

      try {
        const newInterview =
          interviewDB.create({
            candidateId:
              user.id,

            questions,

            currentQuestionIndex:
              0,

            totalScore:
              0,

            status:
              "in-progress",

            chatHistory: [],
          })

        if (
          !mountedRef.current
        ) {
          return
        }

        setInterview(
          newInterview
        )

        setStarted(true)

        const firstQuestion =
          newInterview.questions[0]?.text ||
          ""

        setCurrentQuestion(
          firstQuestion
        )

        setAnswer("")

        speakQuestion(
          firstQuestion,
          700
        )
      } catch (startError) {
        console.error(
          "Failed to start interview:",
          startError
        )

        setError(
          startError instanceof Error
            ? startError.message
            : "Failed to start interview."
        )
      }
    }, [
      customQuestions,
      router,
      speakQuestion,
      stopSpeech,
    ])

  // ==========================================================
  // PAUSE
  // ==========================================================

  const handlePause =
    useCallback(() => {
      if (!interview || loading) {
        return
      }

      stopSpeech()

      isPausedRef.current = true

      setIsPaused(true)
      setIsRecording(false)
    }, [
      interview,
      loading,
      stopSpeech,
    ])

  // ==========================================================
  // RESUME
  // ==========================================================

  const handleResume =
    useCallback(() => {
      if (!interview || loading) {
        return
      }

      isPausedRef.current = false

      setIsPaused(false)

      if (currentQuestion.trim()) {
        speakQuestion(
          currentQuestion,
          300
        )
      }
    }, [
      interview,
      loading,
      currentQuestion,
      speakQuestion,
    ])

  // ==========================================================
  // NEXT QUESTION
  // ==========================================================

  const handleNextQuestion =
    useCallback(async () => {
      if (
        !interview ||
        !answer.trim() ||
        isPaused ||
        processingRef.current
      ) {
        return
      }

      if (isSpeakingRef.current) {
        return
      }

      processingRef.current = true

      setLoading(true)
      setError("")
      setIsRecording(false)

      stopSpeech()

      try {
        const currentIndex =
          interview.currentQuestionIndex

        const currentQuestionData =
          interview.questions[
            currentIndex
          ]

        if (!currentQuestionData) {
          throw new Error(
            "Current question was not found."
          )
        }

        const currentAnswer =
          answer.trim()

        const evaluation =
          await evaluateAnswer(
            currentQuestionData.text,
            currentAnswer
          )

        if (
          !mountedRef.current
        ) {
          return
        }

        const updatedQuestions =
          [
            ...interview.questions,
          ]

        updatedQuestions[
          currentIndex
        ] = {
          ...updatedQuestions[
            currentIndex
          ],

          answer:
            currentAnswer,

          score:
            evaluation.score,

          correction:
            evaluation.correction,

          feedback:
            evaluation.feedback,

          summary:
            evaluation.feedback,

          answeredAt:
            new Date().toISOString(),
        }

        const questionId =
          currentQuestionData.id

        const now =
          new Date().toISOString()

        const chatMessage:
          ChatMessage = {
          id: generateId(),

          role: "user",

          content:
            currentAnswer,

          timestamp: now,

          metadata: {
            questionId,

            type: "answer",
          },
        }

        const aiSummaryMessage:
          ChatMessage = {
          id: generateId(),

          role: "assistant",

          content:
            evaluation.feedback,

          timestamp: now,

          metadata: {
            questionId,

            type: "summary",
          },
        }

        const correctionMessage:
          ChatMessage = {
          id: generateId(),

          role: "assistant",

          content:
            evaluation.correction,

          timestamp: now,

          metadata: {
            questionId,

            type: "correction",
          },
        }

        const nextIndex =
          currentIndex + 1

        const isCompleted =
          nextIndex >=
          updatedQuestions.length

        const newTotalScore =
          interview.totalScore +
          evaluation.score

        const updatedInterview:
          Interview = {
          ...interview,

          questions:
            updatedQuestions,

          currentQuestionIndex:
            nextIndex,

          totalScore:
            newTotalScore,

          status:
            isCompleted
              ? "completed"
              : "in-progress",

          chatHistory: [
            ...interview.chatHistory,

            chatMessage,

            aiSummaryMessage,

            correctionMessage,
          ],

          completedAt:
            isCompleted
              ? new Date().toISOString()
              : undefined,
        }

        interviewDB.update(
          interview.id,
          updatedInterview
        )

        setInterview(
          updatedInterview
        )

        // ====================================================
        // UPDATE CANDIDATE
        // ====================================================

        try {
          candidateDB.update(
            interview.candidateId,
            {
              score:
                newTotalScore,

              status:
                isCompleted
                  ? "completed"
                  : "in-progress",
            }
          )
        } catch (candidateError) {
          console.warn(
            "Candidate update failed:",
            candidateError
          )
        }

        // ====================================================
        // COMPLETED
        // ====================================================

        if (isCompleted) {
          stopSpeech()

          isSpeakingRef.current =
            false

          isPausedRef.current =
            false

          setIsSpeaking(false)
          setIsRecording(false)
          setIsPaused(false)
          setAnswer("")
          setCurrentQuestion("")
          setSummary(
            evaluation.feedback
          )

          return
        }

        // ====================================================
        // NEXT QUESTION
        // ====================================================

        const nextQuestion =
          updatedQuestions[
            nextIndex
          ]

        if (!nextQuestion) {
          throw new Error(
            "Next question was not found."
          )
        }

        setAnswer("")
        setSummary("")
        setError("")

        setCurrentQuestion(
          nextQuestion.text
        )

        isPausedRef.current =
          false

        setIsPaused(false)

        speakQuestion(
          nextQuestion.text,
          700
        )
      } catch (nextError) {
        console.error(
          "Failed to process answer:",
          nextError
        )

        if (
          mountedRef.current
        ) {
          setError(
            nextError instanceof Error
              ? nextError.message
              : "Something went wrong while processing your answer."
          )
        }
      } finally {
        processingRef.current =
          false

        if (
          mountedRef.current
        ) {
          setLoading(false)
        }
      }
    }, [
      interview,
      answer,
      isPaused,
      stopSpeech,
      evaluateAnswer,
      speakQuestion,
    ])

  // ==========================================================
  // RESET
  // ==========================================================

  const handleNewSession =
    useCallback(() => {
      stopSpeech()

      processingRef.current =
        false

      isPausedRef.current =
        false

      isSpeakingRef.current =
        false

      setStarted(false)
      setInterview(null)
      setCurrentQuestion("")
      setAnswer("")
      setSummary("")
      setError("")
      setIsPaused(false)
      setIsSpeaking(false)
      setIsRecording(false)
      setLoading(false)

      setCustomQuestions([])
      setNewQuestion("")
      setNewDifficulty("medium")
      setNewTimeLimit(120)
    }, [stopSpeech])

  // ==========================================================
  // QUESTION STATS
  // ==========================================================

  const questionStats =
    useMemo(() => {
      const easy =
        customQuestions.filter(
          q =>
            q.difficulty ===
            "easy"
        ).length

      const medium =
        customQuestions.filter(
          q =>
            q.difficulty ===
            "medium"
        ).length

      const hard =
        customQuestions.filter(
          q =>
            q.difficulty ===
            "hard"
        ).length

      const totalSeconds =
        customQuestions.reduce(
          (total, question) =>
            total +
            question.timeLimit,
          0
        )

      return {
        easy,
        medium,
        hard,
        total:
          customQuestions.length,
        totalSeconds,
      }
    }, [customQuestions])

  // ==========================================================
  // SETUP SCREEN
  // ==========================================================

  if (!started) {
    return (
      <main className="min-h-screen bg-transparent pt-16">
        <BrandHeader />

        {/* HERO */}

        <section className="relative overflow-hidden border-b">

          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,hsl(var(--primary)/0.12),transparent_45%)]" />

          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">

            <div className="max-w-3xl">

              <div className="mb-5 inline-flex items-center gap-2 rounded-full border bg-background/80 px-3 py-1.5 text-xs font-medium shadow-sm">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                AI-powered interview simulator
              </div>

              <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
                Practice interviews
                <span className="block text-sky-500">
                  like the real thing.
                </span>
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
                Build a custom interview,
                answer naturally using your
                microphone, and receive
                AI-powered feedback after
                every response.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">

                <div className="flex items-center gap-2 rounded-xl border bg-background px-3 py-2 text-xs">
                  <Mic className="h-4 w-4 text-primary" />
                  Voice answers
                </div>

                <div className="flex items-center gap-2 rounded-xl border bg-background px-3 py-2 text-xs">
                  <Brain className="h-4 w-4 text-primary" />
                  AI evaluation
                </div>

                <div className="flex items-center gap-2 rounded-xl border bg-background px-3 py-2 text-xs">
                  <BarChart3 className="h-4 w-4 text-primary" />
                  Performance score
                </div>

              </div>

            </div>

          </div>
        </section>

        {/* BUILDER */}

        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16">

          <div className="grid gap-8 lg:grid-cols-[1fr_340px]">

            {/* LEFT */}

            <div>

              <div className="mb-6">

                <div className="flex items-center gap-3">

                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <FileQuestion className="h-5 w-5" />
                  </div>

                  <div>
                    <h2 className="text-xl font-semibold">
                      Build your <span className="text-sky-500">interview</span>
                    </h2>

                    <p className="text-sm text-muted-foreground">
                      Add the questions you want to practice.
                    </p>
                  </div>

                </div>

              </div>

              {/* QUESTION CREATOR */}

              <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">

                <div className="mb-5 flex items-center justify-between">

                  <div>
                    <p className="font-medium">
                      Add a question
                    </p>

                    <p className="text-xs text-muted-foreground">
                      Create your own realistic interview.
                    </p>
                  </div>

                  <Wand2 className="h-5 w-5 text-primary" />

                </div>

                <div>

                  <label className="mb-2 block text-xs font-medium">
                    Interview question
                  </label>

                  <textarea
                    value={newQuestion}
                    onChange={event =>
                      setNewQuestion(
                        event.target.value
                      )
                    }
                    placeholder="e.g. Explain how a HashMap works internally in Java."
                    rows={4}
                    className="w-full resize-none rounded-xl border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/10"
                  />

                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">

                  {/* DIFFICULTY */}

                  <div>

                    <label className="mb-2 block text-xs font-medium">
                      Difficulty
                    </label>

                    <div className="grid grid-cols-3 gap-2">

                      {(
                        [
                          "easy",
                          "medium",
                          "hard",
                        ] as const
                      ).map(level => {

                        const active =
                          newDifficulty ===
                          level

                        const config =
                          difficultyConfig[
                            level
                          ]

                        return (
                          <button
                            key={level}
                            type="button"
                            onClick={() =>
                              setNewDifficulty(
                                level
                              )
                            }
                            className={`rounded-xl border px-2 py-2.5 text-xs font-medium transition ${
                              active
                                ? config.className
                                : "border-border bg-background hover:bg-muted"
                            }`}
                          >
                            {config.label}
                          </button>
                        )
                      })}

                    </div>

                  </div>

                  {/* TIME */}

                  <div>

                    <label className="mb-2 block text-xs font-medium">
                      Answer time
                    </label>

                    <div className="flex h-11 items-center justify-between rounded-xl border bg-background px-3">

                      <button
                        type="button"
                        onClick={() =>
                          setNewTimeLimit(
                            previous =>
                              Math.max(
                                30,
                                previous -
                                  30
                              )
                          )
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-muted"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>

                      <div className="flex items-center gap-2 text-sm font-medium">
                        <Timer className="h-4 w-4 text-muted-foreground" />

                        {Math.floor(
                          newTimeLimit /
                            60
                        )}{" "}
                        min
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          setNewTimeLimit(
                            previous =>
                              Math.min(
                                600,
                                previous +
                                  30
                              )
                          )
                        }
                        className="flex h-7 w-7 items-center justify-center rounded-lg hover:bg-muted"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>

                    </div>

                  </div>

                </div>

                <Button
                  type="button"
                  onClick={
                    handleAddQuestion
                  }
                  className="mt-5 w-full rounded-xl"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add question
                </Button>

              </div>

              {/* QUESTIONS */}

              <div className="mt-8">

                <div className="mb-4 flex items-center justify-between">

                  <div>
                    <h3 className="font-semibold">
                      Your <span className="text-sky-500">questions</span>
                    </h3>

                    <p className="text-xs text-muted-foreground">
                      {questionStats.total}{" "}
                      question
                      {questionStats.total !==
                      1
                        ? "s"
                        : ""}{" "}
                      configured
                    </p>
                  </div>

                  {customQuestions.length >
                    0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setCustomQuestions(
                          []
                        )
                      }
                      className="text-xs text-muted-foreground hover:text-destructive"
                    >
                      Clear all
                    </button>
                  )}

                </div>

                {customQuestions.length ===
                0 ? (
                  <div className="rounded-2xl border border-dashed bg-muted/20 px-6 py-14 text-center">

                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
                      <MessageSquare className="h-5 w-5 text-muted-foreground" />
                    </div>

                    <h3 className="mt-4 text-sm font-semibold">
                      No questions yet
                    </h3>

                    <p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-muted-foreground">
                      Add questions above to
                      build your personalized
                      interview session.
                    </p>

                  </div>
                ) : (
                  <div className="space-y-3">

                    {customQuestions.map(
                      (
                        question,
                        index
                      ) => {

                        const config =
                          difficultyConfig[
                            question.difficulty
                          ]

                        return (
                          <div
                            key={
                              question.id
                            }
                            className="group rounded-2xl border bg-card p-4 shadow-sm transition hover:border-primary/20 hover:shadow-md"
                          >

                            <div className="flex gap-4">

                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-muted text-xs font-semibold">
                                {String(
                                  index +
                                    1
                                ).padStart(
                                  2,
                                  "0"
                                )}
                              </div>

                              <div className="min-w-0 flex-1">

                                <p className="text-sm font-medium leading-6">
                                  {
                                    question.text
                                  }
                                </p>

                                <div className="mt-3 flex flex-wrap items-center gap-2">

                                  <span
                                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium ${config.className}`}
                                  >
                                    <span
                                      className={`h-1.5 w-1.5 rounded-full ${config.dot}`}
                                    />

                                    {
                                      config.label
                                    }
                                  </span>

                                  <span className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-2.5 py-1 text-[10px] text-muted-foreground">
                                    <Clock3 className="h-3 w-3" />

                                    {Math.floor(
                                      question.timeLimit /
                                        60
                                    )}{" "}
                                    min
                                  </span>

                                </div>

                              </div>

                              <button
                                type="button"
                                onClick={() =>
                                  handleRemoveQuestion(
                                    question.id
                                  )
                                }
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground opacity-0 transition hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 focus:opacity-100"
                                aria-label="Remove question"
                              >
                                <X className="h-4 w-4" />
                              </button>

                            </div>

                          </div>
                        )
                      }
                    )}

                  </div>
                )}

              </div>

            </div>

            {/* RIGHT SIDEBAR */}

            <aside className="lg:sticky lg:top-24 lg:h-fit">

              <div className="rounded-2xl border bg-card shadow-sm">

                <div className="border-b p-5">

                  <div className="flex items-center gap-3">

                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Target className="h-5 w-5" />
                    </div>

                    <div>
                      <p className="font-semibold">
                        Session overview
                      </p>

                      <p className="text-xs text-muted-foreground">
                        Before you begin
                      </p>
                    </div>

                  </div>

                </div>

                <div className="space-y-4 p-5">

                  <div className="flex items-center justify-between rounded-xl bg-muted/40 p-3">

                    <div className="flex items-center gap-3">
                      <FileQuestion className="h-4 w-4 text-muted-foreground" />

                      <span className="text-xs">
                        Questions
                      </span>
                    </div>

                    <span className="text-sm font-semibold">
                      {questionStats.total}
                    </span>

                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-muted/40 p-3">

                    <div className="flex items-center gap-3">
                      <Clock3 className="h-4 w-4 text-muted-foreground" />

                      <span className="text-xs">
                        Est. duration
                      </span>
                    </div>

                    <span className="text-sm font-semibold">
                      {Math.max(
                        1,
                        Math.ceil(
                          questionStats.totalSeconds /
                            60
                        )
                      )}{" "}
                      min
                    </span>

                  </div>

                  <div className="grid grid-cols-3 gap-2">

                    <div className="rounded-xl border p-3 text-center">
                      <div className="mx-auto mb-1 h-2 w-2 rounded-full bg-emerald-500" />

                      <p className="text-lg font-semibold">
                        {questionStats.easy}
                      </p>

                      <p className="text-[10px] text-muted-foreground">
                        Easy
                      </p>
                    </div>

                    <div className="rounded-xl border p-3 text-center">
                      <div className="mx-auto mb-1 h-2 w-2 rounded-full bg-amber-500" />

                      <p className="text-lg font-semibold">
                        {questionStats.medium}
                      </p>

                      <p className="text-[10px] text-muted-foreground">
                        Medium
                      </p>
                    </div>

                    <div className="rounded-xl border p-3 text-center">
                      <div className="mx-auto mb-1 h-2 w-2 rounded-full bg-red-500" />

                      <p className="text-lg font-semibold">
                        {questionStats.hard}
                      </p>

                      <p className="text-[10px] text-muted-foreground">
                        Hard
                      </p>
                    </div>

                  </div>

                  <Button
                    type="button"
                    disabled={
                      customQuestions.length ===
                      0
                    }
                    onClick={
                      handleStart
                    }
                    className="h-12 w-full rounded-xl text-sm shadow-sm"
                  >
                    Start interview

                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>

                  <p className="text-center text-[10px] leading-4 text-muted-foreground">
                    Your microphone will be used
                    for voice responses.
                  </p>

                </div>

              </div>

              {/* FEATURES */}

              <div className="mt-4 rounded-2xl border bg-muted/20 p-5">

                <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  What to expect
                </p>

                <div className="space-y-4">

                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background">
                      <Volume2 className="h-3.5 w-3.5" />
                    </div>

                    <div>
                      <p className="text-xs font-medium">
                        AI asks the question
                      </p>

                      <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">
                        Listen naturally before answering.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background">
                      <Mic className="h-3.5 w-3.5" />
                    </div>

                    <div>
                      <p className="text-xs font-medium">
                        Answer by voice
                      </p>

                      <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">
                        Your speech is converted to text.
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-background">
                      <Sparkles className="h-3.5 w-3.5" />
                    </div>

                    <div>
                      <p className="text-xs font-medium">
                        Get AI feedback
                      </p>

                      <p className="mt-0.5 text-[10px] leading-4 text-muted-foreground">
                        Receive feedback after each answer.
                      </p>
                    </div>
                  </div>

                </div>

              </div>

            </aside>

          </div>

          {error && (
            <div className="mx-auto mt-6 max-w-3xl rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

        </section>

      </main>
    )
  }

  // ==========================================================
  // COMPLETED SCREEN
  // ==========================================================

  if (
    interview?.status ===
    "completed"
  ) {
    const total =
      interview.questions.length

    const score =
      total > 0
        ? Math.round(
            (interview.totalScore /
              (total * 10)) *
              100
          )
        : 0

    return (
      <main className="min-h-screen bg-transparent pt-16">
        <BrandHeader />

        <section className="relative flex min-h-[calc(100vh-64px)] items-center justify-center overflow-hidden px-4 py-16">

          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,hsl(var(--primary)/0.12),transparent_45%)]" />

          <div className="relative w-full max-w-2xl text-center">

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-500/10 text-emerald-500">
              <Trophy className="h-9 w-9" />
            </div>

            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              Interview complete
            </p>

            <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">
              Nice <span className="text-sky-500">work.</span>
            </h1>

            <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-muted-foreground">
              You completed the entire practice
              interview. Review your detailed
              performance and identify the areas
              where you can improve.
            </p>

            <div className="mx-auto mt-10 grid max-w-lg grid-cols-2 gap-3">

              <div className="rounded-2xl border bg-card p-6">
                <p className="text-xs text-muted-foreground">
                  Overall score
                </p>

                <p className="mt-2 text-4xl font-bold text-primary">
                  {score}%
                </p>
              </div>

              <div className="rounded-2xl border bg-card p-6">
                <p className="text-xs text-muted-foreground">
                  Questions
                </p>

                <p className="mt-2 text-4xl font-bold">
                  {total}
                </p>
              </div>

            </div>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">

              <Button
                variant="outline"
                onClick={
                  handleNewSession
                }
                className="h-11 rounded-xl"
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                New interview
              </Button>

              <Button
                onClick={() =>
                  router.push(
                    `/results?interviewId=${interview.id}`
                  )
                }
                className="h-11 rounded-xl"
              >
                View detailed results

                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>

            </div>

          </div>

        </section>

      </main>
    )
  }

  // ==========================================================
  // ACTIVE INTERVIEW
  // ==========================================================

  const totalQuestions =
    interview?.questions.length ?? 0

  const currentIndex =
    interview?.currentQuestionIndex ?? 0

  const displayedQuestionNumber =
    totalQuestions > 0
      ? Math.min(
          currentIndex + 1,
          totalQuestions
        )
      : 0

  const answeredCount =
    interview?.questions.filter(
      question =>
        Boolean(
          question.answer?.trim()
        )
    ).length ?? 0

  const progress =
    totalQuestions > 0
      ? Math.min(
          100,
          Math.round(
            (answeredCount /
              totalQuestions) *
              100
          )
        )
      : 0

  return (
    <main className="min-h-screen bg-transparent">

      {/* TOP BAR */}

      <header className="sticky top-0 z-50 border-b bg-background/90 backdrop-blur-xl">

        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">

          {/* BRAND */}
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg border border-border/80 bg-white shadow-sm">
              <img src="/logo.jpg" alt="PrepAI" className="h-full w-full object-cover" />
            </div>
            <span className="text-sm font-semibold tracking-tight">PrepAI.</span>
          </Link>

          {/* CENTER */}

          <div className="hidden items-center gap-2 md:flex">

            <span className="flex h-7 items-center rounded-full border bg-muted/40 px-3 text-[10px] font-medium">
              Technical interview
            </span>

            <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Live
            </span>

          </div>

          {/* RIGHT */}

          <div className="flex items-center gap-2">

            <div className="hidden items-center gap-2 rounded-xl border bg-background px-3 py-2 sm:flex">

              <Clock3 className="h-3.5 w-3.5 text-muted-foreground" />

              <span className="font-mono text-xs">
                {progress}% complete
              </span>

            </div>

            <Button
              variant="outline"
              size="sm"
              disabled={loading}
              onClick={
                isPaused
                  ? handleResume
                  : handlePause
              }
              className="rounded-xl"
            >
              {isPaused ? (
                <>
                  <Zap className="mr-2 h-3.5 w-3.5" />
                  Resume
                </>
              ) : (
                <>
                  <Clock3 className="mr-2 h-3.5 w-3.5" />
                  Pause
                </>
              )}
            </Button>

          </div>

        </div>

      </header>

      {/* PROGRESS */}

      <div className="h-1 w-full bg-muted">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{
            width: `${progress}%`,
          }}
        />
      </div>

      {/* MAIN */}

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">

          {/* PRACTICE SESSION */}

          <div className="min-w-0">

            <PracticeSession
              interview={
                interview
              }

              currentQuestion={
                currentQuestion
              }

              answer={answer}

              setAnswer={
                setAnswer
              }

              summary={
                summary
              }

              error={error}

              setError={
                setError
              }

              isSpeaking={
                isSpeaking
              }

              isPaused={
                isPaused
              }

              isRecording={
                isRecording
              }

              setIsRecording={
                setIsRecording
              }

              loading={
                loading
              }

              onPause={
                handlePause
              }

              onResume={
                handleResume
              }

              onNextQuestion={
                handleNextQuestion
              }
            />

          </div>

          {/* SIDEBAR */}

          <aside className="hidden space-y-4 lg:block">

            {/* SESSION */}

            <div className="rounded-2xl border bg-card p-5 shadow-sm">

              <div className="flex items-center gap-3">

                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Activity className="h-4 w-4" />
                </div>

                <div>

                  <p className="text-sm font-semibold">
                    Session status
                  </p>

                  <p className="text-[10px] text-muted-foreground">
                    Interview in progress
                  </p>

                </div>

              </div>

              <div className="mt-5 space-y-3">

                <div className="flex items-center justify-between">

                  <span className="text-xs text-muted-foreground">
                    Questions
                  </span>

                  <span className="text-xs font-medium">
                    {totalQuestions}
                  </span>

                </div>

                <div className="flex items-center justify-between">

                  <span className="text-xs text-muted-foreground">
                    Answered
                  </span>

                  <span className="text-xs font-medium">
                    {answeredCount}
                  </span>

                </div>

                <div className="flex items-center justify-between">

                  <span className="text-xs text-muted-foreground">
                    Current
                  </span>

                  <span className="text-xs font-medium">
                    {displayedQuestionNumber}
                  </span>

                </div>

              </div>

              <div className="mt-5">

                <div className="mb-2 flex items-center justify-between">

                  <span className="text-[10px] text-muted-foreground">
                    Progress
                  </span>

                  <span className="text-[10px] font-medium">
                    {progress}%
                  </span>

                </div>

                <div className="h-2 overflow-hidden rounded-full bg-muted">

                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{
                      width: `${progress}%`,
                    }}
                  />

                </div>

              </div>

            </div>

            {/* TIP */}

            <div className="rounded-2xl border bg-primary/[0.03] p-5">

              <div className="flex items-center gap-2">

                <Sparkles className="h-4 w-4 text-primary" />

                <p className="text-xs font-semibold">
                  Interview tip
                </p>

              </div>

              <p className="mt-3 text-xs leading-5 text-muted-foreground">
                Structure your answer before
                speaking. Explain your approach,
                give a relevant example, and
                clearly communicate your reasoning.
              </p>

            </div>

            {/* RULES */}

            <div className="rounded-2xl border bg-card p-5">

              <p className="text-xs font-semibold">
                Interview rules
              </p>

              <div className="mt-4 space-y-3">

                {[
                  "Listen to the full question",
                  "Answer naturally",
                  "Explain your reasoning",
                  "Review feedback after each answer",
                ].map(rule => (
                  <div
                    key={rule}
                    className="flex items-start gap-2"
                  >
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />

                    <span className="text-[11px] leading-4 text-muted-foreground">
                      {rule}
                    </span>
                  </div>
                ))}

              </div>

            </div>

          </aside>

        </div>

        {error && (
          <div className="mx-auto mt-5 max-w-3xl rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

      </section>

    </main>
  )
}