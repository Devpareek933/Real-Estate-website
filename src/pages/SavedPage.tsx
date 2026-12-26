import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PropertyImage } from '../components/PropertyImage.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useRouter } from '../context/RouterContext.tsx';
import { apiFetch } from '../lib/firebase.ts';
import {
  formatArea,
  formatINRCompact,
  formatINRFull,
  propertyTypeLabel,
  statusLabel,
} from '../lib/format.ts';
import type { PropertyItem } from '../types/property.ts';

export function SavedPage() {
  const { navigate } = useRouter();
  const { user, loading: authLoading, toggleSaved } = useAuth();
  const [savedProps, setSavedProps] = useState<PropertyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [areaUnit, setAreaUnit] = useState<'sqft' | 'gaj'>('sqft');

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch('/api/saved');
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Could not load saved properties.');
        if (active) setSavedProps(Array.isArray(data.properties) ? data.properties : []);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load shortlist.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [user, authLoading]);

  const handleRemove = async (id: number) => {
    try {
      await toggleSaved(id);
      setSavedProps((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove property.');
    }
  };

  if (authLoading || loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-64 animate-pulse rounded-lg border border-[#E4E5E0] bg-[#FFFFFF]" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl font-medium text-[#14181F]">
          Saved Properties
        </h1>
        <p className="mt-3 text-sm text-[#525B68]">
          Sign in to bookmark listings and compare price, carpet area, and amenities side-by-side.
        </p>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="mt-6 rounded-md bg-[#065F46] px-6 py-2.5 text-sm font-medium text-white hover:bg-[#047857]"
        >
          Sign In to Continue
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <div className="flex flex-col gap-4 border-b border-[#E4E5E0] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-medium tracking-tight text-[#14181F]">
            Saved Properties
          </h1>
          <p className="mt-1 text-sm text-[#525B68]">
            {savedProps.length} bookmarked {savedProps.length === 1 ? 'listing' : 'listings'} ready to compare.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 rounded-md bg-[#EAECE6] p-1 self-start">
          <button
            type="button"
            onClick={() => setAreaUnit('sqft')}
            className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              areaUnit === 'sqft' ? 'bg-[#FFFFFF] text-[#14181F] shadow-sm' : 'text-[#525B68]'
            }`}
          >
            sq. ft.
          </button>
          <button
            type="button"
            onClick={() => setAreaUnit('gaj')}
            className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              areaUnit === 'gaj' ? 'bg-[#FFFFFF] text-[#14181F] shadow-sm' : 'text-[#525B68]'
            }`}
          >
            sq. yd (gaj)
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {savedProps.length === 0 ? (
        <div className="mt-10 rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] px-6 py-16 text-center">
          <h2 className="text-lg font-semibold text-[#14181F]">No saved properties yet</h2>
          <p className="mt-2 text-sm text-[#525B68]">
            Use the bookmark icon on any listing to build your side-by-side comparison shortlist.
          </p>
          <button
            type="button"
            onClick={() => navigate('/properties')}
            className="mt-5 rounded-md bg-[#065F46] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#047857]"
          >
            Explore Listings
          </button>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-lg border border-[#E4E5E0] bg-[#FFFFFF]">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E4E5E0]">
                <th className="w-44 bg-[#F7F7F4] p-4 text-xs font-semibold text-[#525B68] align-bottom">
                  Specification
                </th>
                {savedProps.map((prop) => (
                  <th key={prop.id} className="min-w-[230px] border-l border-[#E4E5E0] p-4 align-top">
                    <div className="flex flex-col gap-3">
                      <a
                        href={`/properties/${prop.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/properties/${prop.slug}`);
                        }}
                        className="block aspect-[4/3] w-full overflow-hidden rounded-md bg-[#ECEEE8]"
                      >
                        <PropertyImage
                          src={prop.primaryImage}
                          alt={prop.title}
                          className="h-full w-full"
                        />
                      </a>
                      <a
                        href={`/properties/${prop.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(`/properties/${prop.slug}`);
                        }}
                        className="line-clamp-2 text-sm font-semibold text-[#14181F] hover:text-[#065F46]"
                      >
                        {prop.title}
                      </a>
                      <button
                        type="button"
                        onClick={() => void handleRemove(prop.id)}
                        className="inline-flex items-center gap-1 self-start text-xs font-medium text-[#525B68] hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E5E0]">
              <tr>
                <td className="bg-[#F7F7F4] px-4 py-3 text-xs font-medium text-[#525B68]">Price</td>
                {savedProps.map((p) => (
                  <td
                    key={p.id}
                    className="border-l border-[#E4E5E0] px-4 py-3 font-mono font-medium text-[#14181F] tabular-nums"
                  >
                    {formatINRCompact(p.price, p.listingType)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="bg-[#F7F7F4] px-4 py-3 text-xs font-medium text-[#525B68]">
                  Rate / sq. ft.
                </td>
                {savedProps.map((p) => (
                  <td
                    key={p.id}
                    className="border-l border-[#E4E5E0] px-4 py-3 font-mono text-xs text-[#525B68] tabular-nums"
                  >
                    {formatINRFull(Math.round(p.price / Math.max(1, p.areaSqFt)))}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="bg-[#F7F7F4] px-4 py-3 text-xs font-medium text-[#525B68]">Area</td>
                {savedProps.map((p) => (
                  <td
                    key={p.id}
                    className="border-l border-[#E4E5E0] px-4 py-3 text-[#14181F] tabular-nums"
                  >
                    {formatArea(p.areaSqFt, areaUnit)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="bg-[#F7F7F4] px-4 py-3 text-xs font-medium text-[#525B68]">
                  Type / Listing
                </td>
                {savedProps.map((p) => (
                  <td key={p.id} className="border-l border-[#E4E5E0] px-4 py-3 text-[#14181F]">
                    {propertyTypeLabel(p.propertyType)} · {p.listingType === 'rent' ? 'Rent' : 'Sale'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="bg-[#F7F7F4] px-4 py-3 text-xs font-medium text-[#525B68]">
                  Configuration
                </td>
                {savedProps.map((p) => (
                  <td key={p.id} className="border-l border-[#E4E5E0] px-4 py-3 text-[#14181F]">
                    {p.bedrooms > 0 ? `${p.bedrooms} BHK, ${p.bathrooms} Bath` : 'Open / Commercial'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="bg-[#F7F7F4] px-4 py-3 text-xs font-medium text-[#525B68]">
                  Location
                </td>
                {savedProps.map((p) => (
                  <td key={p.id} className="border-l border-[#E4E5E0] px-4 py-3 text-[#525B68]">
                    {p.city}, {p.state}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="bg-[#F7F7F4] px-4 py-3 text-xs font-medium text-[#525B68]">
                  Status
                </td>
                {savedProps.map((p) => (
                  <td key={p.id} className="border-l border-[#E4E5E0] px-4 py-3 text-[#065F46] font-medium">
                    {statusLabel(p.status)}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="bg-[#F7F7F4] px-4 py-3 text-xs font-medium text-[#525B68] align-top">
                  Amenities
                </td>
                {savedProps.map((p) => (
                  <td
                    key={p.id}
                    className="border-l border-[#E4E5E0] px-4 py-3 text-xs leading-relaxed text-[#525B68]"
                  >
                    {p.amenities.length > 0
                      ? p.amenities.map((a) => a.name).join(' · ')
                      : 'None listed'}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
