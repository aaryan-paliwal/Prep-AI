# PrepAI — AI Interview Assistant

An AI-powered mock interview platform that parses candidate resumes, generates role-specific technical questions with Google Gemini, evaluates answers in real time, and surfaces performance analytics on an interviewer dashboard.

## Key Features

- **Resume Analysis (`/interview/analysis`)**: Upload `.pdf` or `.txt` resumes to extract contact details, skills, education, and predicted job role via `/api/ml`.
- **Adaptive AI Interviews (`/interview`)**: Generates 6 role-tailored questions (2 Easy, 2 Medium, 2 Hard) using **Google Gemini (`gemini-2.5-flash`)** with automatic retry on transient errors and a built-in fallback question bank.
- **Real-Time Answer Evaluation & Results (`/results`)**: Evaluates candidate responses with scores, ideal answers, and actionable feedback, polling live until all background evaluations complete.
- **Practice Mode (`/practice`)**: Voice-assisted (Web Speech API) and text-based practice sessions with instant feedback.
- **Interviewer Dashboard (`/dashboard`)**: Searchable candidate leaderboard with Easy/Medium/Hard score breakdowns.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling & UI | Tailwind CSS v4, Radix UI, Lucide Icons, GSAP |
| AI Engine | Google Gemini (`@google/generative-ai`, `gemini-2.5-flash`) |
| Resume ML | External ML classification endpoint via `/api/ml` |
| Persistence | Browser `localStorage` & `sessionStorage` |

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env.local` and add your Google Gemini API key:
   ```bash
   cp .env.example .env.local
   ```
   ```env
   GOOGLE_AI_API_KEY=your_google_ai_api_key_here
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

4. **Demo Resumes:**
   Sample resumes for 6 roles (`Frontend Developer`, `Backend Developer`, `Full Stack Developer`, `Data Scientist`, `ML Engineer`, `UI/UX Designer`) are included in `demo-resumes/`.

## Scripts

- `npm run dev` — Start local development server
- `npm run build` — Create production build and run TypeScript checks
- `npm run start` — Start production server
- `npm run lint` — Run ESLint

## License

This project is licensed under the [MIT License](LICENSE).
