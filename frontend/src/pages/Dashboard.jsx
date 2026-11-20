import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'

export default function Dashboard() {
  const [me, setMe] = useState(null)
  const [orders, setOrders] = useState([])
  const [loadingOrders, setLoadingOrders] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    // 1. Fetch user profile
    api
      .get('/auth/me')
      .then((res) => setMe(res.data))
      .catch(() => setError('Could not load your profile. Please log in again.'))

    // 2. Fetch orders from API, fallback to localStorage if network delay
    api
      .get('/orders')
      .then((res) => {
        setOrders(res.data)
      })
      .catch(() => {
        // Fallback to local stored orders
        try {
          const local = JSON.parse(localStorage.getItem('facewise_orders') || '[]')
          setOrders(local)
        } catch {
          setOrders([])
        }
      })
      .finally(() => setLoadingOrders(false))
  }, [])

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
              Manage your profile, view orders, and access your live on-device diagnostic history.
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
                  <span className='text-plum/70 font-semibold'>Privacy Protection:</span>
                  <span className='font-bold text-emerald-700'>✓ Client-Side AI</span>
                </div>
              </div>
            </div>

            <div className='mt-6 rounded-2xl border border-rose/20 bg-rose/5 p-3.5 text-xs'>
              <p className='font-bold text-rose'>💡 Pro-Tip:</p>
              <p className='mt-1 text-plum/80 leading-relaxed text-[11px]'>
                All camera vision streams remain strictly on your device. Video frames are never sent to external servers.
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
                  Makeup Studio
                </h4>
                <p className='mt-1 text-xs text-plum/60 leading-relaxed'>
                  Test satin lipsticks and cheek contour angles live on camera.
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
