import {
  and,
  asc,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import { db } from './index.ts';
import {
  amenities,
  inquiries,
  properties,
  propertyAmenities,
  propertyMedia,
  savedProperties,
  users,
} from './schema.ts';
import { ApiError } from '../lib/api-error.ts';

const OWNER_ADMIN_EMAIL = (
  process.env['INITIAL_ADMIN_EMAIL'] || 'rj23boyz5420@gmail.com'
).toLowerCase();

export interface PublicUserRecord {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  reraId: string | null;
  avatarUrl: string | null;
  createdAt: Date;
}

function toPublicUser(row: typeof users.$inferSelect): PublicUserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    reraId: row.reraId,
    avatarUrl: row.avatarUrl,
    createdAt: row.createdAt,
  };
}

function handleDbError(context: string, error: unknown): never {
  if (error instanceof ApiError) throw error;
  console.error(`Database error (${context}):`, error);
  throw new Error('Database query failed. Please try again later.', { cause: error });
}

export async function findUserById(id: number): Promise<PublicUserRecord | null> {
  try {
    const [row] = await db.select().from(users).where(eq(users.id, id));
    return row ? toPublicUser(row) : null;
  } catch (error) {
    handleDbError('findUserById', error);
  }
}

export async function findUserByEmailWithPassword(email: string) {
  try {
    const [row] = await db
      .select()
      .from(users)
      .where(eq(users.email, email.toLowerCase()));
    return row ?? null;
  } catch (error) {
    handleDbError('findUserByEmailWithPassword', error);
  }
}

export async function createEmailUser(data: {
  name: string;
  email: string;
  phone?: string;
  passwordHash: string;
  role?: 'buyer' | 'admin' | 'agent';
}): Promise<PublicUserRecord> {
  try {
    const normalizedEmail = data.email.toLowerCase();
    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail));
    if (existing) {
      throw new ApiError(
        409,
        'An account with this email already exists. Please sign in instead.',
        'EMAIL_EXISTS',
      );
    }

    const [created] = await db
      .insert(users)
      .values({
        name: data.name,
        email: normalizedEmail,
        phone: data.phone || null,
        passwordHash: data.passwordHash,
        role: data.role ?? 'buyer',
      })
      .returning();

    return toPublicUser(created);
  } catch (error) {
    handleDbError('createEmailUser', error);
  }
}

export async function getOrCreateFirebaseUser(params: {
  uid: string;
  email: string;
  name?: string;
  avatarUrl?: string | null;
}): Promise<PublicUserRecord> {
  try {
    const normalizedEmail = params.email.toLowerCase();
    const isOwner = normalizedEmail === OWNER_ADMIN_EMAIL;

    const [byUid] = await db.select().from(users).where(eq(users.uid, params.uid));
    if (byUid) {
      const updates: Partial<typeof users.$inferInsert> = {
        email: normalizedEmail,
      };
      if (params.avatarUrl && !byUid.avatarUrl) updates.avatarUrl = params.avatarUrl;
      if (isOwner && byUid.role !== 'admin') updates.role = 'admin';
      const [updated] = await db
        .update(users)
        .set(updates)
        .where(eq(users.id, byUid.id))
        .returning();
      return toPublicUser(updated);
    }

    const [byEmail] = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail));
    if (byEmail) {
      const [linked] = await db
        .update(users)
        .set({
          uid: params.uid,
          avatarUrl: byEmail.avatarUrl || params.avatarUrl || null,
          role: isOwner ? 'admin' : byEmail.role,
        })
        .where(eq(users.id, byEmail.id))
        .returning();
      return toPublicUser(linked);
    }

    const defaultName =
      params.name?.trim() || normalizedEmail.split('@')[0] || 'Sikar Real-Estaters Member';

    const [created] = await db
      .insert(users)
      .values({
        uid: params.uid,
        email: normalizedEmail,
        name: defaultName,
        avatarUrl: params.avatarUrl || null,
        role: isOwner ? 'admin' : 'buyer',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          ...(isOwner ? { role: 'admin' } : {}),
        },
      })
      .returning();

    return toPublicUser(created);
  } catch (error) {
    handleDbError('getOrCreateFirebaseUser', error);
  }
}

