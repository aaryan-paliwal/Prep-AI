


import { GoogleGenerativeAI } from "@google/generative-ai"

// ============================================================
// GEMINI CONFIGURATION
// ============================================================

const apiKey = process.env.GOOGLE_AI_API_KEY

console.log(
  "GOOGLE_AI_API_KEY exists:",
  Boolean(apiKey)
)

if (!apiKey) {
  throw new Error(
    "GOOGLE_AI_API_KEY is missing. Add it to .env.local"
  )
}

const genAI = new GoogleGenerativeAI(apiKey)

// ============================================================
// GEMINI MODEL
// ============================================================

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",

  generationConfig: {
    responseMimeType: "application/json",
  },
})

// ============================================================
// TYPES
// ============================================================

export type Difficulty =
  | "easy"
  | "medium"
  | "hard"

export type Question = {
  id: string
  difficulty: Difficulty
  prompt: string
  seconds: number
}

export type EvaluatedAnswer = {
  score: number
  correction: string
  feedback: string
  summary: string
}

// ============================================================
// DURATIONS
// ============================================================

const durations: Record<Difficulty, number> = {
  easy: 30,
  medium: 60,
  hard: 120,
}

// ============================================================
// JSON PARSER
// ============================================================

function safeParse<T = unknown>(
  text: string
): T | null {
  try {
    const cleaned = text
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim()

    return JSON.parse(cleaned) as T
  } catch (error) {
    console.error(
      "❌ JSON parsing failed:",
      error
    )

    console.error(
      "Gemini response:",
      text
    )

    return null
  }
}

// ============================================================
// ERROR HANDLER
// ============================================================

function getErrorMessage(
  error: unknown
): string {
  if (error instanceof Error) {
    return error.message
  }

  return String(error)
}

// ============================================================
// CHECK GEMINI QUOTA ERROR
// ============================================================

function isGeminiQuotaError(
  error: unknown
): boolean {
  const message =
    getErrorMessage(error).toLowerCase()

  return (
    message.includes("429") ||
    message.includes("too many requests") ||
    message.includes("quota exceeded") ||
    message.includes("quota") ||
    message.includes(
      "generate_content_free_tier_requests"
    )
  )
}

function isTransientGeminiError(
  error: unknown
): boolean {
  const message =
    getErrorMessage(error).toLowerCase()

  return (
    message.includes("503") ||
    message.includes("service unavailable") ||
    message.includes("high demand") ||
    message.includes("overloaded") ||
    message.includes("429") ||
    message.includes("too many requests")
  )
}

async function generateContentWithRetry(
  prompt: string,
  maxRetries = 2
) {
  let lastError: unknown

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await model.generateContent(prompt)
    } catch (error) {
      lastError = error
      if (attempt < maxRetries && isTransientGeminiError(error)) {
        const delayMs = 800 * (attempt + 1) + Math.floor(Math.random() * 400)
        console.warn(
          `Transient Gemini error (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${delayMs}ms...`
        )
        await new Promise((resolve) => setTimeout(resolve, delayMs))
        continue
      }
      throw error
    }
  }

  throw lastError
}

// ============================================================
// FALLBACK QUESTION BANK
// ============================================================
//
// These questions are used when Gemini is unavailable.
//
// IMPORTANT:
// They follow the same Question[] structure as Gemini.
// Therefore the rest of your interview application
// does not need to know whether the questions came
// from Gemini or the fallback system.
// ============================================================

const FALLBACK_QUESTIONS: Record<
  string,
  {
    easy: string[]
    medium: string[]
    hard: string[]
  }
