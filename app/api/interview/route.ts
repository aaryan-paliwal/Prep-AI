
import { NextResponse } from "next/server"

import {
  generatePracticeQuestions,
  evaluateAndCorrectAnswer,
  generateInterviewerReaction,
} from "@/lib/google"

export async function POST(req: Request) {
  try {
    const body = await req.json()

    const {
      action,
      role,
      question,
      answer,
    } = body

    console.log(
      "Interview API action:",
      action
    )

    // ========================================================
    // GENERATE QUESTIONS
    // ========================================================

    if (
      action === "generate" ||
      action === "generateQuestions"
    ) {
      if (
        typeof role !== "string" ||
        !role.trim()
      ) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Interview role is required.",
          },
          { status: 400 }
        )
      }

      console.log(
        `🎯 Generating interview questions for: ${role}`
      )

      try {
        const questions =
          await generatePracticeQuestions(
            role.trim()
          )

        if (
          !Array.isArray(questions) ||
          questions.length === 0
        ) {
          throw new Error(
            "No interview questions were generated."
          )
        }

        console.log(
          `✅ Generated ${questions.length} questions`
        )

        return NextResponse.json({
          success: true,
          questions,
          aiGenerated: true,
        })
      } catch (error) {
        console.error(
          "❌ Gemini question generation failed:",
          error
        )

        /*
         * IMPORTANT:
         *
         * If Gemini is unavailable, generatePracticeQuestions()
         * should return fallback questions.
         *
         * This catch is only a final safety net.
         */

        return NextResponse.json(
          {
            success: false,
            aiGenerated: false,
            error:
              error instanceof Error
                ? error.message
                : "Unable to generate interview questions.",
          },
          { status: 500 }
        )
      }
    }

    if (action === "respond") {
      if (
        typeof role !== "string" ||
        typeof question !== "string" ||
        typeof answer !== "string"
      ) {
        return NextResponse.json(
          { success: false, error: "Role, question, and answer are required." },
          { status: 400 }
        )
      }

      const isLastQuestion = Boolean(body?.isLastQuestion)
      const reply = await generateInterviewerReaction(
        role.trim() || "Software Engineer",
        question.trim(),
        answer.trim(),
        isLastQuestion
      )

      return NextResponse.json({ success: true, reply })
    }

    // ========================================================
    // EVALUATE ANSWER
    //
    // Support:
    //
    // "evaluate"
    // "evaluateAnswer"
    //
    // ========================================================

    if (
      action === "evaluate" ||
      action === "evaluateAnswer"
    ) {
      if (
        typeof role !== "string" ||
        !role.trim() ||
        typeof question !== "string" ||
        !question.trim() ||
        typeof answer !== "string" ||
        !answer.trim()
      ) {
        return NextResponse.json(
          {
            success: false,
            error:
              "Role, question and answer are required.",
          },
          { status: 400 }
        )
      }

      console.log(
        "🤖 Background evaluation started..."
      )

      try {
        const evaluation =
          await evaluateAndCorrectAnswer(
            role.trim(),
            question.trim(),
            answer.trim()
          )

        console.log(
          "✅ AI evaluation completed"
        )

        return NextResponse.json({
          success: true,
          aiEvaluated: true,
          evaluation,
        })
      } catch (error) {
        console.error(
          "⚠️ Gemini evaluation unavailable:",
          error
        )

        /*
         * IMPORTANT:
         *
         * Evaluation failure is NOT an interview failure.
         *
         * The frontend can continue to the next question.
         */

        return NextResponse.json(
          {
            success: false,
            aiEvaluated: false,
            error:
              error instanceof Error
                ? error.message
                : "AI evaluation unavailable.",
          },
          { status: 503 }
        )
      }
    }

    // ========================================================
    // INVALID ACTION
    // ========================================================

    console.warn(
      "⚠️ Invalid interview API action:",
      action
    )

    return NextResponse.json(
      {
        success: false,
        error:
          `Invalid interview API action: ${action}`,
      },
      { status: 400 }
    )
  } catch (error) {
    console.error(
      "❌ Interview API error:",
      error
    )

    const message =
      error instanceof Error
        ? error.message
        : "Interview API failed."

    const normalizedMessage =
      message.toLowerCase()

    const isQuotaError =
      normalizedMessage.includes("quota") ||
      normalizedMessage.includes("429") ||
      normalizedMessage.includes(
        "too many requests"
      ) ||
      normalizedMessage.includes(
        "rate limit"
      )

    return NextResponse.json(
      {
        success: false,
        aiEvaluated: false,
        error:
          isQuotaError
            ? "Gemini API quota exceeded."
            : message,
      },
      {
        status: isQuotaError
          ? 429
          : 500,
      }
    )
  }
}

