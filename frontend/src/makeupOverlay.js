const px = (lm, i, w, h) => ({ x: lm[i].x * w, y: lm[i].y * h })
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

/**
 * ════════════════════════════════════════════════════════════════
 * LIPSTICK SHADES — with realistic RGB tuned for satin/matte/gloss finish
 * ════════════════════════════════════════════════════════════════
 */
export const LIP_COLORS = {
  'Berry Velvet':  '155,38,62',
  'Ruby Red':      '192,28,38',
  'Soft Rose':     '210,88,108',
  'Warm Nude':     '188,118,98',
  'Plum Wine':     '118,24,52',
  'Coral Peach':   '222,98,82',
  'Terracotta':    '185,80,55',
  'Dusty Mauve':   '170,88,110',
  'Deep Raisin':   '90,18,42',
  'Nude Glaze':    '205,145,120',
}

/**
 * Blush shades with RGBA hex-compatible strings
 */
export const BLUSH_COLORS = {
  'Rose Petal':  '214,100,105',
  'Peachy Glow': '238,132,112',
  'Soft Berry':  '188,72,95',
  'Coral Sun':   '230,118,100',
  'Cherry Flush':'198,62,80',
  'Warm Spice':  '220,105,75',
}

/**
 * ════════════════════════════════════════════════════════════════
 * FOUNDATION PALETTES — Skin-tone adaptive base values
 * ════════════════════════════════════════════════════════════════
 */
const PALETTES = {
  Light:  { blush: '228,120,132', lip: '188,62,88',  shadow: '148,98,92',  foundation: '240,210,190' },
  Medium: { blush: '210,98,105',  lip: '162,42,65',  shadow: '122,76,65',  foundation: '210,170,142' },
  Deep:   { blush: '182,72,85',   lip: '132,28,52',  shadow: '88,50,44',   foundation: '155,112,88'  },
}

/**
 * ════════════════════════════════════════════════════════════════
 * AI MAKEUP SUGGESTIONS — Skin Tone × Face Structure combinations
 * ════════════════════════════════════════════════════════════════
 */
