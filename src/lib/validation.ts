import { z } from 'zod';

export const LISTING_TYPES = ['sale', 'rent'] as const;
export const PROPERTY_TYPES = ['apartment', 'villa', 'plot', 'commercial'] as const;
export const PROPERTY_STATUSES = ['available', 'sold', 'rented', 'draft'] as const;
export const INQUIRY_STATUSES = ['new', 'contacted', 'visited', 'closed'] as const;
export const USER_ROLES = ['admin', 'agent', 'buyer'] as const;

export const safeImageUrlSchema = z
  .string()
  .trim()
  .min(1, 'Image URL is required')
  .refine(
    (val) => {
      if (val.startsWith('/') && !val.startsWith('//')) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Image URL must be an http(s) link or local path' },
  );

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(80),
  email: z.string().trim().email('Please enter a valid email address').max(120),
  phone: z
    .string()
    .trim()
    .min(8, 'Please enter a valid phone number')
    .max(20)
    .optional()
    .or(z.literal('')),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Please enter your password'),
});

export const inquiryCreateSchema = z.object({
  propertyId: z.coerce.number().int().positive('Invalid property reference'),
  name: z.string().trim().min(2, 'Please enter your name').max(80),
  email: z.string().trim().email('Please enter a valid email address').max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d\s\-()]{8,20}$/, 'Please enter a valid phone number'),
  message: z
    .string()
    .trim()
    .min(10, 'Please include a brief message (at least 10 characters)')
    .max(1000),
});

export const inquiryUpdateSchema = z.object({
  status: z.enum(INQUIRY_STATUSES),
});

export const propertyCreateSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(140),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, 'Slug can only contain lowercase letters, numbers, and hyphens')
    .min(3)
    .max(140)
    .optional(),
  description: z.string().trim().min(20, 'Description must be at least 20 characters').max(4000),
  listingType: z.enum(LISTING_TYPES),
  propertyType: z.enum(PROPERTY_TYPES),
  status: z.enum(PROPERTY_STATUSES).default('available'),
  price: z.coerce.number().finite().positive('Price must be greater than zero').max(10000000000),
  areaSqFt: z.coerce.number().int().positive('Area must be greater than zero').max(1000000),
  bedrooms: z.coerce.number().int().min(0).max(20).default(0),
  bathrooms: z.coerce.number().int().min(0).max(20).default(0),
  city: z.string().trim().min(2, 'City is required').max(60),
  state: z.string().trim().min(2, 'State is required').max(60),
  address: z.string().trim().min(5, 'Address is required').max(200),
  postalCode: z.string().trim().min(4, 'Postal code is required').max(12),
  latitude: z.coerce.number().min(-90).max(90).nullable().optional(),
  longitude: z.coerce.number().min(-180).max(180).nullable().optional(),
  isFeatured: z.boolean().default(false),
  agentId: z.coerce.number().int().positive().nullable().optional(),
  mediaUrls: z.array(safeImageUrlSchema).min(1, 'At least one photo is required').max(12),
  amenityIds: z.array(z.coerce.number().int().positive()).default([]),
});

export const propertyUpdateSchema = propertyCreateSchema.partial();

export const adminSetupSchema = z.object({
  password: z.string().min(8, 'Admin password must be at least 8 characters').max(128),
  email: z.string().trim().email('Please enter a valid email address').optional(),
  name: z.string().trim().min(2).max(80).optional(),
});
