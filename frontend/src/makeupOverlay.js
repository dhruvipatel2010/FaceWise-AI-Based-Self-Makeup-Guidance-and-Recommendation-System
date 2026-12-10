const px = (lm, i, w, h) => ({ x: lm[i].x * w, y: lm[i].y * h })
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

/**
 * ════════════════════════════════════════════════════════════════
 * LIPSTICK SHADES — satin/matte/gloss calibrated RGB pigments
 * ════════════════════════════════════════════════════════════════
 */
export const LIP_COLORS = {
  'Berry Velvet':   '155,38,62',
  'Ruby Red':       '192,28,38',
  'Bridal Crimson': '168,18,34',
  'Soft Rose':      '210,88,108',
  'Warm Nude':      '188,118,98',
  'Plum Wine':      '118,24,52',
  'Coral Peach':    '222,98,82',
  'Terracotta':     '185,80,55',
  'Dusty Mauve':    '170,88,110',
  'Deep Raisin':    '90,18,42',
  'Nude Glaze':     '205,145,120',
  'Spiced Caramel': '165,88,65',
}

/**
 * Blush shades
 */
export const BLUSH_COLORS = {
  'Rose Petal':   '214,100,105',
  'Peachy Glow':  '238,132,112',
  'Soft Berry':   '188,72,95',
  'Coral Sun':    '230,118,100',
  'Cherry Flush': '198,62,80',
  'Warm Spice':   '220,105,75',
  'Bridal Rose':  '205,75,95',
}

/**
 * Eyeshadow palettes (Crease RGB + Shimmer Lid RGB)
 */
export const EYESHADOW_PALETTES = {
  'Champagne Gold': { crease: '138,92,65',  shimmer: '255,232,185', intensity: 0.42 },
  'Rose Gold':      { crease: '145,86,92',  shimmer: '255,215,210', intensity: 0.38 },
  'Smoky Plum':     { crease: '92,48,72',   shimmer: '220,185,205', intensity: 0.46 },
  'Bronze Glam':    { crease: '115,68,42',  shimmer: '245,205,155', intensity: 0.44 },
  'Soft Taupe':     { crease: '130,102,88', shimmer: '248,238,228', intensity: 0.28 },
  'Copper Shimmer': { crease: '135,62,38',  shimmer: '255,212,175', intensity: 0.45 },
}

