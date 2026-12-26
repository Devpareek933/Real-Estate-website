import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import bcrypt from 'bcryptjs';
import cookieParser from 'cookie-parser';
import * as dotenv from 'dotenv';
import express from 'express';
import multer from 'multer';
import {
  createEmailUser,
  createInquiry,
  createProperty,
  deleteProperty,
  findUserByEmailWithPassword,
  getAdminOverview,
  getPropertyBySlug,
  getSavedPropertyIds,
  hasAdminAccount,
  listAgents,
  listAmenities,
  listInquiries,
  listProperties,
  listSavedProperties,
  promoteOrCreateFirstAdmin,
  removeSavedProperty,
  saveProperty,
  updateInquiryStatus,
  updateProperty,
} from './src/db/queries.ts';
import { ApiError, asyncHandler, globalErrorHandler } from './src/lib/api-error.ts';
import {
  clearSessionCookie,
  setSessionCookie,
  signSessionToken,
} from './src/lib/jwt.ts';
import {
  adminSetupSchema,
  inquiryCreateSchema,
  inquiryUpdateSchema,
  loginSchema,
  propertyCreateSchema,
  propertyUpdateSchema,
  registerSchema,
} from './src/lib/validation.ts';
import {
  optionalAuth,
  requireAuth,
  requireRole,
  type AuthRequest,
} from './src/middleware/auth.ts';

dotenv.config();

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

