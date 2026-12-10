
import type { ReactNode } from "react"

export type InterviewStatus =
  | "pending"
  | "in-progress"
  | "paused"
  | "completed"
  | "not-started"

export type EvaluationStatus =
  | "pending"
  | "completed"
  | "unavailable"

export interface Question {
  id: string

  // Main question text used by the interview
  text: string

  // Optional ReactNode compatibility
  question?: ReactNode

  difficulty: "easy" | "medium" | "hard"

  timeLimit: number

  // Candidate answer
  answer?: string

  // AI evaluation
  score?: number
  correction?: string
  feedback?: string
  summary?: string

  // Background AI evaluation status
  evaluationStatus?: EvaluationStatus

  // Answer timestamp
  answeredAt?: string

  // Compatibility with ai.ts Question type
  prompt?: string
  seconds?: number
}

export interface ChatMessage {
  id: string

  role: "user" | "assistant" | "system"

  content: string

  timestamp: string

  metadata?: {
    questionId: string
    type:
      | "answer"
      | "score"
      | "feedback"
      | "summary"
      | "correction"
      | "info"
  }
}

export interface Interview {
  id: string
  candidateId: string

  questions: Question[]

  currentQuestionIndex: number

  totalScore: number

  status: InterviewStatus

  chatHistory: ChatMessage[]

  pausedAt?: string

  completedAt?: string
}

