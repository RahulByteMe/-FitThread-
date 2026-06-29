import { useState } from 'react'
import Head from 'next/head'
import ManualQuiz from '../components/ManualQuiz'
import VoiceQuiz from '../components/VoiceQuiz'
import styles from './Home.module.css'

export default function Home() {
  const [mode, setMode] = useState('home') // 'home' | 'manual' | 'voice'

  if (mode === 'manual') return <ManualQuiz onBack={() => setMode('home')} />
  if (mode === 'voice')  return <VoiceQuiz  onBack={() => setMode('home')} />

  return (
    <>
      <Head>
        <title>Jackie Jeans — Find Your Fit</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="description" content="Answer a few questions. Get jeans that actually fit." />
      </Head>
      <main className={styles.home}>
        {/* Stitch-line decoration — the signature element */}
        <div className={styles.stitchBar} aria-hidden="true">
          {Array.from({length: 18}).map((_, i) => (
            <span key={i} className={styles.stitch} />
          ))}
        </div>

        <div className={styles.hero}>
          <p className={styles.eyebrow}>Jackie Jeans</p>
          <h1 className={styles.headline}>
            Jeans that fit<br />
            <em>your</em> body.
          </h1>
          <p className={styles.sub}>
            Tell us a little about yourself — we'll do the rest.
            Two minutes, zero guessing.
          </p>
        </div>

        <div className={styles.ctas}>
          <button
            className={styles.btnPrimary}
            onClick={() => setMode('manual')}
          >
            Take the Fit Quiz
          </button>

          <div className={styles.dividerRow}>
            <span className={styles.dividerLine} />
            <span className={styles.dividerWord}>or</span>
            <span className={styles.dividerLine} />
          </div>

          <button
            className={styles.btnVoice}
            onClick={() => setMode('voice')}
          >
            <MicIcon />
            <span>
              <strong>Try voice onboarding</strong>
              <small>Answer by speaking — hands-free</small>
            </span>
          </button>
        </div>

        <div className={styles.stitchBar} aria-hidden="true">
          {Array.from({length: 18}).map((_, i) => (
            <span key={i} className={styles.stitch} />
          ))}
        </div>
      </main>
    </>
  )
}

function MicIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
      <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
      <line x1="12" y1="19" x2="12" y2="23"/>
      <line x1="8" y1="23" x2="16" y2="23"/>
    </svg>
  )
}