// Prepare local uploads fallback directory safely
const UPLOADS_DIR = path.resolve(process.cwd(), 'public', 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const ALLOWED_IMAGE_EXT = new Map<string, string>([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/avif', '.avif'],
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = ALLOWED_IMAGE_EXT.get(file.mimetype);
      if (!ext) {
        cb(new ApiError(400, 'Only JPG, PNG, WebP, or AVIF images are allowed.', 'INVALID_FILE_TYPE'), '');
        return;
      }
      const uniqueName = `propnest-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, uniqueName);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_EXT.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new ApiError(400, 'Only JPG, PNG, WebP, or AVIF images are allowed.', 'INVALID_FILE_TYPE'));
    }
  },
});

// Safe static serving for local uploads with path traversal guard
app.get('/uploads/:filename', (req, res, next) => {
  const filename = path.basename(String(req.params.filename || ''));
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    res.status(400).json({ error: 'Invalid file path.', code: 'BAD_PATH' });
    return;
  }
  if (!fs.existsSync(resolved)) {
    next();
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(resolved);
});

// ---------------- Auth Endpoints ----------------

app.post(
  '/api/auth/register',
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(parsed.password, 10);
    const user = await createEmailUser({
      name: parsed.name,
      email: parsed.email,
      phone: parsed.phone || undefined,
      passwordHash,
      role: 'buyer',
    });
    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });
    setSessionCookie(res, token);
    res.status(201).json({ user });
  }),
);

app.post(
  '/api/auth/login',
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.parse(req.body);
    const userRow = await findUserByEmailWithPassword(parsed.email);
    if (!userRow || !userRow.passwordHash) {
      throw new ApiError(
        401,
        'Invalid email or password. If you signed up with Google, use Google Sign-In.',
        'INVALID_CREDENTIALS',
      );
    }
    const valid = await bcrypt.compare(parsed.password, userRow.passwordHash);
    if (!valid) {
      throw new ApiError(401, 'Invalid email or password.', 'INVALID_CREDENTIALS');
    }
    const user = {
      id: userRow.id,
      name: userRow.name,
      email: userRow.email,
      phone: userRow.phone,
      role: userRow.role,
      reraId: userRow.reraId,
      avatarUrl: userRow.avatarUrl,
    };
    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });
    setSessionCookie(res, token);
    res.json({ user });
  }),
);

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get(
  '/api/auth/me',
  optionalAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    if (!req.authUser) {
      res.json({ user: null, savedIds: [] });
      return;
    }
    const savedIds = await getSavedPropertyIds(req.authUser.id);
    res.json({ user: req.authUser, savedIds });
  }),
);

// One-time admin claim route when ADMIN_PASSCODE is unset and no password-based admin exists yet
app.get(
  '/api/auth/admin-setup-status',
  asyncHandler(async (_req, res) => {
    const configuredEnvPasscode = Boolean(process.env['ADMIN_PASSCODE']);
    const claimed = await hasAdminAccount();
    res.json({
      setupRequired: !configuredEnvPasscode && !claimed,
    });
  }),
);

app.post(
  '/api/auth/setup-admin',
  asyncHandler(async (req, res) => {
    if (process.env['ADMIN_PASSCODE']) {
      throw new ApiError(
        403,
        'Admin access is managed by server environment configuration.',
        'SETUP_LOCKED',
      );
    }
    const claimed = await hasAdminAccount();
    if (claimed) {
      throw new ApiError(403, 'Admin account has already been configured.', 'SETUP_LOCKED');
    }
    const parsed = adminSetupSchema.parse(req.body);
    const email = parsed.email || process.env['INITIAL_ADMIN_EMAIL'] || 'admin@propnest.example';
    const name = parsed.name || 'Sikar Real-Estaters Administrator';
    const passwordHash = await bcrypt.hash(parsed.password, 10);
    const user = await promoteOrCreateFirstAdmin({
      email,
      name,
      passwordHash,
    });
    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });
    setSessionCookie(res, token);
    res.status(201).json({ user });
  }),
);

// ---------------- Public Properties & Reference Endpoints ----------------

app.get(
  '/api/amenities',
  asyncHandler(async (_req, res) => {
    const items = await listAmenities();
    res.json({ amenities: items });
  }),
);

app.get(
  '/api/properties',
  asyncHandler(async (req, res) => {
    const city = typeof req.query.city === 'string' ? req.query.city : undefined;
    const listingType =
      typeof req.query.listingType === 'string' ? req.query.listingType : undefined;
    const propertyType =
      typeof req.query.propertyType === 'string' ? req.query.propertyType : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : 'newest';
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const featured = req.query.featured === 'true';

    const minPrice = req.query.minPrice ? Number(req.query.minPrice) : undefined;
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : undefined;
    const beds = req.query.beds ? Number(req.query.beds) : undefined;
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 9;

    const amenitiesRaw =
      typeof req.query.amenities === 'string' ? req.query.amenities : '';
    const amenities = amenitiesRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const result = await listProperties({
      city,
      listingType,
      propertyType,
      status,
      minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
      maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
      beds: Number.isFinite(beds) ? beds : undefined,
      amenities,
      q,
      featured,
      sort,
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 9,
      includeDrafts: false,
    });
    res.json(result);
  }),
);

app.get(
  '/api/properties/:slug',
  optionalAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const slug = String(req.params.slug || '').trim();
    if (!slug) {
      throw new ApiError(400, 'Property identifier is missing.', 'INVALID_SLUG');
    }
    const isStaff =
      req.authUser?.role === 'admin' || req.authUser?.role === 'agent';
    const property = await getPropertyBySlug(slug, isStaff);
    if (!property) {
      throw new ApiError(404, 'Property not found.', 'PROPERTY_NOT_FOUND');
    }
    res.json({ property });
  }),
);

app.post(
  '/api/inquiries',
  optionalAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const parsed = inquiryCreateSchema.parse(req.body);
    const inquiry = await createInquiry({
      propertyId: parsed.propertyId,
      userId: req.authUser?.id ?? null,
      name: parsed.name,
      email: parsed.email,
      phone: parsed.phone,
      message: parsed.message,
    });
    res.status(201).json({ inquiry });
  }),
);

// ---------------- Saved Properties (Authenticated) ----------------

app.get(
  '/api/saved',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const properties = await listSavedProperties(req.authUser!.id);
    res.json({ properties });
  }),
);

app.post(
  '/api/saved/:propertyId',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const propertyId = Number(req.params.propertyId);
    if (!Number.isInteger(propertyId) || propertyId <= 0) {
      throw new ApiError(400, 'Invalid property ID.', 'INVALID_ID');
    }
    await saveProperty(req.authUser!.id, propertyId);
    const savedIds = await getSavedPropertyIds(req.authUser!.id);
    res.status(201).json({ ok: true, savedIds });
  }),
);

app.delete(
  '/api/saved/:propertyId',
  requireAuth,
  asyncHandler(async (req: AuthRequest, res) => {
    const propertyId = Number(req.params.propertyId);
    if (!Number.isInteger(propertyId) || propertyId <= 0) {
      throw new ApiError(400, 'Invalid property ID.', 'INVALID_ID');
    }
    await removeSavedProperty(req.authUser!.id, propertyId);
    const savedIds = await getSavedPropertyIds(req.authUser!.id);
    res.json({ ok: true, savedIds });
  }),
);

// ---------------- Admin / Agent Protected Routes ----------------

app.get(
  '/api/admin/overview',
  requireRole(['admin', 'agent']),
  asyncHandler(async (_req, res) => {
    const [stats, agents, amenities] = await Promise.all([
      getAdminOverview(),
      listAgents(),
      listAmenities(),
    ]);
    res.json({ stats, agents, amenities });
  }),
);

app.get(
  '/api/admin/properties',
  requireRole(['admin', 'agent']),
  asyncHandler(async (req, res) => {
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const page = req.query.page ? Number(req.query.page) : 1;
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const result = await listProperties({
      status,
      q,
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 50,
      sort: 'newest',
      includeDrafts: true,
    });
    res.json(result);
  }),
);

app.post(
  '/api/admin/properties',
  requireRole(['admin', 'agent']),
  asyncHandler(async (req: AuthRequest, res) => {
    const parsed = propertyCreateSchema.parse(req.body);
    const property = await createProperty({
      title: parsed.title,
      slug: parsed.slug,
      description: parsed.description,
      listingType: parsed.listingType,
      propertyType: parsed.propertyType,
      status: parsed.status,
      price: parsed.price,
      areaSqFt: parsed.areaSqFt,
      bedrooms: parsed.bedrooms,
      bathrooms: parsed.bathrooms,
      city: parsed.city,
      state: parsed.state,
      address: parsed.address,
      postalCode: parsed.postalCode,
      latitude: parsed.latitude ?? null,
      longitude: parsed.longitude ?? null,
      isFeatured: parsed.isFeatured,
      agentId: parsed.agentId ?? req.authUser!.id,
      mediaUrls: parsed.mediaUrls,
      amenityIds: parsed.amenityIds,
    });
    res.status(201).json({ property });
  }),
);

app.patch(
  '/api/admin/properties/:id',
  requireRole(['admin', 'agent']),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ApiError(400, 'Invalid property ID.', 'INVALID_ID');
    }
    const parsed = propertyUpdateSchema.parse(req.body);
    const property = await updateProperty(id, parsed);
    res.json({ property });
  }),
);

app.delete(
  '/api/admin/properties/:id',
  requireRole(['admin', 'agent']),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ApiError(400, 'Invalid property ID.', 'INVALID_ID');
    }
    await deleteProperty(id);
    res.json({ ok: true });
  }),
);

app.post(
  '/api/admin/upload',
  requireRole(['admin', 'agent']),
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const file = req.file;
    if (!file) {
      throw new ApiError(400, 'Please choose an image file to upload.', 'NO_FILE');
    }
    // Optional Cloudinary upload path can be wired when CLOUDINARY_* env vars are supplied
    const url = `/uploads/${path.basename(file.filename)}`;
    res.status(201).json({ url });
  }),
);

app.get(
  '/api/admin/inquiries',
  requireRole(['admin', 'agent']),
  asyncHandler(async (_req, res) => {
    const items = await listInquiries();
    res.json({ inquiries: items });
  }),
);

app.patch(
  '/api/admin/inquiries/:id',
  requireRole(['admin', 'agent']),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      throw new ApiError(400, 'Invalid inquiry ID.', 'INVALID_ID');
    }
    const parsed = inquiryUpdateSchema.parse(req.body);
    const inquiry = await updateInquiryStatus(id, parsed.status);
    res.json({ inquiry });
  }),
);

// Catch unknown /api routes with JSON 404
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.', code: 'NOT_FOUND' });
});

app.use(globalErrorHandler);

async function startServer() {
  const PORT = Number(process.env['PORT'] || 3000);
  const isProd = process.env['NODE_ENV'] === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sikar Real-Estaters server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
