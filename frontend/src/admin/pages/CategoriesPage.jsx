import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';

export default function CategoriesPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const [name, setName] = useState('');
  const [parentCategory, setParentCategory] = useState('');
  const [description, setDescription] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => (await api.get('/categories', { params: { includeInactive: true } })).data.data,
  });

  const createMutation = useMutation({
    mutationFn: (payload) => api.post('/categories', payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
      setName('');
      setParentCategory('');
      setDescription('');
      addToast('Category created');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Error creating category', 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/categories/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-categories'] });
      addToast('Category deleted');
    },
    onError: (err) => addToast(err.response?.data?.message || 'Cannot delete category', 'error'),
  });

  const categories = data?.categories || [];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Hierarchy</p>
        <h1 className="font-serif text-3xl text-[#282521]">Categories & Subcategories</h1>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMutation.mutate({
            name,
            parentCategory: parentCategory || null,
            description,
          });
        }}
        className="bg-[#FFFFFF] border border-[#282521]/10 p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end text-xs"
      >
        <div>
          <label className="block uppercase tracking-[0.14em] mb-1">Category Name</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border border-[#282521]/20"
          />
        </div>
        <div>
          <label className="block uppercase tracking-[0.14em] mb-1">Parent Category</label>
          <select
            value={parentCategory}
            onChange={(e) => setParentCategory(e.target.value)}
            className="w-full px-3 py-2 border border-[#282521]/20 bg-white"
          >
            <option value="">None (Main Category)</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block uppercase tracking-[0.14em] mb-1">Description</label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 border border-[#282521]/20"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em] hover:bg-[#AD9065]"
        >
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </form>

      <div className="bg-[#FFFFFF] border border-[#282521]/10 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#282521]/10 text-[10px] uppercase tracking-[0.16em] text-[#282521]/60">
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Slug</th>
              <th className="py-3 px-4">Level</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#282521]/8">
            {categories.map((c) => (
              <tr key={c._id}>
                <td className="py-3 px-4 font-medium">{c.name}</td>
                <td className="py-3 px-4 text-[#282521]/65">{c.slug}</td>
                <td className="py-3 px-4">{c.parentCategory ? 'Subcategory' : 'Primary'}</td>
                <td className="py-3 px-4">{c.isActive ? 'Active' : 'Inactive'}</td>
                <td className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(c._id)}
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
