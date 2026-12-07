import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2, Upload, Star } from 'lucide-react';
import { api } from '../services/api';
import { invalidateApiCache } from '../../services/api';
import { useToast } from '../context/ToastContext';

export function BannersPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    eyebrow: 'NEW COLLECTION',
    heading: '',
    subheading: '',
    description: '',
    ctaLabel: 'Explore Collections',
    ctaLink: '/collections/all',
    desktopUrl: '/images/hero-silk.jpg',
    displayOrder: 1,
  });

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('images', file);
      const res = await api.post('/products/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const url = res.data?.data?.images?.[0]?.url;
      if (url) {
        setForm((prev) => ({ ...prev, desktopUrl: url }));
        addToast('Hero image uploaded');
      }
    } catch {
      addToast('Image upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const { data } = useQuery({
    queryKey: ['admin-banners'],
    queryFn: async () => (await api.get('/banners')).data.data,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/banners', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-banners'] });
      addToast('Hero banner created');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/banners/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-banners'] }),
  });

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Editorial</p>
        <h1 className="font-serif text-3xl text-[#282521]">Hero Banners</h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate({
            title: form.title,
            eyebrow: form.eyebrow,
            heading: form.heading,
            subheading: form.subheading,
            description: form.description,
            ctaLabel: form.ctaLabel,
            ctaLink: form.ctaLink,
            desktopImage: { url: form.desktopUrl },
            mobileImage: { url: form.desktopUrl },
            displayOrder: Number(form.displayOrder),
          });
        }}
        className="bg-[#FFFFFF] border border-[#282521]/10 p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs"
      >
        <input
          required
          placeholder="Internal Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="px-3 py-2 border border-[#282521]/20"
        />
        <input
          required
          placeholder="Heading"
          value={form.heading}
          onChange={(e) => setForm({ ...form, heading: e.target.value })}
          className="px-3 py-2 border border-[#282521]/20"
        />
        <input
          placeholder="Eyebrow (e.g. NEW ARRIVALS)"
          value={form.eyebrow}
          onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
          className="px-3 py-2 border border-[#282521]/20"
        />
        <input
          placeholder="Subheading"
          value={form.subheading}
          onChange={(e) => setForm({ ...form, subheading: e.target.value })}
          className="px-3 py-2 border border-[#282521]/20"
        />
        <input
          placeholder="CTA Link (e.g. /collections/all)"
          value={form.ctaLink}
          onChange={(e) => setForm({ ...form, ctaLink: e.target.value })}
          className="px-3 py-2 border border-[#282521]/20"
        />
        <div className="sm:col-span-2 flex items-center gap-2">
          <input
            placeholder="Hero Image URL"
            value={form.desktopUrl}
            onChange={(e) => setForm({ ...form, desktopUrl: e.target.value })}
            className="flex-1 px-3 py-2 border border-[#282521]/20"
          />
          <label className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#282521]/25 bg-[#F8F5EF] cursor-pointer hover:bg-[#282521] hover:text-white transition-colors shrink-0">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
            <input type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
          </label>
        </div>
        <button
          type="submit"
          className="sm:col-span-3 justify-self-start px-6 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em] hover:bg-[#AD9065]"
        >
          Add Banner
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {(data?.banners || []).map((b) => (
          <div key={b._id} className="bg-[#FFFFFF] border border-[#282521]/10 p-4 flex gap-4">
            <img src={b.desktopImage?.url} alt="" className="w-28 h-20 object-cover bg-[#E4D7C5]" />
            <div className="flex-1 text-xs">
              <p className="font-serif text-lg">{b.heading}</p>
              <p className="text-[#282521]/60">{b.title}</p>
            </div>
            <button
              type="button"
              onClick={() => deleteMutation.mutate(b._id)}
              className="text-[#282521]/50 hover:text-red-700 self-start"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HomepageCmsPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const { data } = useQuery({
    queryKey: ['admin-homepage'],
    queryFn: async () => (await api.get('/homepage')).data.data,
  });

  const saveMutation = useMutation({
    mutationFn: ({ key, payload }) => api.put(`/homepage/${key}`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-homepage'] });
      addToast('Homepage section updated');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Content Management</p>
        <h1 className="font-serif text-3xl text-[#282521]">Homepage CMS</h1>
      </div>

      <div className="space-y-4">
        {(data?.sections || []).map((sec) => (
          <SectionEditor key={sec.key} section={sec} onSave={(payload) => saveMutation.mutate({ key: sec.key, payload })} />
        ))}
      </div>
    </div>
  );
}

function SectionEditor({ section, onSave }) {
  const [title, setTitle] = useState(section.title || '');
  const [body, setBody] = useState(section.body || '');
  const [isVisible, setIsVisible] = useState(section.isVisible);

  return (
    <div className="bg-[#FFFFFF] border border-[#282521]/10 p-6 space-y-4 text-xs">
      <div className="flex items-center justify-between">
        <h3 className="font-serif text-xl uppercase tracking-[0.06em]">{section.key.replace('_', ' ')}</h3>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={isVisible}
            onChange={(e) => setIsVisible(e.target.checked)}
          />
          Visible on Storefront
        </label>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Section Heading"
          className="px-3 py-2 border border-[#282521]/20"
        />
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Description / Body"
          className="px-3 py-2 border border-[#282521]/20"
        />
      </div>
      <button
        type="button"
        onClick={() => onSave({ title, body, isVisible })}
        className="px-5 py-2 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.14em] hover:bg-[#AD9065]"
      >
        Save Section
      </button>
    </div>
  );
}

export function CollectionsPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-collections'],
    queryFn: async () => (await api.get('/collections')).data.data,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/collections', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-collections'] });
      setTitle('');
      setSubtitle('');
      addToast('Collection saved');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Curation</p>
        <h1 className="font-serif text-3xl text-[#282521]">Editorial Collections</h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate({
            title,
            subtitle,
            slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
            isFeatured: true,
          });
        }}
        className="bg-[#FFFFFF] border border-[#282521]/10 p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs"
      >
        <input
          required
          placeholder="Collection Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="px-3 py-2 border border-[#282521]/20"
        />
        <input
          placeholder="Subtitle"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          className="px-3 py-2 border border-[#282521]/20"
        />
        <button
          type="submit"
          className="px-5 py-2 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em]"
        >
          Add Collection
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {(data?.collections || []).map((col) => (
          <div key={col._id} className="bg-[#FFFFFF] border border-[#282521]/10 p-5">
            <h3 className="font-serif text-xl">{col.title}</h3>
            <p className="text-xs text-[#282521]/65 mt-1">{col.subtitle}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ReviewsPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const { data } = useQuery({
    queryKey: ['admin-reviews'],
    queryFn: async () => (await api.get('/admin/reviews')).data.data,
  });

  const modMutation = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/admin/reviews/${id}`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-reviews'] });
      addToast('Review updated');
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Moderation</p>
        <h1 className="font-serif text-3xl text-[#282521]">Product Reviews</h1>
      </div>

      <div className="bg-[#FFFFFF] border border-[#282521]/10 divide-y divide-[#282521]/8">
        {(data?.reviews || []).length === 0 ? (
          <p className="p-8 text-center text-xs text-[#282521]/60">No reviews submitted yet.</p>
        ) : (
          (data?.reviews || []).map((r) => (
            <div key={r._id} className="p-5 flex items-center justify-between gap-4 text-xs">
              <div>
                <p className="font-medium">
                  {r.authorName} · {r.rating}/5 — {r.product?.name}
                </p>
                <p className="text-[#282521]/75 mt-1">{r.comment}</p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => modMutation.mutate({ id: r._id, status: 'approved' })}
                  className="px-3 py-1.5 border border-[#282521]/20 hover:bg-[#282521] hover:text-white"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => modMutation.mutate({ id: r._id, status: 'rejected' })}
                  className="px-3 py-1.5 border border-red-200 text-red-700"
                >
                  Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { addToast } = useToast();
  const [form, setForm] = useState(null);
  const [qrUploading, setQrUploading] = useState(false);

  const handleQrUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQrUploading(true);
    try {
      const fd = new FormData();
      fd.append('images', file);
      const res = await api.post('/products/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploaded = res.data?.data?.images?.[0];
      if (uploaded?.url) {
        setForm((prev) => ({
          ...prev,
          upiQrImage: { url: uploaded.url, publicId: uploaded.publicId || '' },
        }));
        addToast('Payment QR scanner uploaded');
      }
    } catch {
      addToast('QR upload failed', 'error');
    } finally {
      setQrUploading(false);
    }
  };

  const { data } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () => (await api.get('/settings')).data.data.settings,
  });

  useEffect(() => {
    if (data && !form) setForm(data);
  }, [data, form]);

  const saveMutation = useMutation({
    mutationFn: (payload) => api.put('/settings', payload),
    onSuccess: () => {
      invalidateApiCache('/settings');
      addToast('Website settings saved');
    },
    onError: () => addToast('Failed to save settings', 'error'),
  });

  if (!form) return <p className="text-xs text-[#282521]/60">Loading settings...</p>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Configuration</p>
        <h1 className="font-serif text-3xl text-[#282521]">Website Settings</h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate(form);
        }}
        className="bg-[#FFFFFF] border border-[#282521]/10 p-6 space-y-5 text-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Brand Name</label>
            <input
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">WhatsApp Number</label>
            <input
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Contact Email</label>
            <input
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Address</label>
            <input
              value={form.address || ''}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
        </div>

        {/* Dynamic Shipping Charge Settings */}
        <div className="pt-4 border-t border-[#282521]/10 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="uppercase tracking-[0.14em] font-semibold text-[#282521]">
                Shipping Charges
              </p>
              <p className="text-[11px] text-[#282521]/60 mt-0.5">
                Enable or disable shipping charges and configure dynamic rates for checkout.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={form.shippingEnabled !== false}
                onChange={(e) => setForm({ ...form, shippingEnabled: e.target.checked })}
                className="accent-[#651728] w-4 h-4"
              />
              <span>Enable Shipping Charge</span>
            </label>
          </div>

          {form.shippingEnabled !== false && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block uppercase tracking-[0.14em] mb-1">
                  Shipping Charge (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.flatShipping ?? 150}
                  onChange={(e) => setForm({ ...form, flatShipping: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-[#282521]/20"
                />
              </div>
              <div>
                <label className="block uppercase tracking-[0.14em] mb-1">
                  Free Shipping Above (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.freeShippingAbove ?? 2500}
                  onChange={(e) =>
                    setForm({ ...form, freeShippingAbove: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-[#282521]/20"
                />
              </div>
            </div>
          )}
        </div>

        {/* Payment Scanner (UPI QR) */}
        <div className="pt-4 border-t border-[#282521]/10 space-y-4">
          <div>
            <p className="uppercase tracking-[0.14em] font-semibold text-[#282521]">
              Payment Scanner (UPI QR)
            </p>
            <p className="text-[11px] text-[#282521]/60 mt-0.5">
              Upload your UPI QR scanner image and UPI ID to show on Checkout and include in WhatsApp bookings.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div>
              <label className="block uppercase tracking-[0.14em] mb-1">UPI ID</label>
              <input
                placeholder="e.g. uacreations@okaxis"
                value={form.upiId || ''}
                onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                className="w-full px-3 py-2 border border-[#282521]/20"
              />
            </div>
            <div>
              <label className="block uppercase tracking-[0.14em] mb-1">QR Scanner Image</label>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#282521]/25 bg-[#F8F5EF] cursor-pointer hover:bg-[#282521] hover:text-white transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{qrUploading ? 'Uploading...' : 'Upload QR'}</span>
                  <input type="file" accept="image/*" onChange={handleQrUpload} className="hidden" />
                </label>
                {form.upiQrImage?.url && (
                  <img
                    src={form.upiQrImage.url}
                    alt="UPI Payment QR"
                    className="w-12 h-12 object-contain border border-[#282521]/15 bg-white"
                  />
                )}
              </div>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="px-7 py-3 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.18em] hover:bg-[#AD9065]"
        >
          Save Settings
        </button>
      </form>
    </div>
  );
}

export function TestimonialsPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const [form, setForm] = useState({
    author: '',
    role: '',
    quote: '',
    rating: 5,
    displayOrder: 0,
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-testimonials'],
    queryFn: async () => (await api.get('/testimonials')).data.data,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/testimonials', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-testimonials'] });
      invalidateApiCache('/homepage');
      invalidateApiCache('/testimonials');
      setForm({ author: '', role: '', quote: '', rating: 5, displayOrder: 0 });
      addToast('Testimonial added');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Failed to add testimonial', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/testimonials/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-testimonials'] });
      invalidateApiCache('/homepage');
      invalidateApiCache('/testimonials');
      addToast('Testimonial removed');
    },
    onError: () => addToast('Failed to remove testimonial', 'error'),
  });

  const testimonials = data?.testimonials || [];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Editorial</p>
        <h1 className="font-serif text-3xl text-[#282521]">Designer &amp; Boutique Testimonials</h1>
        <p className="text-xs text-[#282521]/60 mt-1">
          Add or remove customer and studio testimonials displayed on the storefront homepage.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate({
            author: form.author,
            role: form.role,
            quote: form.quote,
            rating: Number(form.rating) || 5,
            displayOrder: Number(form.displayOrder) || 0,
          });
        }}
        className="bg-[#FFFFFF] border border-[#282521]/10 p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs"
      >
        <div className="sm:col-span-2">
          <label className="block uppercase tracking-[0.14em] mb-1">Author Name *</label>
          <input
            required
            placeholder="e.g. Meera Nair"
            value={form.author}
            onChange={(e) => setForm({ ...form, author: e.target.value })}
            className="w-full px-3 py-2 border border-[#282521]/20"
          />
        </div>
        <div>
          <label className="block uppercase tracking-[0.14em] mb-1">Role / Studio &amp; City</label>
          <input
            placeholder="e.g. Bridal Couturier · Kochi"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="w-full px-3 py-2 border border-[#282521]/20"
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Rating</label>
            <select
              value={form.rating}
              onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
              className="w-full px-3 py-2 border border-[#282521]/20 bg-white"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Stars
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Order</label>
            <input
              type="number"
              value={form.displayOrder}
              onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
        </div>
        <div className="sm:col-span-4">
          <label className="block uppercase tracking-[0.14em] mb-1">Testimonial Quote *</label>
          <textarea
            required
            rows={3}
            placeholder="Enter the client's testimonial quote..."
            value={form.quote}
            onChange={(e) => setForm({ ...form, quote: e.target.value })}
            className="w-full px-3 py-2 border border-[#282521]/20"
          />
        </div>
        <button
          type="submit"
          disabled={createMutation.isPending}
          className="sm:col-span-4 justify-self-start px-6 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em] hover:bg-[#AD9065] disabled:opacity-50"
        >
          {createMutation.isPending ? 'Adding...' : 'Add Testimonial'}
        </button>
      </form>

      <div className="space-y-4">
        {isLoading ? (
          <p className="text-xs text-[#282521]/60">Loading testimonials...</p>
        ) : testimonials.length === 0 ? (
          <div className="bg-[#FFFFFF] border border-[#282521]/10 p-6 text-xs text-[#282521]/65">
            No custom testimonials added yet. The storefront currently shows the default curated testimonials until you add your own above.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {testimonials.map((t) => (
              <div
                key={t._id}
                className="bg-[#FFFFFF] border border-[#282521]/10 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1 text-[#AD9065]">
                      {Array.from({ length: t.rating || 5 }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteMutation.mutate(t._id)}
                      disabled={deleteMutation.isPending}
                      title="Remove testimonial"
                      className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.12em] text-red-700 hover:text-red-900 disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                  <p className="font-serif text-base italic text-[#282521] leading-relaxed">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="pt-3 border-t border-[#282521]/10 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold uppercase tracking-[0.14em] text-[#651728]">
                      {t.author}
                    </p>
                    {t.role && <p className="text-[#282521]/65 mt-0.5">{t.role}</p>}
                  </div>
                  <span className="text-[10px] uppercase tracking-[0.14em] text-[#282521]/45">
                    Order #{t.displayOrder ?? 0}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
