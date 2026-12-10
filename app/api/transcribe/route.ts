import { NextResponse } from "next/server"
import { GoogleGenerativeAI } from "@google/generative-ai"

export async function POST(req: Request) {
  try {
    const apiKey = process.env.GOOGLE_AI_API_KEY
    if (!apiKey) {
      return NextResponse.json(
        { error: "GOOGLE_AI_API_KEY is not configured" },
        { status: 500 }
      )
    }

    const formData = await req.formData()
    const audioFile = formData.get("audio")

    if (!(audioFile instanceof Blob) || audioFile.size === 0) {
      return NextResponse.json(
        { error: "No audio recording provided" },
        { status: 400 }
      )
    }

    const arrayBuffer = await audioFile.arrayBuffer()
    const base64Audio = Buffer.from(arrayBuffer).toString("base64")
    const mimeType = audioFile.type || "audio/webm"

    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" })

    const result = await model.generateContent([
      {
        text: "Transcribe the spoken technical interview answer accurately. Return ONLY the plain transcript text with no commentary, timestamps, or formatting. If the audio is silent or unintelligible, return an empty string.",
      },
      {
        inlineData: {
          mimeType,
          data: base64Audio,
        },
      },
    ])

    const transcript = result.response.text().trim()
    return NextResponse.json({ transcript })
  } catch (error) {
    console.error("Audio transcription error:", error)
    return NextResponse.json(
      { error: "Failed to transcribe audio" },
      { status: 500 }
    )
  }
}