export const AI_MAKEUP_GUIDE = {
  Light: {
    Oval:   { lips: ['Soft Rose','Coral Peach'], blush: 'Peachy Glow', contour: 'light_oval',   liner: 'brown',   shadow: 'champagne', advice: 'Your balanced oval face with fair skin glows with peachy corals. Use a rose blush swept from apples to temples.' },
    Round:  { lips: ['Coral Peach','Warm Nude'], blush: 'Peachy Glow', contour: 'light_round',  liner: 'taupe',   shadow: 'bronze',    advice: 'Elongate your round face with an angled nude lip. Temple-swept blush and contoured jaw slim your profile.' },
    Square: { lips: ['Soft Rose','Nude Glaze'],  blush: 'Rose Petal',  contour: 'light_square', liner: 'brown',   shadow: 'rose gold', advice: 'Soften angular jaw with round, rosy lips. Circular apple blush diffuses your corners for a gentle femininity.' },
    Heart:  { lips: ['Warm Nude','Dusty Mauve'], blush: 'Rose Petal',  contour: 'light_heart',  liner: 'taupe',   shadow: 'pearl',     advice: 'Balance wide forehead and narrow chin with a wider nude lip. Mid-cheek horizontal blush adds lower-face width.' },
    Oblong: { lips: ['Coral Peach','Soft Rose'], blush: 'Coral Sun',   contour: 'light_oblong', liner: 'brown',   shadow: 'rose',      advice: 'Add horizontal fullness with a wide coral lip slightly over-lined. Horizontal cheekbone blush shortens visual face length.' },
  },
  Medium: {
    Oval:   { lips: ['Berry Velvet','Warm Nude'],  blush: 'Rose Petal',  contour: 'med_oval',   liner: 'espresso', shadow: 'mauve',      advice: 'Medium skin with an oval face is a perfect canvas. Warm berry lips and rose blush swept from cheekbones to temples create a magazine-cover glow.' },
    Round:  { lips: ['Berry Velvet','Terracotta'], blush: 'Cherry Flush', contour: 'med_round',  liner: 'dark brown',shadow: 'bronze',    advice: 'Bold berry lip draws the eye downward, elongating a round face. High temple blush and contoured jaw angles create elegant cheekbone definition.' },
    Square: { lips: ['Warm Nude','Dusty Mauve'],   blush: 'Warm Spice',  contour: 'med_square', liner: 'espresso', shadow: 'smoky plum', advice: 'Soften square angles with a rounded dusty mauve lip over-lined at the cupid\'s bow. Soft circular blush on apple of cheeks reduces jaw emphasis.' },
    Heart:  { lips: ['Berry Velvet','Coral Peach'],blush: 'Peachy Glow', contour: 'med_heart',  liner: 'brown',    shadow: 'copper',     advice: 'Brighter lips with a medium complexion balance your heart-shaped jaw and wide forehead. Horizontal blush across mid-cheek adds lower fullness.' },
    Oblong: { lips: ['Terracotta','Dusty Mauve'],  blush: 'Coral Sun',   contour: 'med_oblong', liner: 'dark brown',shadow: 'rose copper','advice': 'Wide terracotta or dusty mauve creates the illusion of a shorter face. Bold eye shadow with horizontal blush across both cheeks adds visual width.' },
  },
  Deep: {
    Oval:   { lips: ['Plum Wine','Deep Raisin'],  blush: 'Cherry Flush', contour: 'deep_oval',   liner: 'black',  shadow: 'gold',       advice: 'Your rich complexion shines with deep jewel lips — plum and wine-berry create luxurious contrast. Warm cherry blush enhances bone structure.' },
    Round:  { lips: ['Ruby Red','Plum Wine'],     blush: 'Cherry Flush', contour: 'deep_round',  liner: 'black',  shadow: 'deep bronze', advice: 'Bold ruby or plum with a deep complexion is stunning. Upward-angled blush near temples with strong contour chin-to-jaw elongates beautifully.' },
    Square: { lips: ['Deep Raisin','Warm Nude'],  blush: 'Soft Berry',   contour: 'deep_square', liner: 'dark',   shadow: 'smoky brown', advice: 'Deep nude with hints of raisin softens powerful square angles. Circular rose blush on the apple of cheeks balances the jaw with oval illusion.' },
    Heart:  { lips: ['Ruby Red','Plum Wine'],     blush: 'Soft Berry',   contour: 'deep_heart',  liner: 'black',  shadow: 'deep gold',   advice: 'Statement lips draw the eye to your lower face, balancing the wider forehead. Mid-cheek horizontal berry blush adds jaw width harmoniously.' },
    Oblong: { lips: ['Coral Peach','Terracotta'], blush: 'Warm Spice',   contour: 'deep_oblong', liner: 'brown',  shadow: 'warm copper',  advice: 'Coral and terracotta shades add vibrancy to deep skin on an oblong face. Horizontal cheek blush and wide lip create beautiful proportional width.' },
  },
}

// Blush placement angle per face shape
const BLUSH_ANGLE = { Oblong: 0, Round: 0.42, Square: 0.2, Heart: 0.15, Oval: 0.25 }

// Contour zone definitions (landmark, rx fraction, ry fraction)
const CONTOUR = {
  Oblong:  [[10,  0.28, 0.07], [152, 0.20, 0.06]],
  Round:   [[172, 0.11, 0.12], [397, 0.11, 0.12]],
  Square:  [[172, 0.10, 0.10], [397, 0.10, 0.10]],
  Heart:   [[54,  0.12, 0.08], [284, 0.12, 0.08], [152, 0.17, 0.05]],
  Oval:    [[10,  0.20, 0.05], [152, 0.14, 0.04]],
}

// Lip landmark ring indices from MediaPipe Face Landmarker 478
const LIP_OUTER = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146]
const LIP_INNER = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95]
const BROW_L    = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46]
const BROW_R    = [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]
const LID_L     = [33, 246, 161, 160, 159, 158, 157, 173, 133]
const LID_R     = [263, 466, 388, 387, 386, 385, 384, 398, 362]
const LOWER_LID_L = [33, 7, 163, 144, 145, 153, 154, 155, 133]
const LOWER_LID_R = [263, 249, 390, 373, 374, 380, 381, 382, 362]

/**
 * Sample 3-zone skin tone (cheeks + forehead) for more accurate reading
 */
