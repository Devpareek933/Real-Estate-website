import {
  Building2,
  Inbox,
  LayoutDashboard,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useRouter } from '../context/RouterContext.tsx';
import { apiFetch } from '../lib/firebase.ts';
import {
  formatINRCompact,
  propertyTypeLabel,
  statusLabel,
} from '../lib/format.ts';
import type {
  AdminStats,
  AgentSummary,
  AmenityItem,
  InquiryItem,
  PropertyItem,
} from '../types/property.ts';

type AdminTab = 'overview' | 'listings' | 'inquiries';

interface PropertyFormState {
  title: string;
  description: string;
  listingType: 'sale' | 'rent';
  propertyType: 'apartment' | 'villa' | 'plot' | 'commercial';
  status: 'available' | 'sold' | 'rented' | 'draft';
  price: string;
  areaSqFt: string;
  bedrooms: string;
  bathrooms: string;
  city: string;
  state: string;
  address: string;
  postalCode: string;
  isFeatured: boolean;
  agentId: string;
  mediaUrls: string[];
  amenityIds: number[];
}

const DEFAULT_MEDIA = '/src/assets/images/prop_skyline_apartment_1798269690078.jpg';

const EMPTY_FORM: PropertyFormState = {
  title: '',
  description: '',
  listingType: 'sale',
  propertyType: 'apartment',
  status: 'available',
  price: '',
  areaSqFt: '',
  bedrooms: '3',
  bathrooms: '3',
  city: 'Bengaluru',
  state: 'Karnataka',
  address: '',
  postalCode: '',
  isFeatured: false,
  agentId: '',
  mediaUrls: [DEFAULT_MEDIA],
  amenityIds: [],
};

