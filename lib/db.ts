import type { Candidate } from "@/models/Candidate"
import type { Interview } from "@/models/Interview"
import type { User } from "@/models/User"

const STORAGE_KEYS = {
  AUTH: "interview_assistant_auth",
  USERS: "interview_assistant_users",
  CANDIDATES: "interview_assistant_candidates",
  INTERVIEWS: "interview_assistant_interviews",
  CURRENT_USER: "interview_assistant_current_user",
}

interface StoredUser extends User {
  passwordHash: string
}

function hashPassword(password: string): string {
  // Deterministic non-plaintext hash for client-side localStorage auth
  let hash = 2166136261
  const salted = `prepai:${password}`
  for (let i = 0; i < salted.length; i++) {
    hash ^= salted.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return `h_${(hash >>> 0).toString(16)}`
}

function getStoredUsers(): StoredUser[] {
  if (typeof window === "undefined") return []
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USERS)
    if (raw) {
      const parsed = JSON.parse(raw) as StoredUser[]
      if (Array.isArray(parsed) && parsed.length > 0) return parsed
    }
  } catch {
    // Fall through to seed default demo user
  }

  const demoUsers: StoredUser[] = [
    {
      id: "demo_aarav_mehta",
      email: "aarav.mehta@example.com",
      name: "Aarav Mehta",
      role: "interview",
      createdAt: "2026-01-01T00:00:00.000Z",
      passwordHash: hashPassword("password123"),
    },
  ]
  try {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(demoUsers))
  } catch {
    // Ignore storage quota errors
  }
  return demoUsers
}

function saveStoredUsers(users: StoredUser[]): void {
  if (typeof window === "undefined") return
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users))
}

// Auth operations
export const authDB = {
  login: (email: string, password?: string): User | null => {
    const normalizedEmail = email.trim().toLowerCase()
    const users = getStoredUsers()
    const match = users.find((u) => u.email.toLowerCase() === normalizedEmail)
    if (!match) return null
    if (typeof password === "string" && match.passwordHash !== hashPassword(password)) {
      return null
    }

    const user: User = {
      id: match.id,
      email: match.email,
      name: match.name,
      role: match.role,
      createdAt: match.createdAt,
    }
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user))
    return user
  },

  register: (email: string, name: string, password = ""): User | null => {
    const normalizedEmail = email.trim().toLowerCase()
    const users = getStoredUsers()
    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return null
    }

    const storedUser: StoredUser = {
      id: Date.now().toString(),
      email: normalizedEmail,
      name: name.trim(),
      role: "interview",
      createdAt: new Date().toISOString(),
      passwordHash: hashPassword(password),
    }
    users.push(storedUser)
    saveStoredUsers(users)

    const user: User = {
      id: storedUser.id,
      email: storedUser.email,
      name: storedUser.name,
      role: storedUser.role,
      createdAt: storedUser.createdAt,
    }
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user))
    return user
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER)
  },

  getCurrentUser: (): User | null => {
    if (typeof window === "undefined") return null
    const userStr = localStorage.getItem(STORAGE_KEYS.CURRENT_USER)
    return userStr ? JSON.parse(userStr) : null
  },
}

// Candidate operations
export const candidateDB = {
  getAll: (): Candidate[] => {
    const data = localStorage.getItem(STORAGE_KEYS.CANDIDATES)
    return data ? JSON.parse(data) : []
  },

  getById: (id: string): Candidate | null => {
    const candidates = candidateDB.getAll()
    return candidates.find((c) => c.id === id) || null
  },

  create: (candidate: Omit<Candidate, "id" | "createdAt" | "updatedAt">): Candidate => {
    const candidates = candidateDB.getAll()
    const newCandidate: Candidate = {
      ...candidate,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    candidates.push(newCandidate)
    localStorage.setItem(STORAGE_KEYS.CANDIDATES, JSON.stringify(candidates))
    return newCandidate
  },

  update: (id: string, updates: Partial<Candidate>): Candidate | null => {
    const candidates = candidateDB.getAll()
    const index = candidates.findIndex((c) => c.id === id)
    if (index === -1) return null

    candidates[index] = {
      ...candidates[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    }
    localStorage.setItem(STORAGE_KEYS.CANDIDATES, JSON.stringify(candidates))
    return candidates[index]
  },

  delete: (id: string): boolean => {
    const candidates = candidateDB.getAll()
    const filtered = candidates.filter((c) => c.id !== id)
    if (filtered.length === candidates.length) return false
    localStorage.setItem(STORAGE_KEYS.CANDIDATES, JSON.stringify(filtered))
    return true
  },
}

// Interview operations
export const interviewDB = {
  getAll: (): Interview[] => {
    const data = localStorage.getItem(STORAGE_KEYS.INTERVIEWS)
    return data ? JSON.parse(data) : []
  },

  getById: (id: string): Interview | null => {
    const interviews = interviewDB.getAll()
    return interviews.find((i) => i.id === id) || null
  },

  getByCandidateId: (candidateId: string): Interview | null => {
    const interviews = interviewDB.getAll()
    return interviews.find((i) => i.candidateId === candidateId) || null
  },

  create: (candidateId: string): Interview => {
    const interviews = interviewDB.getAll()

    const newInterview: Interview = {
      id: Date.now().toString(),
      candidateId,
      questions: [],
      currentQuestionIndex: 0,
      totalScore: 0,
      status: "not-started",
      chatHistory: [],
    }
    interviews.push(newInterview)
    localStorage.setItem(STORAGE_KEYS.INTERVIEWS, JSON.stringify(interviews))
    return newInterview
  },

  update: (id: string, updates: Partial<Interview>): Interview | null => {
    const interviews = interviewDB.getAll()
    const index = interviews.findIndex((i) => i.id === id)
    if (index === -1) return null

    interviews[index] = {
      ...interviews[index],
      ...updates,
    }
    localStorage.setItem(STORAGE_KEYS.INTERVIEWS, JSON.stringify(interviews))
    return interviews[index]
  },
}
