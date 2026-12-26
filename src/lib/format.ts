export function formatINRCompact(amount: number, listingType?: string): string {
  const suffix = listingType === 'rent' ? ' / mo' : '';
  if (amount >= 10000000) {
    const cr = amount / 10000000;
    return `₹${cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(2).replace(/0$/, '')} Cr${suffix}`;
  }
  if (amount >= 100000) {
    const lakh = amount / 100000;
    return `₹${lakh % 1 === 0 ? lakh.toFixed(0) : lakh.toFixed(2).replace(/0$/, '')} L${suffix}`;
  }
  return `₹${new Intl.NumberFormat('en-IN').format(Math.round(amount))}${suffix}`;
}

export function formatINRFull(amount: number): string {
  return `₹${new Intl.NumberFormat('en-IN').format(Math.round(amount))}`;
}

export function sqFtToGaj(sqFt: number): number {
  return Math.round((sqFt / 9) * 10) / 10;
}

export function formatArea(sqFt: number, unit: 'sqft' | 'gaj'): string {
  if (unit === 'gaj') {
    return `${new Intl.NumberFormat('en-IN').format(sqFtToGaj(sqFt))} sq. yd (gaj)`;
  }
  return `${new Intl.NumberFormat('en-IN').format(sqFt)} sq. ft.`;
}

export function calculateEMI(
  principal: number,
  annualRatePercent: number,
  tenureYears: number,
) {
  const safePrincipal = Math.max(0, principal);
  const monthlyRate = annualRatePercent / 12 / 100;
  const months = Math.max(1, Math.round(tenureYears * 12));

  if (monthlyRate <= 0) {
    const emi = safePrincipal / months;
    return {
      monthlyEmi: Math.round(emi),
      totalPayment: Math.round(safePrincipal),
      totalInterest: 0,
    };
  }

  const factor = Math.pow(1 + monthlyRate, months);
  const emi = (safePrincipal * monthlyRate * factor) / (factor - 1);
  const totalPayment = emi * months;
  const totalInterest = totalPayment - safePrincipal;

  return {
    monthlyEmi: Math.round(emi),
    totalPayment: Math.round(totalPayment),
    totalInterest: Math.round(totalInterest),
  };
}

export function sanitizeWhatsAppPhone(phone?: string | null): string {
  const digits = (phone || '919820144512').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits || '919820144512';
}

export function isSafeMediaUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/') && !url.startsWith('//')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function propertyTypeLabel(type: string): string {
  switch (type) {
    case 'apartment':
      return 'Apartment';
    case 'villa':
      return 'Villa';
    case 'plot':
      return 'Plot';
    case 'commercial':
      return 'Commercial';
    default:
      return type;
  }
}

export function statusLabel(status: string): string {
  switch (status) {
    case 'available':
      return 'Available';
    case 'sold':
      return 'Sold';
    case 'rented':
      return 'Rented';
    case 'draft':
      return 'Draft';
    case 'new':
      return 'New';
    case 'contacted':
      return 'Contacted';
    case 'visited':
      return 'Visited';
    case 'closed':
      return 'Closed';
    default:
      return status;
  }
}
