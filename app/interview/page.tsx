"use client"

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"

import {
  useRouter,
  useSearchParams,
} from "next/navigation"

import {
  authDB,
  interviewDB,
  generateId,
} from "@/lib/storage"

import {
  Interview,
} from "@/models/Interview"

import PracticeSession from "@/components/practice/PracticeSession"

// ============================================================
// FALLBACK QUESTIONS
// ============================================================

function getFallbackQuestions(role: string) {
  const normalizedRole = role.toLowerCase()

  const roleQuestions: Record<
    string,
    Array<{
      id: string
      prompt: string
      difficulty: "easy" | "medium" | "hard"
      seconds: number
    }>
  > = {
    "interaction designer": [
      {
        id: "fallback-easy-1",
        prompt:
          "What is the difference between user experience and user interface design?",
        difficulty: "easy",
        seconds: 30,
      },
      {
        id: "fallback-easy-2",
        prompt:
          "How do you identify the needs and goals of users before designing an interface?",
        difficulty: "easy",
        seconds: 30,
      },
      {
        id: "fallback-medium-1",
        prompt:
          "How would you design an interaction flow for a user completing a complex task?",
        difficulty: "medium",
        seconds: 60,
      },
      {
        id: "fallback-medium-2",
        prompt:
          "How do you use usability testing to improve an interaction design?",
        difficulty: "medium",
        seconds: 60,
      },
      {
        id: "fallback-hard-1",
        prompt:
          "How would you evaluate and improve the usability of an existing digital product?",
        difficulty: "hard",
        seconds: 120,
      },
      {
        id: "fallback-hard-2",
        prompt:
          "How would you design an interaction system that remains usable across different devices and user contexts?",
        difficulty: "hard",
        seconds: 120,
      },
    ],

    "frontend developer": [
      {
        id: "fallback-easy-1",
        prompt:
          "What is the difference between state and props in React?",
        difficulty: "easy",
        seconds: 30,
      },
      {
        id: "fallback-easy-2",
        prompt:
          "What is the purpose of semantic HTML?",
        difficulty: "easy",
        seconds: 30,
      },
      {
        id: "fallback-medium-1",
        prompt:
          "How would you optimize a React application that is rendering slowly?",
        difficulty: "medium",
        seconds: 60,
      },
      {
        id: "fallback-medium-2",
        prompt:
          "Explain how you would manage API loading, success, and error states in a frontend application.",
        difficulty: "medium",
        seconds: 60,
      },
      {
        id: "fallback-hard-1",
        prompt:
          "How would you architect a scalable frontend application with multiple features and shared components?",
        difficulty: "hard",
        seconds: 120,
      },
      {
        id: "fallback-hard-2",
        prompt:
          "What strategies would you use to improve the performance of a large-scale React application?",
        difficulty: "hard",
        seconds: 120,
      },
    ],

    "backend developer": [
      {
        id: "fallback-easy-1",
        prompt:
          "What is the difference between authentication and authorization?",
        difficulty: "easy",
        seconds: 30,
      },
      {
        id: "fallback-easy-2",
        prompt:
          "What is a REST API and what are its common HTTP methods?",
        difficulty: "easy",
        seconds: 30,
      },
      {
        id: "fallback-medium-1",
        prompt:
          "How would you design an API that handles validation and errors consistently?",
        difficulty: "medium",
        seconds: 60,
      },
      {
        id: "fallback-medium-2",
        prompt:
          "What techniques can you use to improve database query performance?",
        difficulty: "medium",
        seconds: 60,
      },
      {
        id: "fallback-hard-1",
        prompt:
          "How would you design a backend system that can handle a large increase in traffic?",
        difficulty: "hard",
        seconds: 120,
      },
      {
        id: "fallback-hard-2",
        prompt:
          "How would you design a reliable backend architecture for a distributed application?",
        difficulty: "hard",
        seconds: 120,
      },
    ],
  }

  // Try exact role first
  if (roleQuestions[normalizedRole]) {
    return roleQuestions[normalizedRole]
  }

  // Try partial role matching
  const matchedKey = Object.keys(roleQuestions).find(
    (key) =>
      normalizedRole.includes(key) ||
      key.includes(normalizedRole)
  )

  if (matchedKey) {
    return roleQuestions[matchedKey]
  }

  // Generic fallback
  return [
    {
      id: "fallback-generic-easy-1",
      prompt:
        `What are the most important fundamentals a professional ${role} should understand?`,
      difficulty: "easy",
      seconds: 30,
    },
    {
      id: "fallback-generic-easy-2",
      prompt:
        `What tools and techniques do you commonly use as a ${role}?`,
      difficulty: "easy",
      seconds: 30,
    },
    {
      id: "fallback-generic-medium-1",
      prompt:
        `Describe a challenging problem you might face as a ${role} and how you would approach solving it.`,
      difficulty: "medium",
      seconds: 60,
    },
    {
      id: "fallback-generic-medium-2",
      prompt:
        `How would you evaluate whether your work as a ${role} is successful?`,
      difficulty: "medium",
      seconds: 60,
    },
    {
      id: "fallback-generic-hard-1",
      prompt:
        `How would you approach a complex project where you need to balance quality, time, and user requirements as a ${role}?`,
      difficulty: "hard",
      seconds: 120,
    },
    {
      id: "fallback-generic-hard-2",
      prompt:
        `How would you improve the overall process and quality of a project in your role as a ${role}?`,
      difficulty: "hard",
      seconds: 120,
    },
  ]
}