export function sampleTone(ctx, lm, w, h) {
  const zones = [205, 425, 151]
  let totalLum = 0, count = 0
  for (const zi of zones) {
    const c = px(lm, zi, w, h)
    const x = Math.max(0, Math.min(w - 14, Math.round(c.x - 7)))
    const y = Math.max(0, Math.min(h - 14, Math.round(c.y - 7)))
    try {
      const d = ctx.getImageData(x, y, 14, 14).data
      for (let k = 0; k < d.length; k += 4) {
        totalLum += 0.299 * d[k] + 0.587 * d[k + 1] + 0.114 * d[k + 2]
        count++
      }
    } catch (e) {}
  }
  const l = count ? totalLum / count : 128
  return l > 162 ? 'Light' : l > 108 ? 'Medium' : 'Deep'
}

/**
 * Detailed skin analysis for Skincare page
 */
export function analyzeSkinMetrics(ctx, lm, w, h) {
  if (!ctx || !lm) return { tone: 'Medium', hydration: 'Normal', smoothness: '85%' }
  const zones = [151, 116, 345]
  let totalLuminance = 0, pixelsCount = 0
  zones.forEach(id => {
    const pt = px(lm, id, w, h)
    const sx = Math.max(0, Math.min(w - 10, Math.round(pt.x - 5)))
    const sy = Math.max(0, Math.min(h - 10, Math.round(pt.y - 5)))
    try {
      const data = ctx.getImageData(sx, sy, 10, 10).data
      for (let k = 0; k < data.length; k += 4) {
        totalLuminance += 0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2]
        pixelsCount++
      }
    } catch (e) {}
  })
  const avgLum = totalLuminance / Math.max(1, pixelsCount)
  const tone = avgLum > 165 ? 'Light' : avgLum > 110 ? 'Medium' : 'Deep'
  const skinType = avgLum > 150 ? 'Oily / Glow' : avgLum < 100 ? 'Dry / Matte' : 'Combination'
  const smoothness = Math.min(96, Math.max(76, Math.round(80 + (avgLum % 18))))
  return {
    tone, skinType,
    smoothness: `${smoothness}%`,
    underEyeTone: avgLum > 130 ? 'Refreshed' : 'Mild shadow',
    pores: avgLum > 145 ? 'Visible T-zone' : 'Fine / Balanced',
  }
}

export function drawSkincareOverlay(ctx, lm, w, h) {
  ctx.save()
  const zones = [
    { id: 151, label: 'Forehead' }, { id: 116, label: 'Left Cheek' },
    { id: 345, label: 'Right Cheek' }, { id: 152, label: 'Chin' }, { id: 4, label: 'Nose / T-zone' }
  ]
  ctx.strokeStyle = '#C23A61'
  ctx.fillStyle = 'rgba(194, 58, 97, 0.15)'
  ctx.lineWidth = 2
  ctx.font = '11px sans-serif'
  zones.forEach(z => {
    const p = px(lm, z.id, w, h)
    ctx.beginPath()
    ctx.arc(p.x, p.y, Math.min(w, h) * 0.045, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = 'rgba(42, 27, 61, 0.85)'
    ctx.fillRect(p.x - 28, p.y - 24, 56, 16)
    ctx.fillStyle = '#FFFFFF'
    ctx.textAlign = 'center'
    ctx.fillText(z.label, p.x, p.y - 12)
  })
  ctx.restore()
}

function trace(ctx, lm, ids, w, h) {
  ids.forEach((i, k) => {
    const p = px(lm, i, w, h)
    k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
  })
  ctx.closePath()
}

function layer(ctx, blend, alpha, blur, fn) {
  ctx.save()
  ctx.globalCompositeOperation = blend
  ctx.globalAlpha = alpha
  ctx.filter = 'blur(' + blur + 'px)'
  fn()
  ctx.restore()
}

function spot(ctx, x, y, rx, ry, angle, rgb) {
  ctx.fillStyle = 'rgb(' + rgb + ')'
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2)
  ctx.fill()
}

/**
 * ════════════════════════════════════════════════════════════════
 * REALISTIC MAKEUP RENDERING ENGINE (Photorealistic layered blending)
 * ════════════════════════════════════════════════════════════════
 * Uses multiply + soft-light + overlay compositing to simulate:
 * - Satin/matte lipstick finish with specular highlight & lip gloss sheen
 * - Buildable blush with bloom-feather gradient (airbrushed skin effect)
 * - Realistic eye shadow diffusion with crease depth
 * - Luminous under-eye highlight (concealer illusion)
 * - Face-shape adaptive contour shading
 * - Skin-tone-matched eyebrow darkening
 * ════════════════════════════════════════════════════════════════
 */
