import { useEffect, useState, useMemo } from 'react'
import api, { errorMessage } from '../services/api'
import ProductCard from './ProductCard'

// Icon components
function SearchIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
      <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
    </svg>
  )
}

function FilterIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
      <path d="M10 3.75a2 2 0 10-4 0 2 2 0 004 0zM17.25 4.5a.75.75 0 000-1.5h-5.5a.75.75 0 000 1.5h5.5zM5 3.75a.75.75 0 01-.75.75h-1.5a.75.75 0 010-1.5h1.5a.75.75 0 01.75.75zM4.25 17a.75.75 0 000-1.5h-1.5a.75.75 0 000 1.5h1.5zM17.25 17a.75.75 0 000-1.5h-5.5a.75.75 0 000 1.5h5.5zM9 10a.75.75 0 01-.75.75h-5.5a.75.75 0 010-1.5h5.5A.75.75 0 019 10zM17.25 10.75a.75.75 0 000-1.5h-1.5a.75.75 0 000 1.5h1.5zM14 10a2 2 0 10-4 0 2 2 0 004 0zM10 16.25a2 2 0 10-4 0 2 2 0 004 0z" />
    </svg>
  )
}

// Category config for hero gradient & accent colors
const CATEGORY_CONFIG = {
  makeup: {
    gradient: 'from-[#2A1B3D] via-[#4A1942] to-[#C23A61]',
    accentBg: 'bg-rose/15',
    accentText: 'text-rose',
    icon: '💄',
    tagline: 'Live Makeup Try-On',
    heroImg: null,
  },
  skincare: {
    gradient: 'from-[#1a2f3d] via-[#1e3a4a] to-[#2d7a6e]',
    accentBg: 'bg-teal-500/15',
    accentText: 'text-teal-300',
    icon: '✨',
    tagline: 'AI Skin Diagnostic',
    heroImg: null,
  },
  hairdressing: {
    gradient: 'from-[#2A1B3D] via-[#3d2460] to-[#7c3aed]',
    accentBg: 'bg-violet-400/15',
    accentText: 'text-violet-300',
    icon: '✂️',
    tagline: 'Face-Shape Hair Try-On',
    heroImg: null,
  },
}