export const OCCASION_PROFILES = [
  {
    id: 'wedding',
    label: 'Wedding & Bridal',
    icon: '💍',
    tag: 'Royal High-Glam',
    desc: 'Long-wear sculpted bridal glam with luminous shimmer, winged liner & statement lip.',
    defaultFinish: 'matte',
    defaultLiner: 'winged',
    contourBoost: 1.35,
    highlightBoost: 1.45,
    blushBoost: 1.15,
    shadowBoost: 1.25,
    toneLooks: {
      Light:  { lip: 'Bridal Crimson', blush: 'Bridal Rose',  shadow: 'Rose Gold',      tip: 'Royal porcelain bridal glow with sculpted cheekbones & rose-gold lid shimmer.' },
      Medium: { lip: 'Ruby Red',       blush: 'Warm Spice',   shadow: 'Champagne Gold', tip: 'Golden mahogany bridal look with champagne gold halo eye & winged liner.' },
      Deep:   { lip: 'Plum Wine',      blush: 'Cherry Flush', shadow: 'Bronze Glam',    tip: 'Regal velvet bridal look with rich bronze lid & high-contrast plum wine lip.' },
    },
  },
  {
    id: 'date',
    label: 'Date Night',
    icon: '💕',
    tag: 'Romantic Soft-Glam',
    desc: 'Candlelit rosy flush, blurred soft-glam eyes & lustrous glass-gloss lips.',
    defaultFinish: 'gloss',
    defaultLiner: 'classic',
    contourBoost: 1.0,
    highlightBoost: 1.25,
    blushBoost: 1.1,
    shadowBoost: 1.0,
    toneLooks: {
      Light:  { lip: 'Soft Rose',   blush: 'Peachy Glow',  shadow: 'Rose Gold',   tip: 'Romantic glass-rose lip with warm sunlit cheek flush and soft shimmer.' },
      Medium: { lip: 'Berry Velvet',blush: 'Rose Petal',   shadow: 'Rose Gold',   tip: 'Candlelit berry glass lips paired with lifted rose-petal cheekbones.' },
      Deep:   { lip: 'Deep Raisin', blush: 'Soft Berry',   shadow: 'Smoky Plum',  tip: 'Sultry glazed berry lip with luminous high-cheekbone warmth & smoky crease.' },
    },
  },
  {
    id: 'party',
    label: 'Party & Club',
    icon: '🎉',
    tag: 'Bold Editorial',
    desc: 'Dramatic smoky eyes, sharp winged liner, bold contour & high-beam glow.',
    defaultFinish: 'satin',
    defaultLiner: 'winged',
    contourBoost: 1.4,
    highlightBoost: 1.5,
    blushBoost: 1.05,
    shadowBoost: 1.4,
    toneLooks: {
      Light:  { lip: 'Ruby Red',    blush: 'Cherry Flush', shadow: 'Smoky Plum',     tip: 'High-impact smoky plum eyes with crisp winged liner & electric ruby lip.' },
      Medium: { lip: 'Plum Wine',   blush: 'Bridal Rose',  shadow: 'Smoky Plum',     tip: 'Sculpted cheekbone contour, intense smoky crease & rich plum statement lip.' },
      Deep:   { lip: 'Ruby Red',    blush: 'Cherry Flush', shadow: 'Copper Shimmer', tip: 'Metallic copper spotlight lid with razor-sharp winged liner & bold red lip.' },
    },
  },
  {
    id: 'office',
    label: 'Office & Formal',
    icon: '💼',
    tag: 'Polished Matte',
    desc: 'Clean matte complexion, soft neutral eyes, tightlined lashes & balanced nude lip.',
    defaultFinish: 'matte',
    defaultLiner: 'soft',
    contourBoost: 0.75,
    highlightBoost: 0.65,
    blushBoost: 0.75,
    shadowBoost: 0.65,
    toneLooks: {
      Light:  { lip: 'Nude Glaze',     blush: 'Rose Petal', shadow: 'Soft Taupe', tip: 'Boardroom-ready soft matte finish with subtle taupe lid & neutral rose lip.' },
      Medium: { lip: 'Warm Nude',      blush: 'Peachy Glow',shadow: 'Soft Taupe', tip: 'Effortless executive polish with warm terracotta-nude lip & clean tightline.' },
      Deep:   { lip: 'Spiced Caramel', blush: 'Warm Spice', shadow: 'Bronze Glam',tip: 'Sleek mocha-caramel matte lip with soft bronze lid & natural matte contour.' },
    },
  },
  {
    id: 'casual',
    label: 'Everyday / Casual',
    icon: '☀️',
    tag: 'No-Makeup Dewy',
    desc: 'Breathable sun-kissed skin tint, airy cheek bloom & hydrating lip stain.',
    defaultFinish: 'satin',
    defaultLiner: 'soft',
    contourBoost: 0.55,
    highlightBoost: 0.9,
    blushBoost: 0.85,
    shadowBoost: 0.45,
    toneLooks: {
      Light:  { lip: 'Coral Peach', blush: 'Peachy Glow', shadow: 'Soft Taupe', tip: 'Fresh daytime skin-first glow with sheer peach tint & sunlit cheek bloom.' },
      Medium: { lip: 'Dusty Mauve', blush: 'Coral Sun',   shadow: 'Soft Taupe', tip: 'Soft satin mauve lip stain with airy coral blush for effortless daily wear.' },
      Deep:   { lip: 'Terracotta',  blush: 'Warm Spice',  shadow: 'Bronze Glam',tip: 'Dewy warm terracotta stain with radiant cheek warmth & groomed natural brows.' },
    },
  },
  {
    id: 'festive',
    label: 'Festive & Ethnic',
    icon: '🪔',
    tag: 'Jewel Radiance',
    desc: 'Golden shimmer lids, rich kohl/kajal lower waterline, vibrant lip & festive glow.',
    defaultFinish: 'satin',
    defaultLiner: 'kajal',
    contourBoost: 1.2,
    highlightBoost: 1.4,
    blushBoost: 1.15,
    shadowBoost: 1.3,
    toneLooks: {
      Light:  { lip: 'Terracotta',     blush: 'Coral Sun',    shadow: 'Champagne Gold', tip: 'Festive saffron-gold shimmer lid, kohl kajal definition & warm terracotta lip.' },
      Medium: { lip: 'Bridal Crimson', blush: 'Warm Spice',   shadow: 'Copper Shimmer', tip: 'Kundan-inspired copper-gold shimmer, deep kajal waterline & crimson lip.' },
      Deep:   { lip: 'Ruby Red',       blush: 'Cherry Flush', shadow: 'Champagne Gold', tip: 'Royal gold lid contrast, bold kohl eyes & luminous ruby jewel-toned lip.' },
    },
  },
]

