"use client"

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"

import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { BrandHeader } from "@/components/brand-header"

import {
  AlertCircle,
  Award,
  Check,
  ChevronRight,
  FileCheck2,
  FileText,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  UploadCloud,
  User,
  X,
  Zap,
} from "lucide-react"

import { cn } from "@/lib/utils"

type ResumeResult = {
  predicted_role?: string
  recommended_job?: string
  name?: string
  email?: string
  phone?: string
  skills?: string[]
}

type AnalysisStage =
  | "uploading"
  | "extracting"
  | "analyzing"
  | "matching"
  | "complete"

export default function AnalysisPage() {
  const router = useRouter()

  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [file, setFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)

  const [result, setResult] = useState<ResumeResult | null>(null)

  const [error, setError] = useState<string | null>(null)

  const [dragActive, setDragActive] = useState(false)

  const [analysisStage, setAnalysisStage] =
    useState<AnalysisStage>("uploading")

  const [analysisProgress, setAnalysisProgress] =
    useState(0)

  // ============================================================
  // ANALYSIS STAGES
  // ============================================================

  useEffect(() => {
    if (!loading) return

    setAnalysisProgress(8)
    setAnalysisStage("uploading")

    const stages = [
      {
        delay: 900,
        progress: 28,
        stage: "extracting" as AnalysisStage,
      },
      {
        delay: 2200,
        progress: 54,
        stage: "analyzing" as AnalysisStage,
      },
      {
        delay: 3600,
        progress: 78,
        stage: "matching" as AnalysisStage,
      },
    ]

    const timers = stages.map(
      ({ delay, progress, stage }) =>
        window.setTimeout(() => {
          setAnalysisProgress(progress)
          setAnalysisStage(stage)
        }, delay)
    )

    return () => {
      timers.forEach(clearTimeout)
    }
  }, [loading])

  // ============================================================
  // OPEN FILE DIALOG
  // ============================================================

  const openFileDialog = () => {
    if (loading) return

    fileInputRef.current?.click()
  }

  // ============================================================
  // VALIDATE FILE
  // ============================================================

  const validateFile = (selected: File) => {
    const maxSize = 5 * 1024 * 1024

    const validTypes = [
      "application/pdf",
      "text/plain",
    ]

    const validExtensions = [".pdf", ".txt"]

    const extension =
      "." +
      selected.name
        .split(".")
        .pop()
        ?.toLowerCase()

    if (
      !validTypes.includes(selected.type) &&
      !validExtensions.includes(extension)
    ) {
      return "Please upload a PDF or TXT resume."
    }

    if (selected.size > maxSize) {
      return "Resume must be smaller than 5 MB."
    }

    if (selected.size === 0) {
      return "The selected file is empty."
    }

    return null
  }

  // ============================================================
  // SELECT FILE
  // ============================================================

  const processFile = (selected: File) => {
    const validationError =
      validateFile(selected)

    if (validationError) {
      setError(validationError)
      setFile(null)
      return
    }

    setFile(selected)
    setError(null)
    setResult(null)
  }

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const selected = e.target.files?.[0]

    if (selected) {
      processFile(selected)
    }
  }

  // ============================================================
  // DRAG & DROP
  // ============================================================

  const handleDragOver = (
    e: React.DragEvent<HTMLDivElement>
  ) => {
    e.preventDefault()

    if (!loading) {
      setDragActive(true)
    }
  }

  const handleDragLeave = (
    e: React.DragEvent<HTMLDivElement>
  ) => {
    e.preventDefault()
    setDragActive(false)
  }

  const handleDrop = (
    e: React.DragEvent<HTMLDivElement>
  ) => {
    e.preventDefault()
    setDragActive(false)

    if (loading) return

    const droppedFile =
      e.dataTransfer.files?.[0]

    if (droppedFile) {
      processFile(droppedFile)
    }
  }

  // ============================================================
  // REMOVE FILE
  // ============================================================

  const removeFile = () => {
    if (loading) return

    setFile(null)
    setError(null)

    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  // ============================================================
  // UPLOAD + ML ANALYSIS
  // ============================================================

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a resume first.")
      return
    }

    setLoading(true)
    setError(null)
    setResult(null)
    setAnalysisProgress(8)
    setAnalysisStage("uploading")

    try {
      const formData = new FormData()

      formData.append("file", file)

      const res = await fetch("/api/ml", {
        method: "POST",
        body: formData,
      })

      let data: ResumeResult | { error?: string }

      try {
        data = await res.json()
      } catch {
        throw new Error(
          "The analysis server returned an invalid response."
        )
      }

      if (!res.ok) {
        throw new Error(
          "error" in data && data.error
            ? data.error
            : "Resume analysis failed."
        )
      }

      const parsedResult =
        data as ResumeResult

      setAnalysisStage("complete")
      setAnalysisProgress(100)

      // Small delay makes the completion state feel intentional.
      await new Promise((resolve) =>
        setTimeout(resolve, 450)
      )

      setResult(parsedResult)
    } catch (err: unknown) {
      console.error(
        "Resume analysis error:",
        err
      )

      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong while analyzing your resume."

      setError(message)
    } finally {
      setLoading(false)
    }
  }

  // ============================================================
  // RESET
  // ============================================================

  const reset = () => {
    setResult(null)
    setFile(null)
    setError(null)
    setLoading(false)
    setDragActive(false)
    setAnalysisProgress(0)
    setAnalysisStage("uploading")

    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }

    sessionStorage.removeItem("candidateData")
    sessionStorage.removeItem("interviewRole")
  }

  // ============================================================
  // START INTERVIEW
  // ============================================================

  const handleStartInterview = () => {
    if (!result) return

    const role =
      result.recommended_job ||
      result.predicted_role ||
      ""

    sessionStorage.setItem(
      "candidateData",
      JSON.stringify({
        name: result.name || null,
        email: result.email || null,
        phone: result.phone || null,
        rawText: "",
      })
    )

    sessionStorage.setItem(
      "interviewRole",
      role
    )

    sessionStorage.setItem(
      "startNewInterview",
      "true"
    )

    router.push(
      `/interview?role=${encodeURIComponent(role)}`
    )
  }

  // ============================================================
  // HELPERS
  // ============================================================

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) {
      return `${bytes} B`
    }

    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`
    }

    return `${(bytes / 1024 / 1024).toFixed(2)} MB`
  }

  const getStageLabel = () => {
    switch (analysisStage) {
      case "uploading":
        return "Uploading resume..."

      case "extracting":
        return "Extracting resume content..."

      case "analyzing":
        return "Analyzing skills and experience..."

      case "matching":
        return "Matching you with suitable roles..."

      case "complete":
        return "Analysis complete"

      default:
        return "Preparing analysis..."
    }
  }

  // ============================================================
  // UI
  // ============================================================

  return (
    <main className="min-h-screen bg-transparent pt-16">
      <BrandHeader />
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">

        {/* ======================================================
            PAGE HEADER
            ====================================================== */}

        <div className="mb-10">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-white shadow-sm">
              <img src="/logo.jpg" alt="PrepAI" className="h-full w-full object-cover" />
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-500">
                AI Career Intelligence
              </p>

              <p className="text-xs text-muted-foreground">
                Resume analysis
              </p>
            </div>
          </div>

          <h1 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
            Understand where your resume
            <span className="text-sky-500">
              {" "}fits best.
            </span>
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
            Upload your resume and let our AI identify your
            strongest skills, likely role, and the position
            that best matches your profile.
          </p>
        </div>

        {/* ======================================================
            ERROR
            ====================================================== */}

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />

            <div className="min-w-0 flex-1">
              <p className="font-medium text-destructive">
                Analysis failed
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                {error}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setError(null)}
              className="rounded-md p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* ======================================================
            RESULT VIEW
            ====================================================== */}

        {result ? (
          <div className="space-y-6">

            {/* --------------------------------------------------
                RESULT HERO
                -------------------------------------------------- */}

            <section className="relative overflow-hidden rounded-2xl border border-white/30 bg-card/65 shadow-[0_8px_32px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/10 dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)]">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,hsl(var(--primary)/0.14),transparent_35%)]" />

              <div className="relative p-6 sm:p-8 lg:p-10">

                <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">

                  <div className="min-w-0">

                    <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
                      <Check className="h-3.5 w-3.5" />
                      AI analysis complete
                    </div>

                    <p className="text-sm font-medium text-muted-foreground">
                      Best predicted role
                    </p>

                    <h2 className="mt-2 max-w-3xl text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                      {result.predicted_role ||
                        result.recommended_job ||
                        "Role not detected"}
                    </h2>

                    {result.recommended_job &&
                      result.recommended_job !==
                        result.predicted_role && (
                        <div className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
                          <Target className="h-4 w-4 text-primary" />

                          <span>
                            Recommended position:
                          </span>

                          <span className="font-semibold text-foreground">
                            {result.recommended_job}
                          </span>
                        </div>
                      )}
                  </div>

                  {/* Score-like visual */}
                  <div className="shrink-0 rounded-2xl border border-primary/20 bg-primary/5 p-5 lg:w-48">
                    <div className="flex items-center gap-2 text-primary">
                      <Award className="h-5 w-5" />

                      <span className="text-xs font-semibold uppercase tracking-wider">
                        Match
                      </span>
                    </div>

                    <div className="mt-3 flex items-end gap-1">
                      <span className="text-4xl font-bold">
                        AI
                      </span>

                      <span className="mb-1 text-sm text-muted-foreground">
                        matched
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-5 text-muted-foreground">
                      Based on your resume profile and extracted skills.
                    </p>
                  </div>

                </div>
              </div>
            </section>

            {/* --------------------------------------------------
                MAIN RESULT GRID
                -------------------------------------------------- */}

            <div className="grid gap-6 lg:grid-cols-3">

              {/* ------------------------------------------------
                  CANDIDATE
                  ------------------------------------------------ */}

              <section className="rounded-2xl border border-white/30 bg-card/65 p-6 shadow-[0_8px_32px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/10 lg:col-span-1">

                <div className="mb-6 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted">
                    <User className="h-5 w-5 text-muted-foreground" />
                  </div>

                  <div>
                    <h3 className="font-semibold">
                      Candidate
                    </h3>

                    <p className="text-xs text-muted-foreground">
                      Extracted from resume
                    </p>
                  </div>
                </div>

                <div className="space-y-5">

                  {result.name && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Full name
                      </p>

                      <p className="mt-1.5 font-medium">
                        {result.name}
                      </p>
                    </div>
                  )}

                  {result.email && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Email
                      </p>

                      <div className="mt-1.5 flex items-start gap-2">
                        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />

                        <p className="break-all text-sm font-medium">
                          {result.email}
                        </p>
                      </div>
                    </div>
                  )}

                  {result.phone && (
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Phone
                      </p>

                      <div className="mt-1.5 flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />

                        <p className="text-sm font-medium">
                          {result.phone}
                        </p>
                      </div>
                    </div>
                  )}

                  {!result.name &&
                    !result.email &&
                    !result.phone && (
                      <div className="rounded-xl border border-dashed border-border p-5 text-center">
                        <User className="mx-auto h-6 w-6 text-muted-foreground" />

                        <p className="mt-2 text-sm text-muted-foreground">
                          No personal information was extracted.
                        </p>
                      </div>
                    )}

                </div>
              </section>

              {/* ------------------------------------------------
                  SKILLS
                  ------------------------------------------------ */}

              <section className="rounded-2xl border border-white/30 bg-card/65 p-6 shadow-[0_8px_32px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/10 lg:col-span-2">

                <div className="mb-6 flex items-center justify-between gap-4">

                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                      <Zap className="h-5 w-5 text-primary" />
                    </div>

                    <div>
                      <h3 className="font-semibold">
                        Skills <span className="text-sky-500">detected</span>
                      </h3>

                      <p className="text-xs text-muted-foreground">
                        Technologies and competencies found in your resume
                      </p>
                    </div>
                  </div>

                  {result.skills &&
                    result.skills.length > 0 && (
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                      {result.skills.length} skills
                    </span>
                  )}

                </div>

                {result.skills &&
                result.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2.5">
                    {result.skills.map(
                      (skill, index) => (
                        <div
                          key={`${skill}-${index}`}
                          className="group flex items-center gap-2 rounded-lg border border-border bg-background px-3.5 py-2.5 text-sm font-medium transition hover:border-primary/30 hover:bg-primary/5"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-primary" />

                          {skill}
                        </div>
                      )
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-border p-8 text-center">
                    <Sparkles className="mx-auto h-7 w-7 text-muted-foreground" />

                    <p className="mt-3 text-sm text-muted-foreground">
                      No specific skills were extracted from this resume.
                    </p>
                  </div>
                )}

              </section>
            </div>

            {/* --------------------------------------------------
                NEXT STEP
                -------------------------------------------------- */}

            <section className="overflow-hidden rounded-2xl border border-primary/20 bg-primary/5">

              <div className="flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">

                <div className="flex gap-4">

                  <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 sm:flex">
                    <Sparkles className="h-6 w-6 text-primary" />
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold">
                      Ready for your <span className="text-sky-500">interview?</span>
                    </h3>

                    <p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">
                      We’ll use your predicted role to personalize
                      the PrepAI and generate relevant questions.
                    </p>
                  </div>

                </div>

                <div className="flex flex-col gap-3 sm:flex-row">

                  <Button
                    size="lg"
                    onClick={handleStartInterview}
                    className="h-12 min-w-[210px] gap-2"
                  >
                    Start PrepAI

                    <ChevronRight className="h-4 w-4" />
                  </Button>

                  <Button
                    size="lg"
                    variant="outline"
                    onClick={reset}
                    className="h-12 gap-2"
                  >
                    <RefreshCw className="h-4 w-4" />

                    Analyze Another
                  </Button>

                </div>

              </div>
            </section>

            {/* --------------------------------------------------
                TRUST
                -------------------------------------------------- */}

            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3 pt-2 text-xs text-muted-foreground">

              <div className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-primary" />
                Resume processed securely
              </div>

              <div className="flex items-center gap-1.5">
                <FileCheck2 className="h-4 w-4 text-primary" />
                AI-assisted analysis
              </div>

              <div className="flex items-center gap-1.5">
                <Target className="h-4 w-4 text-primary" />
                Role matching
              </div>

            </div>
          </div>
        ) : (
          /* ====================================================
             UPLOAD VIEW
             ==================================================== */

          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">

            {/* ==================================================
                UPLOAD CARD
                ================================================== */}

            <section className="rounded-2xl border border-white/30 bg-card/65 p-5 shadow-[0_8px_32px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/10 sm:p-7">

              <div className="mb-6">
                <h2 className="text-xl font-semibold">
                  Upload your <span className="text-sky-500">resume</span>
                </h2>

                <p className="mt-1.5 text-sm text-muted-foreground">
                  PDF or TXT files are supported. Maximum file size is 5 MB.
                </p>
              </div>

              {/* Hidden input */}

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain"
                onChange={handleFileChange}
                className="hidden"
              />

              {/* =================================================
                  LOADING STATE
                  ================================================= */}

              {loading ? (
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-7 sm:p-10">

                  <div className="mx-auto flex max-w-md flex-col items-center text-center">

                    <div className="relative mb-7 flex h-20 w-20 items-center justify-center">

                      <div className="absolute inset-0 animate-ping rounded-full bg-primary/10" />

                      <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-border/80 bg-white shadow-lg">
                        <img src="/logo.jpg" alt="PrepAI" className="h-full w-full animate-pulse object-cover" />
                      </div>

                    </div>

                    <h3 className="text-xl font-semibold">
                      Analyzing your <span className="text-sky-500">resume</span>
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-muted-foreground">
                      {getStageLabel()}
                    </p>

                    {/* Progress */}

                    <div className="mt-7 w-full">

                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          AI analysis
                        </span>

                        <span className="font-semibold text-primary">
                          {analysisProgress}%
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-700 ease-out"
                          style={{
                            width: `${analysisProgress}%`,
                          }}
                        />
                      </div>

                    </div>

                    {/* Analysis steps */}

                    <div className="mt-8 w-full space-y-3 text-left">

                      {[
                        {
                          label: "Upload resume",
                          stage: "uploading",
                        },
                        {
                          label: "Extract resume content",
                          stage: "extracting",
                        },
                        {
                          label: "Analyze skills & experience",
                          stage: "analyzing",
                        },
                        {
                          label: "Match suitable roles",
                          stage: "matching",
                        },
                      ].map((item) => {
                        const stages = [
                          "uploading",
                          "extracting",
                          "analyzing",
                          "matching",
                          "complete",
                        ]

                        const currentIndex =
                          stages.indexOf(
                            analysisStage
                          )

                        const itemIndex =
                          stages.indexOf(
                            item.stage
                          )

                        const complete =
                          currentIndex >
                          itemIndex

                        const active =
                          analysisStage ===
                          item.stage

                        return (
                          <div
                            key={item.stage}
                            className={cn(
                              "flex items-center gap-3 rounded-lg border px-3 py-2.5 text-sm transition",
                              active
                                ? "border-primary/20 bg-background"
                                : "border-transparent"
                            )}
                          >
                            <div
                              className={cn(
                                "flex h-6 w-6 items-center justify-center rounded-full",
                                complete
                                  ? "bg-primary text-primary-foreground"
                                  : active
                                  ? "bg-primary/10 text-primary"
                                  : "bg-muted text-muted-foreground"
                              )}
                            >
                              {complete ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : active ? (
                                <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                              ) : (
                                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                              )}
                            </div>

                            <span
                              className={cn(
                                active &&
                                  "font-medium"
                              )}
                            >
                              {item.label}
                            </span>
                          </div>
                        )
                      })}

                    </div>

                    <p className="mt-6 text-xs text-muted-foreground">
                      Please keep this page open while we process your resume.
                    </p>
                  </div>
                </div>
              ) : (
                /* =================================================
                   NORMAL UPLOAD STATE
                   ================================================= */

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    if (!file) {
                      openFileDialog()
                    }
                  }}
                  onKeyDown={(e) => {
                    if (
                      !file &&
                      (e.key === "Enter" ||
                        e.key === " ")
                    ) {
                      openFileDialog()
                    }
                  }}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={cn(
                    "relative rounded-xl border-2 border-dashed p-7 text-center transition-all sm:p-12",
                    dragActive
                      ? "border-primary bg-primary/5"
                      : file
                      ? "border-primary/30 bg-primary/[0.03]"
                      : "border-border hover:border-primary/40 hover:bg-muted/30"
                  )}
                >

                  {!file ? (
                    <>

                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-muted/50">
                        <UploadCloud className="h-7 w-7 text-primary" />
                      </div>

                      <h3 className="mt-6 text-xl font-semibold">
                        Drop your <span className="text-sky-500">resume</span> here
                      </h3>

                      <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                        Drag and drop your resume into this area,
                        or select a file from your computer.
                      </p>

                      <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        className="mt-6 h-11"
                        onClick={(e) => {
                          e.stopPropagation()
                          openFileDialog()
                        }}
                      >
                        <UploadCloud className="mr-2 h-4 w-4" />

                        Choose Resume
                      </Button>

                      <div className="mt-7 flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
                        <span className="rounded-md bg-muted px-2.5 py-1">
                          PDF
                        </span>

                        <span className="rounded-md bg-muted px-2.5 py-1">
                          TXT
                        </span>

                        <span className="rounded-md bg-muted px-2.5 py-1">
                          Max 5 MB
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="mx-auto max-w-lg">

                      <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                        <FileText className="h-8 w-8 text-primary" />
                      </div>

                      <div className="mt-5">
                        <p className="truncate text-lg font-semibold">
                          {file.name}
                        </p>

                        <p className="mt-1 text-sm text-muted-foreground">
                          {formatFileSize(file.size)}
                        </p>
                      </div>

                      <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary">
                        <Check className="h-3.5 w-3.5" />

                        Ready for analysis
                      </div>

                      <div className="mt-6 flex justify-center">

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="gap-2 text-muted-foreground hover:text-destructive"
                          onClick={(e) => {
                            e.stopPropagation()
                            removeFile()
                          }}
                        >
                          <Trash2 className="h-4 w-4" />

                          Remove file
                        </Button>

                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* =================================================
                  ACTIONS
                  ================================================= */}

              {!loading && (
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">

                  <Button
                    size="lg"
                    className="h-12 flex-1 gap-2"
                    disabled={!file}
                    onClick={handleUpload}
                  >
                    <Sparkles className="h-4 w-4" />

                    Analyze Resume
                  </Button>

                  {file && (
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-12 sm:w-40"
                      onClick={removeFile}
                    >
                      Change File
                    </Button>
                  )}

                </div>
              )}

            </section>

            {/* ==================================================
                SIDE INFORMATION
                ================================================== */}

            <aside className="space-y-4">

              {/* What happens */}

              <div className="rounded-2xl border border-white/30 bg-card/65 p-6 shadow-[0_8px_32px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/10">

                <div className="mb-5 flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
                    <Sparkles className="h-4 w-4 text-primary" />
                  </div>

                  <h3 className="font-semibold">
                    What <span className="text-sky-500">AI</span> analyzes
                  </h3>
                </div>

                <div className="space-y-4">

                  {[
                    "Work experience",
                    "Technical skills",
                    "Projects & education",
                    "Potential job roles",
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-3 text-sm"
                    >
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10">
                        <Check className="h-3.5 w-3.5 text-primary" />
                      </div>

                      <span className="text-muted-foreground">
                        {item}
                      </span>
                    </div>
                  ))}

                </div>
              </div>

              {/* Privacy */}

              <div className="rounded-2xl border border-white/30 bg-card/65 p-6 shadow-[0_8px_32px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/10">

                <div className="flex gap-3">

                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-primary" />

                  <div>
                    <h3 className="text-sm font-semibold">
                      Your resume stays private
                    </h3>

                    <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                      Your resume is processed only for generating
                      your analysis and interview profile.
                    </p>
                  </div>

                </div>

              </div>

              {/* Supported files */}

              <div className="rounded-2xl border border-white/30 bg-card/65 p-6 shadow-[0_8px_32px_rgba(15,23,42,0.06)] backdrop-blur-xl dark:border-white/10">

                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />

                  <span className="text-sm font-medium">
                    Supported files
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">

                  <div className="rounded-lg bg-muted/60 p-3 text-center">
                    <p className="text-sm font-semibold">
                      PDF
                    </p>

                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Recommended
                    </p>
                  </div>

                  <div className="rounded-lg bg-muted/60 p-3 text-center">
                    <p className="text-sm font-semibold">
                      TXT
                    </p>

                    <p className="mt-1 text-[11px] text-muted-foreground">
                      Supported
                    </p>
                  </div>

                </div>

              </div>

            </aside>

          </div>
        )}

        {/* ======================================================
            FOOTER
            ====================================================== */}

        <div className="mt-10 flex flex-col items-center justify-center gap-2 text-center">

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5" />

            AI-assisted resume analysis
          </div>

          <p className="text-xs text-muted-foreground/70">
            Results are estimates and should be used as career guidance.
          </p>

        </div>

      </div>
    </main>
  )
}