import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FaceLandmarker, FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision'
import { getFaceShape } from '../faceShape'
import { sampleTone } from '../makeupOverlay'
import { captureMirroredImages, saveLookSnapshot, downloadLookImage } from '../services/savedLooks'
import {
  trimAndStyleRealHair,
  drawHaircut,
  eraseRealHair,
  HAIR_COLORS_RGB,
  HAIRCUT_RECOMMENDATIONS,
  HAIR_COLOR_RECOMMENDATIONS,
} from '../haircutOverlay'

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
const FACE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
const SEG_MODEL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite'

const HAIRSTYLE_OPTIONS = [
  { id: 'layered-bob', name: 'Layered Bob', desc: 'Shortens face length and widens cheek area' },
  { id: 'curtain-bangs', name: 'Curtain Bangs', desc: 'Frames forehead and softens angles' },
  { id: 'long-waves', name: 'Long Waves', desc: 'Elongating flow past shoulders' },
  { id: 'pixie-cut', name: 'Pixie Cut', desc: 'Chic textured crown volume' },
  { id: 'angled-lob', name: 'Angled Lob', desc: 'Sharp modern chin-to-collarbone slant' },
  { id: 'soft-waves', name: 'Soft Waves', desc: 'Gentle bouncy layers with natural movement' },
]