export function AdminPage() {
  const { navigate } = useRouter();
  const { user, loading: authLoading, refreshSession } = useAuth();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [listings, setListings] = useState<PropertyItem[]>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [agents, setAgents] = useState<AgentSummary[]>([]);
  const [amenities, setAmenities] = useState<AmenityItem[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // One-time admin claim state
  const [setupRequired, setSetupRequired] = useState(false);
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupBusy, setSetupBusy] = useState(false);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<PropertyFormState>(EMPTY_FORM);
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const isAuthorized = user?.role === 'admin' || user?.role === 'agent';

  useEffect(() => {
    if (authLoading || isAuthorized) return;
    apiFetch('/api/auth/admin-setup-status')
      .then((r) => r.json())
      .then((d) => setSetupRequired(Boolean(d.setupRequired)))
      .catch(() => {});
  }, [authLoading, isAuthorized]);

  const loadAll = useCallback(async () => {
    setLoadingData(true);
    setError(null);
    try {
      const [ovRes, propRes, inqRes] = await Promise.all([
        apiFetch('/api/admin/overview'),
        apiFetch('/api/admin/properties?limit=50'),
        apiFetch('/api/admin/inquiries'),
      ]);
      if (!ovRes.ok || !propRes.ok || !inqRes.ok) {
        const d = await ovRes.json().catch(() => ({}));
        throw new Error(d.error || 'Could not load admin dashboard data.');
      }
      const [ov, pr, iq] = await Promise.all([
        ovRes.json(),
        propRes.json(),
        inqRes.json(),
      ]);
      setStats(ov.stats ?? null);
      setAgents(Array.isArray(ov.agents) ? ov.agents : []);
      setAmenities(Array.isArray(ov.amenities) ? ov.amenities : []);
      setListings(Array.isArray(pr.properties) ? pr.properties : []);
      setInquiries(Array.isArray(iq.inquiries) ? iq.inquiries : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthorized) {
      void loadAll();
    }
  }, [isAuthorized, loadAll]);

  const handleSetupAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setSetupBusy(true);
    setError(null);
    try {
      const res = await apiFetch('/api/auth/setup-admin', {
        method: 'POST',
        body: JSON.stringify({
          email: setupEmail.trim() || undefined,
          password: setupPassword,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not configure admin password.');
      setSetupRequired(false);
      await refreshSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Setup failed.');
    } finally {
      setSetupBusy(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      agentId: agents[0] ? String(agents[0].id) : '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (p: PropertyItem) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      description: p.description,
      listingType: p.listingType,
      propertyType: p.propertyType,
      status: p.status,
      price: String(p.price),
      areaSqFt: String(p.areaSqFt),
      bedrooms: String(p.bedrooms),
      bathrooms: String(p.bathrooms),
      city: p.city,
      state: p.state,
      address: p.address,
      postalCode: p.postalCode,
      isFeatured: p.isFeatured,
      agentId: p.agentId ? String(p.agentId) : '',
      mediaUrls: p.media.map((m) => m.url),
      amenityIds: p.amenities.map((a) => a.id),
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setFormError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Image upload failed.');
      if (data.url) {
        setForm((prev) => ({ ...prev, mediaUrls: [...prev.mediaUrls, data.url] }));
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleSaveProperty = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        title: form.title,
        description: form.description,
        listingType: form.listingType,
        propertyType: form.propertyType,
        status: form.status,
        price: Number(form.price),
        areaSqFt: Number(form.areaSqFt),
        bedrooms: Number(form.bedrooms || 0),
        bathrooms: Number(form.bathrooms || 0),
        city: form.city,
        state: form.state,
        address: form.address,
        postalCode: form.postalCode,
        isFeatured: form.isFeatured,
        agentId: form.agentId ? Number(form.agentId) : null,
        mediaUrls: form.mediaUrls.filter(Boolean),
        amenityIds: form.amenityIds,
      };
      const url = editingId
        ? `/api/admin/properties/${editingId}`
        : '/api/admin/properties';
      const res = await apiFetch(url, {
        method: editingId ? 'PATCH' : 'POST',
        body: JSON.stringify(payload),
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
            : data.error || 'Could not save listing.',
        );
      }
      setModalOpen(false);
      await loadAll();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (
    id: number,
    status: 'available' | 'sold' | 'rented' | 'draft',
  ) => {
    try {
      const res = await apiFetch(`/api/admin/properties/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Could not update listing status.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  const handleDeleteProperty = async (id: number) => {
    try {
      const res = await apiFetch(`/api/admin/properties/${id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Could not delete listing.');
      setConfirmDeleteId(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const handleInquiryStatus = async (
    id: number,
    status: 'new' | 'contacted' | 'visited' | 'closed',
  ) => {
    try {
      const res = await apiFetch(`/api/admin/inquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Could not update inquiry status.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Update failed.');
    }
  };

  if (authLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-64 animate-pulse rounded-lg border border-[#E4E5E0] bg-[#FFFFFF]" />
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] p-7">
          <h1 className="font-display text-3xl font-medium text-[#14181F]">
            Admin Dashboard
          </h1>
          <p className="mt-2 text-sm text-[#525B68]">
            {user
              ? 'Your current account does not have admin or advisor access.'
              : 'Sign in with an authorized administrator or RERA advisor account to manage listings and inquiries.'}
          </p>

          {error && (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {error}
            </div>
          )}

          {setupRequired ? (
            <form onSubmit={handleSetupAdmin} className="mt-6 space-y-4 border-t border-[#E4E5E0] pt-5">
              <p className="text-xs font-medium text-[#065F46]">
                First-time setup: claim administrator access by choosing a password.
              </p>
              <div>
                <label htmlFor="setup-email" className="block text-xs font-medium text-[#14181F]">
                  Admin Email
                </label>
                <input
                  id="setup-email"
                  type="email"
                  required
                  value={setupEmail}
                  onChange={(e) => setSetupEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm focus:border-[#065F46] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="setup-pass" className="block text-xs font-medium text-[#14181F]">
                  Admin Password (min 8 chars)
                </label>
                <input
                  id="setup-pass"
                  type="password"
                  required
                  minLength={8}
                  value={setupPassword}
                  onChange={(e) => setSetupPassword(e.target.value)}
                  className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm focus:border-[#065F46] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={setupBusy}
                className="h-10 w-full rounded-md bg-[#065F46] px-4 text-sm font-medium text-white hover:bg-[#047857] disabled:opacity-60"
              >
                {setupBusy ? 'Configuring…' : 'Set Admin Password'}
              </button>
            </form>
          ) : (
            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={() => navigate('/login')}
                className="h-11 w-full rounded-md bg-[#065F46] px-4 text-sm font-medium text-white hover:bg-[#047857]"
              >
                Go to Sign In
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="h-10 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-4 text-sm font-medium text-[#14181F] hover:bg-[#F7F7F4]"
              >
                Return Home
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-12">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <div className="rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] p-4">
            <div className="border-b border-[#E4E5E0] pb-4 px-2">
              <p className="text-xs text-[#525B68]">Advisor Console</p>
              <p className="mt-0.5 truncate text-sm font-semibold text-[#14181F]">
                {user.name}
              </p>
              <p className="truncate text-xs text-[#525B68]">{user.email}</p>
            </div>

            <nav className="mt-3 flex flex-row gap-1 overflow-x-auto lg:flex-col">
              {[
                { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard },
                { id: 'listings' as const, label: 'Listings', icon: Building2 },
                {
                  id: 'inquiries' as const,
                  label: `Inquiries${stats?.newInquiriesCount ? ` (${stats.newInquiriesCount})` : ''}`,
                  icon: Inbox,
                },
              ].map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#ECFDF5] text-[#065F46]'
                        : 'text-[#525B68] hover:bg-[#F7F7F4] hover:text-[#14181F]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Content */}
        <div className="space-y-6 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E5E0] pb-5">
            <div>
              <h1 className="font-display text-3xl font-medium tracking-tight text-[#14181F]">
                {tab === 'overview'
                  ? 'Overview'
                  : tab === 'listings'
                    ? 'Manage Listings'
                    : 'Buyer Inquiries'}
              </h1>
            </div>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-[#065F46] px-4 text-sm font-medium text-white transition-colors hover:bg-[#047857] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              Add Listing
            </button>
          </div>

          {error && (
            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          {/* Overview Tab */}
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] p-5">
                  <p className="text-xs text-[#525B68]">Total Listings</p>
                  <p className="mt-2 font-mono text-3xl font-medium text-[#14181F] tabular-nums">
                    {stats?.totalListings ?? '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] p-5">
                  <p className="text-xs text-[#525B68]">Available</p>
                  <p className="mt-2 font-mono text-3xl font-medium text-[#065F46] tabular-nums">
                    {stats?.availableCount ?? '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] p-5">
                  <p className="text-xs text-[#525B68]">Sold / Rented</p>
                  <p className="mt-2 font-mono text-3xl font-medium text-[#14181F] tabular-nums">
                    {stats ? stats.soldCount + stats.rentedCount : '—'}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] p-5">
                  <p className="text-xs text-[#525B68]">New Inquiries</p>
                  <p className="mt-2 font-mono text-3xl font-medium text-[#14181F] tabular-nums">
                    {stats?.newInquiriesCount ?? '—'}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[#14181F]">Recent Inquiries</h2>
                  <button
                    type="button"
                    onClick={() => setTab('inquiries')}
                    className="text-xs font-medium text-[#065F46] hover:underline"
                  >
                    View all
                  </button>
                </div>
                {inquiries.length === 0 ? (
                  <p className="mt-4 text-sm text-[#525B68]">No inquiries received yet.</p>
                ) : (
                  <div className="mt-4 divide-y divide-[#E4E5E0]">
                    {inquiries.slice(0, 5).map((inq) => (
                      <div
                        key={inq.id}
                        className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-[#14181F]">
                            {inq.name} · <span className="font-normal text-[#525B68]">{inq.propertyTitle}</span>
                          </p>
                          <p className="text-xs text-[#525B68] tabular-nums">
                            {inq.phone} · {inq.email}
                          </p>
                        </div>
                        <span className="text-xs font-medium text-[#065F46] whitespace-nowrap shrink-0">
                          {statusLabel(inq.status)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Listings Management Tab */}
          {tab === 'listings' && (
            <div className="overflow-x-auto rounded-lg border border-[#E4E5E0] bg-[#FFFFFF]">
              {loadingData && listings.length === 0 ? (
                <p className="p-6 text-sm text-[#525B68]">Loading listings…</p>
              ) : (
                <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E4E5E0] bg-[#F7F7F4] text-xs font-semibold text-[#525B68]">
                      <th className="px-4 py-3">Property</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3 text-right">Price</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E5E0]">
                    {listings.map((p) => (
                      <tr key={p.id} className="hover:bg-[#F7F7F4]/60">
                        <td className="px-4 py-3">
                          <a
                            href={`/properties/${p.slug}`}
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(`/properties/${p.slug}`);
                            }}
                            className="font-medium text-[#14181F] hover:text-[#065F46]"
                          >
                            {p.title}
                          </a>
                          <p className="text-xs text-[#525B68]">
                            {p.city}, {p.state}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#525B68]">
                          {propertyTypeLabel(p.propertyType)} · {p.listingType === 'rent' ? 'Rent' : 'Sale'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-medium text-[#14181F] tabular-nums">
                          {formatINRCompact(p.price, p.listingType)}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            aria-label={`Change status for ${p.title}`}
                            value={p.status}
                            onChange={(e) =>
                              void handleQuickStatus(
                                p.id,
                                e.target.value as 'available' | 'sold' | 'rented' | 'draft',
                              )
                            }
                            className="h-8 rounded border border-[#E4E5E0] bg-[#FFFFFF] px-2 text-xs text-[#14181F]"
                          >
                            <option value="available">Available</option>
                            <option value="sold">Sold</option>
                            <option value="rented">Rented</option>
                            <option value="draft">Draft</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditModal(p)}
                              className="inline-flex h-8 items-center gap-1 rounded border border-[#E4E5E0] px-2.5 text-xs font-medium text-[#14181F] hover:bg-[#F7F7F4]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>
                            {confirmDeleteId === p.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteProperty(p.id)}
                                  className="inline-flex h-8 items-center rounded bg-red-700 px-2.5 text-xs font-medium text-white hover:bg-red-800"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="inline-flex h-8 items-center rounded border border-[#E4E5E0] px-2 text-xs text-[#525B68] hover:bg-[#F7F7F4]"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(p.id)}
                                className="inline-flex h-8 w-8 items-center justify-center rounded border border-[#E4E5E0] text-[#525B68] hover:border-red-300 hover:text-red-700"
                                aria-label={`Delete ${p.title}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* Inquiries Management Tab */}
          {tab === 'inquiries' && (
            <div className="overflow-x-auto rounded-lg border border-[#E4E5E0] bg-[#FFFFFF]">
              {inquiries.length === 0 ? (
                <p className="p-6 text-sm text-[#525B68]">No inquiries have been submitted yet.</p>
              ) : (
                <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E4E5E0] bg-[#F7F7F4] text-xs font-semibold text-[#525B68]">
                      <th className="px-4 py-3">Buyer</th>
                      <th className="px-4 py-3">Property</th>
                      <th className="px-4 py-3">Message</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E5E0]">
                    {inquiries.map((inq) => (
                      <tr key={inq.id} className="align-top hover:bg-[#F7F7F4]/60">
                        <td className="px-4 py-3.5">
                          <p className="font-medium text-[#14181F]">{inq.name}</p>
                          <p className="mt-0.5 text-xs text-[#525B68] tabular-nums">{inq.phone}</p>
                          <p className="text-xs text-[#525B68]">{inq.email}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <a
                            href={`/properties/${inq.propertySlug}`}
                            onClick={(e) => {
                              e.preventDefault();
                              navigate(`/properties/${inq.propertySlug}`);
                            }}
                            className="text-xs font-medium text-[#14181F] hover:text-[#065F46]"
                          >
                            {inq.propertyTitle}
                          </a>
                          <p className="text-xs text-[#525B68]">{inq.propertyCity}</p>
                        </td>
                        <td className="max-w-xs px-4 py-3.5 text-xs leading-relaxed text-[#525B68]">
                          {inq.message}
                        </td>
                        <td className="px-4 py-3.5">
                          <select
                            aria-label={`Update inquiry status for ${inq.name}`}
                            value={inq.status}
                            onChange={(e) =>
                              void handleInquiryStatus(
                                inq.id,
                                e.target.value as 'new' | 'contacted' | 'visited' | 'closed',
                              )
                            }
                            className="h-8 rounded border border-[#E4E5E0] bg-[#FFFFFF] px-2 text-xs text-[#14181F]"
                          >
                            <option value="new">New</option>
                            <option value="contacted">Contacted</option>
                            <option value="visited">Visited</option>
                            <option value="closed">Closed</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Property Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit Listing' : 'Add Listing'}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-[#FFFFFF] p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E4E5E0] pb-4">
              <h2 className="font-display text-2xl font-medium text-[#14181F]">
                {editingId ? 'Edit Listing' : 'Add New Listing'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1.5 text-[#525B68] hover:bg-[#F7F7F4] hover:text-[#14181F]"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveProperty} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#14181F]">Title</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm focus:border-[#065F46] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-[#14181F]">Listing Type</label>
                  <select
                    value={form.listingType}
                    onChange={(e) =>
                      setForm({ ...form, listingType: e.target.value as 'sale' | 'rent' })
                    }
                    className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm"
                  >
                    <option value="sale">Sale</option>
                    <option value="rent">Rent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14181F]">Property Type</label>
                  <select
                    value={form.propertyType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        propertyType: e.target.value as
                          | 'apartment'
                          | 'villa'
                          | 'plot'
                          | 'commercial',
                      })
                    }
                    className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm"
                  >
                    <option value="apartment">Apartment</option>
                    <option value="villa">Villa</option>
                    <option value="plot">Plot</option>
                    <option value="commercial">Commercial</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14181F]">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as 'available' | 'sold' | 'rented' | 'draft',
                      })
                    }
                    className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm"
                  >
                    <option value="available">Available</option>
                    <option value="sold">Sold</option>
                    <option value="rented">Rented</option>
                    <option value="draft">Draft</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-[#14181F]">Price (INR)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14181F]">Area (sq. ft.)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={form.areaSqFt}
                    onChange={(e) => setForm({ ...form, areaSqFt: e.target.value })}
                    className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14181F]">Bedrooms</label>
                  <input
                    type="number"
                    min={0}
                    value={form.bedrooms}
                    onChange={(e) => setForm({ ...form, bedrooms: e.target.value })}
                    className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14181F]">Bathrooms</label>
                  <input
                    type="number"
                    min={0}
                    value={form.bathrooms}
                    onChange={(e) => setForm({ ...form, bathrooms: e.target.value })}
                    className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#14181F]">Address</label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-[#14181F]">City</label>
                  <input
                    type="text"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14181F]">State</label>
                  <input
                    type="text"
                    required
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#14181F]">Postal Code</label>
                  <input
                    type="text"
                    required
                    value={form.postalCode}
                    onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                    className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#14181F]">Description</label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full rounded-md border border-[#E4E5E0] p-3 text-sm"
                />
              </div>

              {/* Media Upload / URLs */}
              <div>
                <p className="text-xs font-medium text-[#14181F]">Property Photos</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border border-[#E4E5E0] bg-[#F7F7F4] px-3 text-xs font-medium text-[#14181F] hover:bg-[#EAECE6]">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? 'Uploading…' : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={handleFileUpload}
                      disabled={uploading}
                      className="sr-only"
                    />
                  </label>
                  <input
                    type="text"
                    value={newMediaUrl}
                    onChange={(e) => setNewMediaUrl(e.target.value)}
                    placeholder="Or paste image URL (https://...)"
                    className="h-9 flex-1 min-w-[200px] rounded-md border border-[#E4E5E0] px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newMediaUrl.trim()) return;
                      setForm((prev) => ({
                        ...prev,
                        mediaUrls: [...prev.mediaUrls, newMediaUrl.trim()],
                      }));
                      setNewMediaUrl('');
                    }}
                    className="h-9 rounded-md border border-[#E4E5E0] px-3 text-xs font-medium text-[#14181F] hover:bg-[#F7F7F4]"
                  >
                    Add URL
                  </button>
                </div>
                <div className="mt-2 space-y-1.5">
                  {form.mediaUrls.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded border border-[#E4E5E0] bg-[#F7F7F4] px-3 py-1.5 text-xs"
                    >
                      <span className="truncate font-mono text-[#525B68]">
                        {idx === 0 ? '[Primary] ' : ''}
                        {url}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            mediaUrls: prev.mediaUrls.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-[#525B68] hover:text-red-700"
                        aria-label="Remove image"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#14181F]">Assigned Advisor</label>
                  <select
                    value={form.agentId}
                    onChange={(e) => setForm({ ...form, agentId: e.target.value })}
                    className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] px-3 text-sm"
                  >
                    <option value="">Default (me)</option>
                    {agents.map((a) => (
                      <option key={a.id} value={String(a.id)}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#14181F]">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                      className="h-4 w-4 accent-[#065F46]"
                    />
                    Feature on homepage
                  </label>
                </div>
              </div>

              {amenities.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#14181F]">Amenities</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {amenities.map((a) => (
                      <label
                        key={a.id}
                        className="flex cursor-pointer items-center gap-2 text-xs text-[#525B68]"
                      >
                        <input
                          type="checkbox"
                          checked={form.amenityIds.includes(a.id)}
                          onChange={() =>
                            setForm((prev) => ({
                              ...prev,
                              amenityIds: prev.amenityIds.includes(a.id)
                                ? prev.amenityIds.filter((x) => x !== a.id)
                                : [...prev.amenityIds, a.id],
                            }))
                          }
                          className="h-3.5 w-3.5 accent-[#065F46]"
                        />
                        {a.name}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-[#E4E5E0] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-10 rounded-md border border-[#E4E5E0] px-4 text-sm font-medium text-[#14181F] hover:bg-[#F7F7F4]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 rounded-md bg-[#065F46] px-5 text-sm font-medium text-white hover:bg-[#047857] disabled:opacity-60"
                >
                  {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
