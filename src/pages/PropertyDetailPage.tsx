import {
  ArrowLeft,
  Bookmark,
  Check,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { EmiCalculator } from '../components/EmiCalculator.tsx';
import { PropertyImage } from '../components/PropertyImage.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { useRouter } from '../context/RouterContext.tsx';
import { apiFetch } from '../lib/firebase.ts';
import {
  formatArea,
  formatINRCompact,
  formatINRFull,
  propertyTypeLabel,
  sanitizeWhatsAppPhone,
  sqFtToGaj,
  statusLabel,
} from '../lib/format.ts';
import type { PropertyItem } from '../types/property.ts';

interface PropertyDetailPageProps {
  slug: string;
}

export function PropertyDetailPage({ slug }: PropertyDetailPageProps) {
  const { navigate } = useRouter();
  const { user, isSaved, toggleSaved } = useAuth();
  const [property, setProperty] = useState<PropertyItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [areaUnit, setAreaUnit] = useState<'sqft' | 'gaj'>('sqft');
  const [savingBookmark, setSavingBookmark] = useState(false);

  // Inquiry state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const [inquirySuccess, setInquirySuccess] = useState(false);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name);
      setEmail((prev) => prev || user.email);
      setPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch(`/api/properties/${encodeURIComponent(slug)}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Property not found.');
        }
        if (!active) return;
        setProperty(data.property);
        setActiveImage(0);
        setMessage(
          `Hello, I am interested in "${data.property.title}" in ${data.property.city}. Please share floor plans and site visit availability.`,
        );
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load property details.');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  const handleInquiry = async (e: FormEvent) => {
    e.preventDefault();
    if (!property) return;
    setSubmitting(true);
    setInquiryError(null);
    setInquirySuccess(false);
    try {
      const res = await apiFetch('/api/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          propertyId: property.id,
          name,
          email,
          phone,
          message,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const firstDetail =
          data.details && typeof data.details === 'object'
            ? Object.values(data.details).flat()[0]
            : null;
        throw new Error(
          typeof firstDetail === 'string'
            ? firstDetail
            : data.error || 'Could not submit inquiry.',
        );
      }
      setInquirySuccess(true);
    } catch (err) {
      setInquiryError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBookmark = async () => {
    if (!property) return;
    if (!user) {
      navigate('/login');
      return;
    }
    setSavingBookmark(true);
    try {
      await toggleSaved(property.id);
    } finally {
      setSavingBookmark(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-[440px] animate-pulse rounded-lg border border-[#E4E5E0] bg-[#FFFFFF]" />
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-3xl font-medium text-[#14181F]">
          Property unavailable
        </h1>
        <p className="mt-2 text-sm text-[#525B68]">
          {error || 'This listing may have been removed or moved.'}
        </p>
        <button
          type="button"
          onClick={() => navigate('/properties')}
          className="mt-6 rounded-md bg-[#065F46] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#047857]"
        >
          Browse all properties
        </button>
      </div>
    );
  }

  const gallery =
    property.media.length > 0
      ? property.media
      : property.primaryImage
        ? [{ id: 0, propertyId: property.id, url: property.primaryImage, mediaType: 'image', isPrimary: true, sortOrder: 0 }]
        : [];
  const currentImg = gallery[activeImage]?.url ?? property.primaryImage;
  const saved = isSaved(property.id);
  const pricePerSqFt = Math.round(property.price / Math.max(1, property.areaSqFt));
  const pricePerGaj = Math.round(
    property.price / Math.max(1, sqFtToGaj(property.areaSqFt)),
  );
  const waNumber = sanitizeWhatsAppPhone(property.agent?.phone);
  const waMessage = encodeURIComponent(
    `Hello ${property.agent?.name || 'Sikar Real-Estaters Advisor'}, I would like details on "${property.title}" (${property.city}) listed at ${formatINRCompact(property.price, property.listingType)}.`,
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <a
          href="/properties"
          onClick={(e) => {
            e.preventDefault();
            navigate('/properties');
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#525B68] hover:text-[#14181F]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to listings
        </a>

        <button
          type="button"
          onClick={handleBookmark}
          disabled={savingBookmark}
          className={`inline-flex items-center gap-2 rounded-md border px-4 py-2 text-xs font-medium transition-colors ${
            saved
              ? 'border-[#065F46] bg-[#065F46] text-white'
              : 'border-[#E4E5E0] bg-[#FFFFFF] text-[#14181F] hover:bg-[#F7F7F4]'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
          {saved ? 'Saved to Shortlist' : 'Save Property'}
        </button>
      </div>

      {/* Gallery */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="overflow-hidden rounded-lg border border-[#E4E5E0] bg-[#ECEEE8] lg:col-span-9">
          <div className="aspect-[16/10] w-full">
            <PropertyImage
              src={currentImg}
              alt={`${property.title} — image ${activeImage + 1}`}
              className="h-full w-full"
            />
          </div>
        </div>
        {gallery.length > 1 && (
          <div className="grid grid-cols-3 gap-3 lg:col-span-3 lg:grid-cols-1">
            {gallery.slice(0, 4).map((media, idx) => (
              <button
                key={media.id}
                type="button"
                onClick={() => setActiveImage(idx)}
                className={`overflow-hidden rounded-md border transition-colors ${
                  idx === activeImage
                    ? 'border-[#065F46] ring-1 ring-[#065F46]'
                    : 'border-[#E4E5E0] hover:border-[#C5C8C0]'
                }`}
              >
                <div className="aspect-[4/3] w-full">
                  <PropertyImage
                    src={media.url}
                    alt={`${property.title} thumbnail ${idx + 1}`}
                    className="h-full w-full"
                  />
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Content Split */}
      <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-8">
          <div className="border-b border-[#E4E5E0] pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#525B68]">
              <span>{propertyTypeLabel(property.propertyType)}</span>
              <span aria-hidden="true">·</span>
              <span>{property.listingType === 'rent' ? 'For Rent' : 'For Sale'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#065F46]">{statusLabel(property.status)}</span>
            </div>

            <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#14181F] sm:text-4xl">
              {property.title}
            </h1>
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#525B68]">
              <MapPin className="h-4 w-4 shrink-0 text-[#065F46]" />
              {property.address}, {property.city}, {property.state} {property.postalCode}
            </p>

            <div className="mt-6 flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <p className="font-mono text-3xl font-medium text-[#14181F] tabular-nums">
                  {formatINRCompact(property.price, property.listingType)}
                </p>
                <p className="mt-0.5 font-mono text-xs text-[#525B68] tabular-nums">
                  {formatINRFull(property.price)} ·{' '}
                  {areaUnit === 'sqft'
                    ? `${formatINRFull(pricePerSqFt)} / sq. ft.`
                    : `${formatINRFull(pricePerGaj)} / sq. yd (gaj)`}
                </p>
              </div>

              {/* Sq ft / Sq yd (gaj) toggle */}
              <div className="inline-flex items-center gap-1 rounded-md bg-[#EAECE6] p-1">
                <button
                  type="button"
                  onClick={() => setAreaUnit('sqft')}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    areaUnit === 'sqft'
                      ? 'bg-[#FFFFFF] text-[#14181F] shadow-sm'
                      : 'text-[#525B68] hover:text-[#14181F]'
                  }`}
                >
                  sq. ft.
                </button>
                <button
                  type="button"
                  onClick={() => setAreaUnit('gaj')}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    areaUnit === 'gaj'
                      ? 'bg-[#FFFFFF] text-[#14181F] shadow-sm'
                      : 'text-[#525B68] hover:text-[#14181F]'
                  }`}
                >
                  sq. yards (gaj)
                </button>
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-[#E4E5E0] pt-5 sm:grid-cols-4">
              <div>
                <dt className="text-xs text-[#525B68]">Area</dt>
                <dd className="mt-1 text-sm font-semibold text-[#14181F] tabular-nums">
                  {formatArea(property.areaSqFt, areaUnit)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#525B68]">Bedrooms</dt>
                <dd className="mt-1 text-sm font-semibold text-[#14181F] tabular-nums">
                  {property.bedrooms > 0 ? `${property.bedrooms} BHK` : 'N/A'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#525B68]">Bathrooms</dt>
                <dd className="mt-1 text-sm font-semibold text-[#14181F] tabular-nums">
                  {property.bathrooms > 0 ? property.bathrooms : 'N/A'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#525B68]">City</dt>
                <dd className="mt-1 text-sm font-semibold text-[#14181F]">{property.city}</dd>
              </div>
            </dl>
          </div>

          <section>
            <h2 className="text-lg font-semibold text-[#14181F]">About This Property</h2>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-[#525B68]">
              {property.description}
            </p>
          </section>

          {property.amenities.length > 0 && (
            <section className="border-t border-[#E4E5E0] pt-6">
              <h2 className="text-lg font-semibold text-[#14181F]">Amenities & Specifications</h2>
              <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
                {property.amenities.map((a) => (
                  <li key={a.id} className="flex items-center gap-2 text-sm text-[#14181F]">
                    <Check className="h-4 w-4 shrink-0 text-[#065F46]" />
                    <span>{a.name}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {property.listingType === 'sale' && (
            <div className="pt-2">
              <EmiCalculator propertyPrice={property.price} />
            </div>
          )}
        </div>

        {/* Right Sidebar: Advisor Card & Inquiry Form */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="sticky top-24 space-y-6">
            {property.agent && (
              <div className="rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] p-6">
                <div className="flex items-center gap-2 text-xs font-medium text-[#065F46]">
                  <ShieldCheck className="h-4 w-4" />
                  RERA-Verified Advisor
                </div>
                <h2 className="mt-2 text-lg font-semibold text-[#14181F]">
                  {property.agent.name}
                </h2>
                {property.agent.reraId && (
                  <p className="mt-0.5 font-mono text-xs text-[#525B68]">
                    {property.agent.reraId}
                  </p>
                )}
                {property.agent.phone && (
                  <p className="mt-3 flex items-center gap-2 text-sm text-[#14181F] tabular-nums">
                    <Phone className="h-4 w-4 text-[#525B68]" />
                    {property.agent.phone}
                  </p>
                )}

                <a
                  href={`https://wa.me/${waNumber}?text=${waMessage}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#065F46] px-4 text-sm font-medium text-white transition-colors hover:bg-[#047857]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Message on WhatsApp
                </a>
              </div>
            )}

            <div className="rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] p-6">
              <h2 className="text-lg font-semibold text-[#14181F]">
                Request a Callback
              </h2>
              <p className="mt-1 text-xs text-[#525B68]">
                Schedule a private walkthrough or ask for floor plans and title documents.
              </p>

              {inquirySuccess ? (
                <div className="mt-4 rounded-md border border-[#065F46]/30 bg-[#ECFDF5] p-4 text-sm text-[#065F46]">
                  <p className="font-semibold">Inquiry received</p>
                  <p className="mt-1 text-xs">
                    Our advisor will reach out within 24 hours on {phone}.
                  </p>
                  <button
                    type="button"
                    onClick={() => setInquirySuccess(false)}
                    className="mt-3 text-xs font-medium underline"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleInquiry} className="mt-4 space-y-3.5">
                  {inquiryError && (
                    <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                      {inquiryError}
                    </div>
                  )}

                  <div>
                    <label htmlFor="inq-name" className="block text-xs font-medium text-[#14181F]">
                      Full Name
                    </label>
                    <input
                      id="inq-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-3 text-sm text-[#14181F] focus:border-[#065F46] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="inq-email" className="block text-xs font-medium text-[#14181F]">
                      Email Address
                    </label>
                    <input
                      id="inq-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-3 text-sm text-[#14181F] focus:border-[#065F46] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="inq-phone" className="block text-xs font-medium text-[#14181F]">
                      Phone Number
                    </label>
                    <input
                      id="inq-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98200 00000"
                      className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-3 text-sm text-[#14181F] tabular-nums focus:border-[#065F46] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="inq-msg" className="block text-xs font-medium text-[#14181F]">
                      Message
                    </label>
                    <textarea
                      id="inq-msg"
                      rows={3}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="mt-1 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] p-3 text-sm text-[#14181F] focus:border-[#065F46] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="h-11 w-full rounded-md bg-[#14181F] px-4 text-sm font-medium text-white transition-colors hover:bg-[#272F3A] disabled:opacity-60"
                  >
                    {submitting ? 'Submitting…' : 'Send Inquiry'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
