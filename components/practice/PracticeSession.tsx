"use client"

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"

import { useRouter } from "next/navigation"
import type { Interview } from "@/models/Interview"

import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar"

import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  Clock3,
  Loader2,
  MessageSquare,
  Mic,
  Mic2,
  Pause,
  PhoneOff,
  Play,
  Sparkles,
  Volume2,
  Waves,
} from "lucide-react"

// ============================================================
// PROPS
// ============================================================

interface PracticeSessionProps {
  interview: Interview | null

  currentQuestion: string

  answer: string
  setAnswer: (answer: string) => void

  summary: string

  error: string
  setError: (error: string) => void

  isSpeaking: boolean
  isPaused: boolean

  isRecording: boolean
  setIsRecording: (isRecording: boolean) => void

  loading: boolean

  onPause: () => void
  onResume: () => void
  onNextQuestion: () => void
  onBack?: () => void
  onEndInterview?: () => void
}

// ============================================================
// SPEECH RECOGNITION TYPES
// ============================================================

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number
  results: SpeechRecognitionResultList
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string
}

interface SpeechRecognitionLike {
  continuous: boolean
  interimResults: boolean
  lang: string

  onstart: (() => void) | null

  onresult:
    | ((event: SpeechRecognitionEventLike) => void)
    | null

  onerror:
    | ((event: SpeechRecognitionErrorEventLike) => void)
    | null

  onend: (() => void) | null

  start: () => void
  stop: () => void
  abort: () => void
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionLike
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
}

// ============================================================
// COMPONENT
// ============================================================

