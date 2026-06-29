import { useState, useEffect, useRef, useCallback } from 'react'
import { BRANDS, redirectWithProfile } from './quizData'
import styles from './VoiceQuiz.module.css'

// ── VOICE SCRIPT ─────────────────────────────────────────────────────────────
// Each step: id, ask (what AI says), parse type, confirm template, options
const VOICE_STEPS = [
  {
    id: 'height',
    ask: "Let's start with your height — what is it?",
    parse: 'height',
    confirm: (v) => `Got it — ${v}.`,
  },
  {
    id: 'weight',
    ask: "What's your weight in pounds? This is totally optional — just say \"skip\" if you'd prefer not to share.",
    parse: 'number',
    optional: true,
    confirm: (v) => `Thanks — noted.`,
    skip: "No problem at all — moving on.",
  },
  {
    id: 'waist',
    ask: "What's your waist measurement in inches? That's at the narrowest point.",
    parse: 'number',
    confirm: (v) => `Waist ${v} inches — perfect.`,
  },
  {
    id: 'hips',
    ask: "And your hip measurement — at the fullest point, in inches?",
    parse: 'number',
    confirm: (v) => `Hips ${v} inches, got it.`,
  },
  {
    id: 'waistFit',
    ask: "How do you like jeans to fit at the waist — snug, slightly relaxed, or relaxed?",
    parse: 'option',
    options: ['Snug', 'Slightly relaxed', 'Relaxed'],
    confirm: (v) => `${v} at the waist — noted.`,
  },
  {
    id: 'rise',
    ask: "Where should the waistband sit — high rise, mid rise, or low rise?",
    parse: 'option',
    options: ['High rise', 'Mid rise', 'Low rise'],
    confirm: (v) => `${v} — good to know.`,
  },
  {
    id: 'thigh',
    ask: "How should jeans fit through the thighs — fitted, relaxed, or loose?",
    parse: 'option',
    options: ['Fitted', 'Relaxed', 'Loose'],
    confirm: (v) => `${v} through the thigh — great.`,
  },
  {
    id: 'brands',
    ask: "Which denim brands have you bought before? Name as many as you like — Levi's, Madewell, AG Jeans, Paige, and so on.",
    parse: 'brands',
    optional: true,
    confirm: (v) => {
      if (!v || v.length === 0) return "No problem, skipping brand history."
      return `I caught ${v.slice(0, 3).join(', ')}${v.length > 3 ? ` and ${v.length - 3} more` : ''}. Let's note your sizes.`
    },
  },
  {
    id: 'brandSizes',
    ask: (brands) => brands?.length
      ? `For your sizes — say the brand name then your size. For example: "Levi's, size 28." We have ${brands.join(', ')}.`
      : null,
    parse: 'brandSizes',
    confirm: (v) => {
      const entries = Object.entries(v || {})
      if (!entries.length) return "Got it."
      return `Sizes noted for ${entries.map(([b, s]) => `${b} ${s}`).join(', ')}.`
    },
    dependsOn: 'brands',
  },
  {
    id: 'frustration',
    ask: "Last one — what's your biggest fit frustration when buying jeans? Options are: waist gap, hip tightness, wrong length, thigh fit, rise, or other.",
    parse: 'option',
    options: ['Waist gap', 'Hip tightness', 'Wrong length', 'Thigh fit', 'Rise', 'Other'],
    confirm: (v) => `${v} — that's exactly what we'll focus on fixing for you.`,
  },
]