const FACE_TECHNIQUES = {
  Oval: {
    blushStrategy: 'Classic Cheekbone Sweep — blend diagonally from cheek apple toward upper ear to preserve natural Golden Ratio symmetry.',
    contourStrategy: 'Light perimeter sculpting along temples and under chin.',
  },
  Round: {
    blushStrategy: 'High-Temple Elongation Lift — place blush slightly higher and angled steeply (42°) toward temples to slim cheeks.',
    contourStrategy: 'Vertical jawline & lower-cheek shadow contouring to visually elongate proportions.',
  },
  Square: {
    blushStrategy: 'Soft Circular Apple Blend — diffuse blush in rounded strokes on the apples of cheeks to soften jaw corners.',
    contourStrategy: 'Targeted gonial jaw-angle blending to smoothly round angular edges.',
  },
  Heart: {
    blushStrategy: 'Mid-Cheek Horizontal Sweep — blend outward below cheekbone center to add balanced lower-face fullness.',
    contourStrategy: 'Temple & forehead-side contouring to harmonize a broader upper face with a delicate chin.',
  },
  Oblong: {
    blushStrategy: 'Horizontal Cheekbone Band (0°) — sweep across mid-cheek horizontally to create proportional facial width.',
    contourStrategy: 'Top forehead hairline and chin-tip shading to visually shorten vertical face length.',
  },
}

export function getOccasionMakeupPlan(occasionId, faceShape = 'Oval', skinTone = 'Medium', undertone = 'Neutral') {
  const occ = OCCASION_PROFILES.find((o) => o.id === occasionId) || OCCASION_PROFILES[0]
  const toneKey = occ.toneLooks[skinTone] ? skinTone : 'Medium'
  const look = occ.toneLooks[toneKey]
  const faceTech = FACE_TECHNIQUES[faceShape] || FACE_TECHNIQUES.Oval

  return {
    occasion: occ,
    lip: look.lip,
    blush: look.blush,
    shadow: look.shadow,
    finish: occ.defaultFinish,
    liner: occ.defaultLiner,
    contourBoost: occ.contourBoost,
    highlightBoost: occ.highlightBoost,
    blushBoost: occ.blushBoost,
    shadowBoost: occ.shadowBoost,
    blushStrategy: faceTech.blushStrategy,
    contourStrategy: faceTech.contourStrategy,
    headline: `${occ.icon} ${occ.label} × ${faceShape} Face (${skinTone} · ${undertone})`,
    advice: `${look.tip} ${faceTech.blushStrategy}`,
  }
}

