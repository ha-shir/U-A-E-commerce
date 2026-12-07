import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Upload, Pencil, X } from 'lucide-react';
import { api } from '../services/api';
import { invalidateApiCache } from '../../services/api';
import { useToast } from '../context/ToastContext';

const INITIAL_FORM = {
  name: '',
  parentCategory: '',
  description: '',
  displayOrder: 0,
  isActive: true,
  imageUrl: '',
  imagePublicId: '',
};

export default function CategoriesPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();

  // Create form state
  const [form, setForm] = useState(INITIAL_FORM);
  const [uploading, setUploading] = useState(false);

  // Edit modal state
  const [editingCat, setEditingCat] = useState(null);
  const [editForm, setEditForm] = useState(INITIAL_FORM);
  const [editUploading, setEditUploading] = useState(false);

  const { data } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => (await api.get('/categories', { params: { includeInactive: true } })).data.data,
  });

  const uploadCategoryImage = async (file, target) => {
    if (!file) return;
    const setBusy = target === 'edit' ? setEditUploading : setUploading;
    const setTargetForm = target === 'edit' ? setEditForm : setForm;
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('images', file);
      const res = await api.post('/products/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploaded = res.data?.data?.images?.[0];
      if (uploaded?.url) {
        setTargetForm((prev) => ({
          ...prev,
          imageUrl: uploaded.url,
          imagePublicId: uploaded.publicId || '',
        }));
        addToast('Category image uploaded');
      }
    } catch {
      addToast('Image upload failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/categories', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
      invalidateApiCache('/categories');
      setForm(INITIAL_FORM);
      addToast('Category created');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Error creating category', 'error'),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => api.patch(`/categories/${id}`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
      invalidateApiCache('/categories');
      setEditingCat(null);
      addToast('Category updated');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Error updating category', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/categories/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
      invalidateApiCache('/categories');
      addToast('Category deleted');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Cannot delete category', 'error'),
  });

  const categories = data?.categories || [];
  const parentMap = new Map(categories.map((c) => [c._id, c]));

  const openEditModal = (cat) => {
    setEditingCat(cat);
    setEditForm({
      name: cat.name || '',
      parentCategory:
        typeof cat.parentCategory === 'object' && cat.parentCategory !== null
          ? cat.parentCategory._id || ''
          : cat.parentCategory || '',
      description: cat.description || '',
      displayOrder: cat.displayOrder ?? 0,
      isActive: cat.isActive !== false,
      imageUrl: cat.image?.url || '',
      imagePublicId: cat.image?.publicId || '',
    });
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Hierarchy &amp; Homepage</p>
        <h1 className="font-serif text-3xl text-[#282521]">Categories &amp; Shop by Category</h1>
        <p className="text-xs text-[#282521]/60 mt-1">
          Main categories (with Parent set to None) automatically appear in the homepage &ldquo;Shop by Category&rdquo; section.
        </p>
      </div>

      {/* Add New Category Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate({
            name: form.name.trim(),
            parentCategory: form.parentCategory || null,
            description: form.description.trim(),
            displayOrder: Math.round(Number(form.displayOrder) || 0),
            isActive: Boolean(form.isActive),
            image: form.imageUrl
              ? { url: form.imageUrl.trim(), publicId: form.imagePublicId || '' }
              : null,
          });
        }}
        className="bg-[#FFFFFF] border border-[#282521]/10 p-6 space-y-4 text-xs"
      >
        <p className="uppercase tracking-[0.14em] font-semibold text-[#282521]">Add New Category</p>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Category Name *</label>
            <input
              required
              placeholder="e.g. Silk Sarees"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Parent Category</label>
            <select
              value={form.parentCategory}
              onChange={(e) => setForm({ ...form, parentCategory: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20 bg-white"
            >
              <option value="">None (Main Category — Homepage)</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Display Order</label>
            <input
              type="number"
              value={form.displayOrder}
              onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Status</label>
            <select
              value={form.isActive ? 'active' : 'inactive'}
              onChange={(e) => setForm({ ...form, isActive: e.target.value === 'active' })}
              className="w-full px-3 py-2 border border-[#282521]/20 bg-white"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">Description</label>
            <input
              placeholder="Short description for collection page"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-[#282521]/20"
            />
          </div>
          <div>
            <label className="block uppercase tracking-[0.14em] mb-1">
              Category Image (3:4 portrait for Shop by Category)
            </label>
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#282521]/25 bg-[#F8F5EF] cursor-pointer hover:bg-[#282521] hover:text-white transition-colors shrink-0">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => uploadCategoryImage(e.target.files?.[0], 'create')}
                  className="hidden"
                />
              </label>
              <input
                placeholder="Or paste image URL"
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value, imagePublicId: '' })}
                className="flex-1 px-3 py-2 border border-[#282521]/20"
              />
              {form.imageUrl && (
                <img
                  src={form.imageUrl}
                  alt="Category preview"
                  className="w-10 h-12 object-cover border border-[#282521]/15 shrink-0"
                />
              )}
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={createMutation.isPending || uploading}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em] hover:bg-[#AD9065] disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>{createMutation.isPending ? 'Adding...' : 'Add Category'}</span>
        </button>
      </form>

      {/* Categories Table */}
      <div className="bg-[#FFFFFF] border border-[#282521]/10 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#282521]/10 text-[10px] uppercase tracking-[0.16em] text-[#282521]/60">
              <th className="py-3 px-4">Image</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Slug</th>
              <th className="py-3 px-4">Level</th>
              <th className="py-3 px-4">Order</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#282521]/8">
            {categories.map((c) => {
              const parent = c.parentCategory ? parentMap.get(c.parentCategory) : null;
              return (
                <tr key={c._id}>
                  <td className="py-3 px-4">
                    {c.image?.url ? (
                      <img
                        src={c.image.url}
                        alt={c.name}
                        className="w-10 h-12 object-cover bg-[#E9DFD1]/50 border border-[#282521]/10"
                      />
                    ) : (
                      <div className="w-10 h-12 bg-[#E9DFD1]/40 border border-[#282521]/10 flex items-center justify-center text-[9px] text-[#282521]/45">
                        Default
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4 font-medium">{c.name}</td>
                  <td className="py-3 px-4 text-[#282521]/65">{c.slug}</td>
                  <td className="py-3 px-4">
                    {parent ? `Subcategory (${parent.name})` : 'Primary (Homepage)'}
                  </td>
                  <td className="py-3 px-4">{c.displayOrder ?? 0}</td>
                  <td className="py-3 px-4">{c.isActive ? 'Active' : 'Inactive'}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(c)}
                        title="Edit category"
                        className="inline-flex items-center gap-1 px-2.5 py-1 border border-[#282521]/20 text-[11px] uppercase tracking-[0.1em] text-[#282521] hover:border-[#651728] hover:text-[#651728] cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteMutation.mutate(c._id)}
                        title="Delete category"
                        className="p-1.5 text-[#282521]/60 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Edit Category Modal */}
      {editingCat && (
        <div className="fixed inset-0 z-50 bg-[#282521]/50 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] border border-[#282521]/15 w-full max-w-xl p-6 space-y-5 text-xs shadow-xl">
            <div className="flex items-center justify-between border-b border-[#282521]/10 pb-3">
              <div>
                <p className="text-[10px] uppercase tracking-[0.18em] text-[#AD9065]">Edit Category</p>
                <h2 className="font-serif text-2xl text-[#282521]">{editingCat.name}</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingCat(null)}
                aria-label="Close edit modal"
                className="p-1.5 text-[#282521]/60 hover:text-[#282521] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateMutation.mutate({
                  id: editingCat._id,
                  payload: {
                    name: editForm.name.trim(),
                    parentCategory: editForm.parentCategory || null,
                    description: editForm.description.trim(),
                    displayOrder: Math.round(Number(editForm.displayOrder) || 0),
                    isActive: Boolean(editForm.isActive),
                    image: editForm.imageUrl
                      ? { url: editForm.imageUrl.trim(), publicId: editForm.imagePublicId || '' }
                      : null,
                  },
                });
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">Category Name *</label>
                  <input
                    required
                    value={editForm.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="w-full px-3 py-2 border border-[#282521]/20"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">Parent Category</label>
                  <select
                    value={editForm.parentCategory}
                    onChange={(e) => setEditForm({ ...editForm, parentCategory: e.target.value })}
                    className="w-full px-3 py-2 border border-[#282521]/20 bg-white"
                  >
                    <option value="">None (Main Category — Homepage)</option>
                    {categories
                      .filter((c) => c._id !== editingCat._id)
                      .map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">Display Order</label>
                  <input
                    type="number"
                    value={editForm.displayOrder}
                    onChange={(e) => setEditForm({ ...editForm, displayOrder: e.target.value })}
                    className="w-full px-3 py-2 border border-[#282521]/20"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">Status</label>
                  <select
                    value={editForm.isActive ? 'active' : 'inactive'}
                    onChange={(e) => setEditForm({ ...editForm, isActive: e.target.value === 'active' })}
                    className="w-full px-3 py-2 border border-[#282521]/20 bg-white"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block uppercase tracking-[0.14em] mb-1">Description</label>
                <input
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full px-3 py-2 border border-[#282521]/20"
                />
              </div>

              <div>
                <label className="block uppercase tracking-[0.14em] mb-1">Category Image</label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#282521]/25 bg-[#F8F5EF] cursor-pointer hover:bg-[#282521] hover:text-white transition-colors shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{editUploading ? 'Uploading...' : 'Upload Image'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => uploadCategoryImage(e.target.files?.[0], 'edit')}
                      className="hidden"
                    />
                  </label>
                  <input
                    placeholder="Or paste image URL"
                    value={editForm.imageUrl}
                    onChange={(e) =>
                      setEditForm({ ...editForm, imageUrl: e.target.value, imagePublicId: '' })
                    }
                    className="flex-1 px-3 py-2 border border-[#282521]/20"
                  />
                  {editForm.imageUrl && (
                    <img
                      src={editForm.imageUrl}
                      alt="Preview"
                      className="w-10 h-12 object-cover border border-[#282521]/15 shrink-0"
                    />
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#282521]/10">
                <button
                  type="button"
                  onClick={() => setEditingCat(null)}
                  className="px-4 py-2 border border-[#282521]/20 uppercase tracking-[0.14em] text-[#282521]/75 hover:text-[#282521] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending || editUploading}
                  className="px-5 py-2 bg-[#651728] text-[#FCFAF7] uppercase tracking-[0.14em] font-medium hover:bg-[#48101D] disabled:opacity-50 cursor-pointer"
                >
                  {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