> = {
  // ==========================================================
  // INTERACTION DESIGNER
  // ==========================================================

  "interaction designer": {
    easy: [
      "What is the difference between user experience and user interface design?",
      "What is user-centered design and why is it important?",
    ],

    medium: [
      "How would you conduct user research before designing a new digital product?",
      "How do you use usability testing to identify problems in an interaction design?",
    ],

    hard: [
      "How would you redesign a complex application to improve usability while balancing business requirements?",
      "Describe how you would evaluate and improve the interaction design of a product using research, usability metrics, and user feedback.",
    ],
  },

  // ==========================================================
  // SOFTWARE ENGINEER
  // ==========================================================

  "software engineer": {
    easy: [
      "What is the difference between a process and a thread?",
      "What is the difference between authentication and authorization?",
    ],

    medium: [
      "What is database indexing and when would you use it?",
      "How would you design a REST API for a typical web application?",
    ],

    hard: [
      "How would you design a scalable backend system capable of handling a large number of concurrent users?",
      "How would you design a distributed system that remains reliable when one of its services fails?",
    ],
  },

  // ==========================================================
  // SOFTWARE DEVELOPER
  // ==========================================================

  "software developer": {
    easy: [
      "What are the main principles of object-oriented programming?",
      "What is the difference between an array and a linked list?",
    ],

    medium: [
      "How would you optimize an application that is experiencing slow response times?",
      "What is database normalization and why is it useful?",
    ],

    hard: [
      "How would you design a scalable web application from the frontend to the database layer?",
      "How would you investigate and resolve a production system that suddenly starts returning a high number of errors?",
    ],
  },

  // ==========================================================
  // FRONTEND DEVELOPER
  // ==========================================================

  "frontend developer": {
    easy: [
      "What is the difference between props and state in React?",
      "What are React hooks and why are they useful?",
    ],

    medium: [
      "How would you improve the performance of a React application with unnecessary re-renders?",
      "What is the difference between server-side rendering and client-side rendering?",
    ],

    hard: [
      "How would you design a scalable frontend architecture for a large React application?",
      "How would you optimize a frontend application that needs to display and interact with thousands of records?",
    ],
  },

  // ==========================================================
  // BACKEND DEVELOPER
  // ==========================================================

  "backend developer": {
    easy: [
      "What is the difference between GET, POST, PUT, and DELETE HTTP methods?",
      "What is a REST API and why is it commonly used?",
    ],

    medium: [
      "How does JWT-based authentication work?",
      "How would you design a backend API that handles concurrent requests safely?",
    ],

    hard: [
      "How would you design a highly scalable backend system for a large number of users?",
      "How would you design a fault-tolerant distributed backend service?",
    ],
  },

  // ==========================================================
  // FULL STACK DEVELOPER
  // ==========================================================

  "full stack developer": {
    easy: [
      "What is the difference between frontend and backend development?",
      "What is the purpose of an API in a full-stack application?",
    ],

    medium: [
      "How does data flow from a React frontend to a backend API and then to a database?",
      "How would you implement authentication in a full-stack web application?",
    ],

    hard: [
      "How would you architect a scalable full-stack application used by millions of users?",
      "How would you diagnose a performance problem that could originate in the frontend, backend, or database?",
    ],
  },

  // ==========================================================
  // DATA SCIENTIST
  // ==========================================================

  "data scientist": {
    easy: [
      "What is the difference between supervised and unsupervised learning?",
      "What is overfitting and how can it be reduced?",
    ],

    medium: [
      "How would you handle missing values in a real-world dataset?",
      "How would you select appropriate features for a machine learning model?",
    ],

    hard: [
      "How would you design an end-to-end machine learning system for a production application?",
      "How would you determine whether a machine learning model is actually providing business value after deployment?",
    ],
  },

  // ==========================================================
  // MACHINE LEARNING ENGINEER
  // ==========================================================

  "machine learning engineer": {
    easy: [
      "What is the difference between training, validation, and test datasets?",
      "What is overfitting in machine learning?",
    ],

    medium: [
      "How would you deploy a machine learning model as a production API?",
      "How would you monitor a machine learning model after deployment?",
    ],

    hard: [
      "How would you design a scalable machine learning inference system?",
      "How would you detect and handle model drift in a production machine learning system?",
    ],
  },
}

// ============================================================
// GENERIC FALLBACK
// ============================================================

