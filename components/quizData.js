// ── REDIRECT ────────────────────────────────────────────────────────────────
export const SITE_URL = 'https://jackie-jeans.vercel.app/'

export function redirectWithProfile(answers) {
  try {
    const encoded = encodeURIComponent(JSON.stringify(answers))
    window.location.href = `${SITE_URL}?fitProfile=${encoded}`
  } catch {
    window.location.href = SITE_URL
  }
}

// ── DROPDOWN RANGES ──────────────────────────────────────────────────────────
export const HEIGHTS = (() => {
  const out = []
  for (let totalInches = 58; totalInches <= 74; totalInches++) {
    const ft = Math.floor(totalInches / 12)
    const inch = totalInches % 12
    out.push(`${ft}'${inch}"`)
  }
  return out
})()

export const WAIST_SIZES = (() => {
  const out = []
  for (let i = 24; i <= 52; i++) out.push(`${i}"`)
  return out
})()

export const HIP_SIZES = (() => {
  const out = []
  for (let i = 32; i <= 60; i++) out.push(`${i}"`)
  return out
})()

export const BRANDS = [
  "Levi's", "Wrangler", "Lee", "Gap", "Banana Republic", "J.Crew", "Everlane",
  "AG Jeans", "7 For All Mankind", "Citizens of Humanity", "Madewell",
  "Reformation", "Abercrombie & Fitch", "American Eagle", "Lucky Brand",
  "Nudie Jeans", "Frame", "Paige", "Good American", "Topshop"
]

export const BRAND_SIZES = [
  "00", "0", "2", "4", "6", "8", "10", "12", "14", "16", "18",
  "XS", "S", "M", "L", "XL", "1X", "2X", "3X",
  "24", "25", "26", "27", "28", "29", "30", "31", "32", "33", "34"
]

// ── QUESTIONS ────────────────────────────────────────────────────────────────
// Each question has: id, label, hint, type, options (if applicable), optional
export const QUESTIONS = [
  {
    id: 'height',
    label: 'What is your height?',
    hint: 'Used to find your ideal inseam length',
    type: 'dropdown',
    options: HEIGHTS,
  },
  {
    id: 'weight',
    label: 'What is your weight?',
    hint: 'Optional — helps calibrate proportional fit',
    type: 'number',
    unit: 'lbs',
    optional: true,
    placeholder: '135',
  },
  {
    id: 'waist',
    label: 'Waist measurement',
    hint: 'Measure at your narrowest point',
    type: 'dropdown',
    options: WAIST_SIZES,
  },
  {
    id: 'hips',
    label: 'Hip measurement',
    hint: 'Measure at the fullest point',
    type: 'dropdown',
    options: HIP_SIZES,
  },
  {
    id: 'waistFit',
    label: 'How do you like jeans to fit at the waist?',
    hint: 'Same size, very different feel',
    type: 'single',
    options: ['Snug', 'Slightly relaxed', 'Relaxed'],
  },
  {
    id: 'rise',
    label: 'Where should the waistband sit?',
    hint: 'This narrows your style range',
    type: 'single',
    options: ['High rise', 'Mid rise', 'Low rise'],
  },
  {
    id: 'thigh',
    label: 'How should jeans fit through the thighs?',
    hint: 'The second most-cited fit complaint',
    type: 'single',
    options: ['Fitted', 'Relaxed', 'Loose'],
  },
  {
    id: 'brands',
    label: 'Which brands have you bought before?',
    hint: 'Pick all that apply — we\'ll calibrate against real sizing',
    type: 'multi',
    options: BRANDS,
    optional: true, // can proceed with 0 selected
  },
  {
    id: 'brandSizes',
    label: 'What size in each?',
    hint: 'Your real purchase size — our best data point',
    type: 'brandSizes',
    dependsOn: 'brands', // only shown if brands selected
  },
  {
    id: 'frustration',
    label: 'Biggest fit frustration?',
    hint: 'We\'ll lead with how we solve this for you',
    type: 'single',
    options: ['Waist gap', 'Hip tightness', 'Wrong length', 'Thigh fit', 'Rise', 'Other'],
  },
]