export const AI_MAKEUP_GUIDE = {
  Light: {
    Oval:   { lips: ['Soft Rose', 'Coral Peach'], blush: 'Peachy Glow', advice: 'Balanced oval features with fair skin glow with peachy corals and lifted rose blush.' },
    Round:  { lips: ['Coral Peach', 'Warm Nude'], blush: 'Peachy Glow', advice: 'Temple-swept blush and defined nude lip elongate round facial proportions.' },
    Square: { lips: ['Soft Rose', 'Nude Glaze'],  blush: 'Rose Petal',  advice: 'Circular apple blush and rounded rosy lips diffuse sharp jaw corners gently.' },
    Heart:  { lips: ['Warm Nude', 'Dusty Mauve'], blush: 'Rose Petal',  advice: 'Horizontal mid-cheek blush balances a tapered chin with a broader forehead.' },
    Oblong: { lips: ['Coral Peach', 'Soft Rose'], blush: 'Coral Sun',   advice: 'Horizontal cheek blush and fuller coral lips add proportional width.' },
  },
  Medium: {
    Oval:   { lips: ['Berry Velvet', 'Warm Nude'],  blush: 'Rose Petal',   advice: 'Warm berry and terracotta tones flatter medium skin and natural oval symmetry.' },
    Round:  { lips: ['Berry Velvet', 'Terracotta'], blush: 'Cherry Flush', advice: 'Bold berry lip and high temple blush lift and slim fuller cheeks.' },
    Square: { lips: ['Warm Nude', 'Dusty Mauve'],   blush: 'Warm Spice',   advice: 'Soft mauve lip and circular warm blush soften strong jawlines.' },
    Heart:  { lips: ['Berry Velvet', 'Coral Peach'],blush: 'Peachy Glow',  advice: 'Rich lip shades draw focus downward while mid-cheek blush balances chin width.' },
    Oblong: { lips: ['Terracotta', 'Dusty Mauve'],  blush: 'Coral Sun',    advice: 'Horizontal cheek blush and earthy terracotta shorten perceived facial length.' },
  },
  Deep: {
    Oval:   { lips: ['Plum Wine', 'Deep Raisin'],  blush: 'Cherry Flush', advice: 'Jewel-toned plum and cherry blush create luminous royal contrast.' },
    Round:  { lips: ['Ruby Red', 'Plum Wine'],     blush: 'Cherry Flush', advice: 'Steep upward blush & sculpted contour accentuate cheekbones beautifully.' },
    Square: { lips: ['Deep Raisin', 'Warm Nude'],  blush: 'Soft Berry',   advice: 'Raisin-berry lips and diffused apple blush soften angular jawlines.' },
    Heart:  { lips: ['Ruby Red', 'Plum Wine'],     blush: 'Soft Berry',   advice: 'Statement ruby lips and horizontal berry blush harmonize chin and forehead.' },
    Oblong: { lips: ['Coral Peach', 'Terracotta'], blush: 'Warm Spice',   advice: 'Warm terracotta and horizontal spice blush bring flattering mid-face fullness.' },
  },
}

const PALETTES = {
  Light:  { blush: '228,120,132', lip: '188,62,88',  shadow: '148,98,92' },
  Medium: { blush: '210,98,105',  lip: '162,42,65',  shadow: '122,76,65' },
  Deep:   { blush: '182,72,85',   lip: '132,28,52',  shadow: '88,50,44'  },
}

const BLUSH_ANGLE = { Oblong: 0, Round: 0.44, Square: 0.16, Heart: 0.12, Oval: 0.26 }

const CONTOUR = {
  Oblong: [[10, 0.28, 0.07], [152, 0.20, 0.06]],
  Round:  [[172, 0.11, 0.13], [397, 0.11, 0.13]],
  Square: [[172, 0.10, 0.10], [397, 0.10, 0.10]],
  Heart:  [[54, 0.12, 0.08], [284, 0.12, 0.08], [152, 0.17, 0.05]],
  Oval:   [[10, 0.20, 0.05], [152, 0.14, 0.04]],
}

const LIP_OUTER   = [61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146]
const LIP_INNER   = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95]
const BROW_L      = [70, 63, 105, 66, 107, 55, 65, 52, 53, 46]
const BROW_R      = [300, 293, 334, 296, 336, 285, 295, 282, 283, 276]
const LID_L       = [33, 246, 161, 160, 159, 158, 157, 173, 133]
const LID_R       = [263, 466, 388, 387, 386, 385, 384, 398, 362]
const LOWER_LID_L = [33, 7, 163, 144, 145, 153, 154, 155, 133]
const LOWER_LID_R = [263, 249, 390, 373, 374, 380, 381, 382, 362]

/**
 * Sample 3-zone facial skin RGB, perceived luminance, tone, and undertone.
 */
export function sampleToneDetailed(ctx, lm, w, h) {
  const zones = [205, 425, 151]
  let rSum = 0, gSum = 0, bSum = 0, count = 0

  for (const zi of zones) {
    const c = px(lm, zi, w, h)
    const x = Math.max(0, Math.min(w - 14, Math.round(c.x - 7)))
    const y = Math.max(0, Math.min(h - 14, Math.round(c.y - 7)))
    try {
      const d = ctx.getImageData(x, y, 14, 14).data
      for (let k = 0; k < d.length; k += 4) {
        rSum += d[k]
        gSum += d[k + 1]
        bSum += d[k + 2]
        count++
      }
    } catch (e) {}
  }

  const r = count ? Math.round(rSum / count) : 185
  const g = count ? Math.round(gSum / count) : 138
  const b = count ? Math.round(bSum / count) : 114
  const lum = 0.299 * r + 0.587 * g + 0.114 * b
  const tone = lum > 162 ? 'Light' : lum > 108 ? 'Medium' : 'Deep'
  const warmth = (r - b) / Math.max(1, (r + g + b) / 3)
  const undertone = warmth > 0.34 ? 'Warm' : warmth < 0.22 ? 'Cool' : 'Neutral'

  return {
    tone,
    undertone,
    rgb: [r, g, b],
    luminance: Number(lum.toFixed(1)),
  }
}

