
import { NextResponse } from "next/server"
import { evaluateAndCorrectAnswer } from "@/lib/google"

export async function POST(req: Request) {
  try {
    const body = await req.json()

    const role = body.role || "Software Engineer"
    const question = body.question
    const answer = body.answer

    if (!question || !answer) {
      return NextResponse.json(
        {
          error: "Question and answer are required.",
        },
        { status: 400 }
      )
    }

    console.log("🧠 Evaluating answer...")

    const result = await evaluateAndCorrectAnswer(
      role,
      question,
      answer
    )

    return NextResponse.json({
      score: result.score ?? 0,
      feedback: result.feedback ?? "",
      correction: result.correction ?? "",
      summary: result.summary ?? "",
    })
  } catch (error) {
    console.error("Evaluation API error:", error)

    return NextResponse.json(
      {
        score: 0,
        feedback: "Unable to evaluate the answer.",
        correction: "",
        summary: "",
      },
      { status: 500 }
    )
  }
}

