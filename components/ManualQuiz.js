import { useState, useEffect, useRef } from 'react'
import { QUESTIONS, BRAND_SIZES, redirectWithProfile } from './quizData'
import styles from './ManualQuiz.module.css'

// Build the active question list (filter out brandSizes if no brands selected)
function buildSteps(answers) {
  return QUESTIONS.filter(q => {
    if (q.id === 'brandSizes') {
      return (answers.brands || []).length > 0
    }
    return true
  })
}

export default function ManualQuiz({ onBack }) {
  const [answers, setAnswers] = useState({})
  const [stepIdx, setStepIdx] = useState(0)
  const [done, setDone] = useState(false)
  const [direction, setDirection] = useState('forward') // 'forward' | 'back'
  const topRef = useRef(null)

  const steps = buildSteps(answers)
  const q = steps[stepIdx]
  const progress = ((stepIdx) / steps.length) * 100

  useEffect(() => {
    topRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [stepIdx])

  function setAnswer(id, val) {
    setAnswers(prev => ({ ...prev, [id]: val }))
  }

  function canAdvance() {
    if (!q) return false
    if (q.optional) return true
    const v = answers[q.id]
    if (q.type === 'multi') return true // multi is always skippable (optional field)
    if (q.type === 'brandSizes') {
      const brands = answers.brands || []
      if (!brands.length) return true
      const bSizes = answers.brandSizes || {}
      return brands.every(b => bSizes[b])
    }
    return !!v
  }

  function goNext() {
    if (!canAdvance()) return
    if (stepIdx === steps.length - 1) {
      setDone(true)
    } else {
      setDirection('forward')
      setStepIdx(i => i + 1)
    }
  }

  function goBack() {
    if (stepIdx === 0) { onBack(); return }
    setDirection('back')
    setStepIdx(i => i - 1)
  }

  function handleSkip() {
    setDirection('forward')
    if (stepIdx === steps.length - 1) setDone(true)
    else setStepIdx(i => i + 1)
  }

  if (done) {
    return <CompletionScreen answers={answers} />
  }

  return (
    <div className={styles.shell} ref={topRef}>
      {/* Header */}
      <header className={styles.header}>
        <button className={styles.backBtn} onClick={goBack} aria-label="Go back">
          <BackIcon />
        </button>
        <span className={styles.logoSmall}>Jackie Jeans</span>
        <span className={styles.stepCount}>{stepIdx + 1} / {steps.length}</span>
      </header>

      {/* Progress */}
      <div className={styles.progressTrack} role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
        <div className={styles.progressFill} style={{ width: `${progress}%` }} />
        {/* Stitch marks */}
        <div className={styles.progressStitches} aria-hidden="true">
          {steps.map((_, i) => (
            <span key={i} className={`${styles.progressStitch} ${i < stepIdx ? styles.done : ''}`} />
          ))}
        </div>
      </div>

      {/* Question body */}
      <div className={styles.body} key={stepIdx}>
        <p className={styles.hint}>{q.hint}</p>
        <h2 className={styles.question}>{q.label}</h2>

        <div className={styles.inputArea}>
          <QuestionInput
            q={q}
            answers={answers}
            onChange={setAnswer}
            onSkip={handleSkip}
          />
        </div>
      </div>

      {/* Footer */}
      <footer className={styles.footer}>
        {q.optional && (
          <button className={styles.skipBtn} onClick={handleSkip}>
            Skip this question
          </button>
        )}
        <button
          className={styles.nextBtn}
          onClick={goNext}
          disabled={!canAdvance()}
        >
          {stepIdx === steps.length - 1 ? 'Complete my profile' : 'Continue'}
          <ArrowRight />
        </button>
      </footer>
    </div>
  )
}

// ── QUESTION INPUT RENDERER ───────────────────────────────────────────────────
function QuestionInput({ q, answers, onChange, onSkip }) {
  const val = answers[q.id]

  if (q.type === 'dropdown') {
    return (
      <div className={styles.selectWrap}>
        <select
          value={val || ''}
          onChange={e => onChange(q.id, e.target.value)}
          className={styles.select}
        >
          <option value="" disabled>Select…</option>
          {q.options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown />
      </div>
    )
  }

  if (q.type === 'number') {
    return (
      <div className={styles.numberWrap}>
        <input
          type="number"
          inputMode="numeric"
          placeholder={q.placeholder || '—'}
          value={val || ''}
          onChange={e => onChange(q.id, e.target.value)}
          className={styles.numberInput}
        />
        <span className={styles.unit}>{q.unit}</span>
      </div>
    )
  }

  if (q.type === 'single') {
    return (
      <div className={styles.optionList}>
        {q.options.map(o => (
          <button
            key={o}
            className={`${styles.optionBtn} ${val === o ? styles.selected : ''}`}
            onClick={() => onChange(q.id, o)}
          >
            <span className={styles.optionCheck}>{val === o ? '✓' : ''}</span>
            {o}
          </button>
        ))}
      </div>
    )
  }

  if (q.type === 'multi') {
    const selected = val || []
    return (
      <div className={styles.brandGrid}>
        {q.options.map(o => {
          const isSelected = selected.includes(o)
          return (
            <button
              key={o}
              className={`${styles.brandChip} ${isSelected ? styles.selected : ''}`}
              onClick={() => {
                const next = isSelected
                  ? selected.filter(x => x !== o)
                  : [...selected, o]
                onChange(q.id, next)
              }}
            >
              {o}
            </button>
          )
        })}
      </div>
    )
  }

  if (q.type === 'brandSizes') {
    const brands = answers.brands || []
    const brandSizes = answers.brandSizes || {}
    return (
      <div className={styles.brandSizeList}>
        {brands.map(brand => (
          <div key={brand} className={styles.brandSizeRow}>
            <span className={styles.brandName}>{brand}</span>
            <div className={styles.sizeSelectWrap}>
              <select
                value={brandSizes[brand] || ''}
                onChange={e => onChange('brandSizes', { ...brandSizes, [brand]: e.target.value })}
                className={styles.sizeSelect}
              >
                <option value="" disabled>Size</option>
                {BRAND_SIZES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <ChevronDown small />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return null
}

// ── COMPLETION SCREEN ─────────────────────────────────────────────────────────
function CompletionScreen({ answers }) {
  const [counting, setCounting] = useState(3)

  useEffect(() => {
    const t = setInterval(() => {
      setCounting(c => {
        if (c <= 1) { clearInterval(t); redirectWithProfile(answers); return 0 }
        return c - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [])

  return (
    <div className={styles.complete}>
      <div className={styles.completeInner}>
        <div className={styles.stitchCircle} aria-hidden="true">
          <svg viewBox="0 0 80 80" fill="none">
            <circle cx="40" cy="40" r="36" stroke="var(--stitch)" strokeWidth="1.5" strokeDasharray="4 4" />
            <path d="M26 40l10 10 18-18" stroke="var(--stitch)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <h2 className={styles.completeH}>Your fit profile is ready.</h2>
        <p className={styles.completeSub}>
          Heading to your recommendations in {counting}…
        </p>
        <button className={styles.completeBtn} onClick={() => redirectWithProfile(answers)}>
          See my recommendations →
        </button>
      </div>
    </div>
  )
}

// ── ICONS ─────────────────────────────────────────────────────────────────────
function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  )
}
function ArrowRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginLeft:6}}>
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  )
}
function ChevronDown({ small }) {
  return (
    <svg
      width={small ? 14 : 18} height={small ? 14 : 18}
      viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
      style={{position:'absolute', right: small ? 10 : 14, top:'50%', transform:'translateY(-50%)', pointerEvents:'none', color:'var(--stone)'}}
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}
