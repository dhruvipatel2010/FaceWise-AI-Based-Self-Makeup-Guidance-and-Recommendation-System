import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import { useAuth } from '../services/AuthContext'
import { fetchSavedLooks, deleteSavedLook, downloadLookImage, getUserScopedKey } from '../services/savedLooks'

function SavedLookCard({ look, onDelete }) {
  const [showBefore, setShowBefore] = useState(false)
  const isMakeup = look.category === 'makeup'
  const activeImg = showBefore ? (look.before_image || look.after_image) : look.after_image

  // Build deep-link URL so user can reuse this exact makeup/haircut look later
  const reuseUrl = useMemo(() => {
    const d = look.details || {}
    if (isMakeup) {
      const p = new URLSearchParams()
      if (look.occasion) p.set('occasion', look.occasion)
      if (d.lip) p.set('lip', d.lip)
      if (d.blush) p.set('blush', d.blush)
      if (d.shadow) p.set('shadow', d.shadow)
      if (d.finish) p.set('finish', d.finish)
      if (d.liner) p.set('liner', d.liner)
      return `/makeup?${p.toString()}`
    }
    const p = new URLSearchParams()
    if (d.cut) p.set('cut', d.cut)
    if (d.color) p.set('color', d.color)
    if (d.mode) p.set('mode', d.mode)
    return `/hairdressing?${p.toString()}`
  }, [look, isMakeup])

  const formattedDate = look.created_at
    ? new Date(look.created_at).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Just now'

  const fileSlug = (look.title || 'look').toLowerCase().replace(/[^a-z0-9]+/g, '-')

  return (
    <div className='group flex flex-col justify-between overflow-hidden rounded-3xl border border-plum/10 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-rose/30 hover:shadow-lg'>
      {/* Photo Preview with Before/After Toggle */}
      <div className='relative aspect-4/3 w-full overflow-hidden bg-lilac'>
        <img
          src={activeImg}
          alt={look.title}
          className='h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]'
        />

        {/* Category Badge */}
        <span
          className={
            'absolute top-3 left-3 rounded-full px-3 py-1 text-[10px] font-bold text-white shadow-xs backdrop-blur ' +
            (isMakeup ? 'bg-rose/90' : 'bg-plum/90')
          }
        >
          {isMakeup ? '💄 Makeup Look' : '💇 Haircut & Color'}
        </span>

        {/* Delete icon */}
        <button
          onClick={() => onDelete(look)}
          title='Delete saved photo'
          className='absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-xs text-white backdrop-blur hover:bg-rose transition'
        >
          ✕
        </button>

        {/* Before / After Switcher */}
        {look.before_image && (
          <div className='absolute bottom-2.5 left-1/2 -translate-x-1/2 flex rounded-full bg-plum/85 p-0.5 text-[10px] font-bold text-white backdrop-blur shadow-md'>
            <button
              onClick={() => setShowBefore(false)}
              className={'rounded-full px-3 py-1 transition ' + (!showBefore ? 'bg-rose text-white' : 'text-white/75 hover:text-white')}
            >
              After
            </button>
            <button
              onClick={() => setShowBefore(true)}
              className={'rounded-full px-3 py-1 transition ' + (showBefore ? 'bg-white text-plum' : 'text-white/75 hover:text-white')}
            >
              Before
            </button>
          </div>
        )}
      </div>

      {/* Look Details & Actions */}
      <div className='flex flex-1 flex-col justify-between p-4'>
        <div>
          <div className='flex items-center justify-between gap-2 text-[10px] text-plum/60 font-semibold'>
            <span>📅 {formattedDate}</span>
            {look.face_shape && (
              <span className='rounded-full bg-lilac px-2 py-0.5 text-plum font-bold'>
                {look.face_shape}
              </span>
            )}
          </div>

          <h4 className='mt-1.5 font-display text-base font-bold text-plum line-clamp-1'>
            {look.title}
          </h4>

          {/* Tag Pills */}
          <div className='mt-2 flex flex-wrap gap-1 text-[10px]'>
            {look.skin_tone && (
              <span className='rounded-md bg-page px-2 py-0.5 font-semibold text-plum/80'>
                Tone: {look.skin_tone}
              </span>
            )}
            {look.details?.occasion_label && (
              <span className='rounded-md bg-rose/10 px-2 py-0.5 font-semibold text-rose'>
                {look.details.occasion_label}
              </span>
            )}
            {look.details?.shadow && (
              <span className='rounded-md bg-page px-2 py-0.5 font-semibold text-plum/80'>
                Eye: {look.details.shadow}
              </span>
            )}
            {look.details?.blush && (
              <span className='rounded-md bg-page px-2 py-0.5 font-semibold text-plum/80'>
                Blush: {look.details.blush}
              </span>
            )}
            {look.details?.cut && (
              <span className='rounded-md bg-plum/10 px-2 py-0.5 font-semibold text-plum'>
                Cut: {look.details.cut}
              </span>
            )}
            {look.details?.color && (
              <span className='rounded-md bg-rose/10 px-2 py-0.5 font-semibold text-rose'>
                Color: {look.details.color}
              </span>
            )}
          </div>
        </div>

        {/* Download & Reuse Buttons */}
        <div className='mt-4 flex items-center gap-2 border-t border-plum/10 pt-3'>
          <button
            onClick={() => downloadLookImage(activeImg, `facewise-${look.category}-${fileSlug}.jpg`)}
            className='flex-1 rounded-full bg-plum py-2 px-3 text-[11px] font-bold text-white shadow-xs hover:bg-plum/90 transition text-center'
          >
            ⬇️ Download
          </button>
          <Link
            to={reuseUrl}
            className='flex-1 rounded-full border-2 border-rose py-1.5 px-3 text-[11px] font-bold text-rose hover:bg-rose hover:text-white transition text-center'
          >
            ✨ Reuse Look
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { token } = useAuth()
  const [me, setMe] = useState(null)
  const [orders, setOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [savedLooks, setSavedLooks] = useState([])
  const [loadingLooks, setLoadingLooks] = useState(true)
  const [lookFilter, setLookFilter] = useState('all')
  const [error, setError] = useState('')

  useEffect(() => {
    setSavedLooks([])
    setOrders([])
    setLoadingOrders(true)
    setLoadingLooks(true)

    api
      .get('/auth/me')
      .then((res) => setMe(res.data))
      .catch(() => setError('Could not load your profile. Please log in again.'))

    api
      .get('/orders')
      .then((res) => setOrders(res.data))
      .catch(() => {
        try {
          const ordKey = getUserScopedKey('facewise_orders')
          setOrders(ordKey ? JSON.parse(localStorage.getItem(ordKey) || '[]') : [])
        } catch {
          setOrders([])
        }
      })
      .finally(() => setLoadingOrders(false))

    fetchSavedLooks()
      .then((list) => setSavedLooks(list))
      .finally(() => setLoadingLooks(false))
  }, [token])

  async function handleDeleteLook(look) {
    setSavedLooks((prev) =>
      prev.filter((item) => item.id !== look.id && (!look.client_id || item.client_id !== look.client_id))
    )
    await deleteSavedLook(look)
  }

  const filteredLooks = useMemo(() => {
    if (lookFilter === 'all') return savedLooks
    return savedLooks.filter((l) => l.category === lookFilter)
  }, [savedLooks, lookFilter])

  const makeupCount = savedLooks.filter((l) => l.category === 'makeup').length
  const hairCount = savedLooks.filter((l) => l.category === 'hair').length

  return (
    <div className='relative w-full overflow-hidden bg-page min-h-screen'>
      {/* Decorative ambient glowing orbs */}
      <div className='pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-rose/10 blur-3xl'></div>
      <div className='pointer-events-none absolute top-1/3 -right-24 h-96 w-96 rounded-full bg-lilac/30 blur-3xl'></div>

      <main className='relative z-10 w-full px-4 sm:px-6 md:px-10 py-8'>
        {/* Header */}
        <div className='flex flex-wrap items-end justify-between gap-4 border-b border-plum/10 pb-6'>
          <div>
            <span className='text-xs font-bold uppercase tracking-widest text-rose'>
              Personal Beauty Hub
            </span>
            <h1 className='mt-1 font-display text-4xl md:text-5xl font-bold text-plum'>User Dashboard</h1>
            <p className='mt-1 text-sm text-plum/70'>
              Manage your profile, download or reuse your saved Makeup & Haircut photos, and track your orders.
            </p>
          </div>

          <div className='flex gap-3'>
            <Link
              to='/makeup'
              className='rounded-full bg-rose px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose/95 transition'
            >
              💄 Live Makeup
            </Link>
            <Link
              to='/hairdressing'
              className='rounded-full bg-plum px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-plum/90 transition'
            >
              💇 Hair Studio
            </Link>
          </div>
        </div>

        {error && <p role='alert' className='mt-6 font-semibold text-rose'>{error}</p>}

        {/* ── Top Grid: Profile & Quick Analytics ──────────────────── */}
        <div className='mt-8 grid gap-6 md:grid-cols-12'>
          {/* Profile Card */}
          <div className='rounded-3xl border border-plum/10 bg-white p-6 md:col-span-4 shadow-sm flex flex-col justify-between'>
            <div>
              <div className='flex items-center gap-3'>
                <div className='flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-rose to-plum text-2xl font-bold text-white shadow-sm'>
                  {me?.name ? me.name[0].toUpperCase() : 'U'}
                </div>
                <div>
                  <h3 className='font-display text-xl font-bold text-plum'>{me?.name || 'Loading...'}</h3>
                  <p className='text-xs text-plum/60'>{me?.email || 'user@example.com'}</p>
                </div>
              </div>

              <div className='mt-6 space-y-2.5 text-xs'>
                <div className='flex items-center justify-between rounded-xl bg-page p-3'>
                  <span className='text-plum/70 font-semibold'>Account Role:</span>
                  <span className='rounded-full bg-lilac/80 px-3 py-0.5 font-bold uppercase tracking-wider text-plum'>
                    {me?.role || 'User'}
                  </span>
                </div>
                <div className='flex items-center justify-between rounded-xl bg-page p-3'>
                  <span className='text-plum/70 font-semibold'>Saved Look Photos:</span>
                  <span className='font-bold text-rose'>{savedLooks.length} Photos</span>
                </div>
              </div>
            </div>

            <div className='mt-6 rounded-2xl border border-rose/20 bg-rose/5 p-3.5 text-xs'>
              <p className='font-bold text-rose'>💡 Pro-Tip:</p>
              <p className='mt-1 text-plum/80 leading-relaxed text-[11px]'>
                Every Makeup or Haircut snapshot you capture is automatically saved below so you can download or reuse it anytime!
              </p>
            </div>
          </div>

          {/* Quick Studio Access Cards */}
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-4 md:col-span-8'>
            <Link
              to='/makeup'
              className='group flex flex-col justify-between rounded-3xl border border-plum/10 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-rose/40 hover:shadow-md'
            >
              <div>
                <span className='text-3xl'>💄</span>
                <h4 className='mt-3 font-display text-lg font-bold text-plum group-hover:text-rose transition'>
                  Occasion Makeup
                </h4>
                <p className='mt-1 text-xs text-plum/60 leading-relaxed'>
                  Wedding, Date, Party & Office makeup tailored by ML & Deep Learning.
                </p>
              </div>
              <span className='mt-4 text-xs font-bold text-rose'>Launch Scanner →</span>
            </Link>

            <Link
              to='/skincare'
              className='group flex flex-col justify-between rounded-3xl border border-plum/10 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-rose/40 hover:shadow-md'
            >
              <div>
                <span className='text-3xl'>🧴</span>
                <h4 className='mt-3 font-display text-lg font-bold text-plum group-hover:text-rose transition'>
                  Skin Diagnostics
                </h4>
                <p className='mt-1 text-xs text-plum/60 leading-relaxed'>
                  Real-time moisture balance, pore assessment and custom routines.
                </p>
              </div>
              <span className='mt-4 text-xs font-bold text-rose'>Analyze Skin →</span>
            </Link>

            <Link
              to='/hairdressing'
              className='group flex flex-col justify-between rounded-3xl border border-plum/10 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-rose/40 hover:shadow-md'
            >
              <div>
                <span className='text-3xl'>💇‍♀️</span>
                <h4 className='mt-3 font-display text-lg font-bold text-plum group-hover:text-rose transition'>
                  Hair & Cut Studio
                </h4>
                <p className='mt-1 text-xs text-plum/60 leading-relaxed'>
                  Recolor your real hair strands or preview face-sculpting haircuts.
                </p>
              </div>
              <span className='mt-4 text-xs font-bold text-rose'>Try Haircuts →</span>
            </Link>
          </div>
        </div>

        {/* ── Saved Makeup & Haircut Photos Gallery (with Download & Reuse) ── */}
        <div className='mt-12 pt-8 border-t border-plum/10'>
          <div className='flex flex-wrap items-center justify-between gap-4'>
            <div>
              <div className='flex items-center gap-2'>
                <h2 className='font-display text-2xl md:text-3xl font-bold text-plum'>
                  📸 My Saved Makeup & Haircut Photos
                </h2>
                <span className='rounded-full bg-rose/10 px-3 py-0.5 text-xs font-bold text-rose'>
                  {savedLooks.length} Saved
                </span>
              </div>
              <p className='text-xs md:text-sm text-plum/60 mt-1'>
                Compare Before & After, download your favorite looks, or reopen them directly in the studio.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className='flex flex-wrap items-center gap-2'>
              {[
                { key: 'all', label: `All (${savedLooks.length})` },
                { key: 'makeup', label: `💄 Makeup (${makeupCount})` },
                { key: 'hair', label: `💇 Haircuts (${hairCount})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setLookFilter(tab.key)}
                  className={
                    'rounded-full px-4 py-1.5 text-xs font-bold transition ' +
                    (lookFilter === tab.key
                      ? 'bg-plum text-white shadow-xs'
                      : 'border border-plum/15 bg-white text-plum/75 hover:border-rose hover:text-rose')
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loadingLooks ? (
            <p className='mt-6 text-xs text-plum/70'>Loading your saved looks...</p>
          ) : filteredLooks.length === 0 ? (
            <div className='mt-6 rounded-3xl border border-plum/10 bg-white p-10 text-center'>
              <span className='text-4xl'>📸</span>
              <h4 className='mt-3 font-display text-lg font-bold text-plum'>No saved photos yet</h4>
              <p className='mt-1 text-xs text-plum/60 max-w-md mx-auto'>
                Open the Makeup or Hairdressing live camera and click <strong>"📸 Take Photo"</strong> — your makeover photo will automatically appear here with Download & Reuse buttons!
              </p>
              <div className='mt-5 flex flex-wrap justify-center gap-3'>
                <Link
                  to='/makeup'
                  className='rounded-full bg-rose px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-rose/95 transition'
                >
                  💄 Capture Makeup Look
                </Link>
                <Link
                  to='/hairdressing'
                  className='rounded-full bg-plum px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-plum/90 transition'
                >
                  💇 Capture Haircut Look
                </Link>
              </div>
            </div>
          ) : (
            <div className='mt-6 grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
              {filteredLooks.map((look) => (
                <SavedLookCard
                  key={look.id || look.client_id}
                  look={look}
                  onDelete={handleDeleteLook}
                />
              ))}
            </div>
          )}
        </div>

        {/* ── My Orders & Delivery Tracking Section ─────────────────── */}
        <div className='mt-12 pt-8 border-t border-plum/10'>
          <div className='flex flex-wrap items-center justify-between gap-4'>
            <div>
              <div className='flex items-center gap-2'>
                <h2 className='font-display text-2xl md:text-3xl font-bold text-plum'>
                  My Orders & Live Tracking
                </h2>
                <span className='rounded-full bg-rose/10 px-3 py-0.5 text-xs font-bold text-rose'>
                  {orders.length} Placed
                </span>
              </div>
              <p className='text-xs md:text-sm text-plum/60 mt-1'>
                Track your luxury beauty parcels, GPS delivery location, and itemized billing receipts.
              </p>
            </div>
          </div>

          {loadingOrders ? (
            <p className='mt-6 text-xs text-plum/70'>Loading your order history...</p>
          ) : orders.length === 0 ? (
            <div className='mt-6 rounded-3xl border border-plum/10 bg-white p-10 text-center'>
              <span className='text-4xl'>📦</span>
              <h4 className='mt-3 font-display text-lg font-bold text-plum'>No orders placed yet</h4>
              <p className='mt-1 text-xs text-plum/60 max-w-sm mx-auto'>
                When you purchase products after testing them in our live try-on studio, your orders and tracking details will appear here.
              </p>
              <Link
                to='/makeup'
                className='mt-5 inline-block rounded-full bg-rose px-6 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-rose/95 transition'
              >
                Browse Curated Products
              </Link>
            </div>
          ) : (
            <div className='mt-6 space-y-5'>
              {orders.map((ord) => (
                <div
                  key={ord.id || ord.order_number}
                  className='overflow-hidden rounded-3xl border border-plum/10 bg-white shadow-sm transition hover:shadow-md'
                >
                  {/* Order Top Strip */}
                  <div className='flex flex-wrap items-center justify-between gap-4 bg-page/60 border-b border-plum/10 px-6 py-3.5 text-xs'>
                    <div className='flex items-center gap-3'>
                      <span className='font-mono font-bold text-plum text-sm'>
                        {ord.order_number || ord.id}
                      </span>
                      <span className='rounded-full bg-emerald-100 text-emerald-800 px-3 py-0.5 font-bold text-[10px]'>
                        {ord.order_status || 'Confirmed'}
                      </span>
                    </div>

                    <div className='flex items-center gap-4 text-plum/70'>
                      <span>
                        Placed:{' '}
                        {ord.created_at
                          ? new Date(ord.created_at).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })
                          : 'Recent'}
                      </span>
                      <span>•</span>
                      <span className='font-bold text-rose text-sm'>
                        Total: ₹{ord.total_amount?.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Order Details Body */}
                  <div className='p-6 grid gap-6 md:grid-cols-12'>
                    {/* Items List */}
                    <div className='md:col-span-7 space-y-3'>
                      <h5 className='text-xs font-bold uppercase tracking-wider text-plum/70'>
                        Items in Parcel ({ord.items?.length || 0})
                      </h5>
                      <div className='space-y-2.5'>
                        {ord.items?.map((it, idx) => (
                          <div key={idx} className='flex items-center gap-3 rounded-2xl bg-page/30 p-2.5 border border-plum/5'>
                            <div className='h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-lilac'>
                              {it.image_url ? (
                                <img src={it.image_url} alt={it.name} className='h-full w-full object-cover' />
                              ) : (
                                <div className='flex h-full w-full items-center justify-center text-xs text-plum/50'>
                                  💄
                                </div>
                              )}
                            </div>
                            <div className='flex-1 min-w-0'>
                              <span className='text-[10px] font-bold uppercase text-rose block'>
                                {it.brand || 'FaceWise'}
                              </span>
                              <h6 className='font-bold text-xs text-plum truncate'>{it.name}</h6>
                              {it.shade && (
                                <span className='text-[10px] text-plum/70'>Shade: {it.shade}</span>
                              )}
                            </div>
                            <div className='text-right shrink-0'>
                              <span className='text-xs font-bold text-plum'>₹{(it.price * it.quantity).toLocaleString('en-IN')}</span>
                              <span className='block text-[10px] text-plum/50'>Qty: {it.quantity}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Delivery & Payment Info */}
                    <div className='md:col-span-5 rounded-2xl bg-page/50 p-4 border border-plum/10 text-xs space-y-3 flex flex-col justify-between'>
                      <div>
                        <h5 className='font-bold text-plum mb-2 text-xs'>Shipping & Payment Summary</h5>
                        <p className='text-plum/80 leading-relaxed'>
                          <strong>Recipient:</strong> {ord.shipping_address?.full_name} ({ord.shipping_address?.phone})
                        </p>
                        <p className='text-plum/70 mt-1 leading-relaxed'>
                          <strong>Address:</strong> {ord.shipping_address?.street}, {ord.shipping_address?.city}, {ord.shipping_address?.state} - {ord.shipping_address?.pincode}
                        </p>
                        {ord.shipping_address?.is_live_location && (
                          <div className='mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 text-emerald-800 px-3 py-1 font-semibold text-[11px]'>
                            <span>📍</span> Live GPS Coordinates Attached
                          </div>
                        )}
                        <p className='mt-2 text-plum/70'>
                          <strong>Payment Method:</strong> {ord.payment_method} ({ord.payment_status || 'Paid'})
                        </p>
                        {ord.razorpay_payment_id && (
                          <p className='mt-1 font-mono text-[10px] text-emerald-700 font-semibold'>
                            Razorpay ID: {ord.razorpay_payment_id}
                          </p>
                        )}
                      </div>

                      <div className='border-t border-plum/10 pt-2 flex items-center justify-between text-[11px] text-plum/60'>
                        <span>Delivery: {ord.estimated_delivery || '3-5 Days'}</span>
                        <span className='font-bold text-emerald-700'>✓ Free Express Shipping</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