// ── PARSE HELPERS ─────────────────────────────────────────────────────────────
function parseHeight(text) {
  // "five foot six", "5'6", "5 6", "168 cm", "5 feet 6 inches"
  const t = text.toLowerCase()
  const words = { one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,zero:0 }
  let ft = null, inch = null

  // "X foot/feet Y"
  let m = t.match(/(\w+)\s+(?:foot|feet|ft)\s+(\w+)/)
  if (m) {
    ft = words[m[1]] ?? parseInt(m[1])
    inch = words[m[2]] ?? parseInt(m[2])
  }
  // "X'Y" or "XfY"
  if (ft === null) {
    m = t.match(/(\d)\s*['′f]\s*(\d{1,2})/)
    if (m) { ft = parseInt(m[1]); inch = parseInt(m[2]) }
  }
  // just "5 6" or "5 and 6"
  if (ft === null) {
    m = t.match(/(\d)\s+(?:and\s+)?(\d{1,2})/)
    if (m && parseInt(m[1]) >= 4 && parseInt(m[1]) <= 7) {
      ft = parseInt(m[1]); inch = parseInt(m[2])
    }
  }

  if (ft !== null && inch !== null && !isNaN(ft) && !isNaN(inch)) {
    // validate range 4'10" – 6'2"
    if (ft >= 4 && ft <= 6 && inch >= 0 && inch <= 11) {
      return `${ft}'${inch}"`
    }
  }
  return null
}

function parseNumber(text) {
  const t = text.toLowerCase()
    .replace(/about|around|roughly|approximately/g, '')
    .trim()
  const m = t.match(/\d+/)
  return m ? m[0] : null
}

function parseOption(text, options) {
  const t = text.toLowerCase()
  for (const o of options) {
    if (t.includes(o.toLowerCase())) return o
  }
  // partial / first-word match
  for (const o of options) {
    const firstWord = o.split(' ')[0].toLowerCase()
    if (t.includes(firstWord)) return o
  }
  return null
}

function parseBrands(text) {
  const t = text.toLowerCase()
  return BRANDS.filter(b => t.includes(b.toLowerCase()))
}

function parseBrandSizes(text, brands) {
  const result = {}
  const t = text.toLowerCase()
  const sizeRe = /\b(\d{1,2}|xs|xxs|s|m|l|xl|xxl|1x|2x|3x)\b/i
  for (const brand of brands) {
    const bLow = brand.toLowerCase()
    const idx = t.indexOf(bLow)
    if (idx >= 0) {
      const after = t.slice(idx + bLow.length, idx + bLow.length + 40)
      const m = after.match(sizeRe)
      if (m) result[brand] = m[1].toUpperCase()
    }
  }
  return result
}

// ── SPEECH HELPERS ─────────────────────────────────────────────────────────────
function speak(text, { onEnd, voice } = {}) {
  return new Promise(resolve => {
    if (!window.speechSynthesis) { resolve(); return }
    window.speechSynthesis.cancel()
    const utt = new SpeechSynthesisUtterance(text)
    utt.rate = 0.92
    utt.pitch = 1.05
    if (voice) utt.voice = voice
    utt.onend = () => { resolve(); onEnd?.() }
    utt.onerror = () => resolve()
    window.speechSynthesis.speak(utt)
  })
}

function getPreferredVoice() {
  const voices = window.speechSynthesis?.getVoices() || []
  return (
    voices.find(v => /Samantha|Ava|Karen|Moira/i.test(v.name)) ||
    voices.find(v => /en.*(US|GB|AU)/i.test(v.lang) && v.name.toLowerCase().includes('female')) ||
    voices.find(v => /en/i.test(v.lang)) ||
    voices[0] || null
  )
}

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function VoiceQuiz({ onBack }) {
  const [phase, setPhase] = useState('intro') // intro | active | complete
  const [stepIdx, setStepIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const [aiText, setAiText] = useState("Hi! I'm your Jackie Jeans fit guide.")
  const [userText, setUserText] = useState('')
  const [listenState, setListenState] = useState('idle') // idle | listening | processing | speaking
  const [errorMsg, setErrorMsg] = useState('')
  const [retryCount, setRetryCount] = useState(0)
  const recogRef = useRef(null)
  const voiceRef = useRef(null)
  const pendingRef = useRef(null)
  const answersRef = useRef(answers)
  answersRef.current = answers

  // Build active steps (skip brandSizes if no brands)
  const activeSteps = VOICE_STEPS.filter(s => {
    if (s.id === 'brandSizes') return (answers.brands || []).length > 0
    return true
  })

  const currentStep = activeSteps[stepIdx]
  const progress = stepIdx / activeSteps.length

  // Initialise voice on mount
  useEffect(() => {
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices() // trigger load
      window.speechSynthesis.onvoiceschanged = () => {
        voiceRef.current = getPreferredVoice()
      }
      voiceRef.current = getPreferredVoice()
    }
    return () => { window.speechSynthesis?.cancel() }
  }, [])

  const sayAndListen = useCallback(async (text, stepOverride) => {
    setListenState('speaking')
    setAiText(text)
    setUserText('')
    setErrorMsg('')
    await speak(text, { voice: voiceRef.current })
    setListenState('idle')
    // auto-start listening
    startListening(stepOverride)
  }, [])

  function startFlow() {
    setPhase('active')
    const intro = "Hi! I'm your Jackie Jeans fit guide. I'll ask you ten quick questions to find your perfect pair. Let's start."
    sayAndListen(intro + ' ' + activeSteps[0].ask, activeSteps[0])
  }

  function startListening(stepOverride) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SR) {
      setErrorMsg("Voice recognition isn't supported in this browser. Try Chrome on Android or Safari on iOS.")
      return
    }
    const step = stepOverride || currentStep
    const r = new SR()
    r.continuous = false
    r.interimResults = true
    r.lang = 'en-US'
    r.maxAlternatives = 3
    recogRef.current = r

    setListenState('listening')
    setUserText('')

    r.onresult = (e) => {
      const transcript = Array.from(e.results)
        .map(res => res[0].transcript)
        .join(' ')
      setUserText(transcript)
    }

    r.onend = () => {
      setListenState('processing')
      setTimeout(() => handleResponse(step), 300)
    }

    r.onerror = (e) => {
      if (e.error === 'no-speech') {
        setListenState('idle')
        setErrorMsg("I didn't hear anything. Tap the mic to try again.")
      } else {
        setListenState('idle')
        setErrorMsg('Microphone error. Please tap the mic and try again.')
      }
    }

    try { r.start() } catch { setListenState('idle') }
  }

  function handleResponse(step) {
    const text = pendingRef.current || ''
    // Use the live DOM userText via a ref trick
    const transcript = document.getElementById('voice-transcript-live')?.dataset?.text || text

    handleParse(step, transcript)
  }

  function handleParse(step, transcript) {
    const t = transcript.trim()

    // Skip detection
    if (step.optional && /\b(skip|pass|no|prefer not|rather not|next)\b/i.test(t)) {
      acceptAnswer(step, null, true)
      return
    }

    let parsed = null

    switch (step.parse) {
      case 'height': parsed = parseHeight(t); break
      case 'number': parsed = parseNumber(t); break
      case 'option': parsed = parseOption(t, step.options); break
      case 'brands': parsed = parseBrands(t); break
      case 'brandSizes': parsed = parseBrandSizes(t, answersRef.current.brands || []); break
    }

    if (parsed !== null && (typeof parsed !== 'object' || Object.keys(parsed).length > 0 || Array.isArray(parsed))) {
      acceptAnswer(step, parsed, false)
    } else {
      // Retry
      const newRetry = retryCount + 1
      setRetryCount(newRetry)
      if (newRetry >= 2) {
        // Give up and skip if optional, else accept null
        if (step.optional) {
          acceptAnswer(step, null, true)
        } else {
          const sorry = `I'm having trouble understanding — let me re-ask. ${step.ask}`
          setRetryCount(0)
          sayAndListen(sorry, step)
        }
      } else {
        const reprompt = `I didn't quite catch that. ${step.ask}`
        sayAndListen(reprompt, step)
      }
    }
  }

  async function acceptAnswer(step, value, skipped) {
    setRetryCount(0)

    // Store answer
    const newAnswers = { ...answersRef.current }
    if (!skipped && value !== null) {
      newAnswers[step.id] = value
      setAnswers(newAnswers)
      answersRef.current = newAnswers
    }

    // Confirmation phrase
    let confirmPhrase
    if (skipped) {
      confirmPhrase = step.skip || 'Skipping that — no problem.'
    } else {
      confirmPhrase = step.confirm ? step.confirm(value) : 'Got it.'
    }

    setListenState('speaking')
    setAiText(confirmPhrase)
    await speak(confirmPhrase, { voice: voiceRef.current })

    // Advance
    const nextIdx = stepIdx + 1
    const nextSteps = VOICE_STEPS.filter(s => {
      if (s.id === 'brandSizes') return (newAnswers.brands || []).length > 0
      return true
    })

    if (nextIdx >= nextSteps.length) {
      setPhase('complete')
      const outro = "That's everything! Your fit profile is complete. Taking you to your recommendations now."
      setAiText(outro)
      await speak(outro, { voice: voiceRef.current })
      setTimeout(() => redirectWithProfile(newAnswers), 2000)
    } else {
      setStepIdx(nextIdx)
      const next = nextSteps[nextIdx]
      const question = typeof next.ask === 'function'
        ? next.ask(newAnswers[next.dependsOn])
        : next.ask
      if (question) sayAndListen(question, next)
    }
  }

  function handleManualMic() {
    if (listenState === 'listening') {
      recogRef.current?.stop()
    } else if (listenState === 'idle') {
      setErrorMsg('')
      startListening()
    }
  }

  function handleSkip() {
    if (!currentStep) return
    recogRef.current?.stop()
    window.speechSynthesis?.cancel()
    acceptAnswer(currentStep, null, true)
  }

  if (phase === 'complete') {
    return <CompleteDone />
  }

  const micLabel = {
    idle: 'Tap to speak',
    listening: 'Listening… tap to stop',
    processing: 'Processing…',
    speaking: 'Speaking…',
  }[listenState]

  return (
    <div className={styles.shell}>
      {/* Header */}
      <header className={styles.header}>
        <button className={styles.backBtn} onClick={() => { window.speechSynthesis?.cancel(); recogRef.current?.stop(); onBack() }} aria-label="Go back">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </button>
        <span className={styles.logoSmall}>Jackie Jeans</span>
        <span className={styles.stepCount}>
          {phase === 'active' ? `${stepIdx + 1} / ${activeSteps.length}` : ''}
        </span>
      </header>

      {/* Progress bar */}
      {phase === 'active' && (
        <div className={styles.progressTrack}>
          <div className={styles.progressFill} style={{ width: `${progress * 100}%` }} />
        </div>
      )}

      {/* Main */}
      <div className={styles.body}>
        {phase === 'intro' && (
          <div className={styles.introPane}>
            <div className={styles.orbRing} aria-hidden="true">
              <div className={styles.orb}>
                <MicSvg />
              </div>
            </div>
            <h2 className={styles.introH}>Voice onboarding</h2>
            <p className={styles.introSub}>
              I'll guide you through 10 questions by voice. Answer out loud and I'll build your fit profile — no tapping required.
            </p>
            <ul className={styles.prereqList}>
              <li>Works best in Chrome (Android) or Safari (iOS)</li>
              <li>Allow microphone access when prompted</li>
              <li>Find a quiet spot for best results</li>
            </ul>
            <button className={styles.startBtn} onClick={startFlow}>
              Start voice quiz
            </button>
          </div>
        )}

        {phase === 'active' && (
          <div className={styles.activePane}>
            {/* AI bubble */}
            <div className={styles.aiBubbleWrap} key={aiText}>
              <div className={`${styles.aiBubble} ${listenState === 'speaking' ? styles.pulsing : ''}`}>
                <p className={styles.aiText}>{aiText}</p>
              </div>
              <div className={styles.aiLabel}>Jackie</div>
            </div>

            {/* User transcript */}
            <div className={styles.transcriptArea}>
              {userText ? (
                <div
                  id="voice-transcript-live"
                  data-text={userText}
                  className={styles.transcript}
                >
                  "{userText}"
                </div>
              ) : listenState === 'listening' ? (
                <div className={styles.listeningDots}>
                  <span /><span /><span />
                </div>
              ) : null}
            </div>

            {errorMsg && <p className={styles.error}>{errorMsg}</p>}

            {/* Collected answers so far */}
            {Object.keys(answers).length > 0 && (
              <div className={styles.answerChips}>
                {Object.entries(answers)
                  .filter(([k]) => k !== 'brandSizes')
                  .map(([k, v]) => (
                    <span key={k} className={styles.chip}>
                      {Array.isArray(v) ? v.slice(0,3).join(', ') + (v.length > 3 ? '…' : '') : v}
                    </span>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Controls */}
      {phase === 'active' && (
        <div className={styles.controls}>
          <p className={styles.micLabel}>{micLabel}</p>
          <button
            className={`${styles.micBtn} ${styles[listenState]}`}
            onClick={handleManualMic}
            disabled={listenState === 'speaking' || listenState === 'processing'}
            aria-label={micLabel}
          >
            {listenState === 'listening' ? <StopSvg /> : <MicSvg />}
          </button>
          {currentStep?.optional && (
            <button className={styles.skipBtn} onClick={handleSkip}>
              Skip this question
            </button>
          )}
          <p className={styles.hint}>
            {listenState === 'idle' ? 'Tap the mic to answer' :
             listenState === 'listening' ? 'Speak now — tap to finish early' :
             listenState === 'processing' ? 'Understanding your answer…' :
             'AI is speaking…'}
          </p>
        </div>
      )}
    </div>
  )
}

function CompleteDone() {
  return (
    <div className={styles.complete}>
      <div className={styles.stitchCircle}>
        <svg viewBox="0 0 80 80" fill="none">
          <circle cx="40" cy="40" r="36" stroke="var(--stitch)" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d="M26 40l10 10 18-18" stroke="var(--stitch)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </div>
      <h2 className={styles.completeH}>Fit profile complete.</h2>
      <p className={styles.completeSub}>Taking you to your recommendations…</p>
    </div>
  )
}

function MicSvg() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
      <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
      <line x1="12" y1="19" x2="12" y2="23"/>
      <line x1="8" y1="23" x2="16" y2="23"/>
    </svg>
  )
}
function StopSvg() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
      <rect x="6" y="6" width="12" height="12" rx="2"/>
    </svg>
  )
}