export function sampleTone(ctx, lm, w, h) {
  return sampleToneDetailed(ctx, lm, w, h).tone
}

export function analyzeSkinMetrics(ctx, lm, w, h) {
  if (!ctx || !lm) return { tone: 'Medium', hydration: 'Normal', smoothness: '85%' }
  const zones = [151, 116, 345]
  let totalLuminance = 0, pixelsCount = 0
  zones.forEach((id) => {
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
    tone,
    skinType,
    smoothness: `${smoothness}%`,
    underEyeTone: avgLum > 130 ? 'Refreshed' : 'Mild shadow',
    pores: avgLum > 145 ? 'Visible T-zone' : 'Fine / Balanced',
  }
}

export function drawSkincareOverlay(ctx, lm, w, h) {
  ctx.save()
  const zones = [
    { id: 151, label: 'Forehead' },
    { id: 116, label: 'Left Cheek' },
    { id: 345, label: 'Right Cheek' },
    { id: 152, label: 'Chin' },
    { id: 4, label: 'Nose / T-zone' },
  ]
  ctx.strokeStyle = '#C23A61'
  ctx.fillStyle = 'rgba(194, 58, 97, 0.15)'
  ctx.lineWidth = 2
  ctx.font = '11px sans-serif'
  zones.forEach((z) => {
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
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha))
  ctx.filter = blur > 0 ? `blur(${blur}px)` : 'none'
  fn()
  ctx.restore()
}

function spot(ctx, x, y, rx, ry, angle, rgb) {
  ctx.fillStyle = 'rgb(' + rgb + ')'
  ctx.beginPath()
  ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), angle, 0, Math.PI * 2)
  ctx.fill()
}

/**
 * ════════════════════════════════════════════════════════════════
 * REALISTIC OCCASION & FACE-ADAPTIVE MAKEUP ENGINE v3
 * ════════════════════════════════════════════════════════════════
 */
