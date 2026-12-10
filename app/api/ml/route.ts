import { NextResponse } from "next/server"
import { GoogleGenerativeAI } from "@google/generative-ai"

type MlResponse = {
  predicted_category?: string
  predicted_role?: string
  recommended_job?: string
  skills?: string[]
  education?: string[]
  extracted_education?: string[]
  name?: string | null
  email?: string | null
  phone?: string | null
  [key: string]: unknown
}

function classifyBySkillsFallback(
  skills: string[],
  textSnippet: string
): { predicted_category: string; recommended_job: string } {
  const corpus = `${skills.join(" ")} ${textSnippet}`.toLowerCase()

  const hasAny = (terms: string[]) => terms.some((t) => corpus.includes(t))

  if (
    hasAny([
      "pytorch",
      "tensorflow",
      "hugging face",
      "huggingface",
      "langchain",
      "vllm",
      "mlops",
      "machine learning engineer",
      "onnx",
      "triton",
    ])
  ) {
    return {
      predicted_category: "AI & MACHINE LEARNING",
      recommended_job: "Machine Learning Engineer",
    }
  }

  if (
    hasAny([
      "data scientist",
      "tableau",
      "power bi",
      "a/b testing",
      "hypothesis testing",
      "xgboost",
      "lightgbm",
      "statsmodels",
      "pandas",
      "bigquery",
    ])
  ) {
    return {
      predicted_category: "DATA SCIENCE",
      recommended_job: "Data Scientist",
    }
  }

  if (
    hasAny([
      "ui/ux",
      "ux designer",
      "ui designer",
      "interaction designer",
      "wireframing",
      "prototyping",
      "usability testing",
      "user research",
      "figjam",
      "sketch",
      "adobe xd",
    ]) &&
    !hasAny(["next.js", "redux", "node.js", "graphql"])
  ) {
    return {
      predicted_category: "DESIGN",
      recommended_job: "UI/UX Designer",
    }
  }

  const hasFrontend = hasAny([
    "react",
    "next.js",
    "tailwind",
    "html5",
    "css3",
    "redux",
    "vue",
    "angular",
  ])
  const hasBackend = hasAny([
    "node.js",
    "express",
    "nestjs",
    "fastapi",
    "django",
    "flask",
    "postgresql",
    "mongodb",
    "kafka",
    "grpc",
    "microservices",
    "prisma",
  ])

  if (hasFrontend && hasBackend) {
    return {
      predicted_category: "ENGINEERING",
      recommended_job: "Full Stack Developer",
    }
  }

  if (hasBackend) {
    return {
      predicted_category: "ENGINEERING",
      recommended_job: "Backend Developer",
    }
  }

  if (hasFrontend) {
    return {
      predicted_category: "ENGINEERING",
      recommended_job: "Frontend Developer",
    }
  }

  return {
    predicted_category: "ENGINEERING",
    recommended_job: "Software Engineer",
  }
}

async function refineRoleClassification(
  mlData: MlResponse,
  textSnippet: string
): Promise<{ predicted_category: string; recommended_job: string }> {
  const skills = Array.isArray(mlData.skills) ? mlData.skills : []
  const fallback = classifyBySkillsFallback(skills, textSnippet)
  const apiKey = process.env.GOOGLE_AI_API_KEY

  if (!apiKey) {
    return fallback
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey)
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      generationConfig: { responseMimeType: "application/json" },
    })

    const prompt = `
Classify this candidate resume into the most accurate category and job title.

Extracted Skills: ${JSON.stringify(skills)}
Extracted Education: ${JSON.stringify(mlData.education || mlData.extracted_education || [])}
Resume Excerpt:
"""
${textSnippet.slice(0, 2200)}
"""

Rules:
- Choose a concise uppercase industry category for "predicted_category" (e.g. "ENGINEERING", "DATA SCIENCE", "AI & MACHINE LEARNING", "DESIGN", "CLOUD & DEVOPS", "PRODUCT").
- Choose the most accurate specific job title for "recommended_job" (e.g. "Frontend Developer", "Backend Developer", "Full Stack Developer", "Data Scientist", "Machine Learning Engineer", "UI/UX Designer", "DevOps Engineer", "Software Engineer").
- Never guess unrelated domains like "AVIATION" or "DIGITAL-MEDIA" for software/data/design resumes.

Return ONLY JSON:
{
  "predicted_category": "...",
  "recommended_job": "..."
}
`

    const result = await model.generateContent(prompt)
    const raw = result.response.text().replace(/```json/gi, "").replace(/```/g, "").trim()
    const parsed = JSON.parse(raw) as {
      predicted_category?: string
      recommended_job?: string
    }

    if (
      typeof parsed.predicted_category === "string" &&
      parsed.predicted_category.trim() &&
      typeof parsed.recommended_job === "string" &&
      parsed.recommended_job.trim()
    ) {
      return {
        predicted_category: parsed.predicted_category.trim().toUpperCase(),
        recommended_job: parsed.recommended_job.trim(),
      }
    }
  } catch (err) {
    console.warn("Gemini role refinement fallback:", err)
  }

  return fallback
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData()
    const uploaded = formData.get("file")

    let textSnippet = ""
    if (uploaded instanceof File) {
      const lowerName = uploaded.name.toLowerCase()
      if (lowerName.endsWith(".txt") || uploaded.type.startsWith("text/")) {
        try {
          textSnippet = await uploaded.text()
        } catch {
          textSnippet = ""
        }
      } else {
        textSnippet = uploaded.name
      }
    }

    const response = await fetch("https://sami10902.pythonanywhere.com/pred", {
      method: "POST",
      body: formData,
    })

    const data = (await response.json()) as MlResponse

    const refined = await refineRoleClassification(data, textSnippet)
    data.predicted_category = refined.predicted_category
    data.predicted_role = refined.predicted_category
    data.recommended_job = refined.recommended_job

    return NextResponse.json(data)
  } catch {
    return NextResponse.json(
      { error: "ML service unavailable" },
      { status: 500 }
    )
  }
}