function getFallbackQuestionBank(
  role: string
) {
  const normalizedRole =
    role.trim().toLowerCase()

  // Exact match
  if (
    FALLBACK_QUESTIONS[normalizedRole]
  ) {
    return FALLBACK_QUESTIONS[
      normalizedRole
    ]
  }

  // Interaction / UX / UI
  if (
    normalizedRole.includes("interaction") ||
    normalizedRole.includes("ux") ||
    normalizedRole.includes("ui") ||
    normalizedRole.includes("design")
  ) {
    return FALLBACK_QUESTIONS[
      "interaction designer"
    ]
  }

  // Frontend
  if (
    normalizedRole.includes("frontend") ||
    normalizedRole.includes("front-end") ||
    normalizedRole.includes("react")
  ) {
    return FALLBACK_QUESTIONS[
      "frontend developer"
    ]
  }

  // Backend
  if (
    normalizedRole.includes("backend") ||
    normalizedRole.includes("back-end") ||
    normalizedRole.includes("server")
  ) {
    return FALLBACK_QUESTIONS[
      "backend developer"
    ]
  }

  // Full stack
  if (
    normalizedRole.includes("full stack") ||
    normalizedRole.includes("full-stack")
  ) {
    return FALLBACK_QUESTIONS[
      "full stack developer"
    ]
  }

  // Machine learning
  if (
    normalizedRole.includes("machine learning") ||
    normalizedRole.includes("ml engineer")
  ) {
    return FALLBACK_QUESTIONS[
      "machine learning engineer"
    ]
  }

  // Data
  if (
    normalizedRole.includes("data scientist") ||
    normalizedRole.includes("data science")
  ) {
    return FALLBACK_QUESTIONS[
      "data scientist"
    ]
  }

  // Generic software developer
  return FALLBACK_QUESTIONS[
    "software developer"
  ]
}

// ============================================================
// CREATE QUESTION OBJECTS
// ============================================================

function createQuestionSet(
  role: string,
  bank: {
    easy: string[]
    medium: string[]
    hard: string[]
  }
): Question[] {
  const output: Question[] = []

  const difficulties: Difficulty[] = [
    "easy",
    "medium",
    "hard",
  ]

  for (const difficulty of difficulties) {
    const questions =
      bank[difficulty]

    for (
      let i = 0;
      i < questions.length;
      i++
    ) {
      output.push({
        id: `${difficulty}-${i}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 8)}`,

        difficulty,

        prompt: questions[i],

        seconds:
          durations[difficulty],
      })
    }
  }

  console.log(
    `✅ Fallback generated ${output.length} questions for ${role}`
  )

  return output
}

// ============================================================
// GENERATE QUESTIONS
// ============================================================