export default function CategoryPage({ category, title, intro, scanner, detectedInfo }) {
  const [products, setProducts] = useState([])
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [sortBy, setSortBy] = useState('recommended')

  const cfg = CATEGORY_CONFIG[category] || CATEGORY_CONFIG.makeup

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api
      .get('/products', { params: { category, q: search || undefined } })
      .then((res) => { if (active) setProducts(res.data) })
      .catch((err) => { if (active) setError(errorMessage(err)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [category, search])

  function handleSearch(e) {
    e.preventDefault()
    setSearch(query.trim())
  }

  const displayedProducts = useMemo(() => {
    let list = [...products]
    if (activeFilter === 'top-rated') list = list.filter((p) => (p.rating || 0) >= 4.8)
    else if (activeFilter === 'luxury') list = list.filter((p) => (p.price || 0) >= 1500)
    if (sortBy === 'rating') list.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    else if (sortBy === 'price-low') list.sort((a, b) => (a.price || 0) - (b.price || 0))
    else if (sortBy === 'price-high') list.sort((a, b) => (b.price || 0) - (a.price || 0))
    return list
  }, [products, activeFilter, sortBy])

  return (
    <div className="w-full min-h-screen bg-page">

      {/* ═══════════════════════════════════════════════════════════════
          HERO BANNER — Full-bleed dark gradient (edge to edge)
      ═══════════════════════════════════════════════════════════════ */}
      <div className={`w-full bg-gradient-to-br ${cfg.gradient} relative overflow-hidden`}>

        {/* Decorative orbs */}
        <div className="pointer-events-none absolute -top-32 -left-32 h-[500px] w-[500px] rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute top-10 right-0 h-80 w-80 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-rose/20 blur-3xl" />

        {/* Grid texture overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }}
        />

        <div className="relative z-10 w-full px-4 sm:px-8 md:px-14 lg:px-20 py-10 md:py-14">
          {/* Breadcrumb badge */}
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 backdrop-blur-sm mb-5">
            <span className="h-2 w-2 rounded-full bg-rose animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-widest text-white/80">
              FaceWise Beauty Suite · {cfg.tagline}
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="max-w-3xl">
              {/* Category icon + title */}
              <div className="flex items-center gap-4 mb-3">
                <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${cfg.accentBg} border border-white/15 text-3xl shadow-lg`}>
                  {cfg.icon}
                </div>
                <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-bold text-white tracking-tight leading-none">
                  {title}
                </h1>
              </div>
              <p className="mt-2 text-sm md:text-base text-white/65 leading-relaxed max-w-2xl">
                {intro}
              </p>
            </div>

            {/* Status pills */}
            <div className="flex flex-wrap items-center gap-3">
              {detectedInfo && (
                <div className="inline-flex items-center gap-2 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20 px-4 py-2.5 shadow-lg">
                  <span className="text-lg">🎯</span>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-white/60">Live Profile</p>
                    <p className="text-xs font-bold text-white">
                      {detectedInfo.shape || ''}{detectedInfo.tone ? ` · ${detectedInfo.tone} Tone` : ''}
                    </p>
                  </div>
                </div>
              )}
              <div className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500/20 backdrop-blur-md border border-emerald-400/30 px-4 py-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#4ade80]" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/80">AI Engine</p>
                  <p className="text-xs font-bold text-emerald-300">MediaPipe Vision Ready</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════
          LIVE CAMERA SCANNER — Full-width on page-bg
      ═══════════════════════════════════════════════════════════════ */}
      {scanner && (
        <div className="w-full bg-page px-4 sm:px-8 md:px-14 lg:px-20 py-8">
          {scanner}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════
          PRODUCTS SECTION — Full-bleed with subtle gradient bg
      ═══════════════════════════════════════════════════════════════ */}
      <div className="w-full bg-gradient-to-b from-page via-lilac/20 to-page">
        <div className="w-full px-4 sm:px-8 md:px-14 lg:px-20 py-10">

          {/* Section header */}
          <div className="flex flex-wrap items-end justify-between gap-6 pb-6 border-b border-plum/10">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-rose">
                Curated Collection
              </span>
              <div className="flex items-center gap-3 mt-1">
                <h2 className="font-display text-3xl md:text-4xl font-bold text-plum">
                  {title} Catalog
                </h2>
                <span className="inline-flex items-center rounded-full bg-rose px-3 py-1 text-xs font-bold text-white shadow-sm">
                  {displayedProducts.length} items
                </span>
              </div>
              <p className="mt-1.5 text-xs md:text-sm text-plum/55">
                Luxury active-ingredient formulas · AI-matched to your scan profile
              </p>
            </div>

            {/* Search */}
            <form onSubmit={handleSearch} className="flex w-full md:w-80 items-center gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-plum/40">
                  <SearchIcon />
                </span>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search in ${title}...`}
                  className="w-full h-11 rounded-full border-2 border-plum/15 bg-white pl-10 pr-4 text-sm text-plum placeholder:text-plum/40 focus:border-rose focus:outline-none transition shadow-sm"
                />
              </div>
              <button
                type="submit"
                className="h-11 rounded-full bg-rose px-6 text-sm font-bold text-white shadow-sm transition hover:opacity-90 hover:shadow-md whitespace-nowrap"
              >
                Search
              </button>
            </form>
          </div>

          {/* Filter + Sort bar */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white px-5 py-4 border border-plum/10 shadow-sm">
            {/* Filter pills */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 text-plum/50 mr-2">
                <FilterIcon />
                <span className="text-xs font-bold uppercase tracking-wider">Filter</span>
              </div>
              {[
                { key: 'all', label: `🌸 All (${products.length})`, active: 'bg-plum text-white', inactive: 'bg-page text-plum/70 hover:bg-plum/8' },
                { key: 'top-rated', label: '⭐ Top Rated 4.8+', active: 'bg-rose text-white', inactive: 'bg-page text-plum/70 hover:bg-rose/10 hover:text-rose' },
                { key: 'luxury', label: '👑 Luxury ₹1500+', active: 'bg-plum text-white', inactive: 'bg-page text-plum/70 hover:bg-plum/10' },
              ].map((f) => (
                <button
                  key={f.key}
                  onClick={() => setActiveFilter(f.key)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${activeFilter === f.key ? f.active + ' shadow-sm' : f.inactive}`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Sort */}
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-bold text-plum/50 uppercase tracking-wider">Sort</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-9 rounded-xl border border-plum/15 bg-page px-3 text-xs font-semibold text-plum focus:border-rose focus:outline-none transition cursor-pointer pr-7"
              >
                <option value="recommended">🤖 AI Recommended</option>
                <option value="rating">⭐ Highest Rated</option>
                <option value="price-low">💸 Price: Low → High</option>
                <option value="price-high">💎 Price: High → Low</option>
              </select>
            </div>
          </div>

          {/* Error / Loading / Empty states */}
          {error && (
            <div className="mt-8 rounded-2xl border border-rose/20 bg-rose/5 p-6 text-center">
              <p className="text-rose font-semibold text-sm">{error}</p>
            </div>
          )}
          {loading && (
            <div className="mt-8 flex items-center justify-center gap-3 py-16">
              <div className="h-6 w-6 rounded-full border-2 border-rose border-t-transparent animate-spin" />
              <p className="text-plum/60 text-sm">Loading from MongoDB Atlas…</p>
            </div>
          )}
          {!loading && !error && displayedProducts.length === 0 && (
            <div className="mt-8 rounded-3xl border-2 border-dashed border-plum/15 py-20 text-center">
              <p className="text-4xl mb-3">🔍</p>
              <p className="font-display text-xl font-bold text-plum">No products found</p>
              <p className="text-sm text-plum/55 mt-1">Try adjusting your filter or search query</p>
            </div>
          )}

          {/* Product grid — responsive 1→2→3→4→5→6 columns */}
          {!loading && displayedProducts.length > 0 && (
            <div className="mt-7 grid gap-5 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
              {displayedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