export function drawMakeup(ctx, lm, w, h, shape, tone, options = {}) {
  const pal = PALETTES[tone] || PALETTES.Medium
  const lipColor = options.lipColor || pal.lip
  const blushColor = options.blushColor || pal.blush
  const finishMode = options.finish || 'satin'
  const linerStyle = options.linerStyle || 'classic' // 'winged' | 'classic' | 'kajal' | 'soft'
  const shadowPal = EYESHADOW_PALETTES[options.shadowName] || EYESHADOW_PALETTES['Rose Gold']

  const intensity = options.intensity ?? 1.0
  const contourMult = (options.contourBoost ?? 1.0) * intensity
  const highlightMult = (options.highlightBoost ?? 1.0) * intensity
  const blushMult = (options.blushBoost ?? 1.0) * intensity
  const shadowMult = (options.shadowBoost ?? 1.0) * intensity

  const top = px(lm, 10, w, h)
  const chin = px(lm, 152, w, h)
  const leftCheek = px(lm, 234, w, h)
  const rightCheek = px(lm, 454, w, h)
  const W = dist(leftCheek, rightCheek)
  const H = dist(top, chin)
  const mid = { x: (leftCheek.x + rightCheek.x) / 2, y: (top.y + chin.y) / 2 }

  // ── 1. FACIAL CONTOUR (Face-shape sculpted) ───────────────────────────────
  layer(ctx, 'multiply', 0.19 * contourMult, W * 0.055, () => {
    ;(CONTOUR[shape] || CONTOUR.Oval).forEach(([i, rx, ry]) => {
      const c = px(lm, i, w, h)
      const x = c.x + (mid.x - c.x) * 0.12
      const y = c.y + (mid.y - c.y) * 0.12
      spot(ctx, x, y, W * rx, H * ry, 0, '125,82,65')
    })
  })

  // ── 2. OCCASION HIGHLIGHTER (Cheekbones, Nose Bridge, Brow Bone) ──────────
  layer(ctx, 'soft-light', 0.25 * highlightMult, W * 0.025, () => {
    const nbr = px(lm, 168, w, h)
    spot(ctx, nbr.x, nbr.y, W * 0.022, H * 0.085, 0, '255,248,236')
    const lBrow = px(lm, 70, w, h)
    const rBrow = px(lm, 300, w, h)
    spot(ctx, lBrow.x, lBrow.y - H * 0.018, W * 0.052, H * 0.024, 0, '255,248,238')
    spot(ctx, rBrow.x, rBrow.y - H * 0.018, W * 0.052, H * 0.024, 0, '255,248,238')
    // Cheekbone tops
    const lTop = px(lm, 116, w, h)
    const rTop = px(lm, 345, w, h)
    spot(ctx, lTop.x, lTop.y, W * 0.065, H * 0.022, 0.3, '255,244,225')
    spot(ctx, rTop.x, rTop.y, W * 0.065, H * 0.022, -0.3, '255,244,225')
  })

  // ── 3. AIRBRUSHED BLUSH (Face-shape placement angle & height) ─────────────
  const blushAngle = BLUSH_ANGLE[shape] ?? 0.26
  const bry = shape === 'Oblong' ? H * 0.036 : H * 0.056
  const blushLiftY = shape === 'Round' ? -H * 0.025 : shape === 'Heart' ? H * 0.012 : 0

  layer(ctx, 'multiply', 0.25 * blushMult, W * 0.072, () => {
    const l = px(lm, 205, w, h)
    const r = px(lm, 425, w, h)
    spot(ctx, l.x, l.y + blushLiftY, W * 0.165, bry * 1.38, blushAngle, blushColor)
    spot(ctx, r.x, r.y + blushLiftY, W * 0.165, bry * 1.38, -blushAngle, blushColor)
  })
  layer(ctx, 'multiply', 0.34 * blushMult, W * 0.03, () => {
    const l = px(lm, 205, w, h)
    const r = px(lm, 425, w, h)
    spot(ctx, l.x, l.y + blushLiftY, W * 0.088, bry * 0.78, blushAngle, blushColor)
    spot(ctx, r.x, r.y + blushLiftY, W * 0.088, bry * 0.78, -blushAngle, blushColor)
  })

  // ── 4. EYE SHADOW, SHIMMER & OCCASION LINER ───────────────────────────────
  ;[
    { lid: LID_L, lower: LOWER_LID_L, dir: -1 },
    { lid: LID_R, lower: LOWER_LID_R, dir: 1 },
  ].forEach(({ lid, lower, dir }) => {
    const pts = lid.map((i) => px(lm, i, w, h))
    const outerPt = pts[0]
    const innerPt = pts[pts.length - 1]
    const eyeW = dist(outerPt, innerPt)
    const eyeH = Math.max(...pts.map((p) => p.y)) - Math.min(...pts.map((p) => p.y))

    // Crease pigment
    layer(ctx, 'multiply', shadowPal.intensity * shadowMult, eyeW * 0.14, () => {
      ctx.fillStyle = 'rgb(' + shadowPal.crease + ')'
      ctx.beginPath()
      pts.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
      ;[...pts].reverse().forEach((p) => ctx.lineTo(p.x, p.y - eyeW * 0.38))
      ctx.closePath()
      ctx.fill()
    })

    // Shimmer lid pop
    layer(ctx, 'soft-light', 0.44 * shadowMult, eyeW * 0.05, () => {
      const centerX = (outerPt.x + innerPt.x) / 2
      const topY = Math.min(...pts.map((p) => p.y))
      spot(ctx, centerX, topY + eyeH * 0.45, eyeW * 0.16, eyeH * 0.38, 0, shadowPal.shimmer)
    })

    // Upper liner
    const linerAlpha = linerStyle === 'soft' ? 0.38 : linerStyle === 'winged' ? 0.72 : 0.58
    const linerWidth = linerStyle === 'winged' ? Math.max(1.5, eyeW * 0.065) : Math.max(1.0, eyeW * 0.045)
    layer(ctx, 'source-over', linerAlpha, 0.5, () => {
      ctx.strokeStyle = 'rgb(26,18,16)'
      ctx.lineWidth = linerWidth
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      pts.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
      ctx.stroke()

      // Winged flick for Wedding & Party occasions
      if (linerStyle === 'winged') {
        ctx.beginPath()
        ctx.moveTo(outerPt.x, outerPt.y)
        ctx.lineTo(outerPt.x + dir * eyeW * 0.16, outerPt.y - eyeW * 0.11)
        ctx.stroke()
      }
    })

    // Lower lash kajal / kohl
    const lowerAlpha = linerStyle === 'kajal' ? 0.52 : linerStyle === 'winged' ? 0.30 : 0.18
    layer(ctx, 'multiply', lowerAlpha, linerStyle === 'kajal' ? 1.0 : 0.7, () => {
      ctx.strokeStyle = linerStyle === 'kajal' ? 'rgb(22,16,16)' : 'rgb(75,48,40)'
      ctx.lineWidth = linerStyle === 'kajal' ? Math.max(1.4, eyeW * 0.045) : Math.max(0.8, eyeW * 0.024)
      ctx.lineCap = 'round'
      const ll = lower.map((i) => px(lm, i, w, h))
      ctx.beginPath()
      ll.forEach((p, k) => (k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
      ctx.stroke()
    })
  })

  // ── 5. EYEBROWS (Tone-matched) ────────────────────────────────────────────
  const browRgb = tone === 'Light' ? '75,52,38' : tone === 'Medium' ? '50,34,24' : '28,18,14'
  layer(ctx, 'multiply', 0.30 * Math.min(1.2, intensity), 1.0, () => {
    ctx.fillStyle = 'rgb(' + browRgb + ')'
    ;[BROW_L, BROW_R].forEach((ids) => {
      ctx.beginPath()
      trace(ctx, lm, ids, w, h)
      ctx.fill()
    })
  })

  // ── 6. UNDER-EYE BRIGHTENER ───────────────────────────────────────────────
  layer(ctx, 'soft-light', 0.18 * highlightMult, W * 0.025, () => {
    ;[LID_L, LID_R].forEach((lid) => {
      const pts = lid.map((i) => px(lm, i, w, h))
      const inner = pts[0]
      const outer = pts[pts.length - 1]
      const midX = (inner.x + outer.x) / 2
      const baseY = Math.max(...pts.map((p) => p.y))
      ctx.beginPath()
      ctx.moveTo(inner.x, baseY)
      ctx.lineTo(outer.x, baseY)
      ctx.lineTo(midX, baseY + H * 0.052)
      ctx.closePath()
      ctx.fillStyle = 'rgb(255,248,238)'
      ctx.fill()
    })
  })

  // ── 7. REALISTIC LIPS (Satin / Matte / Glass Gloss) ───────────────────────
  const lipBaseAlpha = (finishMode === 'matte' ? 0.76 : finishMode === 'gloss' ? 0.58 : 0.66) * Math.min(1.25, intensity)
  layer(ctx, 'multiply', lipBaseAlpha, 0.8, () => {
    ctx.fillStyle = 'rgb(' + lipColor + ')'
    ctx.beginPath()
    trace(ctx, lm, LIP_OUTER, w, h)
    trace(ctx, lm, LIP_INNER, w, h)
    ctx.fill('evenodd')
  })

  layer(ctx, 'multiply', 0.22 * Math.min(1.2, intensity), W * 0.015, () => {
    ctx.fillStyle = 'rgb(' + lipColor + ')'
    ctx.beginPath()
    trace(ctx, lm, LIP_OUTER, w, h)
    trace(ctx, lm, LIP_INNER, w, h)
    ctx.fill('evenodd')
  })

  const a14 = px(lm, 14, w, h)
  const a17 = px(lm, 17, w, h)
  const a0 = px(lm, 0, w, h)
  const mouthW = dist(px(lm, 61, w, h), px(lm, 291, w, h))

  if (finishMode === 'gloss' || finishMode === 'satin') {
    layer(ctx, 'soft-light', finishMode === 'gloss' ? 0.74 : 0.42, 1.8, () => {
      spot(ctx, (a14.x + a17.x) / 2, (a14.y + a17.y) / 2, mouthW * 0.15, mouthW * 0.038, 0, '255,255,255')
    })
    layer(ctx, 'soft-light', finishMode === 'gloss' ? 0.56 : 0.28, 1.0, () => {
      spot(ctx, a0.x, a0.y + H * 0.005, mouthW * 0.08, mouthW * 0.022, 0, '255,250,245')
    })
  }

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
