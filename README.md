# Learn Hub

Lecture materials, AI practice questions, an AI study assistant, progress tracking and a lecturer dashboard.

Stack: Next.js 15, PostgreSQL, Anthropic API. No third-party auth or database service. Runs on Railway.

## Deploy on Railway

1. Push this repo to GitHub.
2. In Railway, create a new project and add a PostgreSQL database.
3. Add a service from this GitHub repo.
4. Open the service Variables and add:
   - DATABASE_URL: use the reference `${{Postgres.DATABASE_URL}}`
   - SESSION_SECRET: a long random string, 32 or more characters
   - GEMINI_API_KEY: a free key from aistudio.google.com/apikey (for testing)
   - Later, switch to Claude: add ANTHROPIC_API_KEY and set AI_PROVIDER=anthropic
   - LECTURER_CODE: optional. If set, people need it to sign up as a lecturer.
5. Open Settings, then Networking, and click Generate Domain.

The build and start commands create the database tables. You run no SQL by hand.

## Run on your computer

```
cp .env.example .env.local   # fill in the values
npm install
npm run migrate
npm run dev
```

You need a local PostgreSQL database for DATABASE_URL.

## Test flow

1. Create a lecturer account. Create a course. Upload a PDF, Word or PowerPoint file. Generate questions. Publish them.
2. Create a student account in another browser. Join with the course code. Practise. Ask the assistant. Open My progress.
3. Back as lecturer, open the Dashboard.

## How access works

- Every API route checks the signed-in user. Lecturers reach only their own courses.
- Students see only courses they joined and only published questions.
- A student reads only their own scores. Lecturers read class scores for their own courses.
- Passwords are hashed with bcrypt. Sessions are signed cookies, httpOnly.
- The AI receives course text and the question. It never receives student names or emails.
- The Anthropic key stays on the server.

## Known gaps before a university pilot

- Set LECTURER_CODE, or anyone can sign up as a lecturer.
- Scanned PDFs need OCR.
- Material text is capped at 120,000 characters.
- Add rate limits on sign-in and the AI routes.
- Add password reset and email confirmation.
- Add a data export and delete option for students.
- "German-type" questions are a matching placeholder until the format is confirmed.
- This code has not been run. Expect small fixes on first launch.

## Deploy on Vercel with Neon (no computer needed)

1. Create a free Neon project. Copy the connection string.
2. Import this GitHub repo in Vercel.
3. Add these variables before the first deploy: DATABASE_URL (the Neon string), DATABASE_SSL=true, SESSION_SECRET, GEMINI_API_KEY, and optionally LECTURER_CODE.
4. Deploy. The build creates the tables in Neon.

## AI providers

The app picks a provider with AI_PROVIDER, or uses the first key it finds.

- gemini: free tier for testing. Uses GEMINI_API_KEY.
- groq: free tier, fast, small token limits. Uses GROQ_API_KEY.
- openrouter: free models, low daily limits. Uses OPENROUTER_API_KEY and usually needs AI_MODEL.
- anthropic: Claude, for production. Uses ANTHROPIC_API_KEY.

Free tiers often use prompts to train models. Test with sample notes only. Use Claude before real students and real lecture files.

To switch to Claude: add ANTHROPIC_API_KEY, set AI_PROVIDER=anthropic, redeploy.