export async function generatePracticeQuestions(
  role: string
): Promise<Question[]> {
  if (!role?.trim()) {
    throw new Error(
      "Interview role is missing."
    )
  }

  const cleanRole =
    role.trim()

  const focusAngles = [
    "practical debugging, edge cases, and real-world trade-offs",
    "architecture, scalability, and performance optimization",
    "reliability, testing strategies, and production incident handling",
    "core internals, memory/latency behavior, and design patterns",
    "security, data integrity, and maintainability at scale",
    "API/interface design, observability, and bottleneck analysis",
  ]
  const chosenAngle =
    focusAngles[Math.floor(Math.random() * focusAngles.length)]
  const variationSeed = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

  const prompt = `
You are a senior technical interviewer.

Generate a fresh, non-repetitive set of interview questions strictly for this role:

"${cleanRole}"

Session variation: ${variationSeed}
Primary emphasis for this session: ${chosenAngle}

Rules:

- Questions must match the role exactly.
- Do not ask unrelated technology questions.
- Questions should test real interview knowledge.
- Avoid overly cliché textbook opener questions; vary topics across the role's ecosystem.
- Easy questions test fundamentals.
- Medium questions test practical understanding.
- Hard questions test advanced concepts.
- Only include system design in HARD questions.
- Do not provide answers.

Generate exactly:

2 easy
2 medium
2 hard

Return ONLY valid JSON:

{
  "easy": [
    "question 1",
    "question 2"
  ],
  "medium": [
    "question 1",
    "question 2"
  ],
  "hard": [
    "question 1",
    "question 2"
  ]
}
`

  try {
    console.log(
      `🤖 Generating questions for: ${cleanRole}`
    )

    const result =
      await generateContentWithRetry(
        prompt
      )

    const responseText =
      result.response.text()

    console.log(
      "✅ Gemini response received"
    )

    const parsed = safeParse<{
      easy?: unknown
      medium?: unknown
      hard?: unknown
    }>(responseText)

    if (!parsed) {
      throw new Error(
        "Gemini returned invalid JSON."
      )
    }

    const output: Question[] = []

    const difficulties: Difficulty[] = [
      "easy",
      "medium",
      "hard",
    ]

    for (const difficulty of difficulties) {
      const questions =
        Array.isArray(parsed[difficulty])
          ? parsed[difficulty]
          : []

      for (let i = 0; i < 2; i++) {
        const question =
          typeof questions[i] === "string"
            ? questions[i].trim()
            : ""

        if (!question) {
          throw new Error(
            `Gemini did not return a valid ${difficulty} question.`
          )
        }

        output.push({
          id: `${difficulty}-${i}-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2, 8)}`,

          difficulty,

          prompt: question,

          seconds:
            durations[difficulty],
        })
      }
    }

    console.log(
      `✅ Generated ${output.length} questions using Gemini`
    )

    return output
  } catch (error) {
    const message =
      getErrorMessage(error)

    console.error(
      "❌ Question generation failed"
    )

    console.error(message)

    /*
     * ========================================================
     * FALLBACK
     * ========================================================
     *
     * IMPORTANT:
     *
     * We DO NOT throw here.
     *
     * If Gemini returns:
     *
     * 429
     * quota exceeded
     * rate limit
     * network error
     * invalid JSON
     * temporary model error
     *
     * the interview still starts.
     */

    if (isGeminiQuotaError(error)) {
      console.warn(
        "⚠️ Gemini quota exceeded."
      )

      console.warn(
        "⚠️ Switching to fallback questions."
      )
    } else {
      console.warn(
        "⚠️ Gemini unavailable."
      )

      console.warn(
        "⚠️ Switching to fallback questions."
      )
    }

    const fallbackBank =
      getFallbackQuestionBank(
        cleanRole
      )

    const fallbackQuestions =
      createQuestionSet(
        cleanRole,
        fallbackBank
      )

    console.log(
      `🛟 Using fallback questions for: ${cleanRole}`
    )

    return fallbackQuestions
  }
}

// ============================================================
// EVALUATE ANSWER
// ============================================================

export async function evaluateAndCorrectAnswer(
  role: string,
  question: string,
  answer: string
): Promise<EvaluatedAnswer> {
  const prompt = `
You are a strict but helpful senior technical interviewer.

Candidate Role:
"${role}"

Interview Question:
"${question}"

Candidate's Answer:
"${answer}"

Evaluate the answer based ONLY on how well it answers
the interview question.

Evaluate:

1. Technical accuracy
2. Understanding
3. Completeness
4. Real-world applicability
5. Clarity and structure

Scoring:

90-100 = Excellent
70-89 = Good
40-69 = Partial understanding
0-39 = Weak or incorrect

Rules:

- Do not blindly accept the answer.
- Identify incorrect statements.
- Explain what is missing.
- If wrong, clearly explain why.
- Correction must directly answer the question.
- Do not only fix grammar.
- Do not invent unrelated information.
- Keep feedback short.
- Do not praise an incorrect answer.
- The correction should be an answer the candidate
  could actually say in an interview.
- Teach the correct concept.

Return ONLY valid JSON:

{
  "score": 0,
  "correction": "Correct professional interview answer",
  "feedback": "Short explanation",
  "summary": "Short summary of candidate answer"
}
`

  try {
    console.log(
      "🤖 Evaluating candidate answer..."
    )

    const result =
      await generateContentWithRetry(
        prompt
      )

    const responseText =
      result.response.text()

    const parsed =
      safeParse<{
        score?: unknown
        correction?: unknown
        feedback?: unknown
        summary?: unknown
      }>(responseText)

    if (!parsed) {
      throw new Error(
        "Gemini returned invalid evaluation JSON."
      )
    }

    const parsedScore =
      Number(parsed.score)

    const score = Math.min(
      100,
      Math.max(
        0,
        Number.isFinite(parsedScore)
          ? parsedScore
          : 0
      )
    )

    const correction =
      typeof parsed.correction === "string"
        ? parsed.correction.trim()
        : ""

    const feedback =
      typeof parsed.feedback === "string"
        ? parsed.feedback.trim()
        : ""

    const summary =
      typeof parsed.summary === "string"
        ? parsed.summary.trim()
        : ""

    return {
      score,

      correction:
        correction ||
        "Unable to generate correction.",

      feedback:
        feedback ||
        "No feedback generated.",

      summary:
        summary ||
        answer ||
        "No answer provided.",
    }
  } catch (error) {
    const message =
      getErrorMessage(error)

    console.error(
      "❌ AI evaluation failed:"
    )

    console.error(message)

    /*
     * Unlike QUESTION GENERATION,
     * we don't fabricate an AI evaluation.
     *
     * If Gemini cannot evaluate the answer,
     * tell the API that evaluation failed.
     */

    if (isGeminiQuotaError(error)) {
      throw new Error(
        "Gemini API quota exceeded while evaluating the answer. Please try again later."
      )
    }

    throw new Error(
      `AI answer evaluation failed: ${message}`
    )
  }
}