export async function hasAdminAccount(): Promise<boolean> {
  try {
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(and(eq(users.role, 'admin'), sql`${users.passwordHash} is not null`));
    return (row?.count ?? 0) > 0;
  } catch (error) {
    handleDbError('hasAdminAccount', error);
  }
}

export async function promoteOrCreateFirstAdmin(params: {
  email: string;
  name: string;
  passwordHash: string;
}): Promise<PublicUserRecord> {
  try {
    const normalizedEmail = params.email.toLowerCase();
    const [existing] = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail));
    if (existing) {
      const [updated] = await db
        .update(users)
        .set({
          role: 'admin',
          passwordHash: params.passwordHash,
          name: existing.name || params.name,
        })
        .where(eq(users.id, existing.id))
        .returning();
      return toPublicUser(updated);
    }
    const [created] = await db
      .insert(users)
      .values({
        email: normalizedEmail,
        name: params.name,
        passwordHash: params.passwordHash,
        role: 'admin',
      })
      .returning();
    return toPublicUser(created);
  } catch (error) {
    handleDbError('promoteOrCreateFirstAdmin', error);
  }
}

export async function listAmenities() {
  try {
    return await db.select().from(amenities).orderBy(asc(amenities.name));
  } catch (error) {
    handleDbError('listAmenities', error);
  }
}

export async function listCities(): Promise<string[]> {
  try {
    const rows = await db
      .selectDistinct({ city: properties.city })
      .from(properties)
      .orderBy(asc(properties.city));
    return rows.map((r) => r.city);
  } catch (error) {
    handleDbError('listCities', error);
  }
}

export async function listAgents() {
  try {
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        phone: users.phone,
        reraId: users.reraId,
        avatarUrl: users.avatarUrl,
      })
      .from(users)
      .where(inArray(users.role, ['agent', 'admin']))
      .orderBy(asc(users.name));
    return rows;
  } catch (error) {
    handleDbError('listAgents', error);
  }
}

async function hydrateProperties(rows: (typeof properties.$inferSelect)[]) {
  if (rows.length === 0) return [];
  const propIds = rows.map((r) => r.id);
  const agentIds = Array.from(
    new Set(rows.map((r) => r.agentId).filter((id): id is number => id !== null)),
  );

  const [mediaRows, amenityJoinRows, agentRows] = await Promise.all([
    db
      .select()
      .from(propertyMedia)
      .where(inArray(propertyMedia.propertyId, propIds))
      .orderBy(desc(propertyMedia.isPrimary), asc(propertyMedia.sortOrder), asc(propertyMedia.id)),
    db
      .select({
        propertyId: propertyAmenities.propertyId,
        id: amenities.id,
        name: amenities.name,
        slug: amenities.slug,
        category: amenities.category,
      })
      .from(propertyAmenities)
      .innerJoin(amenities, eq(propertyAmenities.amenityId, amenities.id))
      .where(inArray(propertyAmenities.propertyId, propIds))
      .orderBy(asc(amenities.name)),
    agentIds.length > 0
      ? db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
            phone: users.phone,
            reraId: users.reraId,
            avatarUrl: users.avatarUrl,
          })
          .from(users)
          .where(inArray(users.id, agentIds))
      : Promise.resolve([]),
  ]);

  const mediaByProp = new Map<number, (typeof propertyMedia.$inferSelect)[]>();
  for (const m of mediaRows) {
    const arr = mediaByProp.get(m.propertyId) ?? [];
    arr.push(m);
    mediaByProp.set(m.propertyId, arr);
  }

  const amenitiesByProp = new Map<
    number,
    { id: number; name: string; slug: string; category: string }[]
  >();
  for (const a of amenityJoinRows) {
    const arr = amenitiesByProp.get(a.propertyId) ?? [];
    arr.push({ id: a.id, name: a.name, slug: a.slug, category: a.category });
    amenitiesByProp.set(a.propertyId, arr);
  }

  const agentById = new Map(agentRows.map((a) => [a.id, a]));

  return rows.map((row) => {
    const media = mediaByProp.get(row.id) ?? [];
    const primary = media.find((m) => m.isPrimary) ?? media[0] ?? null;
    return {
      ...row,
      price: Number(row.price),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      primaryImage: primary?.url ?? null,
      media,
      amenities: amenitiesByProp.get(row.id) ?? [],
      agent: row.agentId ? agentById.get(row.agentId) ?? null : null,
    };
  });
}

