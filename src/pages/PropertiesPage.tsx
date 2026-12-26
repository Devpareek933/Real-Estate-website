import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { PropertyCard } from '../components/PropertyCard.tsx';
import { useRouter } from '../context/RouterContext.tsx';
import type { AmenityItem, PropertyItem } from '../types/property.ts';

const PAGE_LIMIT = 9;

export function PropertiesPage() {
  const { search, navigate } = useRouter();
  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [amenitiesList, setAmenitiesList] = useState<AmenityItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [areaUnit, setAreaUnit] = useState<'sqft' | 'gaj'>('sqft');

  const params = new URLSearchParams(search);
  const city = params.get('city') || '';
  const listingType = params.get('listingType') || '';
  const propertyType = params.get('propertyType') || '';
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';
  const beds = params.get('beds') || '';
  const sort = params.get('sort') || 'newest';
  const q = params.get('q') || '';
  const selectedAmenities = (params.get('amenities') || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const page = Math.max(1, Number(params.get('page') || 1));

  const [searchInput, setSearchInput] = useState(q);
  useEffect(() => {
    setSearchInput(q);
  }, [q]);

  const updateParams = useCallback(
    (patch: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(search);
      for (const [k, v] of Object.entries(patch)) {
        if (!v) next.delete(k);
        else next.set(k, v);
      }
      if (resetPage) next.delete('page');
      const qs = next.toString();
      navigate(qs ? `/properties?${qs}` : '/properties', true);
    },
    [search, navigate],
  );

  const resetAll = () => {
    setSearchInput('');
    navigate('/properties', true);
  };

  useEffect(() => {
    let active = true;
    fetch('/api/amenities')
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d.amenities)) setAmenitiesList(d.amenities);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const fetchList = async () => {
      setLoading(true);
      setError(null);
      try {
        const apiParams = new URLSearchParams(search);
        apiParams.set('limit', String(PAGE_LIMIT));
        const res = await fetch(`/api/properties?${apiParams.toString()}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Could not load properties.');
        }
        if (!active) return;
        setProperties(Array.isArray(data.properties) ? data.properties : []);
        setTotal(Number(data.pagination?.total ?? 0));
        setTotalPages(Number(data.pagination?.totalPages ?? 0));
        if (Array.isArray(data.facets?.cities)) {
          setCities(data.facets.cities);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load listings.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchList();
    return () => {
      active = false;
    };
  }, [search]);

  const toggleAmenity = (slug: string) => {
    const next = selectedAmenities.includes(slug)
      ? selectedAmenities.filter((s) => s !== slug)
      : [...selectedAmenities, slug];
    updateParams({ amenities: next.length ? next.join(',') : null });
  };

  const hasFilters = Boolean(
    city || listingType || propertyType || minPrice || maxPrice || beds || q || selectedAmenities.length,
  );

  const filterForm = (
    <div className="space-y-6">
      <div>
        <label htmlFor="filter-q" className="block text-xs font-semibold text-[#14181F]">
          Search
        </label>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateParams({ q: searchInput.trim() || null });
          }}
          className="mt-2 flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#525B68]" />
            <input
              id="filter-q"
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Locality or title"
              className="h-9 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] pl-8 pr-2 text-sm text-[#14181F] focus:border-[#065F46] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-9 rounded-md bg-[#14181F] px-3 text-xs font-medium text-white hover:bg-[#272F3A]"
          >
            Go
          </button>
        </form>
      </div>

      <div>
        <p className="text-xs font-semibold text-[#14181F]">Listing Type</p>
        <div className="mt-2 grid grid-cols-3 gap-1 rounded-md bg-[#F7F7F4] p-1">
          {[
            { value: '', label: 'All' },
            { value: 'sale', label: 'Buy' },
            { value: 'rent', label: 'Rent' },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => updateParams({ listingType: opt.value || null })}
              className={`rounded py-1.5 text-xs font-medium transition-colors ${
                listingType === opt.value
                  ? 'bg-[#FFFFFF] text-[#14181F] shadow-sm'
                  : 'text-[#525B68] hover:text-[#14181F]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="filter-city" className="block text-xs font-semibold text-[#14181F]">
          City
        </label>
        <select
          id="filter-city"
          value={city}
          onChange={(e) => updateParams({ city: e.target.value || null })}
          className="mt-2 h-9 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-3 text-sm text-[#14181F] focus:border-[#065F46] focus:outline-none"
        >
          <option value="">All cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="filter-type" className="block text-xs font-semibold text-[#14181F]">
          Property Type
        </label>
        <select
          id="filter-type"
          value={propertyType}
          onChange={(e) => updateParams({ propertyType: e.target.value || null })}
          className="mt-2 h-9 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-3 text-sm text-[#14181F] focus:border-[#065F46] focus:outline-none"
        >
          <option value="">All types</option>
          <option value="apartment">Apartment</option>
          <option value="villa">Villa</option>
          <option value="plot">Plot</option>
          <option value="commercial">Commercial</option>
        </select>
      </div>

      <div>
        <p className="text-xs font-semibold text-[#14181F]">Price Range (INR)</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            placeholder="Min ₹"
            value={minPrice}
            onChange={(e) => updateParams({ minPrice: e.target.value || null })}
            aria-label="Minimum price in INR"
            className="h-9 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-2.5 text-sm text-[#14181F] tabular-nums focus:border-[#065F46] focus:outline-none"
          />
          <input
            type="number"
            min={0}
            placeholder="Max ₹"
            value={maxPrice}
            onChange={(e) => updateParams({ maxPrice: e.target.value || null })}
            aria-label="Maximum price in INR"
            className="h-9 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-2.5 text-sm text-[#14181F] tabular-nums focus:border-[#065F46] focus:outline-none"
          />
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-[#14181F]">Bedrooms</p>
        <div className="mt-2 grid grid-cols-4 gap-1 rounded-md bg-[#F7F7F4] p-1">
          {[
            { value: '', label: 'Any' },
            { value: '2', label: '2+' },
            { value: '3', label: '3+' },
            { value: '4', label: '4+' },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => updateParams({ beds: opt.value || null })}
              className={`rounded py-1.5 text-xs font-medium transition-colors ${
                beds === opt.value
                  ? 'bg-[#FFFFFF] text-[#14181F] shadow-sm'
                  : 'text-[#525B68] hover:text-[#14181F]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {amenitiesList.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-[#14181F]">Amenities</p>
          <div className="mt-2 max-h-52 space-y-2 overflow-y-auto pr-1">
            {amenitiesList.map((a) => (
              <label
                key={a.id}
                className="flex cursor-pointer items-center gap-2 text-xs text-[#525B68] hover:text-[#14181F]"
              >
                <input
                  type="checkbox"
                  checked={selectedAmenities.includes(a.slug)}
                  onChange={() => toggleAmenity(a.slug)}
                  className="h-4 w-4 rounded border-[#C5C8C0] accent-[#065F46]"
                />
                <span>{a.name}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {hasFilters && (
        <button
          type="button"
          onClick={resetAll}
          className="w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#14181F] hover:bg-[#F7F7F4]"
        >
          Reset all filters
        </button>
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <div className="flex flex-col gap-4 border-b border-[#E4E5E0] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-[#14181F]">
            Property Listings
          </h1>
          <p className="mt-1 text-sm text-[#525B68] tabular-nums">
            {loading ? 'Loading listings…' : `${total} ${total === 1 ? 'property' : 'properties'} matched`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Sq ft / gaj switcher */}
          <div className="inline-flex items-center gap-1 rounded-md bg-[#EAECE6] p-1">
            <button
              type="button"
              onClick={() => setAreaUnit('sqft')}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                areaUnit === 'sqft' ? 'bg-[#FFFFFF] text-[#14181F] shadow-sm' : 'text-[#525B68]'
              }`}
            >
              sq. ft.
            </button>
            <button
              type="button"
              onClick={() => setAreaUnit('gaj')}
              className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                areaUnit === 'gaj' ? 'bg-[#FFFFFF] text-[#14181F] shadow-sm' : 'text-[#525B68]'
              }`}
            >
              sq. yd (gaj)
            </button>
          </div>

          <label htmlFor="sort-select" className="sr-only">
            Sort listings
          </label>
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            className="h-9 rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-3 text-xs font-medium text-[#14181F] focus:border-[#065F46] focus:outline-none"
          >
            <option value="newest">Newest first</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="area_desc">Largest Area</option>
          </select>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-3 text-xs font-medium text-[#14181F] lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filters
          </button>
        </div>
      </div>

      {/* Mobile filter drawer */}
      {mobileFiltersOpen && (
        <div className="mt-4 rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] p-5 lg:hidden">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm font-semibold text-[#14181F]">Filter Properties</p>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="rounded p-1 text-[#525B68] hover:text-[#14181F]"
              aria-label="Close filters"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {filterForm}
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] p-5">
            {filterForm}
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-9">
          {error && (
            <div className="mb-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-[360px] animate-pulse rounded-lg border border-[#E4E5E0] bg-[#FFFFFF]"
                />
              ))}
            </div>
          ) : properties.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] px-6 py-16 text-center">
              <h2 className="text-lg font-semibold text-[#14181F]">
                No properties match your filters
              </h2>
              <p className="mt-2 max-w-sm text-sm text-[#525B68]">
                Try clearing price bounds, expanding to nearby cities, or unchecking a few amenities.
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="mt-5 rounded-md bg-[#065F46] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#047857]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {properties.map((property) => (
                  <PropertyCard
                    key={property.id}
                    property={property}
                    areaUnit={areaUnit}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-between border-t border-[#E4E5E0] pt-6">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => updateParams({ page: String(page - 1) }, false)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#14181F] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>
                  <span className="font-mono text-xs text-[#525B68] tabular-nums">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => updateParams({ page: String(page + 1) }, false)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#14181F] disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
