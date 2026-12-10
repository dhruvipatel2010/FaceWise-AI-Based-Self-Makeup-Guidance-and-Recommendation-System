import api from './api'

const STORAGE_KEY = 'facewise_saved_looks'
const MAX_LOCAL_LOOKS = 12

/**
 * Capture horizontally mirrored (natural self-view) Before & After images
 * from the live video and overlay canvas so Dashboard & downloads match the preview.
 */
export function captureMirroredImages(video, canvas) {
  const w = video.videoWidth || canvas.width || 720
  const h = video.videoHeight || canvas.height || 540

  const renderMirrored = (source, quality) => {
    const off = document.createElement('canvas')
    off.width = w
    off.height = h
    const ctx = off.getContext('2d')
    ctx.translate(w, 0)
    ctx.scale(-1, 1)
    ctx.drawImage(source, 0, 0, w, h)
    return off.toDataURL('image/jpeg', quality)
  }

  return {
    before: renderMirrored(video, 0.80),
    after: renderMirrored(canvas, 0.90),
    w,
    h,
  }
}

function readLocalLooks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalLooks(list) {
  let trimmed = list.slice(0, MAX_LOCAL_LOOKS)
  while (trimmed.length > 0) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed))
      return
    } catch {
      // Drop oldest entry if localStorage quota is tight
      trimmed = trimmed.slice(0, trimmed.length - 1)
    }
  }
}

/**
 * Save captured Makeup or Haircut photo to both localStorage and MongoDB (/looks).
 */
export async function saveLookSnapshot(payload) {
  const clientId = `look_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  const entry = {
    id: clientId,
    client_id: clientId,
    category: payload.category,
    title: payload.title,
    occasion: payload.occasion || null,
    face_shape: payload.face_shape || null,
    skin_tone: payload.skin_tone || null,
    details: payload.details || {},
    before_image: payload.before_image,
    after_image: payload.after_image,
    created_at: new Date().toISOString(),
  }

  const existing = readLocalLooks()
  writeLocalLooks([entry, ...existing])

  try {
    const res = await api.post('/looks', {
      client_id: clientId,
      category: entry.category,
      title: entry.title,
      occasion: entry.occasion,
      face_shape: entry.face_shape,
      skin_tone: entry.skin_tone,
      details: entry.details,
      before_image: entry.before_image,
      after_image: entry.after_image,
    })
    if (res.data?.id) {
      const updated = readLocalLooks().map((item) =>
        item.client_id === clientId ? { ...item, id: res.data.id } : item
      )
      writeLocalLooks(updated)
      return { ...entry, id: res.data.id, synced: true }
    }
  } catch {
    // Offline/DB fallback safely handled by localStorage
  }
  return { ...entry, synced: false }
}

/**
 * Fetch saved looks from MongoDB and merge cleanly with localStorage fallback.
 */
export async function fetchSavedLooks() {
  const local = readLocalLooks()
  try {
    const res = await api.get('/looks')
    const remote = Array.isArray(res.data) ? res.data : []
    const seen = new Set()
    const merged = []

    for (const item of [...remote, ...local]) {
      const key = item.client_id || item.id
      if (key && seen.has(key)) continue
      if (key) seen.add(key)
      merged.push(item)
    }

    merged.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0))
    return merged
  } catch {
    return local
  }
}

/**
 * Delete a saved look from localStorage and backend.
 */
export async function deleteSavedLook(look) {
  const targetKey = look.client_id || look.id
  const filtered = readLocalLooks().filter(
    (item) => item.id !== look.id && (!targetKey || item.client_id !== targetKey)
  )
  writeLocalLooks(filtered)

  try {
    await api.delete(`/looks/${look.id || look.client_id}`)
  } catch {
    // Ignore if local-only
  }
}

/**
 * Trigger an immediate image file download.
 */
export function downloadLookImage(dataUrl, filename) {
  if (!dataUrl) return
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = filename || `facewise-look-${Date.now()}.jpg`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
