# Jackie Jeans — Smart Fit Onboarding

**Live demo:** Deploy to Vercel in ~2 minutes (see below).

## What's inside

| File | Purpose |
|------|---------|
| `pages/index.js` | Home screen — choose Manual or Voice |
| `components/ManualQuiz.js` | Full 10-question form quiz |
| `components/VoiceQuiz.js` | AI voice-guided quiz (Web Speech API) |
| `components/quizData.js` | All quiz data, ranges, brands |
| `styles/globals.css` | Design tokens, typography |

## Deploy to Vercel (fastest path)

1. Push this folder to a new GitHub repo  
2. Go to [vercel.com/new](https://vercel.com/new)  
3. Import the repo — Vercel auto-detects Next.js  
4. Click **Deploy** — live in ~90 seconds

No environment variables needed.

## Local dev

```bash
npm install
npm run dev
# → http://localhost:3000
```

## Voice flow notes

- Uses the **Web Speech API** (SpeechSynthesis + SpeechRecognition)  
- **Best browser:** Chrome on Android, Safari on iOS  
- Requires HTTPS — Vercel provides this automatically  
- All 10 questions are handled by voice with natural parsing  
- After completing either flow, user is redirected to `https://jackie-jeans.vercel.app/` with their full fit profile encoded as a URL parameter

## Design decisions

- **Palette:** Paper `#F7F4EF` + deep denim-thread green `#2E5B4A` — chosen to evoke thread on raw denim, not generic fashion  
- **Type:** Cormorant Garamond (display, fashion-editorial register) + Inter (UI, legible at small sizes)  
- **Signature element:** The stitch-mark progress bar — dashed segments that fill like thread being sewn, grounding the quiz in the physical product  
- Mobile-first, max-width 480px, 100dvh-safe
