import { Bookmark } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useRouter } from '../context/RouterContext.tsx';
import {
  formatArea,
  formatINRCompact,
  propertyTypeLabel,
  statusLabel,
} from '../lib/format.ts';
import type { PropertyItem } from '../types/property.ts';
import { PropertyImage } from './PropertyImage.tsx';

interface PropertyCardProps {
  property: PropertyItem;
  areaUnit?: 'sqft' | 'gaj';
}

export function PropertyCard({ property, areaUnit = 'sqft' }: PropertyCardProps) {
  const { navigate } = useRouter();
  const { user, isSaved, toggleSaved } = useAuth();
  const [saving, setSaving] = useState(false);

  const saved = isSaved(property.id);

  const handleBookmark = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    setSaving(true);
    try {
      await toggleSaved(property.id);
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] transition-colors duration-200 hover:border-[#C5C8C0]">
      <a
        href={`/properties/${property.slug}`}
        onClick={(e) => {
          e.preventDefault();
          navigate(`/properties/${property.slug}`);
        }}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-[#ECEEE8]"
      >
        <PropertyImage
          src={property.primaryImage}
          alt={property.title}
          className="h-full w-full transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <button
          type="button"
          onClick={handleBookmark}
          disabled={saving}
          aria-label={saved ? 'Remove from saved properties' : 'Save property'}
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-md border transition-colors duration-150 ${
            saved
              ? 'border-[#065F46] bg-[#065F46] text-white'
              : 'border-white/70 bg-white/95 text-[#14181F] hover:bg-white'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
        </button>
      </a>

      <div className="flex flex-1 flex-col p-5">
        {/* Clean unboxed metadata row (zero pills) */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#525B68]">
          <span>{propertyTypeLabel(property.propertyType)}</span>
          <span aria-hidden="true">·</span>
          <span>{property.listingType === 'rent' ? 'For Rent' : 'For Sale'}</span>
          {property.status !== 'available' && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#14181F]">{statusLabel(property.status)}</span>
            </>
          )}
        </div>

        <a
          href={`/properties/${property.slug}`}
          onClick={(e) => {
            e.preventDefault();
            navigate(`/properties/${property.slug}`);
          }}
          className="mt-2 block"
        >
          <h3 className="line-clamp-2 text-base font-semibold leading-snug text-[#14181F] group-hover:text-[#065F46]">
            {property.title}
          </h3>
        </a>

        <p className="mt-1 truncate text-sm text-[#525B68]">
          {property.address}, {property.city}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-baseline justify-between gap-4 border-t border-[#E4E5E0] pt-3.5">
            <span className="font-mono text-base font-medium text-[#14181F] tabular-nums">
              {formatINRCompact(property.price, property.listingType)}
            </span>
            <span className="text-xs text-[#525B68] tabular-nums whitespace-nowrap shrink-0">
              {property.bedrooms > 0 ? `${property.bedrooms} BHK · ` : ''}
              {formatArea(property.areaSqFt, areaUnit)}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
