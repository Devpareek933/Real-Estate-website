import { ArrowRight, Search, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { PropertyCard } from '../components/PropertyCard.tsx';
import { PropertyImage } from '../components/PropertyImage.tsx';
import { useRouter } from '../context/RouterContext.tsx';
import type { PropertyItem } from '../types/property.ts';

const HERO_IMAGE = '/src/assets/images/hero_modern_villa_1798269689476.jpg';

const CATEGORIES = [
  {
    type: 'apartment',
    title: 'Apartments & Penthouses',
    caption: 'Sea-facing residences and high-floor suites across Mumbai, Bengaluru, and Gurugram.',
    image: '/src/assets/images/prop_skyline_apartment_1798269690078.jpg',
    span: 'lg:col-span-2',
  },
  {
    type: 'villa',
    title: 'Courtyard Villas',
    caption: 'Private gated estates with pools and landscaped gardens.',
    image: '/src/assets/images/prop_courtyard_villa_1798269690596.jpg',
    span: 'lg:col-span-1',
  },
  {
    type: 'plot',
    title: 'Residential Plots',
    caption: 'RERA-approved, clear-title land ready for bespoke homes.',
    image: '/src/assets/images/prop_residential_plot_1798269691406.jpg',
    span: 'lg:col-span-1',
  },
  {
    type: 'commercial',
    title: 'Commercial Spaces',
    caption: 'Grade-A full-floor offices and corner retail in prime business corridors.',
    image: '/src/assets/images/prop_commercial_office_1798269690793.jpg',
    span: 'lg:col-span-2',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Every title document and carpet area schedule was shared before our first site visit in Whitefield. We closed our courtyard villa without a single surprise.',
    name: 'Arvind & Priya Subramanian',
    context: 'Bought 4 BHK Villa · Bengaluru',
  },
  {
    quote:
      'Sikar Real-Estaters shortlisted three BKC floors matched to our exact headcount and fit-out timeline. Lease negotiations wrapped in three weeks instead of two months.',
    name: 'Devika Sharma',
    context: 'VP Operations, Meridian Fintech · Mumbai',
  },
  {
    quote:
      'Comparing plots side-by-side with sq. yard conversions saved our family hours of spreadsheet work. Clear pricing and responsive RERA advisors throughout.',
    name: 'Harish Reddy',
    context: 'Acquired Residential Plot · Hyderabad',
  },
];

export function HomePage() {
  const { navigate } = useRouter();
  const [featured, setFeatured] = useState<PropertyItem[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [listingType, setListingType] = useState<'all' | 'sale' | 'rent'>('all');
  const [city, setCity] = useState('');
  const [propertyType, setPropertyType] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    const loadFeatured = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/properties?featured=true&limit=6&sort=newest');
        if (!res.ok) throw new Error('Unable to load featured properties right now.');
        const data = await res.json();
        if (!active) return;
        setFeatured(Array.isArray(data.properties) ? data.properties : []);
        if (Array.isArray(data.facets?.cities)) {
          setCities(data.facets.cities);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Could not fetch listings.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadFeatured();
    return () => {
      active = false;
    };
  }, []);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (listingType !== 'all') params.set('listingType', listingType);
    if (city) params.set('city', city);
    if (propertyType) params.set('propertyType', propertyType);
    if (query.trim()) params.set('q', query.trim());
    const qs = params.toString();
    navigate(qs ? `/properties?${qs}` : '/properties');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#14181F]">
        <div className="relative min-h-[540px] w-full lg:min-h-[600px]">
          <img
            src={HERO_IMAGE}
            alt="Contemporary limestone and teak courtyard villa at golden hour"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/25"
            aria-hidden="true"
          />

          <div className="relative mx-auto flex min-h-[540px] max-w-7xl flex-col justify-end px-4 pb-12 pt-24 sm:px-6 lg:min-h-[600px] lg:px-8 lg:pb-16">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-wide text-white/85">
                RERA-Verified Advisory · Mumbai · Bengaluru · Hyderabad · Pune · Gurugram · Goa
              </p>
              <h1 className="mt-3 font-display text-[clamp(2.25rem,4vw,3.75rem)] font-medium leading-[1.08] tracking-tight text-white">
                Find spaces built to endure across India.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/90">
                Browse vetted residences, courtyard villas, gated plots, and Grade-A
                commercial offices with transparent INR pricing and direct advisor support.
              </p>
            </div>

            {/* Search Panel */}
            <form
              onSubmit={handleSearch}
              className="mt-8 w-full max-w-5xl rounded-lg bg-[#FFFFFF] p-4 shadow-lg sm:p-5"
            >
              <div className="mb-3 inline-flex items-center gap-1 rounded-md bg-[#F7F7F4] p-1">
                {(['all', 'sale', 'rent'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setListingType(type)}
                    className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      listingType === type
                        ? 'bg-[#FFFFFF] text-[#14181F] shadow-sm'
                        : 'text-[#525B68] hover:text-[#14181F]'
                    }`}
                  >
                    {type === 'all' ? 'All' : type === 'sale' ? 'Buy' : 'Rent'}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
                <div className="lg:col-span-4">
                  <label htmlFor="hero-query" className="sr-only">
                    Search neighborhood or project
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525B68]" />
                    <input
                      id="hero-query"
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Neighborhood, project, or road"
                      className="h-11 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] pl-9 pr-3 text-sm text-[#14181F] placeholder:text-[#525B68]/75 focus:border-[#065F46] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="lg:col-span-3">
                  <label htmlFor="hero-city" className="sr-only">
                    City
                  </label>
                  <select
                    id="hero-city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="h-11 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-3 text-sm text-[#14181F] focus:border-[#065F46] focus:outline-none"
                  >
                    <option value="">All cities</option>
                    {cities.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-3">
                  <label htmlFor="hero-type" className="sr-only">
                    Property type
                  </label>
                  <select
                    id="hero-type"
                    value={propertyType}
                    onChange={(e) => setPropertyType(e.target.value)}
                    className="h-11 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-3 text-sm text-[#14181F] focus:border-[#065F46] focus:outline-none"
                  >
                    <option value="">All property types</option>
                    <option value="apartment">Apartment</option>
                    <option value="villa">Villa</option>
                    <option value="plot">Plot</option>
                    <option value="commercial">Commercial</option>
                  </select>
                </div>

                <div className="lg:col-span-2">
                  <button
                    type="submit"
                    className="flex h-11 w-full items-center justify-center rounded-md bg-[#065F46] px-5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#047857] whitespace-nowrap shrink-0"
                  >
                    Search Listings
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Featured Listings */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-3xl font-medium tracking-tight text-[#14181F]">
              Featured Properties
            </h2>
            <p className="mt-1.5 text-sm text-[#525B68]">
              Hand-verified residences, land parcels, and commercial offices available now.
            </p>
          </div>
          <a
            href="/properties"
            onClick={(e) => {
              e.preventDefault();
              navigate('/properties');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#065F46] hover:text-[#047857] whitespace-nowrap shrink-0"
          >
            View all listings
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        {error && (
          <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-[370px] animate-pulse rounded-lg border border-[#E4E5E0] bg-[#FFFFFF]"
              />
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        )}
      </section>

      {/* Property Categories — Asymmetric Grid */}
      <section className="border-y border-[#E4E5E0] bg-[#FFFFFF] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-medium tracking-tight text-[#14181F]">
              Explore by Property Type
            </h2>
            <p className="mt-2 text-sm text-[#525B68]">
              Select a category to filter active inventory with area measurements in sq. ft. or gaj.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-3">
            {CATEGORIES.map((cat) => (
              <a
                key={cat.type}
                href={`/properties?propertyType=${cat.type}`}
                onClick={(e) => {
                  e.preventDefault();
                  navigate(`/properties?propertyType=${cat.type}`);
                }}
                className={`group relative flex min-h-[260px] flex-col justify-end overflow-hidden rounded-lg bg-[#14181F] ${cat.span}`}
              >
                <PropertyImage
                  src={cat.image}
                  alt={cat.title}
                  className="absolute inset-0 h-full w-full transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent"
                  aria-hidden="true"
                />
                <div className="relative p-6">
                  <h3 className="font-display text-2xl font-medium text-white">
                    {cat.title}
                  </h3>
                  <p className="mt-1.5 max-w-md text-sm text-white/85">{cat.caption}</p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Trust Markers & Quantitative Evidence */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#065F46]">
              <ShieldCheck className="h-4 w-4" />
              Verified Transactions Since 2018
            </div>
            <h2 className="mt-3 font-display text-3xl font-medium tracking-tight text-[#14181F]">
              Clear title checks before your first site visit.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#525B68]">
              Every property listed on Sikar Real-Estaters is assigned to a RERA-registered
              advisor who verifies carpet area, encumbrance history, and parking allocation
              prior to publication.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-8 border-t border-[#E4E5E0] pt-8 sm:grid-cols-2 lg:col-span-7 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
            <div>
              <p className="font-mono text-3xl font-medium text-[#14181F] tabular-nums">
                100%
              </p>
              <p className="mt-1 text-sm font-medium text-[#14181F]">RERA Registered Advisors</p>
              <p className="mt-1 text-xs text-[#525B68]">
                Verified registration numbers displayed on every listing card.
              </p>
            </div>
            <div>
              <p className="font-mono text-3xl font-medium text-[#14181F] tabular-nums">
                6 Cities
              </p>
              <p className="mt-1 text-sm font-medium text-[#14181F]">Active Metro Coverage</p>
              <p className="mt-1 text-xs text-[#525B68]">
                Mumbai, Bengaluru, Hyderabad, Pune, Gurugram, and North Goa.
              </p>
            </div>
            <div>
              <p className="font-mono text-3xl font-medium text-[#14181F] tabular-nums">
                ₹420 Cr+
              </p>
              <p className="mt-1 text-sm font-medium text-[#14181F]">Closed Advisory Volume</p>
              <p className="mt-1 text-xs text-[#525B68]">
                Residential sales, land acquisitions, and commercial leases since 2018.
              </p>
            </div>
            <div>
              <p className="font-mono text-3xl font-medium text-[#14181F] tabular-nums">
                24 hrs
              </p>
              <p className="mt-1 text-sm font-medium text-[#14181F]">Callback Response SLA</p>
              <p className="mt-1 text-xs text-[#525B68]">
                Direct WhatsApp and phone scheduling for private site walkthroughs.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Attributable Testimonials */}
      <section className="border-t border-[#E4E5E0] bg-[#FFFFFF] py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl font-medium tracking-tight text-[#14181F]">
            From Recent Buyers & Tenants
          </h2>
          <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <figure
                key={t.name}
                className="flex flex-col justify-between border-t border-[#E4E5E0] pt-5"
              >
                <blockquote className="text-sm leading-relaxed text-[#14181F]">
                  “{t.quote}”
                </blockquote>
                <figcaption className="mt-5">
                  <p className="text-sm font-semibold text-[#14181F]">{t.name}</p>
                  <p className="mt-0.5 text-xs text-[#525B68]">{t.context}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
