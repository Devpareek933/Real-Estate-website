export interface PublicUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: 'admin' | 'agent' | 'buyer';
  reraId: string | null;
  avatarUrl: string | null;
  createdAt?: string;
}

export interface AgentSummary {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  reraId: string | null;
  avatarUrl: string | null;
}

export interface PropertyMediaItem {
  id: number;
  propertyId: number;
  url: string;
  mediaType: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface AmenityItem {
  id: number;
  name: string;
  slug: string;
  category: string;
}

export interface PropertyItem {
  id: number;
  slug: string;
  title: string;
  description: string;
  listingType: 'sale' | 'rent';
  propertyType: 'apartment' | 'villa' | 'plot' | 'commercial';
  status: 'available' | 'sold' | 'rented' | 'draft';
  price: number;
  areaSqFt: number;
  bedrooms: number;
  bathrooms: number;
  city: string;
  state: string;
  address: string;
  postalCode: string;
  latitude: number | null;
  longitude: number | null;
  isFeatured: boolean;
  agentId: number | null;
  createdAt: string;
  updatedAt: string;
  primaryImage: string | null;
  media: PropertyMediaItem[];
  amenities: AmenityItem[];
  agent: AgentSummary | null;
}

export interface PropertyListResponse {
  properties: PropertyItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  facets?: {
    cities: string[];
  };
}

export interface InquiryItem {
  id: number;
  propertyId: number;
  propertyTitle: string;
  propertySlug: string;
  propertyCity: string;
  userId: number | null;
  name: string;
  email: string;
  phone: string;
  message: string;
  status: 'new' | 'contacted' | 'visited' | 'closed';
  createdAt: string;
}

export interface AdminStats {
  totalListings: number;
  availableCount: number;
  soldCount: number;
  rentedCount: number;
  draftCount: number;
  newInquiriesCount: number;
  totalInquiriesCount: number;
}