export interface PropertyFilterParams {
  city?: string;
  listingType?: string;
  propertyType?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  beds?: number;
  amenities?: string[];
  q?: string;
  featured?: boolean;
  sort?: string;
  page?: number;
  limit?: number;
  includeDrafts?: boolean;
}

export async function listProperties(params: PropertyFilterParams) {
  try {
    const conditions: SQL[] = [];

    if (!params.includeDrafts) {
      conditions.push(ne(properties.status, 'draft'));
    }

    if (params.status && ['available', 'sold', 'rented', 'draft'].includes(params.status)) {
      conditions.push(eq(properties.status, params.status));
    }
    if (params.city && params.city !== 'all') {
      conditions.push(ilike(properties.city, `%${params.city.trim()}%`));
    }
    if (params.listingType && ['sale', 'rent'].includes(params.listingType)) {
      conditions.push(eq(properties.listingType, params.listingType));
    }
    if (
      params.propertyType &&
      ['apartment', 'villa', 'plot', 'commercial'].includes(params.propertyType)
    ) {
      conditions.push(eq(properties.propertyType, params.propertyType));
    }
    if (typeof params.minPrice === 'number' && Number.isFinite(params.minPrice) && params.minPrice > 0) {
      conditions.push(gte(properties.price, Math.floor(params.minPrice)));
    }
    if (typeof params.maxPrice === 'number' && Number.isFinite(params.maxPrice) && params.maxPrice > 0) {
      conditions.push(lte(properties.price, Math.floor(params.maxPrice)));
    }
    if (typeof params.beds === 'number' && Number.isFinite(params.beds) && params.beds > 0) {
      conditions.push(gte(properties.bedrooms, Math.floor(params.beds)));
    }
    if (params.featured) {
      conditions.push(eq(properties.isFeatured, true));
    }
    if (params.q && params.q.trim()) {
      const pattern = `%${params.q.trim()}%`;
      conditions.push(
        or(
          ilike(properties.title, pattern),
          ilike(properties.city, pattern),
          ilike(properties.address, pattern),
          ilike(properties.state, pattern),
        )!,
      );
    }

    if (params.amenities && params.amenities.length > 0) {
      const slugList = params.amenities.filter(Boolean);
      if (slugList.length > 0) {
        const matchingRows = await db
          .select({
            propertyId: propertyAmenities.propertyId,
            matchedCount: sql<number>`count(distinct ${amenities.slug})::int`,
          })
          .from(propertyAmenities)
          .innerJoin(amenities, eq(propertyAmenities.amenityId, amenities.id))
          .where(inArray(amenities.slug, slugList))
          .groupBy(propertyAmenities.propertyId);

        const matchedIds = matchingRows
          .filter((r) => r.matchedCount >= slugList.length)
          .map((r) => r.propertyId);

        if (matchedIds.length === 0) {
          const cities = await listCities();
          return {
            properties: [],
            pagination: { page: 1, limit: params.limit ?? 9, total: 0, totalPages: 0 },
            facets: { cities },
          };
        }
        conditions.push(inArray(properties.id, matchedIds));
      }
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    let orderByClause;
    switch (params.sort) {
      case 'price_asc':
        orderByClause = asc(properties.price);
        break;
      case 'price_desc':
        orderByClause = desc(properties.price);
        break;
      case 'area_desc':
        orderByClause = desc(properties.areaSqFt);
        break;
      case 'newest':
      default:
        orderByClause = desc(properties.createdAt);
        break;
    }

    const limit = Math.min(50, Math.max(1, params.limit ?? 9));
    const page = Math.max(1, params.page ?? 1);
    const offset = (page - 1) * limit;

    const [countResult, rows, cities] = await Promise.all([
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(properties)
        .where(whereClause),
      db
        .select()
        .from(properties)
        .where(whereClause)
        .orderBy(orderByClause, desc(properties.id))
        .limit(limit)
        .offset(offset),
      listCities(),
    ]);

    const total = countResult[0]?.count ?? 0;
    const hydrated = await hydrateProperties(rows);

    return {
      properties: hydrated,
      pagination: {
        page,
        limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      },
      facets: { cities },
    };
  } catch (error) {
    handleDbError('listProperties', error);
  }
}

export async function getPropertyBySlug(slug: string, includeDrafts = false) {
  try {
    const conditions: SQL[] = [eq(properties.slug, slug)];
    if (!includeDrafts) conditions.push(ne(properties.status, 'draft'));

    const [row] = await db
      .select()
      .from(properties)
      .where(and(...conditions));
    if (!row) return null;

    const [hydrated] = await hydrateProperties([row]);
    return hydrated ?? null;
  } catch (error) {
    handleDbError('getPropertyBySlug', error);
  }
}

export async function getPropertyById(id: number) {
  try {
    const [row] = await db.select().from(properties).where(eq(properties.id, id));
    if (!row) return null;
    const [hydrated] = await hydrateProperties([row]);
    return hydrated ?? null;
  } catch (error) {
    handleDbError('getPropertyById', error);
  }
}

export async function createInquiry(data: {
  propertyId: number;
  userId?: number | null;
  name: string;
  email: string;
  phone: string;
  message: string;
}) {
  try {
    const [prop] = await db
      .select({ id: properties.id })
      .from(properties)
      .where(eq(properties.id, data.propertyId));
    if (!prop) {
      throw new ApiError(404, 'Referenced property was not found.', 'PROPERTY_NOT_FOUND');
    }

    const [created] = await db
      .insert(inquiries)
      .values({
        propertyId: data.propertyId,
        userId: data.userId ?? null,
        name: data.name,
        email: data.email,
        phone: data.phone,
        message: data.message,
        status: 'new',
      })
      .returning();

    return {
      ...created,
      createdAt: created.createdAt.toISOString(),
    };
  } catch (error) {
    handleDbError('createInquiry', error);
  }
}

export async function listSavedProperties(userId: number) {
  try {
    const rows = await db
      .select({ property: properties })
      .from(savedProperties)
      .innerJoin(properties, eq(savedProperties.propertyId, properties.id))
      .where(eq(savedProperties.userId, userId))
      .orderBy(desc(savedProperties.createdAt));

    return hydrateProperties(rows.map((r) => r.property));
  } catch (error) {
    handleDbError('listSavedProperties', error);
  }
}

export async function getSavedPropertyIds(userId: number): Promise<number[]> {
  try {
    const rows = await db
      .select({ propertyId: savedProperties.propertyId })
      .from(savedProperties)
      .where(eq(savedProperties.userId, userId));
    return rows.map((r) => r.propertyId);
  } catch (error) {
    handleDbError('getSavedPropertyIds', error);
  }
}

export async function saveProperty(userId: number, propertyId: number) {
  try {
    const [prop] = await db
      .select({ id: properties.id })
      .from(properties)
      .where(eq(properties.id, propertyId));
    if (!prop) {
      throw new ApiError(404, 'Property not found.', 'PROPERTY_NOT_FOUND');
    }
    await db
      .insert(savedProperties)
      .values({ userId, propertyId })
      .onConflictDoNothing();
  } catch (error) {
    handleDbError('saveProperty', error);
  }
}

export async function removeSavedProperty(userId: number, propertyId: number) {
  try {
    await db
      .delete(savedProperties)
      .where(
        and(
          eq(savedProperties.userId, userId),
          eq(savedProperties.propertyId, propertyId),
        ),
      );
  } catch (error) {
    handleDbError('removeSavedProperty', error);
  }
}

function slugifyTitle(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'property'}-${suffix}`;
}

export async function createProperty(data: {
  title: string;
  slug?: string;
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
  latitude?: number | null;
  longitude?: number | null;
  isFeatured: boolean;
  agentId?: number | null;
  mediaUrls: string[];
  amenityIds: number[];
}) {
  try {
    const slug = data.slug || slugifyTitle(data.title);
    const [existingSlug] = await db
      .select({ id: properties.id })
      .from(properties)
      .where(eq(properties.slug, slug));
    if (existingSlug) {
      throw new ApiError(409, 'A property with this URL slug already exists.', 'SLUG_EXISTS');
    }

    const [created] = await db
      .insert(properties)
      .values({
        slug,
        title: data.title,
        description: data.description,
        listingType: data.listingType,
        propertyType: data.propertyType,
        status: data.status,
        price: Math.round(data.price),
        areaSqFt: data.areaSqFt,
        bedrooms: data.bedrooms,
        bathrooms: data.bathrooms,
        city: data.city,
        state: data.state,
        address: data.address,
        postalCode: data.postalCode,
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        isFeatured: data.isFeatured,
        agentId: data.agentId ?? null,
      })
      .returning();

    if (data.mediaUrls.length > 0) {
      await db.insert(propertyMedia).values(
        data.mediaUrls.map((url, idx) => ({
          propertyId: created.id,
          url,
          mediaType: 'image',
          isPrimary: idx === 0,
          sortOrder: idx,
        })),
      );
    }

    if (data.amenityIds.length > 0) {
      await db.insert(propertyAmenities).values(
        Array.from(new Set(data.amenityIds)).map((amenityId) => ({
          propertyId: created.id,
          amenityId,
        })),
      );
    }

    return getPropertyById(created.id);
  } catch (error) {
    handleDbError('createProperty', error);
  }
}

export async function updateProperty(
  id: number,
  data: Partial<{
    title: string;
    slug: string;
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
    mediaUrls: string[];
    amenityIds: number[];
  }>,
) {
  try {
    const [existing] = await db.select().from(properties).where(eq(properties.id, id));
    if (!existing) {
      throw new ApiError(404, 'Property not found.', 'PROPERTY_NOT_FOUND');
    }

    const updates: Partial<typeof properties.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (data.title !== undefined) updates.title = data.title;
    if (data.slug !== undefined) updates.slug = data.slug;
    if (data.description !== undefined) updates.description = data.description;
    if (data.listingType !== undefined) updates.listingType = data.listingType;
    if (data.propertyType !== undefined) updates.propertyType = data.propertyType;
    if (data.status !== undefined) updates.status = data.status;
    if (data.price !== undefined) updates.price = Math.round(data.price);
    if (data.areaSqFt !== undefined) updates.areaSqFt = data.areaSqFt;
    if (data.bedrooms !== undefined) updates.bedrooms = data.bedrooms;
    if (data.bathrooms !== undefined) updates.bathrooms = data.bathrooms;
    if (data.city !== undefined) updates.city = data.city;
    if (data.state !== undefined) updates.state = data.state;
    if (data.address !== undefined) updates.address = data.address;
    if (data.postalCode !== undefined) updates.postalCode = data.postalCode;
    if (data.latitude !== undefined) updates.latitude = data.latitude;
    if (data.longitude !== undefined) updates.longitude = data.longitude;
    if (data.isFeatured !== undefined) updates.isFeatured = data.isFeatured;
    if (data.agentId !== undefined) updates.agentId = data.agentId;

    await db.update(properties).set(updates).where(eq(properties.id, id));

    if (data.mediaUrls !== undefined) {
      await db.delete(propertyMedia).where(eq(propertyMedia.propertyId, id));
      if (data.mediaUrls.length > 0) {
        await db.insert(propertyMedia).values(
          data.mediaUrls.map((url, idx) => ({
            propertyId: id,
            url,
            mediaType: 'image',
            isPrimary: idx === 0,
            sortOrder: idx,
          })),
        );
      }
    }

    if (data.amenityIds !== undefined) {
      await db.delete(propertyAmenities).where(eq(propertyAmenities.propertyId, id));
      if (data.amenityIds.length > 0) {
        await db.insert(propertyAmenities).values(
          Array.from(new Set(data.amenityIds)).map((amenityId) => ({
            propertyId: id,
            amenityId,
          })),
        );
      }
    }

    return getPropertyById(id);
  } catch (error) {
    handleDbError('updateProperty', error);
  }
}

export async function deleteProperty(id: number) {
  try {
    const [deleted] = await db
      .delete(properties)
      .where(eq(properties.id, id))
      .returning({ id: properties.id });
    if (!deleted) {
      throw new ApiError(404, 'Property not found.', 'PROPERTY_NOT_FOUND');
    }
    return deleted;
  } catch (error) {
    handleDbError('deleteProperty', error);
  }
}

export async function listInquiries() {
  try {
    const rows = await db
      .select({
        id: inquiries.id,
        propertyId: inquiries.propertyId,
        propertyTitle: properties.title,
        propertySlug: properties.slug,
        propertyCity: properties.city,
        userId: inquiries.userId,
        name: inquiries.name,
        email: inquiries.email,
        phone: inquiries.phone,
        message: inquiries.message,
        status: inquiries.status,
        createdAt: inquiries.createdAt,
      })
      .from(inquiries)
      .innerJoin(properties, eq(inquiries.propertyId, properties.id))
      .orderBy(desc(inquiries.createdAt));

    return rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (error) {
    handleDbError('listInquiries', error);
  }
}

export async function updateInquiryStatus(
  id: number,
  status: 'new' | 'contacted' | 'visited' | 'closed',
) {
  try {
    const [updated] = await db
      .update(inquiries)
      .set({ status })
      .where(eq(inquiries.id, id))
      .returning();
    if (!updated) {
      throw new ApiError(404, 'Inquiry not found.', 'INQUIRY_NOT_FOUND');
    }
    return {
      ...updated,
      createdAt: updated.createdAt.toISOString(),
    };
  } catch (error) {
    handleDbError('updateInquiryStatus', error);
  }
}

export async function getAdminOverview() {
  try {
    const [propCounts, inqCounts] = await Promise.all([
      db
        .select({
          status: properties.status,
          count: sql<number>`count(*)::int`,
        })
        .from(properties)
        .groupBy(properties.status),
      db
        .select({
          status: inquiries.status,
          count: sql<number>`count(*)::int`,
        })
        .from(inquiries)
        .groupBy(inquiries.status),
    ]);

    const pMap = new Map(propCounts.map((r) => [r.status, r.count]));
    const iMap = new Map(inqCounts.map((r) => [r.status, r.count]));

    const availableCount = pMap.get('available') ?? 0;
    const soldCount = pMap.get('sold') ?? 0;
    const rentedCount = pMap.get('rented') ?? 0;
    const draftCount = pMap.get('draft') ?? 0;
    const totalListings = availableCount + soldCount + rentedCount + draftCount;

    const newInquiriesCount = iMap.get('new') ?? 0;
    const totalInquiriesCount = Array.from(iMap.values()).reduce((a, b) => a + b, 0);

    return {
      totalListings,
      availableCount,
      soldCount,
      rentedCount,
      draftCount,
      newInquiriesCount,
      totalInquiriesCount,
    };
  } catch (error) {
    handleDbError('getAdminOverview', error);
  }
}
