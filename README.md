# BriefReady

Turn a messy client project request into a brief everyone agrees on.

Paste a request → BriefReady separates **Confirmed**, **Unclear** and **Missing**,
quoting the client's own words as evidence. It never invents a requirement:
anything not stated is reported as missing and turned into a question for the client.

## Features
- Paste any client chat/email; original wording kept and quoted
- Confirmed deliverables with evidence quotes
- Vague-word flags ("modern", "simple", "ASAP", …) with clarifying questions
- Missing-decision check: deadline, budget, content owner, approver, audience,
  brand assets, platform, revisions, definition of done
- Brief-readiness score
- Editable brief (Markdown) built only from confirmed details
- Deliverables checklist with checkboxes
- Prioritised questions for the client — copy and send as-is
- Copy brief / copy questions / download brief as .md
- Draft auto-saved in the browser (localStorage); nothing is uploaded
- Three built-in examples: vague bakery website, vague logo request, clear brief

## Tech stack
React + TypeScript + Vite + Tailwind CSS. Rule-based review engine
(`src/engine.ts`) — transparent and deterministic, runs fully in the browser,
no API keys, works offline after load.

## Run it
```bash
npm install
npm run dev
```
Open http://localhost:5173

## Test the engine
```bash
node tests/engine.test.mjs
```

## Production build
```bash
npm run build
```
Deploy the `dist/` folder to Vercel or Netlify for a judge-accessible link.

## Author
Ayush Barne · Team Coding Ninjas (solo) · DY Patil Institute of Technology, Pimpri
