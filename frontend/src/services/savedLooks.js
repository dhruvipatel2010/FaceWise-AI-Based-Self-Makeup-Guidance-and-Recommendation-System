import api from './api'

const STORAGE_PREFIX = 'facewise_saved_looks'
const MAX_LOCAL_LOOKS = 12

/**
 * Extract unique user ID (`sub`) from stored JWT token so every user's
 * saved photos, orders, and cart stay strictly isolated on shared browsers.
 */
export function getCurrentUserIdFromToken() {
  try {
    const token = localStorage.getItem('token')
    if (!token) return null
    const parts = token.split('.')
    if (parts.length < 2) return null
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
    const payload = JSON.parse(atob(padded))
    return payload?.sub ? String(payload.sub) : null
  } catch {
    return null
  }
}

export function getUserScopedKey(baseKey) {
  const uid = getCurrentUserIdFromToken()
  return uid ? `${baseKey}_${uid}` : null
}

function cleanLegacySharedStorage() {
  try {
    // Remove old unscoped keys so photos from earlier sessions never leak across accounts
    localStorage.removeItem('facewise_saved_looks')
    localStorage.removeItem('facewise_orders')
  } catch {
    // ignore
  }
}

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
  cleanLegacySharedStorage()
  const key = getUserScopedKey(STORAGE_PREFIX)
  if (!key) return []
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeLocalLooks(list) {
  const key = getUserScopedKey(STORAGE_PREFIX)
  if (!key) return
  let trimmed = list.slice(0, MAX_LOCAL_LOOKS)
  while (trimmed.length > 0) {
    try {
      localStorage.setItem(key, JSON.stringify(trimmed))
      return
    } catch {
      trimmed = trimmed.slice(0, trimmed.length - 1)
    }
  }
  try {
    localStorage.setItem(key, JSON.stringify([]))
  } catch {
    // ignore
  }
}

/**
 * Save captured Makeup or Haircut photo strictly under the logged-in user's account
 * (both user-scoped localStorage and MongoDB /looks).
 */
export async function saveLookSnapshot(payload) {
  const uid = getCurrentUserIdFromToken()
  if (!uid) return null

  const clientId = `look_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  const entry = {
    id: clientId,
    client_id: clientId,
    user_id: uid,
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
    // Offline fallback stays strictly scoped to uid
  }
  return { ...entry, synced: false }
}

/**
 * Fetch saved looks strictly for the currently authenticated user.
 */
export async function fetchSavedLooks() {
  const uid = getCurrentUserIdFromToken()
  if (!uid) return []

  const local = readLocalLooks().filter((item) => !item.user_id || item.user_id === uid)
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
 * Delete a saved look from the current user's localStorage and backend.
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