export async function generateInterviewerReaction(
  role: string,
  question: string,
  answer: string,
  isLastQuestion = false
): Promise<string> {
  const fallback = isLastQuestion
    ? "Okay, thank you for sharing that. That wraps up our interview — let's review your results."
    : "Okay, got it — that makes sense. Let's move on to the next question."

  if (!answer.trim()) return fallback

  const prompt = `
You are a warm, natural technical recruiter conducting a live voice interview for a ${role} role.
The candidate just answered:
Question: "${question}"
Candidate Answer: "${answer}"

Write a brief, natural, human-like 1-2 sentence spoken reaction acknowledging a specific point from what they just said (e.g., "Okay, got it — separating state from side effects makes sense. Let's move on to the next question.")${isLastQuestion ? " and wrap up the interview." : " and smoothly transition to the next question (do NOT ask the next question yourself)."}
Keep it under 28 words, conversational, and plain text.

Return ONLY JSON:
{
  "reply": "your spoken reaction"
}
`

  try {
    const result = await generateContentWithRetry(prompt, 1)
    const parsed = safeParse<{ reply?: unknown }>(result.response.text())
    const reply =
      typeof parsed?.reply === "string" ? parsed.reply.trim() : ""
    return reply || fallback
  } catch {
    return fallback
  }
}

// ============================================================
// COMPATIBILITY FUNCTION
// ============================================================

export async function correctAndSummarizeAnswer(
  question: string,
  answer: string
): Promise<{
  correction: string
  summary: string
}> {
  const prompt = `
You are an interview answer improvement assistant.

Question:
"${question}"

Candidate Answer:
"${answer}"

Improve the candidate's answer while preserving
the original meaning.

Rules:

- Make the answer technically correct.
- Improve clarity and structure.
- Make it suitable for a technical interview.
- Do not add unrelated information.
- If incorrect, correct it.
- Do not simply fix grammar.

Return ONLY JSON:

{
  "correction": "improved professional answer",
  "summary": "short explanation"
}
`

  try {
    const result =
      await generateContentWithRetry(
        prompt
      )

    const responseText =
      result.response.text()

    const parsed =
      safeParse<{
        correction?: unknown
        summary?: unknown
      }>(responseText)

    if (!parsed) {
      throw new Error(
        "Invalid correction JSON."
      )
    }

    return {
      correction:
        typeof parsed.correction === "string"
          ? parsed.correction.trim()
          : answer,

      summary:
        typeof parsed.summary === "string"
          ? parsed.summary.trim()
          : "Answer improved for clarity and professionalism.",
    }
  } catch (error) {
    console.error(
      "❌ Correction failed:",
      error
    )

    /*
     * Keep the original answer if the AI
     * correction service is unavailable.
     */
    return {
      correction:
        answer ||
        "No answer provided.",

      summary:
        "AI correction was unavailable. The original answer has been preserved.",
    }
  }
}