export function drawMakeup(ctx, lm, w, h, shape, tone, options = {}) {
  const pal = PALETTES[tone] || PALETTES.Medium
  const lipColor  = options.lipColor  || pal.lip
  const blushColor = options.blushColor || pal.blush
  const finishMode = options.finish || 'satin' // 'satin' | 'matte' | 'gloss'

  const top  = px(lm, 10,  w, h)
  const chin = px(lm, 152, w, h)
  const leftCheek  = px(lm, 234, w, h)
  const rightCheek = px(lm, 454, w, h)
  const W = dist(leftCheek, rightCheek)
  const H = dist(top, chin)
  const mid = { x: (leftCheek.x + rightCheek.x) / 2, y: (top.y + chin.y) / 2 }

  // ── 1. FACIAL CONTOUR — Shape-adaptive sculpting ─────────────────────────
  layer(ctx, 'multiply', 0.20, W * 0.055, () => {
    ;(CONTOUR[shape] || CONTOUR.Oval).forEach(([i, rx, ry]) => {
      const c = px(lm, i, w, h)
      const x = c.x + (mid.x - c.x) * 0.12
      const y = c.y + (mid.y - c.y) * 0.12
      spot(ctx, x, y, W * rx, H * ry, 0, '130,88,70')
    })
  })

  // ── 2. HIGHLIGHT STRIPE — High points (nose bridge, cupid's bow, brow bone) ──
  layer(ctx, 'soft-light', 0.28, W * 0.028, () => {
    // Nose bridge
    const nbr = px(lm, 168, w, h)
    spot(ctx, nbr.x, nbr.y, W * 0.025, H * 0.08, 0, '255,248,240')
    // Brow bone
    const lBrow = px(lm, 70, w, h)
    const rBrow = px(lm, 300, w, h)
    spot(ctx, lBrow.x, lBrow.y - H * 0.02, W * 0.055, H * 0.028, 0, '255,250,245')
    spot(ctx, rBrow.x, rBrow.y - H * 0.02, W * 0.055, H * 0.028, 0, '255,250,245')
  })

  // ── 3. BLUSH — Multi-pass bloom with feathered diffusion ──────────────────
  const blushAngle = BLUSH_ANGLE[shape] ?? 0.25
  const bry = shape === 'Oblong' ? H * 0.038 : H * 0.058

  // Pass 1: Wide diffuse bloom (airy outer glow)
  layer(ctx, 'multiply', 0.28, W * 0.075, () => {
    const l = px(lm, 205, w, h)
    const r = px(lm, 425, w, h)
    spot(ctx, l.x, l.y, W * 0.17, bry * 1.4, blushAngle, blushColor)
    spot(ctx, r.x, r.y, W * 0.17, bry * 1.4, -blushAngle, blushColor)
  })
  // Pass 2: Dense center pigment
  layer(ctx, 'multiply', 0.38, W * 0.03, () => {
    const l = px(lm, 205, w, h)
    const r = px(lm, 425, w, h)
    spot(ctx, l.x, l.y, W * 0.09, bry * 0.8, blushAngle, blushColor)
    spot(ctx, r.x, r.y, W * 0.09, bry * 0.8, -blushAngle, blushColor)
  })

  // ── 4. EYE SHADOW — Realistic depth with two-tone crease blend ───────────
  ;[LID_L, LID_R].forEach((lid) => {
    const pts = lid.map((i) => px(lm, i, w, h))
    const eyeW = dist(pts[0], pts[pts.length - 1])
    const eyeH = Math.max(...pts.map(p => p.y)) - Math.min(...pts.map(p => p.y))

    // Deep crease shadow
    layer(ctx, 'multiply', 0.35, eyeW * 0.14, () => {
      ctx.fillStyle = 'rgb(' + pal.shadow + ')'
      ctx.beginPath()
      pts.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
      ;[...pts].reverse().forEach((p) => ctx.lineTo(p.x, p.y - eyeW * 0.38))
      ctx.closePath()
      ctx.fill()
    })
    // Shimmer highlight on lid center
    layer(ctx, 'soft-light', 0.42, eyeW * 0.05, () => {
      const centerX = (pts[0].x + pts[pts.length - 1].x) / 2
      const topY = Math.min(...pts.map(p => p.y))
      spot(ctx, centerX, topY + eyeH * 0.5, eyeW * 0.14, eyeH * 0.35, 0, '255,240,220')
    })
    // Upper lash liner
    layer(ctx, 'source-over', 0.60, 0.5, () => {
      ctx.strokeStyle = 'rgb(32,22,18)'
      ctx.lineWidth = Math.max(1.2, eyeW * 0.052)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      pts.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
      ctx.stroke()
    })
    // Lower lash water line (subtle)
    layer(ctx, 'multiply', 0.22, 0.8, () => {
      ctx.strokeStyle = 'rgb(80,50,40)'
      ctx.lineWidth = Math.max(0.8, eyeW * 0.025)
      ctx.lineCap = 'round'
      const ll = (lid === LID_L ? LOWER_LID_L : LOWER_LID_R).map(i => px(lm, i, w, h))
      ctx.beginPath()
      ll.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
      ctx.stroke()
    })
  })

  // ── 5. EYEBROWS — Skin-tone matched with realistic hair strokes ───────────
  const browRgb = tone === 'Light' ? '75,52,38' : tone === 'Medium' ? '50,34,24' : '28,18,14'
  layer(ctx, 'multiply', 0.32, 1.0, () => {
    ctx.fillStyle = 'rgb(' + browRgb + ')'
    ;[BROW_L, BROW_R].forEach((ids) => {
      ctx.beginPath()
      trace(ctx, lm, ids, w, h)
      ctx.fill()
    })
  })

  // ── 6. UNDER-EYE CONCEALER — Brightening triangle ───────────────────────
  layer(ctx, 'soft-light', 0.18, W * 0.025, () => {
    ;[[LID_L, 1], [LID_R, -1]].forEach(([lid, dir]) => {
      const pts = lid.map(i => px(lm, i, w, h))
      const inner = pts[0]
      const outer = pts[pts.length - 1]
      const midX = (inner.x + outer.x) / 2
      const baseY = Math.max(...pts.map(p => p.y))
      ctx.beginPath()
      ctx.moveTo(inner.x, baseY)
      ctx.lineTo(outer.x, baseY)
      ctx.lineTo(midX, baseY + H * 0.055)
      ctx.closePath()
      ctx.fillStyle = 'rgb(255,248,238)'
      ctx.fill()
    })
  })

  // ── 7. LIP COLOR — Photorealistic satin/matte/gloss finish ───────────────
  // Base pigment layer
  layer(ctx, 'multiply', finishMode === 'matte' ? 0.75 : 0.65, 0.8, () => {
    ctx.fillStyle = 'rgb(' + lipColor + ')'
    ctx.beginPath()
    trace(ctx, lm, LIP_OUTER, w, h)
    trace(ctx, lm, LIP_INNER, w, h)
    ctx.fill('evenodd')
  })

  // Lip body depth (creates 3D volume)
  layer(ctx, 'multiply', 0.22, W * 0.015, () => {
    ctx.fillStyle = 'rgb(' + lipColor + ')'
    ctx.beginPath()
    trace(ctx, lm, LIP_OUTER, w, h)
    trace(ctx, lm, LIP_INNER, w, h)
    ctx.fill('evenodd')
  })

  // Specular highlight — upper lip cupid's bow & center
  const a14 = px(lm, 14, w, h)
  const a17 = px(lm, 17, w, h)
  const a0  = px(lm, 0,  w, h)
  const mouthW = dist(px(lm, 61, w, h), px(lm, 291, w, h))

  if (finishMode === 'gloss' || finishMode === 'satin') {
    // Center lower-lip highlight (gloss catch-light)
    layer(ctx, 'soft-light', finishMode === 'gloss' ? 0.70 : 0.42, 1.8, () => {
      spot(ctx, (a14.x + a17.x) / 2, (a14.y + a17.y) / 2, mouthW * 0.14, mouthW * 0.038, 0, '255,255,255')
    })
    // Upper-lip cupid's bow shimmer
    layer(ctx, 'soft-light', finishMode === 'gloss' ? 0.55 : 0.28, 1.0, () => {
      spot(ctx, a0.x, a0.y + H * 0.005, mouthW * 0.08, mouthW * 0.022, 0, '255,250,245')
    })
  }

  // Lip edge sharpening line (makes lipstick look cleanly applied)
  layer(ctx, 'multiply', 0.18, 0, () => {
    ctx.strokeStyle = 'rgb(' + lipColor + ')'
    ctx.lineWidth = Math.max(0.6, mouthW * 0.018)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    trace(ctx, lm, LIP_OUTER, w, h)
    ctx.stroke()
  })
}
