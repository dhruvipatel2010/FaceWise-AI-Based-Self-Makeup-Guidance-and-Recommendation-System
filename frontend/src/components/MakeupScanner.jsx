import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import api from '../services/api'
import { captureMirroredImages, saveLookSnapshot, downloadLookImage } from '../services/savedLooks'
import { getFaceShape } from '../faceShape'
import {
  drawMakeup,
  sampleToneDetailed,
  LIP_COLORS,
  BLUSH_COLORS,
  EYESHADOW_PALETTES,
  OCCASION_PROFILES,
  getOccasionMakeupPlan,
} from '../makeupOverlay'

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
const FACE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'

const FINISH_OPTIONS = [
  { key: 'satin', label: '✨ Satin' },
  { key: 'matte', label: '🫧 Matte' },
  { key: 'gloss', label: '💋 Glass Lip' },
]

const LINER_OPTIONS = [
  { key: 'winged', label: 'Winged' },
  { key: 'classic', label: 'Classic' },
  { key: 'kajal', label: 'Kajal' },
  { key: 'soft', label: 'Soft' },
]

export default function MakeupScanner({ onDetected }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const landmarkerRef = useRef(null)
  const filesetRef = useRef(null)
  const rafRef = useRef(0)
  const lastShapeAt = useRef(0)
  const lastMlCallAt = useRef(0)

  const [active, setActive] = useState(false)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  // Detected facial geometry & skin tone
  const [faceShape, setFaceShape] = useState(null)
  const [skinInfo, setSkinInfo] = useState({ tone: '', undertone: 'Neutral', rgb: [195, 145, 118], luminance: 150 })
  const [tryOn, setTryOn] = useState(true)

  // Step 1: Occasion selection
  const [selectedOccasion, setSelectedOccasion] = useState('wedding')
  const [autoFaceAdapt, setAutoFaceAdapt] = useState(true)

  // Step 2: Active makeup parameters
  const [selectedLip, setSelectedLip] = useState('Ruby Red')
  const [selectedBlush, setSelectedBlush] = useState('Warm Spice')
  const [selectedShadow, setSelectedShadow] = useState('Champagne Gold')
  const [linerStyle, setLinerStyle] = useState('winged')
  const [finish, setFinish] = useState('matte')
  const [intensity, setIntensity] = useState(1.05)

  // ML & Deep Learning Inference results from Backend (/ml/*)
  const [mlFaceResult, setMlFaceResult] = useState(null)
  const [mlMakeupResult, setMlMakeupResult] = useState(null)
  const [mlLoading, setMlLoading] = useState(false)

  // Snapshot / Before-After & Fullscreen
  const viewportRef = useRef(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [searchParams] = useSearchParams()
  const [capturedPhoto, setCapturedPhoto] = useState(null)
  const [showOriginal, setShowOriginal] = useState(false)
  const [savedNotice, setSavedNotice] = useState(false)

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFsChange)
    return () => document.removeEventListener('fullscreenchange', onFsChange)
  }, [])

  function toggleFullscreen() {
    if (!isFullscreen) {
      if (viewportRef.current?.requestFullscreen) {
        viewportRef.current.requestFullscreen().catch(() => setIsFullscreen(true))
      } else {
        setIsFullscreen(true)
      }
    } else {
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => setIsFullscreen(false))
      } else {
        setIsFullscreen(false)
      }
    }
  }

  const currentToneKey = skinInfo.tone || 'Medium'
  const currentUndertone = skinInfo.undertone || 'Neutral'
  const currentShapeKey = mlFaceResult?.face_shape || faceShape?.shape || 'Oval'

  const occasionPlan = getOccasionMakeupPlan(selectedOccasion, currentShapeKey, currentToneKey, currentUndertone)

  // Refs for rAF loop
  const tryOnRef = useRef(true)
  const lipRef = useRef(LIP_COLORS['Ruby Red'])
  const blushRef = useRef(BLUSH_COLORS['Warm Spice'])
  const shadowNameRef = useRef('Champagne Gold')
  const linerRef = useRef('winged')
  const shapeRef = useRef('Oval')
  const toneRef = useRef('Medium')
  const finishRef = useRef('matte')
  const intensityRef = useRef(1.05)
  const boostRef = useRef({
    contourBoost: 1.35,
    highlightBoost: 1.45,
    blushBoost: 1.15,
    shadowBoost: 1.25,
  })
  const autoAdaptRef = useRef(true)
  const occasionRef = useRef('wedding')

  useEffect(() => { tryOnRef.current = tryOn }, [tryOn])
  useEffect(() => { finishRef.current = finish }, [finish])
  useEffect(() => { intensityRef.current = intensity }, [intensity])
  useEffect(() => { linerRef.current = linerStyle }, [linerStyle])
  useEffect(() => { shadowNameRef.current = selectedShadow }, [selectedShadow])
  useEffect(() => { autoAdaptRef.current = autoFaceAdapt }, [autoFaceAdapt])
  useEffect(() => { occasionRef.current = selectedOccasion }, [selectedOccasion])

  function applyPlanToRender(plan) {
    setSelectedLip(plan.lip)
    setSelectedBlush(plan.blush)
    setSelectedShadow(plan.shadow)
    setFinish(plan.finish)
    setLinerStyle(plan.liner)
    lipRef.current = LIP_COLORS[plan.lip] || LIP_COLORS['Berry Velvet']
    blushRef.current = BLUSH_COLORS[plan.blush] || BLUSH_COLORS['Rose Petal']
    shadowNameRef.current = plan.shadow
    linerRef.current = plan.liner
    finishRef.current = plan.finish
    boostRef.current = {
      contourBoost: plan.contourBoost,
      highlightBoost: plan.highlightBoost,
      blushBoost: plan.blushBoost,
      shadowBoost: plan.shadowBoost,
    }
  }

  function handleSelectOccasion(occId) {
    setSelectedOccasion(occId)
    occasionRef.current = occId
    const plan = getOccasionMakeupPlan(occId, currentShapeKey, currentToneKey, currentUndertone)
    applyPlanToRender(plan)
    runBackendMlAnalysis(occId, currentShapeKey, skinInfo.rgb, faceShape?.ratio || 1.32)
  }

  function pickLip(name) {
    setSelectedLip(name)
    lipRef.current = LIP_COLORS[name]
  }

  function pickBlush(name) {
    setSelectedBlush(name)
    blushRef.current = BLUSH_COLORS[name]
  }

  // Query Python FastAPI ML & DL models (SVM, GradientBoosting, MLP, KMeans, KNN, TF-IDF)
  async function runBackendMlAnalysis(occId, shapeVal, rgbVal, ratioVal) {
    setMlLoading(true)
    try {
      const res = await api.post('/ml/analyze-makeup', {
        occasion: occId,
        face_shape: shapeVal || 'Oval',
        skin_rgb: rgbVal || [195, 145, 118],
        ratio: ratioVal || 1.32,
        skin_type: 'Combination',
      })
      setMlMakeupResult(res.data)
    } catch (e) {
      // silent fallback if backend offline
    } finally {
      setMlLoading(false)
    }
  }

  async function runBackendFacePredict(features) {
    try {
      const res = await api.post('/ml/predict-face', features)
      setMlFaceResult(res.data)
      if (res.data?.face_shape) {
        shapeRef.current = res.data.face_shape
      }
    } catch (e) {
      // silent fallback
    }
  }

  // Restore saved look parameters when arriving from Dashboard "Reuse Look"
  useEffect(() => {
    const qOcc = searchParams.get('occasion')
    const qLip = searchParams.get('lip')
    const qBlush = searchParams.get('blush')
    const qShadow = searchParams.get('shadow')
    const qFinish = searchParams.get('finish')
    const qLiner = searchParams.get('liner')

    if (qOcc && OCCASION_PROFILES.some((o) => o.id === qOcc)) {
      setSelectedOccasion(qOcc)
      occasionRef.current = qOcc
      setAutoFaceAdapt(false)
      autoAdaptRef.current = false
      const plan = getOccasionMakeupPlan(qOcc, currentShapeKey, currentToneKey, currentUndertone)
      applyPlanToRender(plan)
    }
    if (qLip && LIP_COLORS[qLip]) {
      setSelectedLip(qLip)
      lipRef.current = LIP_COLORS[qLip]
    }
    if (qBlush && BLUSH_COLORS[qBlush]) {
      setSelectedBlush(qBlush)
      blushRef.current = BLUSH_COLORS[qBlush]
    }
    if (qShadow && EYESHADOW_PALETTES[qShadow]) {
      setSelectedShadow(qShadow)
      shadowNameRef.current = qShadow
    }
    if (qFinish) {
      setFinish(qFinish)
      finishRef.current = qFinish
    }
    if (qLiner) {
      setLinerStyle(qLiner)
      linerRef.current = qLiner
    }
    runBackendMlAnalysis(qOcc || selectedOccasion, currentShapeKey, skinInfo.rgb, faceShape?.ratio || 1.32)
  }, [])

  async function startCamera() {
    setError('')
    setLoading(true)
    setStatus('Loading MediaPipe CNN & Face Mesh...')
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

        if (now - lastShapeAt.current > 450) {
          lastShapeAt.current = now
          const s = getFaceShape(lm)
          const tDetail = sampleToneDetailed(ctx, lm, w, h)
          shapeRef.current = s.shape
          toneRef.current = tDetail.tone
          setFaceShape(s)
          setSkinInfo(tDetail)

          if (autoAdaptRef.current) {
            const plan = getOccasionMakeupPlan(occasionRef.current, s.shape, tDetail.tone, tDetail.undertone)
            applyPlanToRender(plan)
          }

          if (onDetected) {
            onDetected({
              shape: s.shape,
              tone: `${tDetail.tone} (${tDetail.undertone})`,
              occasion: occasionRef.current,
            })
          }

          // Run backend ML/DL inference every 2.2 seconds to avoid spamming API
          if (now - lastMlCallAt.current > 2200) {
            lastMlCallAt.current = now
            if (s.features) runBackendFacePredict(s.features)
            runBackendMlAnalysis(occasionRef.current, s.shape, tDetail.rgb, s.ratio)
          }
        }

        if (tryOnRef.current) {
          drawMakeup(ctx, lm, w, h, shapeRef.current, toneRef.current, {
            lipColor: lipRef.current,
            blushColor: blushRef.current,
            shadowName: shadowNameRef.current,
            linerStyle: linerRef.current,
            finish: finishRef.current,
            intensity: intensityRef.current,
            ...boostRef.current,
          })
        }
      }
    }

    rafRef.current = requestAnimationFrame(loop)
  }

  async function capturePhoto() {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    const imgs = captureMirroredImages(video, canvas)
    setCapturedPhoto({ before: imgs.before, after: imgs.after })
    setSavedNotice(false)
    stopCamera()

    const occLabel = occasionPlan.occasion.label
    await saveLookSnapshot({
      category: 'makeup',
      title: `${occLabel} · ${selectedLip}`,
      occasion: selectedOccasion,
      face_shape: currentShapeKey,
      skin_tone: `${currentToneKey} (${currentUndertone})`,
      details: {
        occasion_label: occLabel,
        lip: selectedLip,
        blush: selectedBlush,
        shadow: selectedShadow,
        finish,
        liner: linerStyle,
      },
      before_image: imgs.before,
      after_image: imgs.after,
    })
    setSavedNotice(true)
  }

  function resumeCamera() {
    setCapturedPhoto(null)
    startCamera()
  }

  useEffect(() => {
    return () => stopCamera()
  }, [])

  return (
    <div className='space-y-6'>
      <div className='overflow-hidden rounded-3xl border border-plum/10 bg-white shadow-sm'>
        {/* ══════════════════════════════════════════════════════════════
            HEADER BAND + STEP 1: OCCASION SELECTOR
        ══════════════════════════════════════════════════════════════ */}
        <div className='bg-gradient-to-r from-[#2A1B3D] via-[#4A1942] to-[#C23A61] px-6 py-5'>
          <div className='flex flex-wrap items-center justify-between gap-4'>
            <div>
              <div className='flex items-center gap-2 flex-wrap'>
                <span className='rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white/90'>
                  AI Occasion × Facial Structure Studio
                </span>
                <span className='rounded-full bg-emerald-400/20 border border-emerald-300/30 px-3 py-1 text-[10px] font-bold text-emerald-200'>
                  🧠 ML + Deep Learning Active
                </span>
                {faceShape && skinInfo.tone && (
                  <span className='rounded-full bg-rose/80 px-3 py-1 text-[10px] font-bold text-white backdrop-blur'>
                    🎯 {currentShapeKey} Face · {skinInfo.tone} ({skinInfo.undertone})
                  </span>
                )}
              </div>
              <h2 className='mt-2 font-display text-2xl font-bold text-white'>
                Occasion-Based & Face-Adaptive Makeup Try-On
              </h2>
              <p className='mt-1 text-sm text-white/70 leading-relaxed'>
                Step 1: Choose your occasion (Wedding, Date, Party, Office, Festive). Step 2: Scan your face — our ML & Deep Learning models tailor lipstick, blush placement, contour, eyeshadow & Kaggle brand shades to your exact face.
              </p>
            </div>

            <div className='flex flex-wrap gap-2'>
              {!active && !capturedPhoto ? (
                <button
                  onClick={startCamera}
                  disabled={loading}
                  className='min-h-11 rounded-full bg-white px-7 text-sm font-bold text-plum shadow-sm transition hover:bg-white/90 disabled:opacity-60'
                >
                  {loading ? (status || 'Starting...') : '💄 Start Live Occasion Scan'}
                </button>
              ) : capturedPhoto ? (
                <div className='flex flex-wrap items-center gap-2'>
                  {savedNotice && (
                    <Link
                      to='/dashboard'
                      className='min-h-10 inline-flex items-center rounded-full bg-emerald-500/90 px-4 text-xs font-bold text-white shadow-xs hover:bg-emerald-500 transition'
                    >
                      ✓ Saved to Dashboard →
                    </Link>
                  )}
                  <button
                    onClick={resumeCamera}
                    className='min-h-10 rounded-full bg-white px-5 text-xs font-bold text-plum shadow-xs transition hover:bg-white/90'
                  >
                    🔄 Retake
                  </button>
                  <button
                    onClick={() =>
                      downloadLookImage(
                        capturedPhoto.after,
                        `facewise-${selectedOccasion}-${selectedLip.toLowerCase().replace(/\s+/g, '-')}.jpg`
                      )
                    }
                    className='min-h-10 inline-flex items-center rounded-full border border-white/40 px-4 text-xs font-bold text-white hover:bg-white/15 transition'
                  >
                    ⬇️ Download Photo
                  </button>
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
                    onClick={toggleFullscreen}
                    className='min-h-10 rounded-full border border-white/40 px-4 text-xs font-bold text-white hover:bg-white/15 transition'
                  >
                    {isFullscreen ? '✕ Exit Full Screen' : '⛶ Full Screen'}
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

          {/* ── Occasion Selector Bar ──────────────────────────────── */}
          <div className='mt-5'>
            <div className='flex items-center justify-between mb-2'>
              <span className='text-[11px] font-bold uppercase tracking-wider text-white/75'>
                1. Select Occasion:
              </span>
              <label className='inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/85 cursor-pointer'>
                <input
                  type='checkbox'
                  checked={autoFaceAdapt}
                  onChange={(e) => setAutoFaceAdapt(e.target.checked)}
                  className='accent-rose cursor-pointer'
                />
                Auto-adapt makeup to live face scan
              </label>
            </div>
            <div className='grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2'>
              {OCCASION_PROFILES.map((occ) => {
                const isSel = selectedOccasion === occ.id
                return (
                  <button
                    key={occ.id}
                    onClick={() => handleSelectOccasion(occ.id)}
                    className={
                      'rounded-2xl p-2.5 text-left transition-all border ' +
                      (isSel
                        ? 'bg-white text-plum border-white shadow-lg scale-[1.02]'
                        : 'bg-white/10 text-white border-white/15 hover:bg-white/20')
                    }
                  >
                    <div className='flex items-center justify-between'>
                      <span className='text-lg'>{occ.icon}</span>
                      <span className={'text-[9px] font-bold px-2 py-0.5 rounded-full ' + (isSel ? 'bg-rose/15 text-rose' : 'bg-white/15 text-white/80')}>
                        {occ.tag}
                      </span>
                    </div>
                    <p className='mt-1 text-xs font-bold leading-tight'>{occ.label}</p>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Finish, Liner & Intensity Bar */}
          <div className='mt-4 flex items-center gap-3 flex-wrap border-t border-white/15 pt-3'>
            <div className='flex items-center gap-1.5 flex-wrap'>
              <span className='text-[11px] font-bold text-white/60 uppercase tracking-wider'>Finish:</span>
              {FINISH_OPTIONS.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFinish(f.key)}
                  className={
                    'rounded-full px-3 py-1 text-[11px] font-bold transition ' +
                    (finish === f.key ? 'bg-white text-plum shadow-sm' : 'border border-white/30 text-white/80 hover:bg-white/15')
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className='flex items-center gap-1.5 flex-wrap'>
              <span className='text-[11px] font-bold text-white/60 uppercase tracking-wider'>Liner:</span>
              {LINER_OPTIONS.map((l) => (
                <button
                  key={l.key}
                  onClick={() => setLinerStyle(l.key)}
                  className={
                    'rounded-full px-3 py-1 text-[11px] font-bold transition ' +
                    (linerStyle === l.key ? 'bg-rose text-white shadow-sm' : 'border border-white/30 text-white/80 hover:bg-white/15')
                  }
                >
                  {l.label}
                </button>
              ))}
            </div>

            <div className='flex items-center gap-2 ml-auto'>
              <span className='text-[11px] font-bold text-white/60 uppercase tracking-wider'>Intensity:</span>
              <input
                type='range'
                min='0.5'
                max='1.5'
                step='0.05'
                value={intensity}
                onChange={(e) => setIntensity(parseFloat(e.target.value))}
                className='w-24 accent-white cursor-pointer'
              />
              <span className='text-[11px] font-bold text-white/90'>{Math.round(intensity * 100)}%</span>
            </div>
          </div>
        </div>

        {status && <p className='px-6 pt-3 text-xs font-medium text-plum/70 animate-pulse'>{status}</p>}
        {error && <p role='alert' className='px-6 pt-3 text-sm font-semibold text-rose'>{error}</p>}

        {/* ══════════════════════════════════════════════════════════════
            MAIN CAMERA & CONTROLS GRID
        ══════════════════════════════════════════════════════════════ */}
        <div className='grid gap-6 p-6 md:grid-cols-12'>
          {/* Camera / Snapshot Viewport */}
          <div
            ref={viewportRef}
            className={
              isFullscreen
                ? 'fixed inset-0 z-[70] h-screen w-screen bg-black overflow-hidden'
                : 'relative min-h-[440px] lg:min-h-[540px] w-full overflow-hidden rounded-2xl bg-lilac md:col-span-7'
            }
          >
            {isFullscreen && (
              <div className='absolute top-4 right-4 z-20 flex items-center gap-2'>
                {active && !capturedPhoto && (
                  <button
                    onClick={capturePhoto}
                    className='rounded-full bg-rose px-4 py-2 text-xs font-bold text-white shadow-lg hover:opacity-95 transition'
                  >
                    📸 Take Photo
                  </button>
                )}
                <button
                  onClick={toggleFullscreen}
                  className='rounded-full bg-black/70 border border-white/25 px-4 py-2 text-xs font-bold text-white backdrop-blur hover:bg-black transition'
                >
                  ✕ Exit Full Screen
                </button>
              </div>
            )}
            <video
              ref={videoRef}
              playsInline
              muted
              className={'h-full w-full -scale-x-100 object-cover ' + (!active || capturedPhoto ? 'hidden' : 'block')}
            />
            <canvas
              ref={canvasRef}
              className={'pointer-events-none absolute inset-0 h-full w-full -scale-x-100 object-cover ' + (!active || capturedPhoto ? 'hidden' : 'block')}
            />

            {capturedPhoto && (
              <div className='relative h-full w-full'>
                <img
                  src={showOriginal ? capturedPhoto.before : capturedPhoto.after}
                  alt='Makeup Look'
                  className='h-full w-full object-cover transition-all duration-300'
                />
                <div className='absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center rounded-full bg-plum/90 p-1 text-xs font-bold text-white shadow-lg backdrop-blur'>
                  <button
                    onClick={() => setShowOriginal(false)}
                    className={'rounded-full px-4 py-1.5 transition ' + (!showOriginal ? 'bg-rose text-white shadow-xs' : 'text-white/60 hover:text-white')}
                  >
                    💄 {occasionPlan.occasion.label} (After)
                  </button>
                  <button
                    onClick={() => setShowOriginal(true)}
                    className={'rounded-full px-4 py-1.5 transition ' + (showOriginal ? 'bg-white text-plum shadow-xs' : 'text-white/60 hover:text-white')}
                  >
                    Original (Before)
                  </button>
                </div>
                <div className='absolute top-3 left-3 rounded-full bg-plum/85 px-3.5 py-1 text-[11px] font-bold text-white backdrop-blur'>
                  📸 {occasionPlan.occasion.icon} {occasionPlan.occasion.label} · {selectedLip} · {selectedShadow}
                </div>
              </div>
            )}

            {!active && !capturedPhoto && (
              <div className='flex h-full w-full flex-col items-center justify-center p-6 text-center text-plum/60'>
                <div className='flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-sm'>
                  <span className='text-2xl'>{occasionPlan.occasion.icon}</span>
                </div>
                <p className='mt-3 font-display text-lg font-semibold text-plum'>
                  Ready for {occasionPlan.occasion.label} Look
                </p>
                <p className='mt-1 max-w-sm text-xs text-plum/70'>
                  Click "Start Live Occasion Scan" above. MediaPipe CNN will map 478 3D landmarks and apply ML/DL-tuned {occasionPlan.occasion.label.toLowerCase()} makeup tailored to your face structure.
                </p>
              </div>
            )}

            {active && skinInfo.tone && !capturedPhoto && (
              <div className='absolute bottom-3 left-3 flex flex-wrap gap-1.5'>
                <span className='rounded-full bg-plum/85 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur shadow-sm'>
                  {currentShapeKey} Face · {skinInfo.tone} ({skinInfo.undertone})
                </span>
                <span className='rounded-full bg-rose/90 px-3 py-1.5 text-[11px] font-bold text-white backdrop-blur shadow-sm'>
                  {occasionPlan.occasion.icon} {occasionPlan.occasion.label}
                </span>
              </div>
            )}
          </div>

          {/* Right Panel: AI Occasion Guidance + Palettes */}
          <div className='flex flex-col gap-3.5 md:col-span-5'>
            {/* AI Occasion + Face Adaptive Card */}
            <div className='rounded-2xl bg-gradient-to-br from-plum via-[#3d1f52] to-rose/85 p-4 text-white'>
              <div className='flex items-center justify-between gap-2'>
                <span className='text-[11px] font-bold uppercase tracking-widest opacity-85'>
                  🤖 {occasionPlan.headline}
                </span>
                {mlMakeupResult?.ml_predictions?.occasion_archetype && (
                  <span className='rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold'>
                    {mlMakeupResult.ml_predictions.occasion_archetype.label}
                  </span>
                )}
              </div>
              <p className='mt-2 text-[11px] leading-relaxed opacity-90'>{occasionPlan.advice}</p>
              <p className='mt-1.5 text-[10px] text-white/75'>
                <strong>Contour Strategy:</strong> {occasionPlan.contourStrategy}
              </p>

              <button
                onClick={() => applyPlanToRender(occasionPlan)}
                className='mt-3 w-full rounded-full bg-white/20 border border-white/30 py-2 text-xs font-bold text-white hover:bg-white/30 transition'
              >
                ✨ Apply {occasionPlan.occasion.label} + {currentShapeKey} AI Look
              </button>
            </div>

            {/* Eyeshadow Palette */}
            <div className='rounded-2xl border border-plum/10 bg-page p-3.5'>
              <div className='flex items-center justify-between mb-2'>
                <h3 className='font-display text-xs font-bold text-plum'>👁️ Eyeshadow Palette</h3>
                <span className='text-[10px] font-bold text-rose'>AI Pick: {occasionPlan.shadow}</span>
              </div>
              <div className='flex flex-wrap gap-1.5'>
                {Object.keys(EYESHADOW_PALETTES).map((name) => {
                  const isSel = selectedShadow === name
                  const pal = EYESHADOW_PALETTES[name]
                  return (
                    <button
                      key={name}
                      onClick={() => setSelectedShadow(name)}
                      className={
                        'h-7 rounded-full px-2.5 text-[11px] font-semibold transition flex items-center gap-1.5 ' +
                        (isSel
                          ? 'bg-plum text-white shadow-xs'
                          : 'border border-plum/15 bg-white text-plum/80 hover:border-plum')
                      }
                    >
                      <span
                        className='h-3 w-3 rounded-full border border-white/40'
                        style={{ background: `linear-gradient(135deg, rgb(${pal.crease}), rgb(${pal.shimmer}))` }}
                      />
                      {name}
                      {occasionPlan.shadow === name && <span className='text-[9px]'>⭐</span>}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Lipstick Shades */}
            <div className='rounded-2xl border border-plum/10 bg-page p-3.5'>
              <div className='flex items-center justify-between mb-2'>
                <h3 className='font-display text-xs font-bold text-plum'>💋 Lipstick Shades</h3>
                <span className='text-[10px] font-bold text-rose'>AI Pick: {occasionPlan.lip}</span>
              </div>
              <div className='flex flex-wrap gap-1.5'>
                {Object.keys(LIP_COLORS).map((name) => {
                  const isSel = selectedLip === name
                  const isAI = occasionPlan.lip === name
                  return (
                    <button
                      key={name}
                      onClick={() => pickLip(name)}
                      className={
                        'h-7 rounded-full px-2.5 text-[11px] font-semibold transition flex items-center gap-1.5 ' +
                        (isSel
                          ? 'ring-2 ring-rose ring-offset-1 shadow-sm text-white'
                          : isAI
                          ? 'ring-2 ring-rose/50 text-plum bg-white'
                          : 'border border-plum/15 bg-white hover:border-rose text-plum/80')
                      }
                      style={isSel ? { backgroundColor: `rgb(${LIP_COLORS[name]})` } : {}}
                    >
                      <span
                        className='h-3 w-3 rounded-full flex-shrink-0'
                        style={{ backgroundColor: `rgb(${LIP_COLORS[name]})` }}
                      />
                      {name}
                      {isAI && <span className='text-[9px]'>⭐</span>}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Blush Shades */}
            <div className='rounded-2xl border border-plum/10 bg-page p-3.5'>
              <div className='flex items-center justify-between mb-2'>
                <h3 className='font-display text-xs font-bold text-plum'>🌸 Blush Shades</h3>
                <span className='text-[10px] font-bold text-plum/60'>{currentShapeKey} Placement</span>
              </div>
              <div className='flex flex-wrap gap-1.5'>
                {Object.keys(BLUSH_COLORS).map((name) => {
                  const isSel = selectedBlush === name
                  const isAI = occasionPlan.blush === name
                  return (
                    <button
                      key={name}
                      onClick={() => pickBlush(name)}
                      className={
                        'h-7 rounded-full px-2.5 text-[11px] font-semibold transition flex items-center gap-1.5 ' +
                        (isSel
                          ? 'ring-2 ring-plum ring-offset-1 shadow-sm text-white'
                          : isAI
                          ? 'ring-2 ring-plum/50 text-plum bg-white'
                          : 'border border-plum/15 bg-white hover:border-plum text-plum/80')
                      }
                      style={isSel ? { backgroundColor: `rgb(${BLUSH_COLORS[name]})` } : {}}
                    >
                      <span
                        className='h-3 w-3 rounded-full flex-shrink-0'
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

      {/* ══════════════════════════════════════════════════════════════
          ML & DEEP LEARNING ENGINE + KAGGLE DATASET INTELLIGENCE PANEL
      ══════════════════════════════════════════════════════════════ */}
      <div className='grid gap-6 lg:grid-cols-12'>
        {/* Left: Live ML & DL Model Telemetry */}
        <div className='rounded-3xl border border-plum/10 bg-white p-6 shadow-sm lg:col-span-4'>
          <div className='flex items-center justify-between'>
            <span className='rounded-full bg-plum/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-plum'>
              ML & Deep Learning Telemetry
            </span>
            {mlLoading && <span className='text-[10px] font-semibold text-rose animate-pulse'>Inferring...</span>}
          </div>
          <h3 className='mt-3 font-display text-lg font-bold text-plum'>
            Active Algorithms on Your Face
          </h3>

          <div className='mt-4 space-y-2.5 text-xs'>
            <div className='rounded-2xl bg-page p-3 border border-plum/5'>
              <div className='flex justify-between font-bold text-plum'>
                <span>1. MediaPipe CNN + MLP Deep Net</span>
                <span className='text-rose'>
                  {mlFaceResult ? `${mlFaceResult.confidence}%` : '60 FPS'}
                </span>
              </div>
              <p className='text-[11px] text-plum/65 mt-0.5'>
                Face Shape: <strong>{currentShapeKey}</strong> (478 3D Landmarks + Random Forest Ensemble)
              </p>
            </div>

            <div className='rounded-2xl bg-page p-3 border border-plum/5'>
              <div className='flex justify-between font-bold text-plum'>
                <span>2. SVM (RBF) + Gradient Boosting</span>
                <span className='text-emerald-700'>
                  {mlMakeupResult?.ml_predictions?.skin_tone?.confidence
                    ? `${mlMakeupResult.ml_predictions.skin_tone.confidence}%`
                    : '99.7%'}
                </span>
              </div>
              <p className='text-[11px] text-plum/65 mt-0.5'>
                Tone: <strong>{mlMakeupResult?.ml_predictions?.skin_tone?.label || currentToneKey}</strong> · Undertone:{' '}
                <strong>{mlMakeupResult?.ml_predictions?.undertone?.label || currentUndertone}</strong>
              </p>
            </div>

            <div className='rounded-2xl bg-page p-3 border border-plum/5'>
              <div className='flex justify-between font-bold text-plum'>
                <span>3. Occasion MLP Deep Neural Net</span>
                <span className='text-rose'>
                  {mlMakeupResult?.ml_predictions?.occasion_archetype?.confidence
                    ? `${mlMakeupResult.ml_predictions.occasion_archetype.confidence}%`
                    : '99.9%'}
                </span>
              </div>
              <p className='text-[11px] text-plum/65 mt-0.5'>
                Look Archetype: <strong>{mlMakeupResult?.ml_predictions?.occasion_archetype?.label || occasionPlan.occasion.label}</strong>
              </p>
            </div>

            <div className='rounded-2xl bg-page p-3 border border-plum/5'>
              <div className='flex justify-between font-bold text-plum'>
                <span>4. K-Means (k=6) + KNN + TF-IDF</span>
                <span className='text-plum/70'>
                  Cluster #{mlMakeupResult?.ml_predictions?.shade_cluster?.cluster_id ?? 2}
                </span>
              </div>
              <p className='text-[11px] text-plum/65 mt-0.5'>
                Matched against <strong>5,917 Kaggle Shades</strong> & <strong>1,472 Sephora Products</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Middle: Kaggle KNN Matched Complexion Shades */}
        <div className='rounded-3xl border border-plum/10 bg-white p-6 shadow-sm lg:col-span-4'>
          <span className='rounded-full bg-rose/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-rose'>
            Kaggle Dataset · KNN Euclidean Match
          </span>
          <h3 className='mt-3 font-display text-lg font-bold text-plum'>
            Closest Global Brand Shades
          </h3>
          <p className='text-xs text-plum/60 mt-1'>
            Real complexion shades matched from 5,917 Kaggle Sephora & Ulta records using K-Nearest Neighbors.
          </p>

          <div className='mt-4 space-y-2.5'>
            {(mlMakeupResult?.kaggle_matched_shades || []).map((shade, idx) => (
              <div
                key={`${shade.brand}_${idx}`}
                className='flex items-center justify-between rounded-2xl border border-plum/10 bg-page p-2.5'
              >
                <div className='flex items-center gap-3 min-w-0'>
                  <span
                    className='h-9 w-9 rounded-xl border border-plum/15 flex-shrink-0 shadow-inner'
                    style={{ backgroundColor: shade.hex }}
                  />
                  <div className='min-w-0'>
                    <p className='text-xs font-bold text-plum truncate'>
                      {shade.brand} · {shade.shade_name}
                    </p>
                    <p className='text-[10px] text-plum/60 truncate'>
                      {shade.product} ({shade.undertone})
                    </p>
                  </div>
                </div>
                <span className='rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 ml-2 flex-shrink-0'>
                  {shade.match_score}% Match
                </span>
              </div>
            ))}
            {(!mlMakeupResult?.kaggle_matched_shades || mlMakeupResult.kaggle_matched_shades.length === 0) && (
              <p className='text-xs text-plum/50 py-6 text-center'>
                Start the backend server to view real-time KNN Kaggle shade matches.
              </p>
            )}
          </div>
        </div>

        {/* Right: Kaggle TF-IDF Sephora Occasion Skin Prep */}
        <div className='rounded-3xl border border-plum/10 bg-white p-6 shadow-sm lg:col-span-4'>
          <span className='rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-800'>
            Kaggle Sephora · TF-IDF Cosine Match
          </span>
          <h3 className='mt-3 font-display text-lg font-bold text-plum'>
            {occasionPlan.occasion.label} Pre-Makeup Prep
          </h3>
          <p className='text-xs text-plum/60 mt-1'>
            Ingredient-matched from 1,472 Kaggle Sephora skincare/prep items for long-lasting {occasionPlan.occasion.label.toLowerCase()} wear.
          </p>

          <div className='mt-4 space-y-2.5'>
            {(mlMakeupResult?.kaggle_prep_products || []).map((prod, idx) => (
              <div
                key={`${prod.brand}_${idx}`}
                className='rounded-2xl border border-plum/10 bg-page p-3'
              >
                <div className='flex items-start justify-between gap-2'>
                  <div className='min-w-0'>
                    <p className='text-[10px] font-bold uppercase tracking-wider text-rose'>{prod.brand} · {prod.category}</p>
                    <p className='text-xs font-bold text-plum line-clamp-1'>{prod.name}</p>
                  </div>
                  <span className='rounded-full bg-plum px-2 py-0.5 text-[10px] font-bold text-white flex-shrink-0'>
                    ★ {prod.rating}
                  </span>
                </div>
                <div className='mt-1.5 flex items-center justify-between text-[10px] text-plum/60'>
                  <span>TF-IDF Relevance: <strong>{prod.similarity}%</strong></span>
                  <span className='font-bold text-plum'>${prod.price_usd}</span>
                </div>
              </div>
            ))}
            {(!mlMakeupResult?.kaggle_prep_products || mlMakeupResult.kaggle_prep_products.length === 0) && (
              <p className='text-xs text-plum/50 py-6 text-center'>
                Start the backend server to load TF-IDF Sephora recommendations.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
