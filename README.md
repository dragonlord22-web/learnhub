# Learn Hub

Lecture materials, AI practice questions, an AI study assistant, progress tracking and a lecturer dashboard.

Stack: Next.js 15 (App Router), Supabase (auth, Postgres, row-level security), Anthropic API.

## Setup

1. Create a Supabase project.
2. Open the SQL editor and run `supabase/schema.sql`.
3. In Supabase, go to Authentication and decide if email confirmation stays on. For quick testing, turn it off.
4. Copy `.env.example` to `.env.local` and fill in the four values.
5. Install and run:

```
npm install
npm run dev
```

6. Open http://localhost:3000. Create one lecturer account and one student account.

## Test flow

1. Lecturer: create a course, upload a PDF, Word or PowerPoint file, generate questions, publish them.
2. Student: join with the course code, practise, ask the assistant, open My progress.
3. Lecturer: open the Dashboard to see scores and weak topics.

## How privacy works

- Every table has row-level security. Students read only their own attempts. Lecturers read attempts only for their own courses.
- Students see only published questions of courses they joined.
- The AI receives course text and the question. It never receives student names or emails.
- The Anthropic key stays on the server in the API routes.

## Known gaps before a university pilot

- Anyone picks "lecturer" at sign-up. Add an invite code or admin approval.
- Scanned PDFs need OCR.
- Material text is capped at 120,000 characters.
- Add rate limits on the AI routes to control cost.
- Add a data export and delete option for students.
- "German-type" questions are a matching placeholder until the format is confirmed.
- This code has not been run. Expect small fixes on first launch.
