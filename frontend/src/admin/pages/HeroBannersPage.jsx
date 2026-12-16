import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  GripVertical,
  Pencil,
  Trash2,
  Upload,
  X,
  Monitor,
  Smartphone,
  ArrowRight,
  AlignLeft,
  AlignCenter,
  AlignRight,
} from 'lucide-react';
import { api } from '../services/api';
import { invalidateApiCache } from '../../services/api';
import { useToast } from '../context/ToastContext';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

const INITIAL_FORM = {
  title: '',
  eyebrow: '',
  heading: '',
  highlightedHeading: '',
  subheading: '',
  description: '',
  ctaLabel: 'Explore Collections',
  ctaLink: '/collections/all',
  secondaryCtaLabel: '',
  secondaryCtaLink: '',
  desktopUrl: '',
  desktopPublicId: '',
  mobileUrl: '',
  mobilePublicId: '',
  overlayOpacity: 85,
  contentAlignment: 'left',
  isActive: true,
};

function validateImageFile(file) {
  if (!file) return 'Please choose an image file.';
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return 'Only JPG, PNG, or WEBP images are supported.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Image size must be 5MB or smaller.';
  }
  return '';
}

export default function HeroBannersPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [uploadingField, setUploadingField] = useState('');
  const [previewMode, setPreviewMode] = useState('desktop');
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-banners'],
    queryFn: async () => (await api.get('/banners')).data.data,
  });

  const banners = data?.banners || [];

  const syncCaches = () => {
    qc.invalidateQueries({ queryKey: ['admin-banners'] });
    qc.invalidateQueries({ queryKey: ['admin-homepage'] });
    invalidateApiCache('/homepage');
    invalidateApiCache('/banners');
  };

  const saveMutation = useMutation({
    mutationFn: ({ id, payload }) =>
      id ? api.patch(`/banners/${id}`, payload) : api.post('/banners', payload),
    onSuccess: (_res, vars) => {
      syncCaches();
      setModalOpen(false);
      setEditingId(null);
      setForm(INITIAL_FORM);
      addToast(vars.id ? 'Banner updated' : 'Banner created');
    },
    onError: (err) => {
      const msg = err.response?.data?.message || 'Unable to save banner';
      setFormError(msg);
      addToast(msg, 'error');
    },
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }) => api.patch(`/banners/${id}`, { isActive }),
    onSuccess: () => {
      syncCaches();
      addToast('Banner status updated');
    },
    onError: () => addToast('Failed to update banner status', 'error'),
  });

  const reorderMutation = useMutation({
    mutationFn: (orderedIds) => api.put('/banners/reorder', { orderedIds }),
    onSuccess: () => {
      syncCaches();
      addToast('Banner order saved');
    },
    onError: () => addToast('Failed to reorder banners', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/banners/${id}`),
    onSuccess: () => {
      syncCaches();
      setDeleteTarget(null);
      addToast('Banner deleted');
    },
    onError: () => addToast('Failed to delete banner', 'error'),
  });

  const openCreate = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
    setFormError('');
    setPreviewMode('desktop');
    setModalOpen(true);
  };

  const openEdit = (b) => {
    setEditingId(b._id);
    setForm({
      title: b.title || '',
      eyebrow: b.eyebrow || '',
      heading: b.heading || '',
      highlightedHeading: b.highlightedHeading || '',
      subheading: b.subheading || '',
      description: b.description || '',
      ctaLabel: b.ctaLabel || 'Explore Collections',
      ctaLink: b.ctaLink || '/collections/all',
      secondaryCtaLabel: b.secondaryCtaLabel || '',
      secondaryCtaLink: b.secondaryCtaLink || '',
      desktopUrl: b.desktopImage?.url || '',
      desktopPublicId: b.desktopImage?.publicId || '',
      mobileUrl: b.mobileImage?.url || '',
      mobilePublicId: b.mobileImage?.publicId || '',
      overlayOpacity: b.overlayOpacity ?? 85,
      contentAlignment: b.contentAlignment || 'left',
      isActive: b.isActive !== false,
    });
    setFormError('');
    setPreviewMode('desktop');
    setModalOpen(true);
  };

  const handleImageUpload = async (field, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    const err = validateImageFile(file);
    if (err) {
      setFormError(err);
      addToast(err, 'error');
      return;
    }

    setFormError('');
    setUploadingField(field);
    try {
      const fd = new FormData();
      fd.append('images', file);
      const res = await api.post('/products/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploaded = res.data?.data?.images?.[0];
      if (!uploaded?.url) throw new Error('Upload failed');
      if (field === 'desktop') {
        setForm((prev) => ({
          ...prev,
          desktopUrl: uploaded.url,
          desktopPublicId: uploaded.publicId || '',
        }));
      } else {
        setForm((prev) => ({
          ...prev,
          mobileUrl: uploaded.url,
          mobilePublicId: uploaded.publicId || '',
        }));
      }
      addToast(`${field === 'desktop' ? 'Desktop' : 'Mobile'} banner image uploaded`);
    } catch {
      addToast('Image upload failed', 'error');
    } finally {
      setUploadingField('');
    }
  };

  const handleDropReorder = (targetId) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const ids = banners.map((b) => b._id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;

    const nextIds = [...ids];
    const [moved] = nextIds.splice(fromIdx, 1);
    nextIds.splice(toIdx, 0, moved);

    setDraggedId(null);
    setDragOverId(null);
    reorderMutation.mutate(nextIds);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    if (!form.title.trim() || form.title.trim().length < 2) {
      return setFormError('Banner Name is required.');
    }
    if (!form.heading.trim() || form.heading.trim().length < 2) {
      return setFormError('Main Heading is required.');
    }
    if (!form.desktopUrl.trim()) {
      return setFormError('Desktop Banner Image is required.');
    }

    saveMutation.mutate({
      id: editingId,
      payload: {
        title: form.title.trim(),
        eyebrow: form.eyebrow.trim(),
        heading: form.heading.trim(),
        highlightedHeading: form.highlightedHeading.trim(),
        subheading: form.subheading.trim(),
        description: form.description.trim(),
        ctaLabel: form.ctaLabel.trim() || 'Explore Collections',
        ctaLink: form.ctaLink.trim() || '/collections/all',
        secondaryCtaLabel: form.secondaryCtaLabel.trim(),
        secondaryCtaLink: form.secondaryCtaLink.trim(),
        desktopImage: {
          url: form.desktopUrl.trim(),
          publicId: form.desktopPublicId || '',
        },
        mobileImage: form.mobileUrl.trim()
          ? { url: form.mobileUrl.trim(), publicId: form.mobilePublicId || '' }
          : null,
        overlayOpacity: Number(form.overlayOpacity),
        contentAlignment: form.contentAlignment,
        isActive: Boolean(form.isActive),
      },
    });
  };

  const activePreviewImage =
    previewMode === 'mobile'
      ? form.mobileUrl || form.desktopUrl || '/images/hero-silk.jpg'
      : form.desktopUrl || '/images/hero-silk.jpg';

  const overlayAlpha = Math.max(0, Math.min(1, (Number(form.overlayOpacity) || 0) / 100));

  const alignmentClasses =
    form.contentAlignment === 'center'
      ? 'items-center text-center mx-auto'
      : form.contentAlignment === 'right'
        ? 'items-end text-right ml-auto'
        : 'items-start text-left mr-auto';

  return (
    <div className="space-y-5">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Editorial</p>
          <h1 className="font-serif text-3xl text-[#282521]">Hero Banners</h1>
          <p className="text-xs text-[#282521]/65 mt-0.5">
            Manage homepage banners, content alignment, and display order.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#651728] text-[#FCFAF7] text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#48101D] transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Banner</span>
        </button>
      </div>

      {/* Compact Banner Management Table */}
      <div className="bg-[#FFFFFF] border border-[#282521]/12 overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#282521]/12 bg-[#F8F5EF] text-[10px] uppercase tracking-[0.16em] text-[#282521]/65">
              <th className="py-3 px-3 w-10">Order</th>
              <th className="py-3 px-3 w-28">Preview</th>
              <th className="py-3 px-3">Banner Title</th>
              <th className="py-3 px-3 hidden md:table-cell">Subtitle / Description</th>
              <th className="py-3 px-3 w-28">Status</th>
              <th className="py-3 px-3 w-24 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#282521]/10">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#282521]/60">
                  Loading hero banners...
                </td>
              </tr>
            ) : isError ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-red-700">
                  Failed to load banners. Please refresh.
                </td>
              </tr>
            ) : banners.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[#282521]/60">
                  No hero banners configured yet. Click <strong>+ Add Banner</strong> to create one.
                </td>
              </tr>
            ) : (
              banners.map((b, idx) => (
                <tr
                  key={b._id}
                  draggable
                  onDragStart={() => setDraggedId(b._id)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverId !== b._id) setDragOverId(b._id);
                  }}
                  onDragLeave={() => setDragOverId(null)}
                  onDrop={() => handleDropReorder(b._id)}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                  className={`transition-colors ${
                    dragOverId === b._id
                      ? 'bg-[#F5EFE6]'
                      : draggedId === b._id
                        ? 'opacity-50 bg-[#FCFAF7]'
                        : 'hover:bg-[#FCFAF7]'
                  }`}
                >
                  <td className="py-3 px-3 align-middle">
                    <div
                      className="flex items-center gap-1.5 text-[#282521]/45 cursor-grab active:cursor-grabbing"
                      title="Drag to reorder"
                    >
                      <GripVertical className="w-4 h-4 shrink-0" />
                      <span className="text-[11px] font-mono text-[#282521]/55">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-3 align-middle">
                    <div className="w-24 h-14 rounded-sm overflow-hidden bg-[#E4D7C5]/40 border border-[#282521]/10 shrink-0">
                      <img
                        src={b.desktopImage?.url || '/images/hero-silk.jpg'}
                        alt={b.heading || b.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </td>

                  <td className="py-3 px-3 align-middle">
                    <p className="font-serif text-base text-[#282521] leading-snug">
                      {b.heading}{' '}
                      {b.highlightedHeading && (
                        <span className="italic text-[#651728]">{b.highlightedHeading}</span>
                      )}
                    </p>
                    <p className="text-[11px] text-[#282521]/55 mt-0.5">{b.title}</p>
                  </td>

                  <td className="py-3 px-3 align-middle hidden md:table-cell max-w-xs">
                    <p className="text-[#282521]/80 truncate">{b.subheading || '—'}</p>
                    {b.description && (
                      <p className="text-[11px] text-[#282521]/55 truncate mt-0.5">
                        {b.description}
                      </p>
                    )}
                  </td>

                  <td className="py-3 px-3 align-middle">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={b.isActive !== false}
                      onClick={() =>
                        toggleMutation.mutate({
                          id: b._id,
                          isActive: b.isActive === false,
                        })
                      }
                      className="inline-flex items-center gap-2 cursor-pointer"
                      title={b.isActive !== false ? 'Active (click to disable)' : 'Inactive (click to enable)'}
                    >
                      <span
                        className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                          b.isActive !== false ? 'bg-emerald-700' : 'bg-[#282521]/25'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                            b.isActive !== false ? 'translate-x-[18px]' : 'translate-x-[3px]'
                          }`}
                        />
                      </span>
                      <span className="text-[10px] uppercase tracking-[0.12em] font-medium text-[#282521]/75">
                        {b.isActive !== false ? 'Active' : 'Inactive'}
                      </span>
                    </button>
                  </td>

                  <td className="py-3 px-3 align-middle text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(b)}
                        aria-label={`Edit ${b.title}`}
                        className="p-1.5 border border-[#282521]/18 text-[#282521] hover:bg-[#282521] hover:text-white transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(b)}
                        aria-label={`Delete ${b.title}`}
                        className="p-1.5 border border-red-200 text-red-700 hover:bg-red-700 hover:text-white transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Banner Modal with Live Preview */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#111111]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
          <div className="bg-[#FCFAF7] border border-[#282521]/15 w-full max-w-6xl max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-[#FCFAF7] border-b border-[#282521]/12 px-5 py-4 flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-[#AD9065]">
                  {editingId ? 'Edit Banner' : 'New Banner'}
                </p>
                <h2 className="font-serif text-2xl text-[#282521]">
                  {editingId ? 'Update Hero Banner' : 'Add Hero Banner'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="p-2 text-[#282521]/70 hover:text-[#111111] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5">
              {/* Form Column */}
              <form onSubmit={handleSubmit} className="lg:col-span-6 space-y-4 text-xs">
                {formError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-800">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block uppercase tracking-[0.14em] text-[#282521]/75 mb-1">
                      Banner Name (Internal) *
                    </label>
                    <input
                      required
                      placeholder="e.g. Banner 01 — Silk Edit"
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#282521]/20 focus:outline-none focus:border-[#651728]"
                    />
                  </div>
                  <div>
                    <label className="block uppercase tracking-[0.14em] text-[#282521]/75 mb-1">
                      Eyebrow Tag
                    </label>
                    <input
                      placeholder="e.g. NEW COLLECTION"
                      value={form.eyebrow}
                      onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#282521]/20 focus:outline-none focus:border-[#651728]"
                    />
                  </div>
                </div>

                {/* Desktop & Mobile Banner Images */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3 bg-white border border-[#282521]/12 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="uppercase tracking-[0.14em] font-medium text-[#282521]">
                        Desktop Image *
                      </span>
                      {form.desktopUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({ ...prev, desktopUrl: '', desktopPublicId: '' }))
                          }
                          className="text-[10px] text-red-700 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    {form.desktopUrl && (
                      <img
                        src={form.desktopUrl}
                        alt="Desktop preview"
                        className="w-full h-24 object-cover border border-[#282521]/10"
                      />
                    )}
                    <input
                      placeholder="Paste image URL or upload..."
                      value={form.desktopUrl}
                      onChange={(e) => setForm({ ...form, desktopUrl: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-[#282521]/20 text-[11px]"
                    />
                    <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#282521]/25 bg-[#F8F5EF] hover:bg-[#282521] hover:text-white transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingField === 'desktop'
                          ? 'Uploading...'
                          : form.desktopUrl
                            ? 'Replace Desktop Image'
                            : 'Upload Desktop Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleImageUpload('desktop', e)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="p-3 bg-white border border-[#282521]/12 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="uppercase tracking-[0.14em] font-medium text-[#282521]">
                        Mobile Image (Optional)
                      </span>
                      {form.mobileUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({ ...prev, mobileUrl: '', mobilePublicId: '' }))
                          }
                          className="text-[10px] text-red-700 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    {form.mobileUrl && (
                      <img
                        src={form.mobileUrl}
                        alt="Mobile preview"
                        className="w-full h-24 object-cover border border-[#282521]/10"
                      />
                    )}
                    <input
                      placeholder="Optional mobile image URL..."
                      value={form.mobileUrl}
                      onChange={(e) => setForm({ ...form, mobileUrl: e.target.value })}
                      className="w-full px-2.5 py-1.5 border border-[#282521]/20 text-[11px]"
                    />
                    <label className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 border border-[#282521]/25 bg-[#F8F5EF] hover:bg-[#282521] hover:text-white transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>
                        {uploadingField === 'mobile'
                          ? 'Uploading...'
                          : form.mobileUrl
                            ? 'Replace Mobile Image'
                            : 'Upload Mobile Image'}
                      </span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => handleImageUpload('mobile', e)}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block uppercase tracking-[0.14em] text-[#282521]/75 mb-1">
                      Main Heading *
                    </label>
                    <input
                      required
                      placeholder="e.g. THE ART OF"
                      value={form.heading}
                      onChange={(e) => setForm({ ...form, heading: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#282521]/20 focus:outline-none focus:border-[#651728]"
                    />
                  </div>
                  <div>
                    <label className="block uppercase tracking-[0.14em] text-[#282521]/75 mb-1">
                      Highlighted Heading Text
                    </label>
                    <input
                      placeholder="e.g. BEAUTIFUL MATERIALS"
                      value={form.highlightedHeading}
                      onChange={(e) => setForm({ ...form, highlightedHeading: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#282521]/20 focus:outline-none focus:border-[#651728]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block uppercase tracking-[0.14em] text-[#282521]/75 mb-1">
                    Subheading
                  </label>
                  <input
                    placeholder="e.g. Every Detail. Every Creation."
                    value={form.subheading}
                    onChange={(e) => setForm({ ...form, subheading: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#282521]/20 focus:outline-none focus:border-[#651728]"
                  />
                </div>

                <div>
                  <label className="block uppercase tracking-[0.14em] text-[#282521]/75 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Short editorial description..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-[#282521]/20 focus:outline-none focus:border-[#651728]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block uppercase tracking-[0.14em] text-[#282521]/75 mb-1">
                      Primary Button Text
                    </label>
                    <input
                      placeholder="Explore Collections"
                      value={form.ctaLabel}
                      onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#282521]/20"
                    />
                  </div>
                  <div>
                    <label className="block uppercase tracking-[0.14em] text-[#282521]/75 mb-1">
                      Primary Button Link
                    </label>
                    <input
                      placeholder="/collections/fabrics"
                      value={form.ctaLink}
                      onChange={(e) => setForm({ ...form, ctaLink: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#282521]/20"
                    />
                  </div>
                  <div>
                    <label className="block uppercase tracking-[0.14em] text-[#282521]/75 mb-1">
                      Secondary Button Text
                    </label>
                    <input
                      placeholder="Optional"
                      value={form.secondaryCtaLabel}
                      onChange={(e) => setForm({ ...form, secondaryCtaLabel: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#282521]/20"
                    />
                  </div>
                  <div>
                    <label className="block uppercase tracking-[0.14em] text-[#282521]/75 mb-1">
                      Secondary Button Link
                    </label>
                    <input
                      placeholder="/collections/lace"
                      value={form.secondaryCtaLink}
                      onChange={(e) => setForm({ ...form, secondaryCtaLink: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#282521]/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 items-center">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="uppercase tracking-[0.14em] text-[#282521]/75">
                        Overlay Opacity
                      </label>
                      <span className="font-mono text-[#651728] font-semibold">
                        {form.overlayOpacity}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={form.overlayOpacity}
                      onChange={(e) => setForm({ ...form, overlayOpacity: Number(e.target.value) })}
                      className="w-full accent-[#651728]"
                    />
                  </div>

                  <div>
                    <label className="block uppercase tracking-[0.14em] text-[#282521]/75 mb-1">
                      Content Alignment
                    </label>
                    <div className="grid grid-cols-3 border border-[#282521]/20 bg-white">
                      {[
                        { id: 'left', icon: AlignLeft, label: 'Left' },
                        { id: 'center', icon: AlignCenter, label: 'Center' },
                        { id: 'right', icon: AlignRight, label: 'Right' },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = form.contentAlignment === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setForm({ ...form, contentAlignment: opt.id })}
                            className={`py-2 flex items-center justify-center gap-1 text-[11px] uppercase tracking-[0.1em] cursor-pointer transition-colors ${
                              active
                                ? 'bg-[#282521] text-[#FCFAF7]'
                                : 'text-[#282521]/75 hover:bg-[#F8F5EF]'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#282521]/10">
                  <label className="inline-flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="accent-[#651728] w-4 h-4"
                    />
                    <span className="uppercase tracking-[0.14em] font-medium text-[#282521]">
                      Banner Active on Homepage
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={saveMutation.isPending || Boolean(uploadingField)}
                    className="px-6 py-2.5 bg-[#651728] text-[#FCFAF7] uppercase tracking-[0.16em] font-medium hover:bg-[#48101D] disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    {saveMutation.isPending
                      ? 'Saving...'
                      : editingId
                        ? 'Update Banner'
                        : 'Save Banner'}
                  </button>
                </div>
              </form>

              {/* Live Banner Preview Column */}
              <div className="lg:col-span-6 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] uppercase tracking-[0.18em] text-[#282521]/70 font-semibold">
                    Live Banner Preview
                  </p>
                  <div className="inline-flex border border-[#282521]/20 bg-white text-[10px] uppercase tracking-[0.14em]">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('desktop')}
                      className={`px-3 py-1.5 inline-flex items-center gap-1.5 cursor-pointer ${
                        previewMode === 'desktop'
                          ? 'bg-[#282521] text-[#FCFAF7]'
                          : 'text-[#282521]/70'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" /> Desktop
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('mobile')}
                      className={`px-3 py-1.5 inline-flex items-center gap-1.5 cursor-pointer ${
                        previewMode === 'mobile'
                          ? 'bg-[#282521] text-[#FCFAF7]'
                          : 'text-[#282521]/70'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" /> Mobile
                    </button>
                  </div>
                </div>

                <div className="bg-[#EFE9DF] p-3 border border-[#282521]/12 flex items-center justify-center">
                  <div
                    className={`relative overflow-hidden bg-[#E4D7C5] border border-[#282521]/10 transition-all ${
                      previewMode === 'mobile'
                        ? 'w-[280px] h-[440px]'
                        : 'w-full aspect-[16/9] min-h-[300px]'
                    }`}
                  >
                    <img
                      src={activePreviewImage}
                      alt="Live hero preview"
                      className="w-full h-full object-cover object-center"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          previewMode === 'mobile'
                            ? `linear-gradient(to top, rgba(252,250,247,${overlayAlpha}), rgba(252,250,247,${(
                                overlayAlpha * 0.65
                              ).toFixed(2)}), rgba(252,250,247,0.1))`
                            : form.contentAlignment === 'right'
                              ? `linear-gradient(to left, rgba(252,250,247,${overlayAlpha}), rgba(252,250,247,${(
                                  overlayAlpha * 0.6
                                ).toFixed(2)}), transparent)`
                              : form.contentAlignment === 'center'
                                ? `rgba(252,250,247,${(overlayAlpha * 0.65).toFixed(2)})`
                                : `linear-gradient(to right, rgba(252,250,247,${overlayAlpha}), rgba(252,250,247,${(
                                    overlayAlpha * 0.6
                                  ).toFixed(2)}), transparent)`,
                      }}
                    />

                    <div
                      className={`relative z-10 h-full p-5 sm:p-7 flex flex-col ${
                        previewMode === 'mobile' ? 'justify-end pb-8' : 'justify-center'
                      }`}
                    >
                      <div className={`max-w-sm flex flex-col ${alignmentClasses}`}>
                        {form.eyebrow && (
                          <p className="text-[9px] uppercase tracking-[0.24em] text-[#111111]/75 font-semibold mb-1.5">
                            {form.eyebrow}
                          </p>
                        )}
                        <h3 className="font-serif text-xl sm:text-3xl leading-[1.12] text-[#111111] mb-1.5">
                          {form.heading || 'Main Heading Preview'}{' '}
                          {form.highlightedHeading && (
                            <span className="italic text-[#651728]">{form.highlightedHeading}</span>
                          )}
                        </h3>
                        {form.subheading && (
                          <p className="font-serif italic text-sm sm:text-base text-[#111111]/85 mb-1.5">
                            {form.subheading}
                          </p>
                        )}
                        {form.description && (
                          <p className="text-[11px] leading-relaxed text-[#111111]/80 mb-3 line-clamp-3">
                            {form.description}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-2 px-4 py-2 bg-[#111111] text-[#FCFAF7] text-[10px] uppercase tracking-[0.18em] font-semibold">
                            {form.ctaLabel || 'Explore Collections'}
                            <ArrowRight className="w-3 h-3" />
                          </span>
                          {form.secondaryCtaLabel && (
                            <span className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#111111]/40 text-[#111111] text-[10px] uppercase tracking-[0.18em] font-semibold">
                              {form.secondaryCtaLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-[#111111]/55 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-[#FCFAF7] border border-[#282521]/15 max-w-sm w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-serif text-2xl text-[#282521]">Delete Hero Banner?</h3>
            <p className="text-xs text-[#282521]/75 leading-relaxed">
              Are you sure you want to delete <strong>{deleteTarget.title}</strong>? This will
              immediately remove it from the homepage hero carousel.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 border border-[#282521]/20 text-xs uppercase tracking-[0.14em] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate(deleteTarget._id)}
                className="px-4 py-2 bg-red-700 text-white text-xs uppercase tracking-[0.14em] hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
