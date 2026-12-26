import { Building2 } from 'lucide-react';
import { useState } from 'react';
import { isSafeMediaUrl } from '../lib/format.ts';

interface PropertyImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export function PropertyImage({ src, alt, className = '' }: PropertyImageProps) {
  const [failed, setFailed] = useState(false);
  const safeSrc = src && isSafeMediaUrl(src) ? src : null;

  if (!safeSrc || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#ECEEE8] via-[#E1E5DD] to-[#D4DAD0] text-[#525B68] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="h-8 w-8 stroke-[1.5] text-[#065F46]/60" />
        <span className="mt-2 max-w-[80%] truncate text-xs font-medium">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