export default function PracticeSession({
  interview,
  currentQuestion,
  answer,
  setAnswer,
  summary,
  error,
  setError,
  isSpeaking,
  isPaused,
  isRecording,
  setIsRecording,
  loading,
  onPause,
  onResume,
  onNextQuestion,
  onBack,
  onEndInterview,
}: PracticeSessionProps) {
  const router = useRouter()
  // ==========================================================
  // TIMER
  // ==========================================================

  const [elapsed, setElapsed] = useState(0)

  // ==========================================================
  // SPEECH RECOGNITION REFS
  // ==========================================================

  const recognitionRef =
    useRef<SpeechRecognitionLike | null>(null)

  const finalTranscriptRef =
    useRef("")

  const restartTimeoutRef =
    useRef<number | null>(null)

  const recognitionStartingRef =
    useRef(false)

  const shouldListenRef =
    useRef(false)

  const recognitionQuestionRef =
    useRef("")

  const mediaRecorderRef =
    useRef<MediaRecorder | null>(null)

  const mediaStreamRef =
    useRef<MediaStream | null>(null)

  const audioChunksRef =
    useRef<Blob[]>([])

  const preferMediaRecorderRef =
    useRef(false)

  const silenceSubmitTimerRef =
    useRef<number | null>(null)

  const onNextQuestionRef =
    useRef(onNextQuestion)

  useEffect(() => {
    onNextQuestionRef.current = onNextQuestion
  }, [onNextQuestion])

  const answerRef =
    useRef(answer)

  useEffect(() => {
    answerRef.current = answer
  }, [answer])

  // ==========================================================
  // LATEST STATE FOR SPEECH CALLBACKS
  // ==========================================================

  const stateRef = useRef({
    isSpeaking,
    isPaused,
    loading,
    interview,
    currentQuestion,
  })

  useEffect(() => {
    stateRef.current = {
      isSpeaking,
      isPaused,
      loading,
      interview,
      currentQuestion,
    }
  }, [
    isSpeaking,
    isPaused,
    loading,
    interview,
    currentQuestion,
  ])

  const previousSpeakingRef =
    useRef(isSpeaking)

  // ==========================================================
  // CURRENT QUESTION
  // ==========================================================

  const currentQuestionId =
    interview?.questions[
      interview.currentQuestionIndex
    ]?.id || ""

  // ==========================================================
  // TIMER RESET
  // ==========================================================

  useEffect(() => {
    if (!interview) return

    setElapsed(0)
  }, [interview?.id])

  // ==========================================================
  // TIMER
  // ==========================================================

  useEffect(() => {
    if (!interview || isPaused) {
      return
    }

    const timer = window.setInterval(() => {
      setElapsed((value) => value + 1)
    }, 1000)

    return () => {
      window.clearInterval(timer)
    }
  }, [interview, isPaused])

  // ==========================================================
  // CLEAR RESTART TIMER
  // ==========================================================

  const clearRestartTimer =
    useCallback(() => {
      if (
        restartTimeoutRef.current !==
        null
      ) {
        window.clearTimeout(
          restartTimeoutRef.current
        )

        restartTimeoutRef.current =
          null
      }

      if (silenceSubmitTimerRef.current !== null) {
        window.clearTimeout(silenceSubmitTimerRef.current)
        silenceSubmitTimerRef.current = null
      }
    }, [])

  // ==========================================================
  // STOP RECOGNITION
  // ==========================================================

  const stopRecognition =
    useCallback(
      (disableRestart = true) => {
        if (disableRestart) {
          shouldListenRef.current =
            false
        }

        clearRestartTimer()

        const recognition =
          recognitionRef.current

        recognitionRef.current = null

        recognitionStartingRef.current =
          false

        if (recognition) {
          try {
            recognition.abort()
          } catch {
            // Recognition may already be stopped.
          }
        }

        const recorder =
          mediaRecorderRef.current

        if (
          recorder &&
          recorder.state !== "inactive"
        ) {
          try {
            recorder.stop()
          } catch {
            // Recorder may already be stopped.
          }
        }

        if (mediaStreamRef.current) {
          mediaStreamRef.current
            .getTracks()
            .forEach((track) => track.stop())
          mediaStreamRef.current = null
        }

        setIsRecording(false)
      },
      [
        clearRestartTimer,
        setIsRecording,
      ]
    )

  // ==========================================================
  // UNIVERSAL MEDIARECORDER FALLBACK (BRAVE / FIREFOX / SAFARI)
  // ==========================================================

  const startMediaRecorderFallback =
    useCallback(
      async (questionId: string) => {
        if (
          typeof navigator === "undefined" ||
          !navigator.mediaDevices?.getUserMedia ||
          typeof MediaRecorder === "undefined"
        ) {
          shouldListenRef.current = false
          setIsRecording(false)
          setError(
            "Microphone recording is not supported in this browser. Please type your answer below."
          )
          return
        }

        if (
          mediaRecorderRef.current &&
          mediaRecorderRef.current.state !== "inactive"
        ) {
          return
        }

        try {
          const stream =
            await navigator.mediaDevices.getUserMedia({
              audio: true,
            })

          mediaStreamRef.current = stream
          audioChunksRef.current = []
          recognitionQuestionRef.current = questionId

          const preferredTypes = [
            "audio/webm;codecs=opus",
            "audio/webm",
            "audio/mp4",
            "audio/ogg",
          ]
          const mimeType =
            preferredTypes.find((type) =>
              MediaRecorder.isTypeSupported(type)
            ) || ""

          const recorder = mimeType
            ? new MediaRecorder(stream, { mimeType })
            : new MediaRecorder(stream)

          mediaRecorderRef.current = recorder

          recorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) {
              audioChunksRef.current.push(e.data)
            }
          }

          recorder.onstop = async () => {
            mediaRecorderRef.current = null
            const chunks = audioChunksRef.current
            audioChunksRef.current = []

            if (mediaStreamRef.current) {
              mediaStreamRef.current
                .getTracks()
                .forEach((track) => track.stop())
              mediaStreamRef.current = null
            }

            if (chunks.length === 0) return

            const blob = new Blob(chunks, {
              type: recorder.mimeType || "audio/webm",
            })

            if (blob.size === 0) return

            try {
              const formData = new FormData()
              formData.append("audio", blob, "recording.webm")

              const res = await fetch("/api/transcribe", {
                method: "POST",
                body: formData,
              })

              if (!res.ok) return
              const data = (await res.json()) as {
                transcript?: string
              }
              const text = data.transcript?.trim()
              if (!text) return

              if (
                recognitionQuestionRef.current !==
                questionId
              ) {
                return
              }

              const existing = answerRef.current.trim()
              const merged = existing
                ? `${existing} ${text}`
                : text
              finalTranscriptRef.current = merged
              setAnswer(merged)
            } catch (err) {
              console.warn(
                "Fallback transcription failed:",
                err
              )
            }
          }

          recorder.start(500)
          setError("")
          setIsRecording(true)
        } catch (err) {
          shouldListenRef.current = false
          setIsRecording(false)

          const name =
            err instanceof DOMException ? err.name : ""

          if (
            name === "NotAllowedError" ||
            name === "PermissionDeniedError"
          ) {
            setError(
              "Microphone permission was denied. Please allow microphone access in your browser."
            )
          } else if (
            name === "NotFoundError" ||
            name === "DevicesNotFoundError"
          ) {
            setError(
              "No microphone was detected. Please check your microphone."
            )
          } else {
            setError(
              "Unable to access microphone. Please check your browser permissions."
            )
          }
        }
      },
      [setAnswer, setError, setIsRecording]
    )

  // ==========================================================
  // START RECOGNITION
  // ==========================================================

  const startRecognition =
    useCallback(() => {
      const state =
        stateRef.current

      // ------------------------------------------------------
      // SAFETY
      // ------------------------------------------------------

      if (!state.interview) return
      if (!state.currentQuestion) return
      if (state.isSpeaking) return
      if (state.isPaused) return
      if (state.loading) return

      if (
        recognitionRef.current ||
        recognitionStartingRef.current ||
        (mediaRecorderRef.current &&
          mediaRecorderRef.current.state !== "inactive")
      ) {
        return
      }

      // ------------------------------------------------------
      // BROWSER SUPPORT / FALLBACK
      // ------------------------------------------------------

      const SpeechRecognitionAPI =
        window.SpeechRecognition ||
        window.webkitSpeechRecognition

      if (
        !SpeechRecognitionAPI ||
        preferMediaRecorderRef.current
      ) {
        shouldListenRef.current = true
        void startMediaRecorderFallback(
          currentQuestionId
        )
        return
      }

      // ------------------------------------------------------
      // INITIALIZE
      // ------------------------------------------------------

      recognitionStartingRef.current =
        true

      shouldListenRef.current =
        true

      setError("")

      finalTranscriptRef.current =
        answerRef.current.trim()

      recognitionQuestionRef.current =
        currentQuestionId

      const recognition =
        new SpeechRecognitionAPI()

      recognitionRef.current =
        recognition

      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = "en-US"

      // ======================================================
      // ON START
      // ======================================================

      recognition.onstart = () => {
        recognitionStartingRef.current =
          false

        const latest =
          stateRef.current

        if (
          latest.isSpeaking ||
          latest.isPaused ||
          latest.loading
        ) {
          stopRecognition(true)
          return
        }

        if (
          recognitionQuestionRef.current !==
          currentQuestionId
        ) {
          stopRecognition(true)
          return
        }

        setIsRecording(true)
      }

      // ======================================================
      // ON RESULT
      // ======================================================

      recognition.onresult = (
        event
      ) => {
        if (
          recognitionQuestionRef.current !==
          currentQuestionId
        ) {
          return
        }

        let interimTranscript = ""

        let finalTranscript =
          finalTranscriptRef.current

        for (
          let i = event.resultIndex;
          i < event.results.length;
          i++
        ) {
          const result =
            event.results[i]

          const transcript =
            result[0]?.transcript || ""

          if (result.isFinal) {
            const clean =
              transcript.trim()

            if (clean) {
              finalTranscript =
                finalTranscript
                  ? `${finalTranscript} ${clean}`
                  : clean
            }
          } else {
            interimTranscript +=
              transcript
          }
        }

        finalTranscriptRef.current =
          finalTranscript

        const combined =
          finalTranscript +
          (interimTranscript
            ? ` ${interimTranscript}`
            : "")

        const END_CUE_REGEX =
          /(?:,?\s*(?:that'?s my answer|that is my answer|next question)\.?)+$/i

        if (END_CUE_REGEX.test(finalTranscript)) {
          const cleanedFinal = finalTranscript
            .replace(END_CUE_REGEX, "")
            .trim()
          finalTranscriptRef.current = cleanedFinal
          setAnswer(cleanedFinal)

          const latest = stateRef.current
          if (
            shouldListenRef.current &&
            !latest.isSpeaking &&
            !latest.isPaused &&
            !latest.loading &&
            recognitionQuestionRef.current === currentQuestionId
          ) {
            onNextQuestionRef.current()
          }
          return
        }

        const trimmed = combined.trim()
        setAnswer(trimmed)
      }

      // ======================================================
      // ON ERROR
      // ======================================================

      recognition.onerror = (
        event
      ) => {
        recognitionStartingRef.current =
          false

        if (
          event.error ===
          "not-allowed"
        ) {
          shouldListenRef.current =
            false

          setIsRecording(false)

          setError(
            "Microphone permission was denied. Please allow microphone access in your browser."
          )

          return
        }

        if (
          event.error ===
          "audio-capture"
        ) {
          shouldListenRef.current =
            false

          setIsRecording(false)

          setError(
            "No microphone was detected. Please check your microphone."
          )

          return
        }

        if (
          event.error ===
            "service-not-allowed" ||
          event.error === "network"
        ) {
          preferMediaRecorderRef.current =
            true
          recognitionRef.current = null
          recognitionStartingRef.current =
            false
          try {
            recognition.abort()
          } catch {
            // Ignore
          }
          void startMediaRecorderFallback(
            currentQuestionId
          )
          return
        }

        if (
          event.error ===
          "aborted"
        ) {
          return
        }

        if (
          event.error ===
          "no-speech"
        ) {
          return
        }
      }

      // ======================================================
      // ON END
      // ======================================================

      recognition.onend = () => {
        if (
          recognitionRef.current ===
          recognition
        ) {
          recognitionRef.current =
            null
        }

        recognitionStartingRef.current =
          false

        const state =
          stateRef.current

        const shouldRestart =
          shouldListenRef.current &&
          !state.isSpeaking &&
          !state.isPaused &&
          !state.loading &&
          !!state.interview &&
          !!state.currentQuestion &&
          recognitionQuestionRef.current ===
            currentQuestionId

        if (!shouldRestart) {
          setIsRecording(false)
          return
        }

        if (
          restartTimeoutRef.current !==
          null
        ) {
          return
        }

        restartTimeoutRef.current =
          window.setTimeout(() => {
            restartTimeoutRef.current =
              null

            const latest =
              stateRef.current

            if (
              shouldListenRef.current &&
              !latest.isSpeaking &&
              !latest.isPaused &&
              !latest.loading &&
              latest.interview &&
              latest.currentQuestion
            ) {
              startRecognition()
            } else {
              setIsRecording(false)
            }
          }, 500)
      }

      // ======================================================
      // START
      // ======================================================

      try {
        recognition.start()
      } catch {
        recognitionRef.current =
          null

        recognitionStartingRef.current =
          false

        setIsRecording(false)
      }
    }, [
      currentQuestionId,
      setAnswer,
      setError,
      setIsRecording,
      stopRecognition,
    ])

  // ==========================================================
  // QUESTION CHANGE
  // ==========================================================

  const previousQuestionIdRef =
    useRef(currentQuestionId)

  useEffect(() => {
    const previous =
      previousQuestionIdRef.current

    if (
      previous ===
      currentQuestionId
    ) {
      return
    }

    previousQuestionIdRef.current =
      currentQuestionId

    shouldListenRef.current =
      false

    clearRestartTimer()

    const recognition =
      recognitionRef.current

    recognitionRef.current =
      null

    recognitionStartingRef.current =
      false

    if (recognition) {
      try {
        recognition.abort()
      } catch {
        // Ignore.
      }
    }

    setIsRecording(false)

    finalTranscriptRef.current =
      ""

    answerRef.current =
      ""
  }, [
    currentQuestionId,
    clearRestartTimer,
    setIsRecording,
  ])

  // ==========================================================
  // AI SPEECH STATE
  // ==========================================================

  useEffect(() => {
    const wasSpeaking =
      previousSpeakingRef.current

    previousSpeakingRef.current =
      isSpeaking

    // --------------------------------------------------------
    // AI STARTED SPEAKING
    // --------------------------------------------------------

    if (
      !wasSpeaking &&
      isSpeaking
    ) {
      stopRecognition(true)
      return
    }

    // --------------------------------------------------------
    // AI FINISHED SPEAKING
    // --------------------------------------------------------

    if (
      wasSpeaking &&
      !isSpeaking &&
      !isPaused &&
      !loading &&
      interview &&
      currentQuestion
    ) {
      shouldListenRef.current =
        true

      const timer =
        window.setTimeout(() => {
          const state =
            stateRef.current

          if (
            !state.isSpeaking &&
            !state.isPaused &&
            !state.loading &&
            state.interview &&
            state.currentQuestion
          ) {
            startRecognition()
          }
        }, 700)

      return () => {
        window.clearTimeout(timer)
      }
    }
  }, [
    isSpeaking,
    isPaused,
    loading,
    interview,
    currentQuestion,
    startRecognition,
    stopRecognition,
  ])

  // ==========================================================
  // PAUSE
  // ==========================================================

  useEffect(() => {
    if (isPaused) {
      stopRecognition(true)
    }
  }, [
    isPaused,
    stopRecognition,
  ])

  // ==========================================================
  // LOADING
  // ==========================================================

  useEffect(() => {
    if (loading) {
      stopRecognition(true)
    }
  }, [
    loading,
    stopRecognition,
  ])

  // ==========================================================
  // CLEANUP
  // ==========================================================

  useEffect(() => {
    return () => {
      shouldListenRef.current =
        false

      clearRestartTimer()

      const recognition =
        recognitionRef.current

      recognitionRef.current =
        null

      recognitionStartingRef.current =
        false

      if (recognition) {
        try {
          recognition.abort()
        } catch {
          // Ignore cleanup error.
        }
      }
    }
  }, [clearRestartTimer])

  // ==========================================================
  // DISPLAY VALUES
  // ==========================================================

  const minutes = String(
    Math.floor(elapsed / 60)
  ).padStart(2, "0")

  const seconds = String(
    elapsed % 60
  ).padStart(2, "0")

  // ==========================================================
  // NO INTERVIEW
  // ==========================================================

  if (!interview) {
    return (
      <div className="flex min-h-[400px] items-center justify-center p-6">
        <div className="rounded-2xl border bg-card px-6 py-5 text-center shadow-sm">
          <p className="text-sm font-medium">
            Interview data not available.
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            Please reload the interview session.
          </p>
        </div>
      </div>
    )
  }

  // ==========================================================
  // INTERVIEW DATA
  // ==========================================================

  const currentIndex =
    interview.currentQuestionIndex

  const totalQuestions =
    interview.questions.length

  const questionNumber =
    Math.min(
      currentIndex + 1,
      totalQuestions
    )

  const currentQuestionData =
    interview.questions[
      currentIndex
    ]

  const isLastQuestion =
    currentIndex + 1 >=
    totalQuestions

  const progress =
    totalQuestions > 0
      ? (questionNumber /
          totalQuestions) *
        100
      : 0

  // ==========================================================
  // STATUS
  // ==========================================================

  const statusText =
    isPaused
      ? "Interview paused"
      : loading
        ? "Saving your response..."
        : isSpeaking
          ? "PrepAI is speaking"
          : isRecording
            ? "Listening to you"
            : answer.trim()
              ? "Response captured"
              : "Your turn to answer"

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <main className="flex min-h-dvh flex-col bg-transparent lg:h-dvh lg:overflow-hidden">

      {/* ====================================================
          TOP INTERVIEW BAR
      ==================================================== */}

      <header className="shrink-0 z-50 border-b border-white/30 bg-white/55 backdrop-blur-2xl dark:border-white/10 dark:bg-zinc-900/55">

        <div className="mx-auto flex h-14 w-full max-w-[1500px] items-center justify-between px-4 sm:px-6 lg:px-8">

          {/* BRAND + BACK */}

          <div className="flex items-center gap-3">

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                stopRecognition(true)
                if (typeof window !== "undefined" && window.speechSynthesis) {
                  window.speechSynthesis.cancel()
                }
                if (onBack) {
                  onBack()
                } else {
                  router.push("/interview/analysis")
                }
              }}
              className="gap-1.5 px-2.5 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Back</span>
            </Button>

            <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-white shadow-sm">
              <img
                src="/logo.jpg"
                alt="PrepAI"
                className="h-full w-full object-cover"
              />
            </div>

            <div>
              <div className="flex items-center gap-2">

                <p className="text-sm font-semibold">
                  PrepAI
                </p>

                <Badge
                  variant="secondary"
                  className="rounded-full px-2 py-0 text-[9px]"
                >
                  LIVE
                </Badge>

              </div>

              <p className="text-[11px] text-muted-foreground">
                Technical interview session
              </p>
            </div>

          </div>

          {/* CENTER PROGRESS */}

          <div className="hidden w-72 lg:block">

            <div className="mb-1.5 flex items-center justify-between text-[10px] text-muted-foreground">

              <span>
                Interview progress
              </span>

              <span className="font-medium">
                {questionNumber} /{" "}
                {totalQuestions}
              </span>

            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-muted">

              <div
                className="h-full rounded-full bg-primary transition-all duration-500"
                style={{
                  width: `${progress}%`,
                }}
              />

            </div>

          </div>

          {/* RIGHT CONTROLS */}

          <div className="flex items-center gap-2 sm:gap-3">

            <div className="flex items-center gap-2 rounded-lg border bg-background px-2.5 py-1.5">

              <Clock3 className="h-3.5 w-3.5 text-muted-foreground" />

              <span className="font-mono text-xs font-medium">
                {minutes}:{seconds}
              </span>

            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={
                isPaused
                  ? onResume
                  : onPause
              }
              disabled={loading}
              className="gap-2"
            >
              {isPaused ? (
                <>
                  <Play className="h-3.5 w-3.5" />

                  <span className="hidden sm:inline">
                    Resume
                  </span>
                </>
              ) : (
                <>
                  <Pause className="h-3.5 w-3.5" />

                  <span className="hidden sm:inline">
                    Pause
                  </span>
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => {
                stopRecognition(true)
                if (typeof window !== "undefined" && window.speechSynthesis) {
                  window.speechSynthesis.cancel()
                }
                if (onEndInterview) {
                  onEndInterview()
                } else {
                  router.push("/dashboard")
                }
              }}
              disabled={loading}
              className="gap-1.5"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">End Interview</span>
            </Button>

          </div>

        </div>

      </header>

      {/* ====================================================
          MOBILE PROGRESS
      ==================================================== */}

      <div className="border-b bg-background px-4 py-2.5 lg:hidden">

        <div className="mb-1.5 flex items-center justify-between">

          <span className="text-[10px] text-muted-foreground">
            Interview progress
          </span>

          <span className="text-[10px] font-medium">
            {questionNumber} /{" "}
            {totalQuestions}
          </span>

        </div>

        <div className="h-1.5 overflow-hidden rounded-full bg-muted">

          <div
            className="h-full rounded-full bg-primary transition-all duration-500"
            style={{
              width: `${progress}%`,
            }}
          />

        </div>

      </div>

      {/* ====================================================
          INTERVIEW WORKSPACE
      ==================================================== */}

      <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden">

        <div className="mx-auto flex w-full max-w-[1500px] flex-col px-4 py-4 sm:px-6 lg:h-full lg:px-8 lg:py-3">

          {/* ==================================================
              DESKTOP TWO COLUMN INTERVIEW ROOM
          ================================================== */}

          <div className="grid items-start gap-4 lg:h-full lg:min-h-0 lg:items-stretch lg:grid-cols-[minmax(0,1fr)_380px] xl:grid-cols-[minmax(0,1fr)_420px]">

            {/* =================================================
                LEFT — QUESTION + RESPONSE
            ================================================= */}

            <div className="flex min-w-0 flex-col gap-3 lg:h-full lg:min-h-0">

              {/* QUESTION CARD */}

              <section className="shrink-0 overflow-hidden rounded-3xl border border-white/30 bg-card/65 shadow-[0_8px_32px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/10 dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)]">

                {/* QUESTION HEADER */}

                <div className="border-b px-5 py-2.5 sm:px-6">

                  <div className="flex items-center justify-between gap-4">

                    <div className="flex items-center gap-3">

                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">

                        <MessageSquare className="h-4 w-4" />

                      </div>

                      <div>

                        <div className="flex items-center gap-2">

                          <p className="text-xs font-semibold">
                            Interview question
                          </p>

                          <span className="text-[10px] text-muted-foreground">
                            #{questionNumber}
                          </span>

                        </div>

                        <p className="mt-0.5 text-[10px] text-muted-foreground">
                          Take your time and think through your answer
                        </p>

                      </div>

                    </div>

                    {currentQuestionData?.difficulty && (
                      <Badge
                        variant="outline"
                        className="shrink-0 capitalize"
                      >
                        {currentQuestionData.difficulty}
                      </Badge>
                    )}

                  </div>

                </div>

                {/* QUESTION BODY */}

                <div className="px-5 py-3.5 sm:px-6 sm:py-4">

                  <div className="max-w-4xl">

                    <p className="text-lg font-semibold leading-7 tracking-tight sm:text-xl lg:text-[22px] lg:leading-8">
                      {currentQuestion}
                    </p>

                    <div className="mt-3 flex items-start gap-2.5 rounded-2xl bg-muted/40 p-3">

                      <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-background">

                        <Sparkles className="h-3.5 w-3.5 text-primary" />

                      </div>

                      <div>

                        <p className="text-xs font-medium">
                          Interview guidance
                        </p>

                        <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
                          Explain your reasoning clearly. Use examples where relevant and communicate your approach rather than only giving the final answer.
                        </p>

                      </div>

                    </div>

                  </div>

                </div>

              </section>

              {/* RESPONSE CARD */}

              <section className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-white/30 bg-card/65 shadow-[0_8px_32px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/10 dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)]">

                {/* RESPONSE HEADER */}

                <div className="flex shrink-0 items-center justify-between border-b px-5 py-2.5 sm:px-6">

                  <div className="flex items-center gap-3">

                    <Avatar className="h-9 w-9 border">

                      <AvatarFallback className="text-[10px] font-semibold">
                        YOU
                      </AvatarFallback>

                    </Avatar>

                    <div>

                      <p className="text-xs font-semibold">
                        Your response
                      </p>

                      <p className="text-[10px] text-muted-foreground">
                        Speak naturally or type your answer
                      </p>

                    </div>

                  </div>

                  {/* RECORDING STATUS */}

                  {isRecording && (
                    <div className="flex items-center gap-2 rounded-full bg-red-500/10 px-3 py-1.5 text-[10px] font-medium text-red-500">

                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />

                      Listening
                    </div>
                  )}

                </div>

                {/* RESPONSE BODY */}

                <div className="flex min-h-0 flex-1 flex-col p-3.5 sm:p-4">

                  <div
                    className={`relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border transition-all duration-300 ${
                      isRecording
                        ? "border-red-500/40 bg-red-500/[0.025] shadow-sm shadow-red-500/10"
                        : "bg-muted/20"
                    }`}
                  >

                    {/* RECORDING TOP LINE */}

                    {isRecording && (
                      <div className="absolute inset-x-0 top-0 h-0.5 bg-red-500" />
                    )}

                    <Textarea
                      value={answer}
                      onChange={(event) => {
                        setAnswer(
                          event.target.value
                        )
                      }}
                      placeholder={
                        isSpeaking
                          ? "The PrepAI is asking the question..."
                          : isRecording
                            ? "Listening... speak your answer naturally."
                            : "Your answer will appear here as you speak..."
                      }
                      disabled={
                        isSpeaking ||
                        isPaused ||
                        loading
                      }
                      rows={4}
                      className="min-h-[120px] flex-1 resize-none border-0 bg-transparent p-4 pb-12 text-sm leading-6 shadow-none focus-visible:ring-0 lg:min-h-0"
                    />

                    {/* VOICE TIP BANNER */}

                    <div className="mx-3 mb-11 shrink-0 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-700 dark:text-amber-300">
                      Take your time — the mic won&apos;t cut you off. Say{" "}
                      <span className="font-semibold">&ldquo;Next question&rdquo;</span> or{" "}
                      <span className="font-semibold">&ldquo;That&apos;s my answer&rdquo;</span>, or click{" "}
                      <span className="font-semibold">Next question</span> when you&apos;re done.
                    </div>

                    {/* MIC */}

                    <div className="absolute bottom-4 left-4">

                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-full transition-all ${
                          isRecording
                            ? "bg-red-500 text-white shadow-lg shadow-red-500/20"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >

                        {isRecording ? (
                          <Mic2 className="h-4 w-4" />
                        ) : (
                          <Mic className="h-4 w-4" />
                        )}

                      </div>

                    </div>

                    {/* WORD COUNT */}

                    {answer.trim() && (
                      <div className="absolute bottom-4 right-4 text-[10px] text-muted-foreground">

                        {
                          answer
                            .trim()
                            .split(/\s+/)
                            .length
                        }{" "}
                        words

                      </div>
                    )}

                  </div>

                  {/* RESPONSE STATUS */}

                  <div className="mt-2.5 flex min-h-5 shrink-0 items-center justify-between gap-4">

                    <div className="flex items-center gap-2 text-xs">

                      {isRecording ? (
                        <>
                          <Waves className="h-3.5 w-3.5 text-red-500" />

                          <span className="text-red-500">
                            Your voice is being transcribed
                          </span>
                        </>
                      ) : isSpeaking ? (
                        <>
                          <Volume2 className="h-3.5 w-3.5 text-primary" />

                          <span className="text-muted-foreground">
                            Listen carefully to the interviewer
                          </span>
                        </>
                      ) : answer.trim() ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" />

                          <span className="text-emerald-600 dark:text-emerald-400">
                            Response captured
                          </span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-3.5 w-3.5 text-muted-foreground" />

                          <span className="text-muted-foreground">
                            Start speaking when you are ready
                          </span>
                        </>
                      )}

                    </div>

                    {answer.trim() && (
                      <span className="hidden text-[10px] text-muted-foreground sm:block">
                        Review before continuing
                      </span>
                    )}

                  </div>

                  {/* ERROR */}

                  {error && (
                    <div className="mt-4 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3 text-xs text-destructive">

                      <div className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-destructive" />

                      <span>
                        {error}
                      </span>

                    </div>
                  )}

                  {/* AI SUMMARY */}

                  {summary && !loading && (
                    <div className="mt-5 rounded-2xl border bg-muted/30 p-4">

                      <div className="flex items-start gap-3">

                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">

                          <Sparkles className="h-4 w-4 text-primary" />

                        </div>

                        <div>

                          <p className="text-xs font-semibold">
                            AI feedback
                          </p>

                          <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                            {summary}
                          </p>

                        </div>

                      </div>

                    </div>
                  )}

                </div>

              </section>

              {/* INTERVIEW TIP */}

              <div className="flex shrink-0 items-start gap-2.5 rounded-2xl border border-primary/10 bg-primary/[0.025] px-4 py-2.5">

                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">

                  <Sparkles className="h-3.5 w-3.5" />

                </div>

                <div>

                  <p className="text-xs font-semibold">
                    Interview tip
                  </p>

                  <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
                    Structure your answer using a clear approach. For behavioral questions, consider using STAR. For technical questions, explain your assumptions, approach, complexity, and trade-offs.
                  </p>

                </div>

              </div>

            </div>

            {/* =================================================
                RIGHT — PrepAI
            ================================================= */}

            <aside className="flex flex-col gap-3 lg:h-full lg:min-h-0">

              <section className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl border border-white/30 bg-card/65 shadow-[0_8px_32px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/10 dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)]">

                {/* TOP STATUS */}

                <div className="relative z-10 flex shrink-0 items-center justify-between border-b px-5 py-3">

                  <div className="flex items-center gap-3">

                    <div className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-white shadow-sm">

                      <img src="/logo.jpg" alt="PrepAI" className="h-full w-full object-cover" />

                    </div>

                    <div>

                      <p className="text-xs font-semibold">
                        PrepAI
                      </p>

                      <p className="text-[10px] text-muted-foreground">
                        Technical interviewer
                      </p>

                    </div>

                  </div>

                  <div className="flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1">

                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />

                    <span className="text-[9px] font-medium text-emerald-600 dark:text-emerald-400">
                      ONLINE
                    </span>

                  </div>

                </div>

                {/* AI VISUAL AREA */}

                <div className="relative flex min-h-[260px] flex-1 flex-col items-center justify-center overflow-hidden bg-muted/20 px-5 py-4 lg:min-h-0">

                  {/* BACKGROUND */}

                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,hsl(var(--primary)/0.10),transparent_55%)]" />

                  {/* GRID */}

                  <div className="pointer-events-none absolute inset-0 opacity-[0.035] [background-image:linear-gradient(hsl(var(--foreground))_1px,transparent_1px),linear-gradient(90deg,hsl(var(--foreground))_1px,transparent_1px)] [background-size:32px_32px]" />

                  {/* AI AVATAR */}

                  <div className="relative z-10">

                    {/* SPEAKING RINGS */}

                    {isSpeaking && (
                      <>
                        <div className="absolute -inset-12 animate-ping rounded-full bg-primary/[0.04]" />

                        <div className="absolute -inset-8 rounded-full border border-primary/10 animate-[pulse_2s_ease-in-out_infinite]" />

                        <div className="absolute -inset-5 rounded-full border border-primary/20" />

                        <div className="absolute -inset-2 rounded-full border border-primary/30" />
                      </>
                    )}

                    {/* RECORDING RINGS */}

                    {isRecording && (
                      <>
                        <div className="absolute -inset-7 rounded-full border border-red-500/20 animate-[pulse_1.5s_ease-in-out_infinite]" />

                        <div className="absolute -inset-4 rounded-full bg-red-500/[0.03]" />
                      </>
                    )}

                    {/* OUTER AVATAR */}

                    <div
                      className={`relative flex h-28 w-28 items-center justify-center rounded-full border-2 transition-all duration-500 ${
                        isSpeaking
                          ? "border-primary/40 bg-primary/10 shadow-2xl shadow-primary/10"
                          : isRecording
                            ? "border-red-500/30 bg-red-500/[0.03]"
                            : "border-border bg-background shadow-xl"
                      }`}
                    >

                      {/* INNER CORE */}

                      <div
                        className={`flex h-20 w-20 items-center justify-center rounded-full transition-all duration-500 ${
                          isSpeaking
                            ? "bg-primary text-primary-foreground shadow-xl shadow-primary/30"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >

                        {isSpeaking ? (
                          <div className="flex items-center gap-1.5">

                            <span className="h-5 w-1.5 animate-[aiwave_0.8s_ease-in-out_infinite] rounded-full bg-current" />

                            <span className="h-8 w-1.5 animate-[aiwave_0.8s_ease-in-out_0.1s_infinite] rounded-full bg-current" />

                            <span className="h-11 w-1.5 animate-[aiwave_0.8s_ease-in-out_0.2s_infinite] rounded-full bg-current" />

                            <span className="h-7 w-1.5 animate-[aiwave_0.8s_ease-in-out_0.3s_infinite] rounded-full bg-current" />

                            <span className="h-4 w-1.5 animate-[aiwave_0.8s_ease-in-out_0.4s_infinite] rounded-full bg-current" />

                          </div>
                        ) : (
                          <Sparkles className="h-10 w-10" />
                        )}

                      </div>

                    </div>

                  </div>

                  {/* AI NAME */}

                  <div className="relative z-10 mt-4 text-center">

                    <div className="flex items-center justify-center gap-2">

                      <h2 className="text-lg font-semibold">
                        Prep<span className="text-sky-500">AI</span>
                      </h2>

                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />

                    </div>

                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Your AI-powered technical interviewer
                    </p>

                  </div>

                  {/* STATUS */}

                  <div className="relative z-10 mt-3">

                    <div className="inline-flex items-center gap-2 rounded-full border bg-background/80 px-4 py-2 text-[11px] shadow-sm backdrop-blur">

                      {isSpeaking ? (
                        <>
                          <Volume2 className="h-3.5 w-3.5 text-primary" />

                          <span>
                            AI is speaking...
                          </span>
                        </>
                      ) : isRecording ? (
                        <>
                          <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />

                          <span>
                            Listening to your answer
                          </span>
                        </>
                      ) : isPaused ? (
                        <>
                          <Pause className="h-3.5 w-3.5" />

                          <span>
                            Interview paused
                          </span>
                        </>
                      ) : (
                        <>
                          <Activity className="h-3.5 w-3.5 text-emerald-500" />

                          <span>
                            Ready for your response
                          </span>
                        </>
                      )}

                    </div>

                  </div>

                  {/* VOICE VISUALIZER */}

                  {isSpeaking && (
                    <div className="relative z-10 mt-4 flex h-6 items-center justify-center gap-1">

                      {Array.from({
                        length: 22,
                      }).map(
                        (_, index) => (
                          <span
                            key={index}
                            className="w-1 rounded-full bg-primary/70 animate-[voicebar_0.9s_ease-in-out_infinite]"
                            style={{
                              height:
                                `${7 + ((index * 13) % 20)}px`,
                              animationDelay:
                                `${index * 45}ms`,
                            }}
                          />
                        )
                      )}

                    </div>
                  )}

                </div>

                {/* AI FOOTER */}

                <div className="shrink-0 border-t px-5 py-2.5">

                  <div className="flex items-center justify-between">

                    <div className="flex items-center gap-2">

                      <div
                        className={`h-2 w-2 rounded-full ${
                          isPaused
                            ? "bg-yellow-500"
                            : isRecording
                              ? "animate-pulse bg-red-500"
                              : isSpeaking
                                ? "animate-pulse bg-primary"
                                : "bg-emerald-500"
                        }`}
                      />

                      <span className="text-[10px] font-medium text-muted-foreground">
                        {statusText}
                      </span>

                    </div>

                    <span className="text-[10px] text-muted-foreground">
                      Q{questionNumber}
                    </span>

                  </div>

                </div>

              </section>

              {/* SESSION INFO */}

              <div className="grid shrink-0 grid-cols-2 gap-3">

                <div className="rounded-2xl border border-white/30 bg-card/65 p-3 shadow-sm backdrop-blur-xl dark:border-white/10">

                  <div className="flex items-center gap-2">

                    <Clock3 className="h-3.5 w-3.5 text-muted-foreground" />

                    <span className="text-[10px] text-muted-foreground">
                      Session time
                    </span>

                  </div>

                  <p className="mt-1 font-mono text-sm font-semibold">
                    {minutes}:{seconds}
                  </p>

                </div>

                <div className="rounded-2xl border border-white/30 bg-card/65 p-3 shadow-sm backdrop-blur-xl dark:border-white/10">

                  <div className="flex items-center gap-2">

                    <MessageSquare className="h-3.5 w-3.5 text-muted-foreground" />

                    <span className="text-[10px] text-muted-foreground">
                      Progress
                    </span>

                  </div>

                  <p className="mt-1 text-sm font-semibold">
                    {questionNumber}{" "}
                    <span className="font-normal text-muted-foreground">
                      / {totalQuestions}
                    </span>
                  </p>

                </div>

              </div>

            </aside>

          </div>

        </div>

      </div>

      {/* ====================================================
          BOTTOM ACTION BAR
      ==================================================== */}

      <div className="shrink-0 z-40 border-t border-white/30 bg-white/55 shadow-[0_-4px_20px_rgba(0,0,0,0.04)] backdrop-blur-2xl dark:border-white/10 dark:bg-zinc-900/55">

        <div className="mx-auto flex w-full max-w-[1500px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6 lg:px-8">

          {/* LEFT STATUS */}

          <div className="hidden items-center gap-3 sm:flex">

            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full ${
                isRecording
                  ? "bg-red-500/10 text-red-500"
                  : isSpeaking
                    ? "bg-primary/10 text-primary"
                    : "bg-muted text-muted-foreground"
              }`}
            >

              {isRecording ? (
                <Mic2 className="h-4 w-4" />
              ) : isSpeaking ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}

            </div>

            <div>

              <p className="text-xs font-medium">
                {statusText}
              </p>

              <p className="text-[10px] text-muted-foreground">

                {isSpeaking
                  ? "Please wait for the interviewer"
                  : isRecording
                    ? "Your microphone is active"
                    : isPaused
                      ? "Resume when you are ready"
                      : "Review your response before continuing"}

              </p>

            </div>

          </div>

          {/* MOBILE STATUS */}

          <div className="flex items-center gap-2 sm:hidden">

            <span
              className={`h-2 w-2 rounded-full ${
                isRecording
                  ? "animate-pulse bg-red-500"
                  : isSpeaking
                    ? "bg-primary"
                    : isPaused
                      ? "bg-yellow-500"
                      : "bg-emerald-500"
              }`}
            />

            <span className="text-[10px] font-medium text-muted-foreground">
              {statusText}
            </span>

          </div>

          {/* NEXT BUTTON */}

          <Button
            type="button"
            onClick={() => {
              shouldListenRef.current =
                false

              clearRestartTimer()

              stopRecognition(true)

              onNextQuestion()
            }}
            disabled={
              loading ||
              isSpeaking ||
              isPaused ||
              !answer.trim()
            }
            className="ml-auto h-10 min-w-[190px] rounded-xl px-5 shadow-sm"
          >

            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />

                Saving response...
              </>
            ) : isLastQuestion ? (
              <>
                Finish interview

                <Check className="ml-2 h-4 w-4" />
              </>
            ) : (
              <>
                Next question

                <ArrowRight className="ml-2 h-4 w-4" />
              </>
            )}

          </Button>

        </div>

      </div>

      {/* ====================================================
          ANIMATIONS
      ==================================================== */}

      <style jsx global>{`
        @keyframes aiwave {
          0%,
          100% {
            transform: scaleY(0.45);
            opacity: 0.65;
          }

          50% {
            transform: scaleY(1);
            opacity: 1;
          }
        }

        @keyframes voicebar {
          0%,
          100% {
            transform: scaleY(0.35);
            opacity: 0.4;
          }

          50% {
            transform: scaleY(1);
            opacity: 1;
          }
        }
      `}</style>

    </main>
  )
}