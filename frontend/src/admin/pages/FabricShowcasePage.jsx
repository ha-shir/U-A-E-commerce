import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function FabricShowcasePage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const [form, setForm] = useState(null);
  const [newVariant, setNewVariant] = useState({
    name: '',
    fabricType: 'silk',
    description: '',
    modelUrl: '',
    textureUrl: '',
    previewImage: '',
    linkedProductId: '',
    colorName: 'Warm Ivory',
    colorHex: '#F4EFE6',
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-fabric-showcase'],
    queryFn: async () => (await api.get('/fabric-showcase')).data.data.showcase,
  });

  const { data: prodData } = useQuery({
    queryKey: ['admin-products-list'],
    queryFn: async () => (await api.get('/products', { params: { limit: 100 } })).data.data.products,
  });

  useEffect(() => {
    if (data && !form) setForm(data);
  }, [data, form]);

  const saveMutation = useMutation({
    mutationFn: (payload) => api.put('/fabric-showcase', payload),
    onSuccess: (res) => {
      setForm(res.data.data.showcase);
      qc.invalidateQueries({ queryKey: ['admin-fabric-showcase'] });
      addToast('Fabric Showcase settings saved');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Save failed', 'error'),
  });

  const addVariantMutation = useMutation({
    mutationFn: (payload) => api.post('/fabric-showcase/variants', payload),
    onSuccess: (res) => {
      setForm(res.data.data.showcase);
      setNewVariant({
        name: '',
        fabricType: 'silk',
        description: '',
        modelUrl: '',
        textureUrl: '',
        previewImage: '',
        linkedProductId: '',
        colorName: 'Warm Ivory',
        colorHex: '#F4EFE6',
      });
      addToast('Fabric variant added');
    },
  });

  const toggleVariantMutation = useMutation({
    mutationFn: ({ id, isActive }) =>
      api.patch(`/fabric-showcase/variants/${id}`, { isActive }),
    onSuccess: (res) => {
      setForm(res.data.data.showcase);
      addToast('Variant status updated');
    },
  });

  const deleteVariantMutation = useMutation({
    mutationFn: (id) => api.delete(`/fabric-showcase/variants/${id}`),
    onSuccess: (res) => {
      setForm(res.data.data.showcase);
      addToast('Variant deleted');
    },
  });

  if (isLoading || !form) {
    return <p className="text-xs text-[#282521]/60">Loading Fabric Showcase configuration...</p>;
  }

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">3D Showroom</p>
        <h1 className="font-serif text-3xl text-[#282521]">Interactive Fabric Showcase</h1>
      </div>

      {/* Main Showcase Config */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate(form);
        }}
        className="bg-[#FFFFFF] border border-[#282521]/10 p-6 space-y-5 text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#282521]/10 pb-4">
          <h2 className="font-serif text-xl text-[#282521]">Section Configuration</h2>
          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
              />
              Section Visible
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={form.autoRotate}
                onChange={(e) => setForm({ ...form, autoRotate: e.target.checked })}
              />
              Auto-Rotate 3D Mannequin
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Eyebrow Heading</label>
            <input
              value={form.eyebrow}
              onChange={(e) => setForm({ ...form, eyebrow: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Main Heading</label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block uppercase tracking-[0.14em] mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">CTA Label</label>
            <input
              value={form.ctaLabel}
              onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">CTA Destination URL</label>
            <input
              value={form.ctaUrl}
              onChange={(e) => setForm({ ...form, ctaUrl: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Default GLB/GLTF Model URL</label>
            <input
              value={form.modelUrl}
              onChange={(e) => setForm({ ...form, modelUrl: e.target.value })}
              placeholder="Optional .glb URL (uses procedural 3D mannequin if empty)"
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Static Fallback Image URL</label>
            <input
              value={form.fallbackImage}
              onChange={(e) => setForm({ ...form, fallbackImage: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">
              Rotation Speed ({form.rotationSpeed})
            </label>
            <input
              type="range"
              min="0.1"
              max="2.0"
              step="0.05"
              value={form.rotationSpeed}
              onChange={(e) => setForm({ ...form, rotationSpeed: Number(e.target.value) })}
              className="w-full accent-[#AD9065]"
            />
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Default Variant Slug</label>
            <select
              value={form.defaultVariant}
              onChange={(e) => setForm({ ...form, defaultVariant: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20 bg-white"
            >
              {(form.variants || []).map((v) => (
                <option key={v._id || v.slug} value={v.slug}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={saveMutation.isPending}
          className="px-6 py-3 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.18em] hover:bg-[#AD9065]"
        >
          {saveMutation.isPending ? 'Saving...' : 'Save Showcase Settings'}
        </button>
      </form>

      {/* Add Variant */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          addVariantMutation.mutate({
            name: newVariant.name,
            fabricType: newVariant.fabricType,
            description: newVariant.description,
            modelUrl: newVariant.modelUrl,
            textureUrl: newVariant.textureUrl,
            previewImage: newVariant.previewImage,
            linkedProductId: newVariant.linkedProductId || null,
            colors: [{ name: newVariant.colorName, hex: newVariant.colorHex }],
          });
        }}
        className="bg-[#FFFFFF] border border-[#282521]/10 p-6 space-y-4 text-xs"
      >
        <h2 className="font-serif text-xl text-[#282521]">Add Fabric Variant</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input
            required
            placeholder="Variant Name (e.g. Chanderi Silk)"
            value={newVariant.name}
            onChange={(e) => setNewVariant({ ...newVariant, name: e.target.value })}
            className="px-3 py-2 border border-[#282521]/20"
          />
          <select
            value={newVariant.fabricType}
            onChange={(e) => setNewVariant({ ...newVariant, fabricType: e.target.value })}
            className="px-3 py-2 border border-[#282521]/20 bg-white"
          >
            <option value="silk">Silk</option>
            <option value="organza">Organza</option>
            <option value="cotton">Cotton</option>
            <option value="georgette">Georgette</option>
            <option value="embroidered">Embroidered Fabric</option>
            <option value="designer">Designer Fabric</option>
          </select>
          <select
            value={newVariant.linkedProductId}
            onChange={(e) => setNewVariant({ ...newVariant, linkedProductId: e.target.value })}
            className="px-3 py-2 border border-[#282521]/20 bg-white"
          >
            <option value="">Link Product (Optional)</option>
            {(prodData || []).map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
          <input
            placeholder="Description"
            value={newVariant.description}
            onChange={(e) => setNewVariant({ ...newVariant, description: e.target.value })}
            className="px-3 py-2 border border-[#282521]/20 sm:col-span-2"
          />
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={newVariant.colorHex}
              onChange={(e) => setNewVariant({ ...newVariant, colorHex: e.target.value })}
              className="w-10 h-9 border border-[#282521]/20"
            />
            <input
              placeholder="Color Name"
              value={newVariant.colorName}
              onChange={(e) => setNewVariant({ ...newVariant, colorName: e.target.value })}
              className="flex-1 px-3 py-2 border border-[#282521]/20"
            />
          </div>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em] hover:bg-[#AD9065]"
        >
          <Plus className="w-4 h-4" /> Add Variant
        </button>
      </form>

      {/* Variants Table */}
      <div className="bg-[#FFFFFF] border border-[#282521]/10 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#282521]/10 text-[10px] uppercase tracking-[0.16em] text-[#282521]/60">
              <th className="py-3 px-4">Variant</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Colors</th>
              <th className="py-3 px-4">Active</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#282521]/8">
            {(form.variants || []).map((v) => (
              <tr key={v._id}>
                <td className="py-3 px-4 font-medium">{v.name}</td>
                <td className="py-3 px-4 uppercase text-[10px]">{v.fabricType}</td>
                <td className="py-3 px-4">
                  <div className="flex gap-1.5">
                    {(v.colors || []).map((c, idx) => (
                      <span
                        key={idx}
                        title={c.name}
                        className="w-4 h-4 rounded-full border border-[#282521]/25"
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </td>
                <td className="py-3 px-4">
                  <input
                    type="checkbox"
                    checked={v.isActive}
                    onChange={(e) =>
                      toggleVariantMutation.mutate({ id: v._id, isActive: e.target.checked })
                    }
                  />
                </td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => deleteVariantMutation.mutate(v._id)}
                    className="p-1.5 text-[#282521]/60 hover:text-red-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
