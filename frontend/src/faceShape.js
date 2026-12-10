const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

/**
 * Extracts 5 anthropometric geometric ratios from MediaPipe 478 3D landmarks:
 *   10: forehead top, 152: chin, 234 & 454: cheekbones,
 *   54 & 284: forehead sides, 172 & 397: jaw corners,
 *   148 & 377: lower chin taper points
 */
export function extractFaceFeatures(lm) {
  const height = dist(lm[10], lm[152])
  const cheek = Math.max(1e-5, dist(lm[234], lm[454]))
  const forehead = dist(lm[54], lm[284])
  const jaw = Math.max(1e-5, dist(lm[172], lm[397]))
  const chinSpan = lm[148] && lm[377] ? dist(lm[148], lm[377]) : jaw * 0.55

  const height_cheek_ratio = Number((height / cheek).toFixed(4))
  const jaw_cheek_ratio = Number((jaw / cheek).toFixed(4))
  const forehead_cheek_ratio = Number((forehead / cheek).toFixed(4))
  const forehead_jaw_ratio = Number((forehead / jaw).toFixed(4))
  const chin_sharpness = Number((chinSpan / jaw).toFixed(4))

  return {
    height_cheek_ratio,
    jaw_cheek_ratio,
    forehead_cheek_ratio,
    forehead_jaw_ratio,
    chin_sharpness,
  }
}

export function getFaceShape(lm) {
  const feats = extractFaceFeatures(lm)
  const ratio = feats.height_cheek_ratio
  const jawToCheek = feats.jaw_cheek_ratio
  const foreheadToJaw = feats.forehead_jaw_ratio

  let shape = 'Oval'
  if (ratio > 1.45) shape = 'Oblong'
  else if (ratio < 1.15 && jawToCheek > 0.8) shape = 'Square'
  else if (ratio < 1.15) shape = 'Round'
  else if (foreheadToJaw > 1.2) shape = 'Heart'

  return {
    shape,
    ratio: Number(ratio.toFixed(2)),
    features: feats,
  }
}