// ============================================================
// FALLBACK AI EVALUATION
// ============================================================

function getFallbackEvaluation(
  answer: string
): {
  score: number
  correction: string
  feedback: string
} {
  return {
    score: 0,

    correction: answer,

    feedback:
      "AI evaluation is temporarily unavailable. Your answer has been saved and the interview will continue. Your response can be reviewed later when AI evaluation is available.",
  }
}

// ============================================================
// PAGE
// ============================================================

export default function InterviewPage() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const role = searchParams.get("role")

  // ============================================================
  // STATE
  // ============================================================

  const [interview, setInterview] =
    useState<Interview | null>(null)

  const [currentQuestion, setCurrentQuestion] =
    useState("")

  const [answer, setAnswer] =
    useState("")

  const [summary, setSummary] =
    useState("")

  const [isSpeaking, setIsSpeaking] =
    useState(false)

  const [isRecording, setIsRecording] =
    useState(false)

  const [isPaused, setIsPaused] =
    useState(false)

  const [loading, setLoading] =
    useState(true)

  const [error, setError] =
    useState("")

  // ============================================================
  // REFS
  // ============================================================

  const changingQuestionRef =
    useRef(false)

  const interviewRef =
    useRef<Interview | null>(null)

  const mountedRef =
    useRef(true)

  // ============================================================
  // KEEP INTERVIEW REF UPDATED
  // ============================================================

  useEffect(() => {
    interviewRef.current = interview
  }, [interview])

  // ============================================================
  // TEXT TO SPEECH
  // ============================================================

  const speakQuestion =
    useCallback(
      (text: string) => {
        if (!text) {
          return
        }

        if (
          typeof window ===
          "undefined" ||
          !window.speechSynthesis
        ) {
          return
        }

        window.speechSynthesis.cancel()

        setIsSpeaking(true)

        const utterance =
          new SpeechSynthesisUtterance(
            text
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

        utterance.onstart = () => {
          console.log(
            "🔊 AI speaking:",
            text
          )
        }

        utterance.onend = () => {
          console.log(
            "🔊 AI finished speaking"
          )

          if (
            mountedRef.current
          ) {
            setIsSpeaking(false)
          }
        }

        utterance.onerror = (
          event
        ) => {
          const errorCode =
            (event as SpeechSynthesisErrorEvent)?.error

          if (
            errorCode !== "interrupted" &&
            errorCode !== "canceled"
          ) {
            console.warn(
              "Speech synthesis warning:",
              errorCode || "unavailable"
            )
          }

          if (
            mountedRef.current
          ) {
            setIsSpeaking(false)
          }
        }

        window.speechSynthesis.speak(
          utterance
        )
      },
      []
    )

  // ============================================================
  // GENERATE QUESTIONS THROUGH API
  // ============================================================

  const generateQuestionsFromAI =
    useCallback(
      async (
        interviewRole: string
      ) => {
        try {
          console.log(
            `🤖 Requesting AI questions for: ${interviewRole}`
          )

          const response =
            await fetch(
              "/api/interview",
              {
                method: "POST",

                headers: {
                  "Content-Type":
                    "application/json",
                },

                body: JSON.stringify({
                  action:
                    "generateQuestions",

                  role:
                    interviewRole,
                }),
              }
            )

          let data: any = null

          try {
            data =
              await response.json()
          } catch {
            console.warn(
              "⚠️ Interview API returned invalid JSON."
            )
          }

          // ======================================================
          // AI FAILED
          // ======================================================

          if (
            !response.ok ||
            !Array.isArray(
              data?.questions
            )
          ) {
            console.warn(
              "⚠️ AI question generation failed."
            )

            console.warn(
              data?.error ||
                "Unknown AI error"
            )

            console.log(
              "🟡 Using fallback interview questions."
            )

            return getFallbackQuestions(
              interviewRole
            )
          }

          console.log(
            `✅ AI generated ${data.questions.length} questions`
          )

          return data.questions
        } catch (error) {
          console.error(
            "❌ Question generation request failed:",
            error
          )

          console.log(
            "🟡 Continuing with fallback questions."
          )

          return getFallbackQuestions(
            interviewRole
          )
        }
      },
      []
    )

  // ============================================================
  // LOAD / CREATE INTERVIEW
  // ============================================================

  useEffect(() => {
    if (!role) {
      setError(
        "No interview role was provided."
      )

      setLoading(false)

      return
    }

    mountedRef.current = true

    const startInterview =
      async () => {
        const user =
          authDB.getCurrentUser()

        if (!user) {
          router.push("/login")
          return
        }

        try {
          setLoading(true)
          setError("")

          // ==================================================
          // CHECK EXISTING INTERVIEW
          // ==================================================

          const forceNew =
            typeof window !== "undefined" &&
            sessionStorage.getItem("startNewInterview") === "true"

          if (forceNew) {
            sessionStorage.removeItem("startNewInterview")
          }

          let existingInterview =
            interviewDB.getByCandidateId(
              user.id
            )

          if (
            forceNew &&
            existingInterview &&
            (existingInterview.status === "in-progress" ||
              existingInterview.status === "pending")
          ) {
            interviewDB.update(existingInterview.id, {
              ...existingInterview,
              status: "completed",
            })
            existingInterview = null
          }

          // ==================================================
          // CONTINUE EXISTING INTERVIEW
          // ==================================================

          if (
            existingInterview &&
            existingInterview.status ===
              "in-progress"
          ) {
            if (
              !mountedRef.current
            ) {
              return
            }

            setInterview(
              existingInterview
            )

            interviewRef.current =
              existingInterview

            const index =
              existingInterview.currentQuestionIndex

            if (
              existingInterview.questions
                .length > 0 &&
              index >= 0 &&
              index <
                existingInterview
                  .questions.length
            ) {
              const question =
                existingInterview
                  .questions[index].text

              setCurrentQuestion(
                question
              )

              setTimeout(() => {
                if (
                  mountedRef.current
                ) {
                  speakQuestion(
                    question
                  )
                }
              }, 500)
            }

            setLoading(false)

            return
          }

          // ==================================================
          // START PENDING INTERVIEW
          // ==================================================

          if (
            existingInterview &&
            existingInterview.status ===
              "pending"
          ) {
            const startedInterview:
              Interview = {
              ...existingInterview,

              status:
                "in-progress",
            }

            interviewDB.update(
              existingInterview.id,
              startedInterview
            )

            if (
              !mountedRef.current
            ) {
              return
            }

            setInterview(
              startedInterview
            )

            interviewRef.current =
              startedInterview

            const index =
              startedInterview
                .currentQuestionIndex

            if (
              startedInterview.questions
                .length > 0 &&
              index >= 0 &&
              index <
                startedInterview
                  .questions.length
            ) {
              const question =
                startedInterview
                  .questions[index].text

              setCurrentQuestion(
                question
              )

              setTimeout(() => {
                if (
                  mountedRef.current
                ) {
                  speakQuestion(
                    question
                  )
                }
              }, 500)
            }

            setLoading(false)

            return
          }

          // ==================================================
          // GENERATE NEW INTERVIEW
          // ==================================================

          console.log(
            "🎯 Starting new interview for:",
            role
          )

          const aiQuestions =
            await generateQuestionsFromAI(
              role
            )

          if (
            !mountedRef.current
          ) {
            return
          }

          const questions =
            aiQuestions.map(
              (
                q: {
                  id?: string
                  prompt: string
                  difficulty:
                    | "easy"
                    | "medium"
                    | "hard"
                  seconds: number
                },
                index: number
              ) => ({
                id:
                  q.id ||
                  `question-${Date.now()}-${index}`,

                text:
                  q.prompt,

                difficulty:
                  q.difficulty,

                timeLimit:
                  q.seconds,
              })
            )

          if (
            questions.length === 0
          ) {
            setError(
              "Unable to prepare interview questions."
            )

            setLoading(false)

            return
          }

          // ==================================================
          // CREATE INTERVIEW
          // ==================================================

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

          interviewRef.current =
            newInterview

          setCurrentQuestion(
            questions[0].text
          )

          setAnswer("")
          setSummary("")
          setError("")

          // ==================================================
          // SPEAK FIRST QUESTION
          // ==================================================

          setTimeout(() => {
            if (
              mountedRef.current
            ) {
              speakQuestion(
                questions[0].text
              )
            }
          }, 500)
        } catch (error) {
          console.error(
            "Failed to start interview:",
            error
          )

          if (
            !mountedRef.current
          ) {
            return
          }

          setError(
            error instanceof Error
              ? error.message
              : "Failed to start interview. Please try again."
          )
        } finally {
          if (
            mountedRef.current
          ) {
            setLoading(false)
          }
        }
      }

    startInterview()

    return () => {
      mountedRef.current =
        false

      if (
        typeof window !==
          "undefined" &&
        window.speechSynthesis
      ) {
        window.speechSynthesis.cancel()
      }
    }
  }, [
    role,
    router,
    speakQuestion,
    generateQuestionsFromAI,
  ])

  // ============================================================
  // AI EVALUATION
  //
  // IMPORTANT:
  // This function is intentionally independent from
  // moving to the next question.
  // ============================================================

  const evaluateAnswer =
    async (
      question: string,
      answerText: string
    ): Promise<{
      score: number
      correction: string
      feedback: string
    }> => {
      if (!role) {
        return getFallbackEvaluation(
          answerText
        )
      }

      try {
        console.log(
          "🤖 Background AI evaluation started..."
        )

        const response =
          await fetch(
            "/api/interview",
            {
              method: "POST",

              headers: {
                "Content-Type":
                  "application/json",
              },

              body: JSON.stringify({
                // IMPORTANT:
                // Route expects "evaluate"
                action: "evaluate",

                role,

                question,

                answer:
                  answerText,
              }),
            }
          )

        let data: any = null

        try {
          data =
            await response.json()
        } catch {
          console.warn(
            "⚠️ Invalid evaluation response."
          )
        }

        // ======================================================
        // AI FAILED
        // ======================================================

        if (
          !response.ok
        ) {
          console.warn(
            "⚠️ AI evaluation unavailable:",
            data?.error
          )

          return getFallbackEvaluation(
            answerText
          )
        }

        // ======================================================
        // VALIDATE RESPONSE
        // ======================================================

        const evaluation =
          data?.evaluation

        if (
          !evaluation
        ) {
          console.warn(
            "⚠️ AI returned no evaluation."
          )

          return getFallbackEvaluation(
            answerText
          )
        }

        const score =
          Number(
            evaluation.score
          )

        const correction =
          typeof evaluation
            .correction ===
          "string"
            ? evaluation.correction.trim()
            : answerText

        const feedback =
          typeof evaluation
            .feedback ===
          "string"
            ? evaluation.feedback.trim()
            : "AI evaluation completed."

        console.log(
          "✅ Background evaluation completed:",
          score
        )

        return {
          score:
            Number.isFinite(
              score
            )
              ? Math.max(
                  0,
                  Math.min(
                    100,
                    score
                  )
                )
              : 0,

          correction,

          feedback,
        }
      } catch (error) {
        console.error(
          "❌ Background evaluation failed:",
          error
        )

        // VERY IMPORTANT:
        // Never block the interview because
        // Gemini failed.

        return getFallbackEvaluation(
          answerText
        )
      }
    }

  // ============================================================
  // SAVE AI EVALUATION IN BACKGROUND
  // ============================================================

  const saveBackgroundEvaluation =
    async (
      interviewId: string,
      questionId: string,
      questionIndex: number,
      questionText: string,
      candidateAnswer: string
    ) => {
      try {
        console.log(
          `🔄 Evaluating question ${questionIndex + 1} in background...`
        )

        const evaluation =
          await evaluateAnswer(
            questionText,
            candidateAnswer
          )

        // ======================================================
        // GET LATEST INTERVIEW
        // ======================================================

        const latestInterview =
          interviewDB.getById(interviewId)

        if (
          !latestInterview ||
          latestInterview.id !==
            interviewId
        ) {
          console.warn(
            "⚠️ Interview changed before evaluation completed."
          )

          return
        }

        const questionIndexInLatest =
          latestInterview.questions.findIndex(
            (q: any) =>
              q.id === questionId
          )

        if (
          questionIndexInLatest ===
          -1
        ) {
          return
        }

        // ======================================================
        // UPDATE EVALUATED QUESTION
        // ======================================================

        const updatedQuestions =
          [
            ...latestInterview.questions,
          ]

        const existingQuestion =
          updatedQuestions[
            questionIndexInLatest
          ]

        updatedQuestions[
          questionIndexInLatest
        ] = {
          ...existingQuestion,

          answer:
            candidateAnswer,

          score:
            evaluation.score,

          correction:
            evaluation.correction,

          feedback:
            evaluation.feedback,

          summary:
            evaluation.feedback,

          answeredAt:
            existingQuestion
              .answeredAt ||
            new Date().toISOString(),

          evaluationStatus:
            evaluation.score > 0
              ? "completed"
              : "unavailable",
        }

        // ======================================================
        // CALCULATE TOTAL SCORE FROM
        // ALL COMPLETED AI EVALUATIONS
        // ======================================================

        const totalScore =
          updatedQuestions.reduce(
            (
              total: number,
              q: any
            ) => {
              return (
                total +
                (typeof q.score ===
                "number"
                  ? q.score
                  : 0)
              )
            },
            0
          )

        const updatedInterview:
          Interview = {
          ...latestInterview,

          questions:
            updatedQuestions,

          totalScore,

          chatHistory:
            latestInterview.chatHistory,
        }

        interviewDB.update(
          interviewId,
          updatedInterview
        )

        // ======================================================
        // UPDATE UI ONLY IF STILL ON PAGE
        // ======================================================

        if (
          mountedRef.current
        ) {
          setInterview(
            updatedInterview
          )

          // Do NOT replace the current question.
          // Only show evaluation information if
          // the evaluated question is still relevant.
          if (
            latestInterview
              .currentQuestionIndex ===
            questionIndexInLatest
          ) {
            setSummary(
              evaluation.feedback
            )
          }
        }

        console.log(
          `✅ Evaluation saved for question ${questionIndex + 1}`
        )
      } catch (error) {
        console.error(
          "❌ Failed to save background evaluation:",
          error
        )

        // Do nothing.
        // The interview must continue even
        // if background evaluation fails.
      }
    }

  // ============================================================
  // NEXT QUESTION
  //
  // IMPORTANT FLOW:
  //
  // 1. Save answer immediately
  // 2. Move to next question immediately
  // 3. Start AI evaluation in background
  //
  // Gemini NEVER blocks the next question.
  // ============================================================

  const handleNextQuestion =
    async () => {
      const currentInterview =
        interviewRef.current

      const currentAnswer =
        answer.trim()

      if (
        !currentInterview ||
        !currentAnswer ||
        loading
      ) {
        return
      }

      // ========================================================
      // STOP SPEECH
      // ========================================================

      if (
        typeof window !==
          "undefined" &&
        window.speechSynthesis
      ) {
        window.speechSynthesis.cancel()
      }

      setIsSpeaking(false)

      changingQuestionRef.current =
        true

      setIsRecording(false)

      // IMPORTANT:
      // We do NOT set loading=true here.
      // The next question should appear immediately.
      setError("")

      try {
        // ======================================================
        // CURRENT QUESTION
        // ======================================================

        const currentIndex =
          currentInterview.currentQuestionIndex

        const currentQuestionData =
          currentInterview.questions[
            currentIndex
          ]

        if (
          !currentQuestionData
        ) {
          setError(
            "Current interview question not found."
          )

          changingQuestionRef.current =
            false

          return
        }

        console.log(
          "================================"
        )

        console.log(
          `📝 Answer submitted for question ${currentIndex + 1}`
        )

        console.log(
          "Question:",
          currentQuestionData.text
        )

        console.log(
          "Answer:",
          currentAnswer
        )

        // ======================================================
        // NEXT INDEX
        // ======================================================

        const nextIndex =
          currentIndex + 1

        const isCompleted =
          nextIndex >=
          currentInterview.questions.length

        // ======================================================
        // INITIAL QUESTION SAVE
        //
        // Save answer BEFORE AI evaluation.
        // ======================================================

        const updatedQuestions =
          [
            ...currentInterview.questions,
          ]

        updatedQuestions[
          currentIndex
        ] = {
          ...updatedQuestions[
            currentIndex
          ],

          answer:
            currentAnswer,

          // AI hasn't finished yet.
          score: 0,

          correction:
            currentAnswer,

          feedback:
            "AI evaluation is being processed in the background.",

          summary:
            "AI evaluation is being processed in the background.",

          answeredAt:
            new Date().toISOString(),

          evaluationStatus:
            "pending",
        }

        // ======================================================
        // UPDATE INTERVIEW POSITION
        // ======================================================

        const updatedInterview:
          Interview = {
          ...currentInterview,

          questions:
            updatedQuestions,

          currentQuestionIndex:
            nextIndex,

          status:
            isCompleted
              ? "completed"
              : "in-progress",

          chatHistory: [
            ...currentInterview.chatHistory,

            // Candidate answer
            {
              id: generateId(),

              role: "user",

              content:
                currentAnswer,

              timestamp:
                new Date().toISOString(),

              metadata: {
                questionId:
                  currentQuestionData.id,

                type: "answer",
              },
            },
          ],
        }

        // ======================================================
        // SAVE IMMEDIATELY
        // ======================================================

        interviewDB.update(
          currentInterview.id,
          updatedInterview
        )

        interviewRef.current =
          updatedInterview

        setInterview(
          updatedInterview
        )

        // ======================================================
        // START BACKGROUND AI EVALUATION
        //
        // DO NOT AWAIT THIS.
        // ======================================================

        void saveBackgroundEvaluation(
          currentInterview.id,
          currentQuestionData.id,
          currentIndex,
          currentQuestionData.text,
          currentAnswer
        )

        // ======================================================
        // INTERVIEW COMPLETED
        // ======================================================

        if (
          isCompleted
        ) {
          console.log(
            "🏁 Final answer submitted."
          )

          /*
           * For the final question, background evaluation
           * may still be running.
           *
           * We wait briefly for evaluation so the results
           * page has a better chance of receiving the score.
           *
           * If Gemini is unavailable, we still redirect.
           */

          setSummary(
            "Your final answer has been submitted. Preparing your results..."
          )

          setTimeout(() => {
            if (
              mountedRef.current
            ) {
              router.push(
                `/results?interviewId=${currentInterview.id}`
              )
            }
          }, 1200)

          return
        }

        // ======================================================
        // NEXT QUESTION
        //
        // THIS HAPPENS IMMEDIATELY.
        // ======================================================

        const nextQuestion =
          updatedQuestions[
            nextIndex
          ]

        if (
          !nextQuestion
        ) {
          setError(
            "Next interview question not found."
          )

          changingQuestionRef.current =
            false

          return
        }

        console.log(
          "================================"
        )

        console.log(
          `➡️ Moving immediately to question ${nextIndex + 1}`
        )

        console.log(
          "Next question:",
          nextQuestion.text
        )

        // ======================================================
        // HUMAN-LIKE AI INTERVIEWER REACTION
        // ======================================================

        let interviewerReaction =
          "Okay, got it — that makes sense. Let's move on to the next question."

        try {
          const reactionController = new AbortController()
          const timeoutId = window.setTimeout(
            () => reactionController.abort(),
            4500
          )

          const reactionRes = await fetch("/api/interview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: reactionController.signal,
            body: JSON.stringify({
              action: "respond",
              role: role || "Software Engineer",
              question: currentQuestionData.text,
              answer: currentAnswer,
              isLastQuestion: false,
            }),
          })

          window.clearTimeout(timeoutId)

          if (reactionRes.ok) {
            const reactionData = (await reactionRes.json()) as {
              reply?: string
            }
            if (reactionData.reply?.trim()) {
              interviewerReaction = reactionData.reply.trim()
            }
          }
        } catch {
          // Use natural fallback reaction if request times out
        }

        // ======================================================
        // CLEAR OLD ANSWER
        // ======================================================

        setAnswer("")

        setSummary(interviewerReaction)

        setError("")

        // ======================================================
        // SHOW NEXT QUESTION IMMEDIATELY
        // ======================================================

        setCurrentQuestion(
          nextQuestion.text
        )

        // ======================================================
        // SPEAK REACTION + NEXT QUESTION
        // ======================================================

        setTimeout(() => {
          if (
            !mountedRef.current
          ) {
            return
          }

          changingQuestionRef.current =
            false

          if (
            typeof window !==
              "undefined" &&
            window.speechSynthesis
          ) {
            window.speechSynthesis.cancel()
          }

          speakQuestion(
            `${interviewerReaction} ${nextQuestion.text}`
          )
        }, 200)
      } catch (error) {
        console.error(
          "Failed to move to next question:",
          error
        )

        changingQuestionRef.current =
          false

        /*
         * Even if something unexpected happens,
         * don't expose raw Gemini errors to the
         * candidate.
         */

        setError(
          "Your answer was saved, but there was a temporary issue moving to the next question."
        )
      }
    }

  // ============================================================
  // PAUSE
  // ============================================================

  const handlePause =
    () => {
      if (
        typeof window !==
          "undefined" &&
        window.speechSynthesis
      ) {
        window.speechSynthesis.cancel()
      }

      setIsSpeaking(false)

      setIsPaused(true)

      setIsRecording(false)
    }

  // ============================================================
  // RESUME
  // ============================================================

  const handleResume =
    () => {
      setIsPaused(false)

      if (
        !currentQuestion
      ) {
        return
      }

      setTimeout(() => {
        if (
          mountedRef.current
        ) {
          speakQuestion(
            currentQuestion
          )
        }
      }, 300)
    }

  // ============================================================
  // LOADING SCREEN
  // ============================================================

  if (
    loading &&
    !interview
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-white shadow-sm">
            <img src="/logo.jpg" alt="PrepAI" className="size-full object-cover" />
          </div>
          <h1 className="text-xl font-semibold">
            Preparing your <span className="text-sky-500">interview...</span>
          </h1>

          <p className="mt-2 text-muted-foreground">
            Preparing personalized
            questions for{" "}
            {role ||
              "your role"}
            .
          </p>
        </div>
      </main>
    )
  }

  // ============================================================
  // ERROR SCREEN
  // ============================================================

  if (
    error &&
    !interview
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <div className="max-w-lg text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-white shadow-sm">
            <img src="/logo.jpg" alt="PrepAI" className="size-full object-cover" />
          </div>
          <h1 className="text-xl font-semibold">
            Unable to start <span className="text-sky-500">interview</span>
          </h1>

          <p className="mt-3 text-destructive">
            {error}
          </p>

          <button
            onClick={() =>
              router.push(
                "/interview/analysis"
              )
            }
            className="mt-5 rounded-md bg-primary px-5 py-2 text-primary-foreground"
          >
            Back to Analysis
          </button>
        </div>
      </main>
    )
  }

  // ============================================================
  // INTERVIEW UI
  // ============================================================

  if (
    interview &&
    interview.status !==
      "completed"
  ) {
    return (
      <main className="min-h-dvh lg:h-dvh lg:overflow-hidden">
        <PracticeSession
          interview={
            interview
          }

          currentQuestion={
            currentQuestion
          }

          answer={
            answer
          }

          setAnswer={
            setAnswer
          }

          summary={
            summary
          }

          error={
            error
          }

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

          onBack={() => {
            if (typeof window !== "undefined" && window.speechSynthesis) {
              window.speechSynthesis.cancel()
            }
            setIsSpeaking(false)
            setIsRecording(false)
            router.push("/interview/analysis")
          }}

          onEndInterview={() => {
            if (typeof window !== "undefined" && window.speechSynthesis) {
              window.speechSynthesis.cancel()
            }
            setIsSpeaking(false)
            setIsRecording(false)
            const active = interviewRef.current || interview
            if (active) {
              interviewDB.update(active.id, {
                ...active,
                status: "completed",
                completedAt: new Date().toISOString(),
              })
              router.push(`/results?interviewId=${active.id}`)
            } else {
              router.push("/dashboard")
            }
          }}
        />
      </main>
    )
  }

  // ============================================================
  // COMPLETED
  // ============================================================

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center overflow-hidden rounded-xl border border-border/80 bg-white shadow-sm">
          <img src="/logo.jpg" alt="PrepAI" className="size-full object-cover" />
        </div>
        <h1 className="text-xl font-semibold">
          Interview <span className="text-sky-500">completed</span>
        </h1>

        <p className="mt-2 text-muted-foreground">
          Preparing your results...
        </p>
      </div>
    </main>
  )
}