export default function HairScanner({ onFaceShapeDetected }) {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const streamRef = useRef(null)
  const landmarkerRef = useRef(null)
  const segmenterRef = useRef(null)
  const filesetRef = useRef(null)
  const rafRef = useRef(0)
  const lastShapeAt = useRef(0)
  const lastSegAt = useRef(0)
  const segMaskRef = useRef(null)
  const lastLandmarksRef = useRef(null)

  const [active, setActive] = useState(false)
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  // AI Face & Skin detection results
  const [faceShape, setFaceShape] = useState(null)
  const [skinTone, setSkinTone] = useState('')

  // Styling Modes:
  // 'real': 100% Real Hair Virtual Salon (trims & colors user's actual hair on camera, ZERO wig)
  // 'ar': AR Hairstyle Silhouette (anatomically scaled photographic hair mesh with root shadow)
  const [stylingMode, setStylingMode] = useState('real')
  const [selectedCut, setSelectedCut] = useState('Layered Bob')
  const [selectedColor, setSelectedColor] = useState('Chocolate')
  const [eraseOldHair, setEraseOldHair] = useState(true)

  // Live adjustments
  const [hairScale, setHairScale] = useState(1.0)
  const [hairHeight, setHairHeight] = useState(0)

  // Snapshot / Photo Mode & Fullscreen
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

  // Refs for requestAnimationFrame loop
  const stylingModeRef = useRef('real')
  const selectedCutRef = useRef('Layered Bob')
  const selectedColorRef = useRef('Chocolate')
  const eraseOldHairRef = useRef(true)
  const fitOptionsRef = useRef({ scaleMultiplier: 1.0, nudgeY: 0 })

  useEffect(() => {
    stylingModeRef.current = stylingMode
  }, [stylingMode])

  useEffect(() => {
    selectedCutRef.current = selectedCut
  }, [selectedCut])

  useEffect(() => {
    selectedColorRef.current = selectedColor
  }, [selectedColor])

  useEffect(() => {
    eraseOldHairRef.current = eraseOldHair
  }, [eraseOldHair])

  useEffect(() => {
    fitOptionsRef.current = { scaleMultiplier: hairScale, nudgeY: hairHeight }
  }, [hairScale, hairHeight])

  // Restore saved cut/color when arriving from Dashboard "Reuse Cut"
  useEffect(() => {
    const qCut = searchParams.get('cut')
    const qColor = searchParams.get('color')
    const qMode = searchParams.get('mode')
    if (qCut && HAIRSTYLE_OPTIONS.some((s) => s.name === qCut)) {
      setSelectedCut(qCut)
      selectedCutRef.current = qCut
    }
    if (qColor && HAIR_COLORS_RGB[qColor] !== undefined) {
      setSelectedColor(qColor)
      selectedColorRef.current = qColor
    }
    if (qMode === 'real' || qMode === 'ar') {
      setStylingMode(qMode)
      stylingModeRef.current = qMode
    }
  }, [])

  // Recommended cuts for current shape
  const currentShapeKey = faceShape?.shape || 'Oval'
  const shapeRec = HAIRCUT_RECOMMENDATIONS[currentShapeKey] || HAIRCUT_RECOMMENDATIONS.Oval
  const currentToneKey = skinTone || 'Medium'
  const colorRec = HAIR_COLOR_RECOMMENDATIONS[currentToneKey] || HAIR_COLOR_RECOMMENDATIONS.Medium

  async function startCamera() {
    setError('')
    setLoading(true)
    setStatus('Loading AI facial models...')
    setCapturedPhoto(null)

    try {
      if (!filesetRef.current) {
        filesetRef.current = await FilesetResolver.forVisionTasks(WASM_URL)
      }
      if (!landmarkerRef.current) {
        setStatus('Loading face landmark model...')
        landmarkerRef.current = await FaceLandmarker.createFromOptions(filesetRef.current, {
          baseOptions: { modelAssetPath: FACE_MODEL },
          runningMode: 'VIDEO',
          numFaces: 1,
        })
      }
      if (!segmenterRef.current) {
        setStatus('Loading hair segmentation model...')
        try {
          segmenterRef.current = await ImageSegmenter.createFromOptions(filesetRef.current, {
            baseOptions: { modelAssetPath: SEG_MODEL },
            runningMode: 'VIDEO',
            outputCategoryMask: true,
            outputConfidenceMasks: false,
          })
        } catch (e) {
          console.warn('Hair segmenter optional fallback:', e)
        }
      }

      setStatus('Accessing camera...')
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
    segMaskRef.current = null
    lastLandmarksRef.current = null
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
      const now = performance.now()

      // 1. Draw live camera feed
      ctx.drawImage(video, 0, 0, w, h)

      // 2. Segment real hair for natural salon restyling (every ~140ms)
      const seg = segmenterRef.current
      if (seg && now - lastSegAt.current > 140) {
        lastSegAt.current = now
        try {
          const segResult = seg.segmentForVideo(video, now)
          if (segResult?.categoryMask) {
            const mask = segResult.categoryMask
            segMaskRef.current = {
              data: mask.getAsUint8Array(),
              width: mask.width,
              height: mask.height,
            }
            mask.close()
          }
        } catch (e) {
          // ignore transient segmenter errors
        }
      }

      // 3. Face Landmark Detection for Face Shape & Skin Tone analysis
      const result = landmarker.detectForVideo(video, now)
      const lm = result.faceLandmarks?.[0] || null
      if (lm) {
        lastLandmarksRef.current = lm
        if (now - lastShapeAt.current > 400) {
          lastShapeAt.current = now
          const s = getFaceShape(lm)
          const t = sampleTone(ctx, lm, w, h)
          setFaceShape(s)
          setSkinTone(t)
          if (onFaceShapeDetected) onFaceShapeDetected({ shape: s.shape, tone: t })
        }
      }

      // 4. Hair Styling Execution
      if (stylingModeRef.current === 'real') {
        // ── MODE A: 100% REAL HAIR SALON ────────────────────────────────────
        // Literally trims and colors user's actual hair on camera (NO WIG!)
        if (segMaskRef.current) {
          const { data, width, height } = segMaskRef.current
          trimAndStyleRealHair(
            ctx,
            data,
            width,
            height,
            w,
            h,
            lm,
            selectedCutRef.current,
            selectedColorRef.current
          )
        }
      } else if (stylingModeRef.current === 'ar' && lm) {
        // ── MODE B: AR PHOTOREALISTIC HAIRSTYLE FIT ─────────────────────────
        // 1. Inpaint user's old long hair so it doesn't stick out from behind
        if (eraseOldHairRef.current && segMaskRef.current) {
          const { data, width, height } = segMaskRef.current
          eraseRealHair(ctx, data, width, height, w, h, selectedCutRef.current, lm)
        }

        // 2. Render anatomically proportioned photographic hair with root shadow
        drawHaircut(
          ctx,
          lm,
          w,
          h,
          selectedCutRef.current,
          selectedColorRef.current,
          fitOptionsRef.current
        )
      }
    }

    rafRef.current = requestAnimationFrame(loop)
  }

  // ── High-Res Photo Capture & AI Salon Snapshot ────────────────────────────
  async function capturePhoto() {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    const imgs = captureMirroredImages(video, canvas)
    setCapturedPhoto({
      before: imgs.before,
      after: imgs.after,
      w: imgs.w,
      h: imgs.h,
    })
    setSavedNotice(false)

    // Stop video stream to freeze frame cleanly
    stopCamera()

    await saveLookSnapshot({
      category: 'hair',
      title: `${selectedCut} · ${selectedColor}`,
      occasion: stylingMode === 'real' ? 'Real Hair Salon' : 'AR Hairstyle Fit',
      face_shape: currentShapeKey,
      skin_tone: currentToneKey,
      details: {
        cut: selectedCut,
        color: selectedColor,
        mode: stylingMode,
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
    <div className='overflow-hidden rounded-3xl border border-plum/10 bg-white p-6 shadow-sm'>
      {/* ── Studio Header ────────────────────────────────────────── */}
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <div>
          <div className='flex items-center gap-2'>
            <span className='rounded-full bg-rose/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-rose'>
              AI Camera Haircut & Color Studio
            </span>
            <span className='rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800'>
              ✓ Realistic Hair Engine 4.0
            </span>
          </div>
          <h2 className='mt-2 font-display text-2xl font-bold text-plum'>
            Live Facial Structure Haircut & Color AI Guidance
          </h2>
          <p className='text-sm text-plum/70'>
            Real-time camera analysis of your face shape & skin tone. Trims your actual hair naturally or fits photographic salon cuts with zero wig effect.
          </p>
        </div>

        <div>
          {!active && !capturedPhoto ? (
            <button
              onClick={startCamera}
              disabled={loading}
              className='min-h-11 rounded-full bg-rose px-7 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-50'
            >
              {loading ? (status || 'Starting Camera...') : '📸 Start Live Hair Scan'}
            </button>
          ) : capturedPhoto ? (
            <div className='flex flex-wrap items-center gap-2'>
              {savedNotice && (
                <Link
                  to='/dashboard'
                  className='min-h-10 inline-flex items-center rounded-full bg-emerald-600 px-4 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition'
                >
                  ✓ Saved to Dashboard →
                </Link>
              )}
              <button
                onClick={resumeCamera}
                className='min-h-10 rounded-full bg-rose px-5 text-xs font-bold text-white shadow-xs transition hover:opacity-90'
              >
                🔄 Retake / Live Camera
              </button>
              <button
                onClick={() =>
                  downloadLookImage(
                    capturedPhoto.after,
                    `facewise-hair-${selectedCut.toLowerCase().replace(/\s+/g, '-')}.jpg`
                  )
                }
                className='min-h-10 inline-flex items-center rounded-full border border-plum/30 bg-page px-4 text-xs font-semibold text-plum hover:bg-plum hover:text-white transition'
              >
                ⬇️ Download Photo
              </button>
            </div>
          ) : (
            <div className='flex flex-wrap items-center gap-2'>
              {/* Snapshot Button */}
              <button
                onClick={capturePhoto}
                className='min-h-10 rounded-full bg-plum px-4 text-xs font-bold text-white shadow-xs transition hover:bg-plum/90'
                title='Take a still high-resolution photo with this haircut'
              >
                📸 Take Salon Photo
              </button>
              <button
                onClick={toggleFullscreen}
                className='min-h-10 rounded-full border border-plum/30 bg-page px-4 text-xs font-bold text-plum hover:bg-plum hover:text-white transition'
              >
                {isFullscreen ? '✕ Exit Full Screen' : '⛶ Full Screen'}
              </button>
              <button
                onClick={stopCamera}
                className='min-h-10 rounded-full border border-plum/30 px-4 text-xs font-semibold hover:bg-plum hover:text-white transition'
              >
                Stop Camera
              </button>
            </div>
          )}
        </div>
      </div>

      {status && <p className='mt-3 text-xs font-medium text-plum/70 animate-pulse'>{status}</p>}
      {error && <p role='alert' className='mt-3 text-sm font-semibold text-rose'>{error}</p>}

      {/* ── Camera Viewport & AI Guidance Grid ──────────────────────── */}
      <div className='mt-6 grid gap-6 md:grid-cols-12'>
        {/* Left: Camera / Photo Viewport (md:col-span-7) */}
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
                  📸 Take Salon Photo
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
          {/* Live Video Elements */}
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

          {/* Captured Snapshot Display Mode */}
          {capturedPhoto && (
            <div className='relative h-full w-full'>
              <img
                src={showOriginal ? capturedPhoto.before : capturedPhoto.after}
                alt='Salon Makeover'
                className='h-full w-full object-cover transition-all duration-300'
              />

              {/* Before/After Toggle Pill */}
              <div className='absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center rounded-full bg-plum/90 p-1 text-xs font-bold text-white shadow-lg backdrop-blur'>
                <button
                  onClick={() => setShowOriginal(false)}
                  className={'rounded-full px-4 py-1.5 transition ' + (!showOriginal ? 'bg-rose text-white shadow-xs' : 'text-white/70 hover:text-white')}
                >
                  ✨ AI Haircut (After)
                </button>
                <button
                  onClick={() => setShowOriginal(true)}
                  className={'rounded-full px-4 py-1.5 transition ' + (showOriginal ? 'bg-white text-plum shadow-xs' : 'text-white/70 hover:text-white')}
                >
                  Original (Before)
                </button>
              </div>

              {/* Top Banner */}
              <div className='absolute top-3 left-3 rounded-full bg-plum/85 px-3.5 py-1 text-[11px] font-bold text-white backdrop-blur'>
                📸 High-Res Salon Snapshot · {selectedCut} · {selectedColor}
              </div>
            </div>
          )}

          {/* Camera Off Placeholder */}
          {!active && !capturedPhoto && (
            <div className='flex h-full w-full flex-col items-center justify-center p-6 text-center text-plum/60'>
              <div className='flex h-16 w-16 items-center justify-center rounded-full bg-white shadow-sm'>
                <span className='text-2xl'>💇‍♀️</span>
              </div>
              <p className='mt-3 font-display text-lg font-semibold text-plum'>Camera is currently off</p>
              <p className='mt-1 max-w-sm text-xs text-plum/70'>
                Click "Start Live Hair Scan" above to scan your facial proportions and test personalized haircut & hair color recommendations live.
              </p>
            </div>
          )}

          {/* Live Detected Info Pill */}
          {active && faceShape && !capturedPhoto && (
            <div className='absolute bottom-3 left-3 rounded-full bg-plum/85 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur shadow-sm'>
              Detected: {faceShape.shape} Face ({faceShape.ratio}) · {skinTone || 'Medium'} Tone
            </div>
          )}

          {/* Active Mode Tag */}
          {active && !capturedPhoto && (
            <div className='absolute top-3 right-3 flex gap-1.5'>
              <span className={'rounded-full px-3 py-1 text-[11px] font-bold text-white shadow-xs backdrop-blur ' + (stylingMode === 'real' ? 'bg-emerald-600/90' : 'bg-plum/90')}>
                {stylingMode === 'real' ? '💇‍♀️ Real Hair Salon' : '✨ AR Cut Fit'}
              </span>
              {selectedColor !== 'Natural' && (
                <span className='rounded-full bg-rose/90 px-3 py-1 text-[11px] font-bold text-white shadow-xs backdrop-blur'>
                  {selectedColor}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Right: AI Guidance & Controls Panel (md:col-span-5) */}
        <div className='flex flex-col justify-between rounded-2xl border border-plum/10 bg-page p-5 md:col-span-5'>
          <div>
            {/* ── Mode Selector: Real Hair Salon vs AR Silhouette ──── */}
            <div className='rounded-2xl bg-white p-1.5 border border-plum/10 shadow-2xs'>
              <div className='grid grid-cols-2 gap-1'>
                <button
                  onClick={() => setStylingMode('real')}
                  className={
                    'rounded-xl py-2 px-3 text-xs font-bold transition flex flex-col items-center justify-center text-center ' +
                    (stylingMode === 'real'
                      ? 'bg-rose text-white shadow-xs'
                      : 'text-plum/70 hover:bg-page hover:text-plum')
                  }
                >
                  <span className='text-sm'>💇‍♀️ Real Hair Salon</span>
                  <span className='text-[10px] font-normal opacity-85 mt-0.5'>100% Real Hair (Zero Wig)</span>
                </button>
                <button
                  onClick={() => setStylingMode('ar')}
                  className={
                    'rounded-xl py-2 px-3 text-xs font-bold transition flex flex-col items-center justify-center text-center ' +
                    (stylingMode === 'ar'
                      ? 'bg-plum text-white shadow-xs'
                      : 'text-plum/70 hover:bg-page hover:text-plum')
                  }
                >
                  <span className='text-sm'>✨ AR Hairstyle Fit</span>
                  <span className='text-[10px] font-normal opacity-85 mt-0.5'>Photographic Salon Styles</span>
                </button>
              </div>
            </div>

            {/* Metric summary boxes */}
            <div className='mt-3.5 grid grid-cols-2 gap-2 text-xs'>
              <div className='rounded-xl bg-white p-2.5 shadow-2xs'>
                <span className='text-plum/60 block text-[11px]'>Face Structure:</span>
                <span className='font-bold text-rose text-sm'>{faceShape?.shape || (active ? 'Analyzing...' : 'Ready to scan')}</span>
              </div>
              <div className='rounded-xl bg-white p-2.5 shadow-2xs'>
                <span className='text-plum/60 block text-[11px]'>Complexion Tone:</span>
                <span className='font-bold text-plum text-sm'>{skinTone || (active ? 'Detecting...' : 'Ready to scan')}</span>
              </div>
            </div>

            {/* AI Haircut Recommendations for this Face Shape */}
            <div className='mt-4'>
              <div className='flex items-center justify-between'>
                <h4 className='font-display text-xs font-bold text-plum'>
                  AI Recommended Haircuts for {currentShapeKey}:
                </h4>
                <span className='text-[10px] font-bold text-rose bg-rose/10 px-2 py-0.5 rounded-full'>
                  Face Flattering
                </span>
              </div>
              <p className='text-[11px] text-plum/70 mt-1 leading-snug'>{shapeRec.advice}</p>

              {/* Hairstyle Selection Chips */}
              <div className='mt-2.5 flex flex-wrap gap-1.5'>
                {HAIRSTYLE_OPTIONS.map((style) => {
                  const isRecommended = shapeRec.bestCuts.includes(style.name)
                  const isSelected = selectedCut === style.name

                  return (
                    <button
                      key={style.id}
                      onClick={() => setSelectedCut(style.name)}
                      className={
                        'rounded-full px-3 py-1 text-xs font-semibold transition flex items-center gap-1 ' +
                        (isSelected
                          ? 'bg-plum text-white shadow-xs'
                          : isRecommended
                            ? 'border-2 border-rose/60 bg-rose/5 text-rose hover:bg-rose/10'
                            : 'border border-plum/20 bg-white hover:border-plum text-plum/80')
                      }
                    >
                      {isRecommended && <span className='text-[10px]'>⭐</span>}
                      {style.name}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* AI Hair Color Recommendations for this Skin Tone */}
            <div className='mt-4'>
              <div className='flex items-center justify-between'>
                <h4 className='font-display text-xs font-bold text-plum'>
                  Salon Hair Color ({currentToneKey} Tone):
                </h4>
                <span className='text-[10px] font-bold text-plum/60'>Realistic Strand Dye</span>
              </div>
              <p className='text-[11px] text-plum/70 mt-1 leading-snug'>{colorRec.advice}</p>

              {/* Hair Color Swatches */}
              <div className='mt-2.5 flex flex-wrap gap-1.5'>
                {Object.keys(HAIR_COLORS_RGB).map((cName) => {
                  const isRec = colorRec.bestColors.includes(cName)
                  const isSelected = selectedColor === cName

                  return (
                    <button
                      key={cName}
                      onClick={() => setSelectedColor(cName)}
                      className={
                        'rounded-full px-3 py-1 text-xs font-semibold transition flex items-center gap-1 ' +
                        (isSelected
                          ? 'bg-rose text-white shadow-xs'
                          : isRec
                            ? 'border border-rose bg-white text-rose font-bold'
                            : 'border border-plum/20 bg-white hover:border-rose text-plum/80')
                      }
                    >
                      {isRec && <span className='text-[9px]'>✦</span>}
                      {cName}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Fine-Tuning Options for AR Hairstyle Fit */}
            {stylingMode === 'ar' && (
              <div className='mt-3.5 rounded-xl bg-white p-3 border border-plum/10 text-xs shadow-2xs'>
                <div className='flex items-center justify-between mb-2'>
                  <span className='font-bold text-plum text-[11px]'>Hairstyle Fit Controls:</span>
                  <label className='inline-flex items-center gap-1.5 cursor-pointer text-[10px] font-semibold text-plum/70'>
                    <input
                      type='checkbox'
                      checked={eraseOldHair}
                      onChange={(e) => setEraseOldHair(e.target.checked)}
                      className='accent-rose cursor-pointer'
                    />
                    Hide Old Hair Underneath
                  </label>
                </div>
                <div className='grid grid-cols-2 gap-3'>
                  <div>
                    <span className='text-[10px] text-plum/60 block'>Hairline Position</span>
                    <input
                      type='range'
                      min='-30'
                      max='30'
                      value={hairHeight}
                      onChange={(e) => setHairHeight(parseInt(e.target.value))}
                      className='w-full accent-rose cursor-pointer'
                    />
                  </div>
                  <div>
                    <span className='text-[10px] text-plum/60 block'>Hair Volume</span>
                    <input
                      type='range'
                      min='0.85'
                      max='1.25'
                      step='0.01'
                      value={hairScale}
                      onChange={(e) => setHairScale(parseFloat(e.target.value))}
                      className='w-full accent-rose cursor-pointer'
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* AI Prescription Advice Card */}
          <div className='mt-4 rounded-xl border border-rose/20 bg-rose/5 p-3.5 text-xs'>
            <p className='font-bold text-rose'>💡 AI Facial Styling Prescription:</p>
            <p className='mt-1 text-plum/80 leading-relaxed text-[11px]'>
              {faceShape
                ? `${shapeRec.headline} — ${shapeRec.advice} Pro-tip: ${shapeRec.tip}`
                : 'Click "Start Live Hair Scan" to scan your face structure and unlock custom haircut & shade recommendations.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
