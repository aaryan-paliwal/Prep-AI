
"use client"

import { Question } from "@/models/Interview"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import { Badge } from "@/components/ui/badge"
import { ScoreBadge } from "@/components/ScoreBadge"

interface QuestionCardProps {
  question: Question
  index: number
}

export const QuestionCard = ({
  question,
  index,
}: QuestionCardProps) => {
  // ============================================================
  // DIFFICULTY COLOR
  // ============================================================

  const getDifficultyColor = (
    difficulty: string
  ) => {
    switch (
      difficulty.toLowerCase()
    ) {
      case "easy":
        return "bg-success/10 text-success border-success/20"

      case "medium":
        return "bg-warning/10 text-warning border-warning/20"

      case "hard":
        return "bg-destructive/10 text-destructive border-destructive/20"

      default:
        return "bg-muted text-muted-foreground"
    }
  }

  // ============================================================
  // QUESTION TEXT
  // ============================================================

  const questionText =
    question.text ||
    question.prompt ||
    "Question unavailable"

  // ============================================================
  // SCORE
  // ============================================================

  const score =
    question.score ?? 0

  return (
    <Card className="shadow-md border-border/50">
      {/* ======================================================
          HEADER
      ====================================================== */}

      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            {/* Question Number */}

            <div className="flex items-center justify-center w-9 h-9 rounded-full bg-primary/10 text-primary font-bold shrink-0">
              {index + 1}
            </div>

            {/* Question */}

            <div>
              <CardTitle className="text-lg leading-relaxed">
                {questionText}
              </CardTitle>
            </div>
          </div>

          {/* Score */}

          <ScoreBadge
            score={score}
            size="sm"
          />
        </div>

        {/* Difficulty */}

        <div className="flex items-center gap-2 mt-3 ml-12">
          <Badge
            variant="outline"
            className={getDifficultyColor(
              question.difficulty
            )}
          >
            {question.difficulty}
          </Badge>
        </div>
      </CardHeader>

      {/* ======================================================
          CONTENT
      ====================================================== */}

      <CardContent className="space-y-5">

        {/* ====================================================
            CANDIDATE ANSWER
        ==================================================== */}

        <div className="rounded-lg border bg-muted/30 p-4">
          <h4 className="font-semibold text-sm mb-2">
            Your Answer
          </h4>

          <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
            {question.answer ||
              "No answer provided"}
          </p>
        </div>

        {/* ====================================================
            AI CORRECTION
        ==================================================== */}

        {question.correction && (
          <div className="border-l-4 border-primary pl-4 py-3 bg-primary/5 rounded-r-lg">
            <h4 className="font-semibold text-sm text-sky-500 mb-2">
              AI Correct Answer
            </h4>

            <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
              {question.correction}
            </p>
          </div>
        )}

        {/* ====================================================
            AI FEEDBACK
        ==================================================== */}

        {question.feedback && (
          <div className="border-l-4 border-accent pl-4 py-3 bg-accent/5 rounded-r-lg">
            <h4 className="font-semibold text-sm text-accent mb-2">
              AI Feedback
            </h4>

            <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
              {question.feedback}
            </p>
          </div>
        )}

        {/* ====================================================
            FALLBACK
        ==================================================== */}

        {!question.correction &&
          !question.feedback && (
            <div className="rounded-lg bg-muted/30 p-4">
              <p className="text-sm text-muted-foreground">
                No AI evaluation is available
                for this question.
              </p>
            </div>
          )}

      </CardContent>
    </Card>
  )
}

