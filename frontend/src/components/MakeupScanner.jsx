import { useEffect, useRef, useState } from 'react'
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import { getFaceShape } from '../faceShape'
import { drawMakeup, sampleTone, LIP_COLORS, BLUSH_COLORS, AI_MAKEUP_GUIDE } from '../makeupOverlay'

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
const FACE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

const FINISH_OPTIONS = [
  { key: 'satin', label: '✨ Satin', desc: 'Natural luminous finish' },
  { key: 'matte', label: '🫧 Matte', desc: 'Full-coverage no-shine' },
  { key: 'gloss', label: '💋 Glass Lip', desc: 'High-gloss wet look' },
]

export default function MakeupScanner({ onDetected }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const landmarkerRef = useRef(null)
  const filesetRef = useRef(null)
  const rafRef = useRef(0)
  const lastShapeAt = useRef(0)

  const [active, setActive] = useState(false)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [faceShape, setFaceShape] = useState(null)
  const [skinTone, setSkinTone] = useState('')
  const [tryOn, setTryOn] = useState(true)
  const [finish, setFinish] = useState('satin')

  const [selectedLip, setSelectedLip] = useState('Berry Velvet')
  const [selectedBlush, setSelectedBlush] = useState('Rose Petal')

  // Snapshot / Before-After
  const [capturedPhoto, setCapturedPhoto] = useState(null)
  const [showOriginal, setShowOriginal] = useState(false)

  // Intensity slider (0.5 → 1.5 multiplier, default 1.0)
  const [intensity, setIntensity] = useState(1.0)

  // AI Guide based on detected skin tone & face shape
  const currentToneKey  = skinTone  || 'Medium'
  const currentShapeKey = faceShape?.shape || 'Oval'
  const aiGuide = (AI_MAKEUP_GUIDE[currentToneKey] || AI_MAKEUP_GUIDE.Medium)[currentShapeKey]
            || (AI_MAKEUP_GUIDE.Medium || {}).Oval

  // Refs for rAF loop
  const tryOnRef    = useRef(true)
  const lipRef      = useRef(LIP_COLORS['Berry Velvet'])
  const blushRef    = useRef(BLUSH_COLORS['Rose Petal'])
  const shapeRef    = useRef('Oval')
  const toneRef     = useRef('Medium')
  const finishRef   = useRef('satin')
  const intensityRef = useRef(1.0)

  useEffect(() => { tryOnRef.current = tryOn }, [tryOn])
  useEffect(() => { finishRef.current = finish }, [finish])
  useEffect(() => { intensityRef.current = intensity }, [intensity])

  function pickLip(name) {
    setSelectedLip(name)
    lipRef.current = LIP_COLORS[name]
  }
  function pickBlush(name) {
    setSelectedBlush(name)
    blushRef.current = BLUSH_COLORS[name]
  }

  async function startCamera() {
    setError('')
    setLoading(true)
    setStatus('Loading AI facial model...')
    setCapturedPhoto(null)

    try {
      if (!filesetRef.current) {
        filesetRef.current = await FilesetResolver.forVisionTasks(WASM_URL)
      }
      if (!landmarkerRef.current) {
        landmarkerRef.current = await FaceLandmarker.createFromOptions(filesetRef.current, {
          baseOptions: { modelAssetPath: FACE_MODEL },
          runningMode: 'VIDEO',
          numFaces: 1,
        })
      }
      setStatus('Requesting camera access...')
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
      })
      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }

      setActive(true)
      setLoading(false)
      setStatus('')
      rafRef.current = requestAnimationFrame(loop)
    } catch (err) {
      console.error(err)
      setError('Could not access camera. Please allow camera permissions.')
      setLoading(false)
      setStatus('')
    }
  }

  function stopCamera() {
    cancelAnimationFrame(rafRef.current)
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) videoRef.current.srcObject = null
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d')
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height)
    }
    setActive(false)
    setStatus('')
  }

  function loop() {
    const video = videoRef.current
    const canvas = canvasRef.current
    const landmarker = landmarkerRef.current
    if (!video || !canvas || !landmarker) return

    if (video.readyState >= 2) {
      const w = video.videoWidth
      const h = video.videoHeight
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      ctx.drawImage(video, 0, 0, w, h)

      const result = landmarker.detectForVideo(video, performance.now())
      if (result.faceLandmarks?.length > 0) {
        const lm = result.faceLandmarks[0]
        const now = performance.now()

        if (now - lastShapeAt.current > 400) {
          lastShapeAt.current = now
          const s = getFaceShape(lm)
          const t = sampleTone(ctx, lm, w, h)
          shapeRef.current = s.shape
          toneRef.current = t
          setFaceShape(s)
          setSkinTone(t)
          if (onDetected) onDetected({ shape: s.shape, tone: t })
        }

        if (tryOnRef.current) {
          drawMakeup(ctx, lm, w, h, shapeRef.current, toneRef.current, {
            lipColor:   lipRef.current,
            blushColor: blushRef.current,
            finish:     finishRef.current,
            intensity:  intensityRef.current,
          })
        }
      }
    }

    rafRef.current = requestAnimationFrame(loop)
  }

  // ── High-Res Makeup Snapshot ─────────────────────────────────────────────
  function capturePhoto() {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    const w = video.videoWidth
    const h = video.videoHeight

    // 1. Before — clean original photo
    const origCanvas = document.createElement('canvas')
    origCanvas.width = w
    origCanvas.height = h
    origCanvas.getContext('2d').drawImage(video, 0, 0, w, h)
    const beforeDataUrl = origCanvas.toDataURL('image/jpeg', 0.95)

    // 2. After — current canvas (with makeup)
    const styledDataUrl = canvas.toDataURL('image/png')

    setCapturedPhoto({ before: beforeDataUrl, after: styledDataUrl })
    stopCamera()
  }

  function resumeCamera() {
    setCapturedPhoto(null)
    startCamera()
  }

  useEffect(() => {
    return () => stopCamera()
  }, [])

  return (
    <div className='overflow-hidden rounded-3xl border border-plum/10 bg-white shadow-sm'>
      {/* ══════════════════════════════════════════════════════════════
          HEADER BAND — full-bleed plum gradient (matches category hero)
      ══════════════════════════════════════════════════════════════ */}
      <div className='bg-gradient-to-r from-[#2A1B3D] via-[#4A1942] to-[#C23A61] px-6 py-5'>
        <div className='flex flex-wrap items-center justify-between gap-4'>
          <div>
            <div className='flex items-center gap-2 flex-wrap'>
              <span className='rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white/90'>
                AI Camera Makeup Match
              </span>
              {faceShape && skinTone && (
                <span className='rounded-full bg-rose/80 px-3 py-1 text-[10px] font-bold text-white backdrop-blur'>
                  🎯 {skinTone} Skin · {faceShape.shape} Face
                </span>
              )}
            </div>
            <h2 className='mt-2 font-display text-2xl font-bold text-white'>
              Live Face & Skin Tone Makeup Try-On
            </h2>
            <p className='mt-1 text-sm text-white/65 leading-relaxed'>
              AI scans your skin tone index & facial geometry to place blush, lips, contour & eye makeup precisely on your live camera feed.
            </p>
          </div>

          <div className='flex flex-wrap gap-2'>
            {!active && !capturedPhoto ? (
              <button
                onClick={startCamera}
                disabled={loading}
                className='min-h-11 rounded-full bg-white px-7 text-sm font-bold text-plum shadow-sm transition hover:bg-white/90 disabled:opacity-60'
              >
                {loading ? (status || 'Starting...') : '💄 Start Live Makeup Try-On'}
              </button>
            ) : capturedPhoto ? (
              <div className='flex items-center gap-2'>
                <button
                  onClick={resumeCamera}
                  className='min-h-10 rounded-full bg-white px-5 text-xs font-bold text-plum shadow-xs transition hover:bg-white/90'
                >
                  🔄 Retake
                </button>
                <a
                  href={capturedPhoto.after}
                  download={`facewise-makeup-${selectedLip.toLowerCase().replace(/\s+/g, '-')}.png`}
                  className='min-h-10 inline-flex items-center rounded-full border border-white/40 px-4 text-xs font-bold text-white hover:bg-white/15 transition'
                >
                  💾 Save Look
                </a>
              </div>
            ) : (
              <div className='flex flex-wrap gap-2'>
                <button
                  onClick={capturePhoto}
                  className='min-h-10 rounded-full bg-white px-5 text-xs font-bold text-plum shadow-xs transition hover:bg-white/90'
                >
                  📸 Take Photo
                </button>
                <button
                  onClick={() => setTryOn(!tryOn)}
                  className={
                    'min-h-10 rounded-full px-4 text-xs font-bold transition border ' +
                    (tryOn ? 'border-white bg-white/20 text-white' : 'border-white/40 text-white/70 hover:bg-white/10')
                  }
                >
                  {tryOn ? '✓ Makeup ON' : 'Makeup OFF'}
                </button>
                <button
                  onClick={stopCamera}
                  className='min-h-10 rounded-full border border-white/30 px-4 text-xs font-semibold text-white/80 hover:bg-white/10 transition'
                >
                  Stop
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Finish selector pills (satin/matte/gloss) */}
        {active && !capturedPhoto && (
          <div className='mt-4 flex items-center gap-2 flex-wrap'>
            <span className='text-[11px] font-bold text-white/60 uppercase tracking-wider'>Finish:</span>
            {FINISH_OPTIONS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFinish(f.key)}
                className={
                  'rounded-full px-3.5 py-1.5 text-[11px] font-bold transition ' +
                  (finish === f.key
                    ? 'bg-white text-plum shadow-sm'
                    : 'border border-white/30 text-white/75 hover:bg-white/15')
                }
              >
                {f.label}
              </button>
            ))}
            <div className='flex items-center gap-2 ml-4'>
              <span className='text-[11px] font-bold text-white/60 uppercase tracking-wider'>Intensity:</span>
              <input
                type='range'
                min='0.5'
                max='1.5'
                step='0.05'
                value={intensity}
                onChange={(e) => setIntensity(parseFloat(e.target.value))}
                className='w-20 accent-white cursor-pointer'
              />
              <span className='text-[11px] font-bold text-white/80'>{Math.round(intensity * 100)}%</span>
            </div>
          </div>
        )}
      </div>

      {status && <p className='px-6 pt-3 text-xs font-medium text-plum/70 animate-pulse'>{status}</p>}
      {error  && <p role='alert' className='px-6 pt-3 text-sm font-semibold text-rose'>{error}</p>}

      {/* ══════════════════════════════════════════════════════════════
          MAIN CONTENT GRID
      ══════════════════════════════════════════════════════════════ */}
      <div className='grid gap-6 p-6 md:grid-cols-12'>

        {/* ── Camera / Snapshot viewport ───────────────────────────── */}
        <div className='relative aspect-video w-full overflow-hidden rounded-2xl bg-lilac md:col-span-7'>
          <video
            ref={videoRef}
            playsInline muted
            className={'h-full w-full -scale-x-100 object-cover ' + (!active || capturedPhoto ? 'hidden' : 'block')}
          />
          <canvas
            ref={canvasRef}
            className={'pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-cover ' + (!active || capturedPhoto ? 'hidden' : 'block')}
          />

          {/* Snapshot Before/After view */}
          {capturedPhoto && (
            <div className='relative h-full w-full'>
              <img
                src={showOriginal ? capturedPhoto.before : capturedPhoto.after}
                alt='Makeup Look'
                className='h-full w-full -scale-x-100 object-cover transition-all duration-300'
              />
              <div className='absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center rounded-full bg-plum/90 p-1 text-xs font-bold text-white shadow-lg backdrop-blur'>
                <button
                  onClick={() => setShowOriginal(false)}
                  className={'rounded-full px-4 py-1.5 transition ' + (!showOriginal ? 'bg-rose text-white shadow-xs' : 'text-white/60 hover:text-white')}
                >
                  💄 Makeup (After)
                </button>
                <button
                  onClick={() => setShowOriginal(true)}
                  className={'rounded-full px-4 py-1.5 transition ' + (showOriginal ? 'bg-white text-plum shadow-xs' : 'text-white/60 hover:text-white')}
                >
                  Original (Before)
                </button>
              </div>
              <div className='absolute top-3 left-3 rounded-full bg-plum/85 px-3.5 py-1 text-[11px] font-bold text-white backdrop-blur'>
                📸 {selectedLip} · {selectedBlush} · {finish.charAt(0).toUpperCase() + finish.slice(1)} Finish
              </div>
            </div>
          )}

          {/* Camera Off Placeholder */}
          {!active && !capturedPhoto && (
            <div className='flex h-full w-full flex-col items-center justify-center p-6 text-center text-plum/60'>
              <div className='flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-sm'>
                <span className='text-2xl'>💄</span>
              </div>
              <p className='mt-3 font-display text-lg font-semibold text-plum'>Camera is currently off</p>
              <p className='mt-1 max-w-sm text-xs text-plum/70'>
                Click "Start Live Makeup Try-On" above to activate your camera and preview realistic shades live on your face.
              </p>
            </div>
          )}

          {/* Live HUD pill */}
          {active && skinTone && !capturedPhoto && (
            <div className='absolute bottom-3 left-3 flex gap-1.5'>
              <span className='rounded-full bg-plum/85 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur shadow-sm'>
                {skinTone} Skin · {faceShape?.shape} Face
              </span>
              <span className='rounded-full bg-rose/90 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur shadow-sm'>
                {finish.charAt(0).toUpperCase() + finish.slice(1)}
              </span>
            </div>
          )}
        </div>

        {/* ── AI Makeup Guidance Panel ──────────────────────────────── */}
        <div className='flex flex-col gap-4 md:col-span-5'>

          {/* ── AI Recommendation Card (skin tone + face shape) ──── */}
          {aiGuide && (
            <div className='rounded-2xl bg-gradient-to-br from-plum via-[#3d1f52] to-rose/80 p-4 text-white'>
              <div className='flex items-center gap-2 mb-2'>
                <span className='text-lg'>🤖</span>
                <span className='text-xs font-bold uppercase tracking-widest opacity-80'>AI Looks For You</span>
              </div>
              <p className='text-[11px] leading-relaxed opacity-90'>{aiGuide.advice}</p>
              <div className='mt-3 flex flex-wrap gap-2'>
                {aiGuide.lips.map(name => (
                  <button
                    key={name}
                    onClick={() => pickLip(name)}
                    className={
                      'rounded-full px-3 py-1 text-[11px] font-bold border transition ' +
                      (selectedLip === name
                        ? 'bg-white text-plum border-white shadow-sm'
                        : 'border-white/40 text-white/80 hover:bg-white/15')
                    }
                  >
                    💋 {name}
                  </button>
                ))}
                <button
                  onClick={() => pickBlush(aiGuide.blush)}
                  className={
                    'rounded-full px-3 py-1 text-[11px] font-bold border transition ' +
                    (selectedBlush === aiGuide.blush
                      ? 'bg-white text-plum border-white shadow-sm'
                      : 'border-white/40 text-white/80 hover:bg-white/15')
                  }
                >
                  🌸 {aiGuide.blush} Blush
                </button>
              </div>
              {/* One-click apply AI picks */}
              <button
                onClick={() => { pickLip(aiGuide.lips[0]); pickBlush(aiGuide.blush) }}
                className='mt-3 w-full rounded-full bg-white/20 border border-white/30 py-2 text-xs font-bold text-white hover:bg-white/30 transition'
              >
                ✨ Apply AI Recommendation
              </button>
            </div>
          )}

          {/* ── Lipstick Palette ─────────────────────────────────── */}
          <div className='rounded-2xl border border-plum/10 bg-page p-4'>
            <div className='flex items-center justify-between mb-2'>
              <h3 className='font-display text-sm font-bold text-plum'>💋 Lipstick Shades</h3>
              <span className='text-[10px] font-bold text-rose bg-rose/10 px-2 py-0.5 rounded-full'>
                {currentToneKey} Tone Match
              </span>
            </div>
            <div className='flex flex-wrap gap-1.5'>
              {Object.keys(LIP_COLORS).map((name) => {
                const isAI   = aiGuide?.lips.includes(name)
                const isSelected = selectedLip === name
                const rgb = LIP_COLORS[name].split(',').map(Number)
                return (
                  <button
                    key={name}
                    onClick={() => pickLip(name)}
                    title={name}
                    className={
                      'h-8 rounded-full px-3 text-[11px] font-semibold transition flex items-center gap-1.5 ' +
                      (isSelected
                        ? 'ring-2 ring-rose ring-offset-1 shadow-sm text-white'
                        : isAI
                        ? 'ring-2 ring-rose/50 text-plum bg-white hover:ring-rose'
                        : 'border border-plum/15 bg-white hover:border-rose text-plum/80')
                    }
                    style={isSelected ? { backgroundColor: `rgb(${LIP_COLORS[name]})` } : {}}
                  >
                    <span
                      className='h-3.5 w-3.5 rounded-full flex-shrink-0 shadow-inner'
                      style={{ backgroundColor: `rgb(${LIP_COLORS[name]})` }}
                    />
                    {name}
                    {isAI && <span className='text-[9px]'>⭐</span>}
                  </button>
                )
              })}
            </div>
          </div>

          {/* ── Blush Palette ─────────────────────────────────────── */}
          <div className='rounded-2xl border border-plum/10 bg-page p-4'>
            <div className='flex items-center justify-between mb-1'>
              <h3 className='font-display text-sm font-bold text-plum'>🌸 Blush Placement</h3>
              <span className='text-[10px] font-bold text-plum/60 bg-plum/5 px-2 py-0.5 rounded-full'>
                {currentShapeKey} Face Contour
              </span>
            </div>
            <p className='text-[11px] text-plum/60 mb-2.5'>
              {aiGuide
                ? `AI Technique: ${currentShapeKey === 'Round' ? 'Angled high-temple sweep to elongate' : currentShapeKey === 'Square' ? 'Soft circular apple blend to soften angles' : currentShapeKey === 'Heart' ? 'Mid-cheek horizontal blend to widen chin' : currentShapeKey === 'Oblong' ? 'Horizontal cheekbone sweep to add width' : 'Classic cheekbone contour for symmetry'}`
                : 'Click a shade to preview blush placement live.'}
            </p>
            <div className='flex flex-wrap gap-1.5'>
              {Object.keys(BLUSH_COLORS).map((name) => {
                const isAI   = aiGuide?.blush === name
                const isSelected = selectedBlush === name
                return (
                  <button
                    key={name}
                    onClick={() => pickBlush(name)}
                    className={
                      'h-8 rounded-full px-3 text-[11px] font-semibold transition flex items-center gap-1.5 ' +
                      (isSelected
                        ? 'ring-2 ring-plum ring-offset-1 shadow-sm text-white'
                        : isAI
                        ? 'ring-2 ring-plum/50 text-plum bg-white hover:ring-plum'
                        : 'border border-plum/15 bg-white hover:border-plum text-plum/80')
                    }
                    style={isSelected ? { backgroundColor: `rgb(${BLUSH_COLORS[name]})` } : {}}
                  >
                    <span
                      className='h-3.5 w-3.5 rounded-full flex-shrink-0 shadow-inner'
                      style={{ backgroundColor: `rgb(${BLUSH_COLORS[name]})` }}
                    />
                    {name}
                    {isAI && <span className='text-[9px]'>⭐</span>}
                  </button>
                )
              })}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
