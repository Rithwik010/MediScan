# 🎤 MediScan — Interview Demo Script (~4 min)

> **Demo URL: http://localhost:8000/index.html** — NOT `index-modern.html` (that's an incomplete React experiment).

---

## ⏱️ Pre-flight (do this 15 min before)

```bash
# Terminal 1 — NLP service
cd nlp-service && python3 lightweight_service.py     # :5001

# Terminal 2 — Backend
cd backend && npm start                              # :3001

# Terminal 3 — Frontend
cd frontend && python3 -m http.server 8000           # :8000
```

Verify before you present:
```bash
curl http://localhost:3001/api/health     # expect {"success":true,...}
curl http://localhost:5001/health
```

- [ ] Browser open at `http://localhost:8000/index.html`, zoomed to ~110%
- [ ] Logged in already (don't burn demo time on auth)
- [ ] A sample PDF medical report on your desktop, ready to drag
- [ ] Chat cleared, dark mode set how you like it
- [ ] **Internet works** — React/Leaflet/fonts load from CDN, and the AI + maps are live API calls

---

## 🎬 The 4 beats

### Beat 1 — Framing (30s, no clicking)
> "MediScan is a full-stack AI health assistant. The problem I focused on: symptom-checker apps either give you a scary list of everything, or they're a thin ChatGPT wrapper. I wanted something that behaves like an actual clinician — asks follow-up questions before concluding — and that works for non-English speakers in India."

**Say the stack out loud:** Node/Express + MongoDB Atlas, Claude 3.5 Sonnet via OpenRouter, and a Python RAG service over an Indian medical knowledge base.

---

### Beat 2 — The clinical interview (90s) ⭐ *your strongest beat*

Type a **deliberately vague** symptom — this is the point:
> `I've had a headache and mild fever for three days`

**What to point at while it streams:**
- The response **streams token-by-token** — `POST /api/chat/stream`, not a blocking request.
- It **asks follow-up questions** instead of dumping a diagnosis.

Answer one follow-up, let it narrow down.

> "This is a deliberate design choice. The system prompt enforces a clinical interview loop — it has to gather before it concludes. That's what stops it being a symptom-Googler that tells everyone they have cancer."

**Then switch the language dropdown to हिंदी** and ask the same thing.
> "Same model, same session — a language directive injected at the top of the system prompt at highest priority. English, Hindi, Tamil, Telugu."

---

### Beat 3 — Report analysis + hospitals (60s)

**Drag a PDF lab report** onto the drop zone → Analyze.
> "The backend parses the PDF with `pdf-parse` and sends the extracted text to Claude. If you're logged in, it uses `analyze-with-context` — your stored profile and history go in, so the reading is interpreted against *your* baseline, not a generic range."

**Then Hospitals tab** → "Use current location."
> "Hospitals come from OpenStreetMap — Overpass for the search, Nominatim for geocoding — rendered with Leaflet."

*(Optional flex if asked why not Google Maps: "No API key or billing needed, and OSM's hospital coverage in India is solid. There's a SerpAPI-backed route on the server too if I needed Google's ratings data.")*

---

### Beat 4 — Engineering close (45s)

Don't demo this — *say* it. This is what separates you.

> "Two things I'd point out under the hood. First, the AI isn't answering raw — a Python service retrieves from a medical knowledge base using Qdrant vector search plus BM25, and that grounds the response. It's lazy-loaded, so if the vector DB is down the app degrades instead of crashing.
>
> Second, security: Helmet headers, rate limiting, `express-mongo-sanitize` for NoSQL injection, `express-validator`, Firebase Admin token verification on protected routes, and the server fails fast at boot if required secrets are missing. The frontend never hardcodes Firebase keys — it fetches them from `/api/config/firebase`."

---

## 🛡️ Hard questions — have these ready

**"Is there any testing?"**
> "No automated tests — that was a conscious hackathon-timeline tradeoff, and it's the first thing I'd add. Jest plus Supertest on the controllers and services, starting with auth and the chat pipeline, then a retrieval-accuracy eval for the RAG layer."

**"Why two frontends? What's `index-modern.html`?"**
> Answer honestly — don't get caught: "That's a React rewrite I started and didn't finish. The shipped app is vanilla JS. I left it in the repo rather than pretending it isn't there, but it's not the product." *(Or delete it before the interview — see below.)*

**"What happens if the AI gives dangerous advice?"**
> "Medical disclaimer in the UI and in the system prompt, the model is instructed to escalate to emergency care on red-flag symptoms, and it's framed as informational — never diagnostic. If I productionized this, that's the hardest problem, and it'd need clinician review and a hard-coded red-flag classifier ahead of the LLM, not just prompt instructions."

**"How do you handle conversation memory / cost?"**
> "Conversations are persisted in MongoDB by `sessionId`. General mode is stateless for privacy; Personal mode loads profile + history into context. At scale I'd need to summarize old turns rather than resending the full transcript — right now context grows linearly and so does cost."

**"Why OpenRouter instead of calling Anthropic directly?"**
> "One OpenAI-compatible interface, so I can swap models with an env var (`OPENROUTER_MODEL`) without touching code. Useful when I was comparing output quality."

---

## ⚠️ If something breaks live

- **AI doesn't respond** → check backend terminal for an OpenRouter 401/429. Say: "Looks like a rate limit — let me show you the code path instead," then open [`aiService.js`](backend/services/aiService.js). *Reading your own code confidently recovers most of the lost points.*
- **Map is blank** → browser blocked location. Type a city into the location box instead. **Practice this fallback.**
- **Total failure** → pivot to architecture. Walk `server.js` → route → controller → service. Panels care more that you can explain a system than that a demo runs.

---

## 🔑 The one-liner to land

> "The interesting engineering wasn't calling an LLM — it was making it behave like a clinician instead of a search engine, and making it degrade safely when a dependency is down."
