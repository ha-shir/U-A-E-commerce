import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  Upload,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ArrowRight,
  Link2,
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';

const DECIMAL_UNITS = ['meter', 'gram', 'kilogram'];

const INITIAL_FORM = {
  images: [],
  colorVariants: [],
  name: '',
  sku: '',
  categoryId: '',
  regularPrice: '',
  sellingUnit: 'meter',
  minOrderQuantity: 1,
  stockQuantity: 10,
  material: '',
  fabricWidth: '',
  description: '',
  isNewArrival: false,
  isFeatured: false,
  isDyeable: false,
  hasWatermark: true,
  status: 'published',
  preservedIncrement: null,
};

export default function ProductsPage() {
  const qc = useQueryClient();
  const { addToast } = useToast();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');
  const [pendingPreviews, setPendingPreviews] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [imageUrlError, setImageUrlError] = useState('');
  const [addingUrl, setAddingUrl] = useState(false);
  const [uploadingVariantIdx, setUploadingVariantIdx] = useState(null);
  const [variantUrlInputs, setVariantUrlInputs] = useState({});
  const sliderRef = useRef(null);
  const [formError, setFormError] = useState('');

  const { data: prodData, isLoading } = useQuery({
    queryKey: ['admin-products', search],
    queryFn: async () => {
      const res = await api.get('/products', { params: { q: search, limit: 100 } });
      return res.data.data;
    },
  });

  const { data: catData } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: async () => {
      const res = await api.get('/categories', { params: { includeInactive: true } });
      return res.data.data;
    },
  });

  const allCategories = catData?.categories || [];
  const parentMap = new Map(allCategories.map((c) => [c._id, c]));

  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      if (editingId) return api.patch(`/products/${editingId}`, payload);
      return api.post('/products', payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-products'] });
      addToast(editingId ? 'Product updated' : 'Product created');
      setModalOpen(false);
    },
    onError: (err) => {
      const msg = err.response?.data?.message || 'Failed to save product';
      setFormError(msg);
      addToast(msg, 'error');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/products/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-products'] });
      addToast('Product deleted');
    },
  });

  const uploadFilesToCloudinary = async (files) => {
    setUploadError('');
    setUploading(true);
    setUploadProgress(0);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append('images', f));
      const res = await api.post('/products/upload', fd, {
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });
      return res.data.data.images || [];
    } catch (err) {
      const msg = err.response?.data?.message || 'Image upload failed. Please try again.';
      setUploadError(msg);
      addToast(msg, 'error');
      return null;
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;

    const previews = files.map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random()}`,
      previewUrl: URL.createObjectURL(file),
    }));
    setPendingPreviews(previews);

    const uploaded = await uploadFilesToCloudinary(files);
    previews.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setPendingPreviews([]);

    if (!uploaded) return;
    setForm((prev) => ({
      ...prev,
      images: [
        ...prev.images,
        ...uploaded.map((img, i) => ({
          url: img.url,
          publicId: img.publicId,
          isPrimary: prev.images.length === 0 && i === 0,
          order: prev.images.length + i,
        })),
      ],
    }));
    addToast('Images uploaded');
  };

  const handleAddImageUrl = () => {
    setImageUrlError('');
    const raw = imageUrlInput.trim();
    if (!raw) {
      setImageUrlError('Please paste an HTTPS image URL.');
      return;
    }
    let parsed;
    try {
      parsed = new URL(raw);
    } catch {
      setImageUrlError('Please enter a valid URL.');
      return;
    }
    if (parsed.protocol !== 'https:') {
      setImageUrlError('Only HTTPS image URLs are allowed.');
      return;
    }

    setAddingUrl(true);
    const probe = new Image();
    probe.onload = () => {
      setForm((prev) => ({
        ...prev,
        images: [
          ...prev.images,
          {
            url: raw,
            publicId: '',
            isPrimary: prev.images.length === 0,
            order: prev.images.length,
          },
        ],
      }));
      setImageUrlInput('');
      setAddingUrl(false);
      addToast('Image URL added');
    };
    probe.onerror = () => {
      setImageUrlError('Could not load image from this URL. Check that it points directly to an image.');
      setAddingUrl(false);
    };
    probe.src = raw;
  };

  const moveImage = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= form.images.length) return;
    setForm((prev) => {
      const next = [...prev.images];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return {
        ...prev,
        images: next.map((im, i) => ({ ...im, isPrimary: i === 0, order: i })),
      };
    });
  };

  const scrollSlider = (direction) => {
    if (!sliderRef.current) return;
    sliderRef.current.scrollBy({ left: direction * 220, behavior: 'smooth' });
  };

  const handleReplaceImage = async (idx, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const uploaded = await uploadFilesToCloudinary([file]);
    if (!uploaded || !uploaded[0]) return;
    setForm((prev) => ({
      ...prev,
      images: prev.images.map((img, i) =>
        i === idx
          ? {
              url: uploaded[0].url,
              publicId: uploaded[0].publicId,
              isPrimary: img.isPrimary,
              order: img.order,
            }
          : img
      ),
    }));
    addToast('Image replaced');
  };

  const openCreate = () => {
    setEditingId(null);
    setFormError('');
    setUploadError('');
    setImageUrlInput('');
    setImageUrlError('');
    setPendingPreviews([]);
    setVariantUrlInputs({});
    setUploadingVariantIdx(null);
    setForm(INITIAL_FORM);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    setFormError('');
    setUploadError('');
    setImageUrlInput('');
    setImageUrlError('');
    setPendingPreviews([]);
    setVariantUrlInputs({});
    setUploadingVariantIdx(null);

    const normalizeImgList = (list) =>
      (Array.isArray(list) ? list : [])
        .map((im, idx) => {
          const url = typeof im === 'string' ? im : im?.url || '';
          if (!url) return null;
          return {
            url,
            publicId: typeof im === 'object' && im ? im.publicId || '' : '',
            isPrimary: typeof im === 'object' && im ? Boolean(im.isPrimary) : idx === 0,
            order: typeof im === 'object' && im && im.order !== undefined ? im.order : idx,
          };
        })
        .filter(Boolean);

    const normalizedMainImages = normalizeImgList(p.images);
    let normalizedColorVariants = Array.isArray(p.colorVariants)
      ? p.colorVariants.map((cv) => ({
          name: cv.name || '',
          hex: cv.hex || '#651728',
          sku: cv.sku || '',
          price: cv.price !== null && cv.price !== undefined ? String(cv.price) : '',
          images: normalizeImgList(cv.images),
        }))
      : [];

    if (normalizedColorVariants.length === 0 && (p.color || normalizedMainImages.length > 0)) {
      if (p.color) {
        normalizedColorVariants = [
          {
            name: p.color,
            hex: p.colorHex || '#651728',
            sku: '',
            price: '',
            images: normalizedMainImages,
          },
        ];
      }
    }

    const selectedCategoryId = p.subcategory?._id || p.subcategory || p.mainCategory?._id || p.mainCategory || '';
    setForm({
      images: normalizedMainImages,
      colorVariants: normalizedColorVariants,
      name: p.name || '',
      sku: p.sku || '',
      categoryId: selectedCategoryId,
      regularPrice: p.regularPrice ?? '',
      sellingUnit: p.sellingUnit || 'meter',
      minOrderQuantity: p.minOrderQuantity ?? 1,
      stockQuantity: p.stockQuantity ?? 0,
      material: p.material || '',
      fabricWidth: p.fabricWidth || '',
      description: p.description || '',
      isNewArrival: Boolean(p.isNewArrival),
      isFeatured: Boolean(p.isFeatured),
      isDyeable: Boolean(p.isDyeable),
      hasWatermark: true,
      status: p.status || 'published',
      preservedIncrement: p.quantityIncrement ?? null,
    });
    setModalOpen(true);
  };

  const handleCategoryChange = (nextCategoryId) => {
    const selectedCat = allCategories.find((c) => c._id === nextCategoryId);
    const isBeads =
      selectedCat &&
      (/bead/i.test(selectedCat.name || '') || /bead/i.test(selectedCat.slug || ''));

    setForm((prev) => ({
      ...prev,
      categoryId: nextCategoryId,
      ...(isBeads
        ? {
            sellingUnit: 'scoop',
            minOrderQuantity: Math.max(1, Math.round(Number(prev.minOrderQuantity) || 1)),
            stockQuantity: Math.max(0, Math.round(Number(prev.stockQuantity) || 0)),
            preservedIncrement: 1,
          }
        : {}),
    }));
  };

  const handleSellingUnitChange = (nextUnit) => {
    const isDecimal = DECIMAL_UNITS.includes(nextUnit);
    setForm((prev) => ({
      ...prev,
      sellingUnit: nextUnit,
      minOrderQuantity: isDecimal ? prev.minOrderQuantity : Math.max(1, Math.round(Number(prev.minOrderQuantity) || 1)),
      stockQuantity: isDecimal ? prev.stockQuantity : Math.max(0, Math.round(Number(prev.stockQuantity) || 0)),
      preservedIncrement: isDecimal ? 0.5 : 1,
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    const priceNum = Number(form.regularPrice);
    const minQtyNum = Number(form.minOrderQuantity);
    const stockNum = Number(form.stockQuantity);

    if (isNaN(priceNum) || priceNum < 0) {
      setFormError('Regular price cannot be negative.');
      return;
    }
    if (isNaN(minQtyNum) || minQtyNum <= 0) {
      setFormError('Minimum order quantity must be greater than 0.');
      return;
    }
    if (isNaN(stockNum) || stockNum < 0) {
      setFormError('Stock quantity cannot be negative.');
      return;
    }

    const isDecimal = DECIMAL_UNITS.includes(form.sellingUnit);
    if (!isDecimal && (!Number.isInteger(minQtyNum) || !Number.isInteger(stockNum))) {
      setFormError(`Whole numbers are required for ${form.sellingUnit}-based products.`);
      return;
    }

    const selectedCat = parentMap.get(form.categoryId);
    if (!selectedCat) {
      setFormError('Please select a valid category.');
      return;
    }

    const mainCategory = selectedCat.parentCategory || selectedCat._id;
    const subcategory = selectedCat.parentCategory ? selectedCat._id : null;
    const quantityIncrement = form.preservedIncrement || (isDecimal ? 0.5 : 1);

    const sanitizedImages = (form.images || [])
      .filter((img) => img?.url && !img.url.startsWith('blob:'))
      .map((img, i) => ({
        url: img.url,
        publicId: img.publicId || '',
        isPrimary: i === 0,
        order: i,
      }));

    const unnamedWithPhotos = (form.colorVariants || []).some(
      (cv) => !(cv.name || '').trim() && Array.isArray(cv.images) && cv.images.length > 0
    );
    if (unnamedWithPhotos) {
      return setFormError('Please enter a Color Name for each color variant that has photos.');
    }

    const invalidVariantPrice = (form.colorVariants || []).some(
      (cv) => cv.price !== '' && cv.price !== null && cv.price !== undefined && (isNaN(Number(cv.price)) || Number(cv.price) < 0)
    );
    if (invalidVariantPrice) {
      return setFormError('Color variant price cannot be negative.');
    }

    const sanitizedColorVariants = (form.colorVariants || [])
      .filter((cv) => (cv.name || '').trim().length > 0)
      .map((cv) => ({
        name: cv.name.trim(),
        hex: (cv.hex || '#F4EFE6').trim(),
        sku: (cv.sku || '').trim().toUpperCase(),
        price:
          cv.price !== '' && cv.price !== null && cv.price !== undefined
            ? Number(cv.price)
            : null,
        images: (cv.images || [])
          .filter((img) => img?.url && !img.url.startsWith('blob:'))
          .map((img, i) => ({
            url: img.url,
            publicId: img.publicId || '',
            isPrimary: i === 0,
            order: i,
          })),
      }));

    const finalImages =
      sanitizedImages.length > 0
        ? sanitizedImages
        : sanitizedColorVariants[0]?.images || [];

    saveMutation.mutate({
      images: finalImages,
      colorVariants: sanitizedColorVariants,
      ...(sanitizedColorVariants[0]
        ? { color: sanitizedColorVariants[0].name, colorHex: sanitizedColorVariants[0].hex }
        : {}),
      name: form.name.trim(),
      ...(form.sku.trim() ? { sku: form.sku.trim().toUpperCase() } : {}),
      mainCategory,
      subcategory,
      regularPrice: priceNum,
      sellingUnit: form.sellingUnit,
      minOrderQuantity: minQtyNum,
      quantityIncrement,
      stockQuantity: stockNum,
      material: form.material.trim(),
      fabricWidth: form.fabricWidth.trim(),
      description: form.description.trim(),
      isNewArrival: form.isNewArrival,
      isFeatured: form.isFeatured,
      isDyeable: form.isDyeable,
      hasWatermark: true,
      status: form.status,
    });
  };

  const isDecimalUnit = DECIMAL_UNITS.includes(form.sellingUnit);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#AD9065]">Catalog</p>
          <h1 className="font-serif text-3xl text-[#282521]">Products</h1>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#282521] text-[#F8F5EF] text-xs uppercase tracking-[0.16em] hover:bg-[#AD9065]"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-[#282521]/40 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name or material..."
          className="w-full pl-9 pr-4 py-2.5 bg-[#FFFFFF] border border-[#282521]/15 text-sm focus:outline-none focus:border-[#AD9065]"
        />
      </div>

      <div className="bg-[#FFFFFF] border border-[#282521]/10 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#282521]/10 text-[10px] uppercase tracking-[0.16em] text-[#282521]/60">
              <th className="py-3.5 px-4">Product</th>
              <th className="py-3.5 px-4">Category</th>
              <th className="py-3.5 px-4">Price / Unit</th>
              <th className="py-3.5 px-4">Available</th>
              <th className="py-3.5 px-4">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#282521]/8">
            {isLoading ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-[#282521]/50">
                  Loading products...
                </td>
              </tr>
            ) : (
              (prodData?.products || []).map((p) => (
                <tr key={p._id} className="hover:bg-[#F7F6F3]/60">
                  <td className="py-3 px-4 font-medium flex items-center gap-3">
                    {p.images?.[0]?.url && (
                      <img
                        src={p.images[0].url}
                        alt={p.name}
                        className="w-10 h-12 object-cover bg-[#E4D7C5]/40 shrink-0"
                      />
                    )}
                    <span>{p.name}</span>
                  </td>
                  <td className="py-3 px-4">
                    {p.subcategory?.name
                      ? `${p.mainCategory?.name || ''} — ${p.subcategory.name}`
                      : p.mainCategory?.name || '—'}
                  </td>
                  <td className="py-3 px-4">
                    ₹{p.price} / {p.sellingUnit}
                  </td>
                  <td className="py-3 px-4">
                    {p.availableQuantity} {p.sellingUnit}
                  </td>
                  <td className="py-3 px-4 uppercase text-[10px] tracking-[0.12em]">{p.status}</td>
                  <td className="py-3 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="p-1.5 text-[#282521]/70 hover:text-[#AD9065]"
                      aria-label={`Edit ${p.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Delete ${p.name}?`)) deleteMutation.mutate(p._id);
                      }}
                      className="p-1.5 text-[#282521]/70 hover:text-red-700"
                      aria-label={`Delete ${p.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#282521]/45 flex items-center justify-center p-4">
          <div className="bg-[#FFFFFF] w-full max-w-3xl max-h-[90vh] overflow-y-auto border border-[#282521]/15 p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between border-b border-[#282521]/10 pb-4">
              <h2 className="font-serif text-2xl text-[#282521]">
                {editingId ? 'Edit Product' : 'Create Product'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} aria-label="Close modal">
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{formError}</div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5 text-xs">
              {/* 1. Product Images */}
              <div className="border border-[#282521]/12 bg-[#F7F6F3]/50 p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* Left: Upload & Optional Image URL Controls */}
                  <div className="lg:col-span-5 space-y-3.5">
                    <div>
                      <span className="uppercase tracking-[0.14em] font-medium text-[#282521]">
                        Product Images
                      </span>
                      <p className="text-[11px] text-[#282521]/55 mt-0.5">
                        Upload photos or paste an HTTPS image URL. The first image is primary.
                      </p>
                    </div>

                    <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.14em] cursor-pointer hover:bg-[#AD9065] transition-colors">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploading ? `Uploading (${uploadProgress}%)` : 'Upload Images'}</span>
                      <input
                        type="file"
                        multiple
                        accept="image/*"
                        disabled={uploading}
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>

                    {uploading && (
                      <div className="w-full h-1.5 bg-[#E4D7C5] overflow-hidden">
                        <div
                          className="h-full bg-[#AD9065] transition-all duration-200"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    )}

                    {uploadError && (
                      <p className="text-[11px] text-red-700">{uploadError}</p>
                    )}

                    {/* Optional Image URL Input */}
                    <div className="pt-2 border-t border-[#282521]/10 space-y-1.5">
                      <label
                        htmlFor="product-image-url"
                        className="block uppercase tracking-[0.14em] text-[#282521]/80"
                      >
                        Image URL (Optional)
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Link2 className="w-3.5 h-3.5 text-[#282521]/40 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            id="product-image-url"
                            type="url"
                            value={imageUrlInput}
                            onChange={(e) => {
                              setImageUrlInput(e.target.value);
                              if (imageUrlError) setImageUrlError('');
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddImageUrl();
                              }
                            }}
                            placeholder="Paste image URL here"
                            className="w-full pl-8 pr-2.5 py-2 bg-[#FFFFFF] border border-[#282521]/20 text-xs focus:outline-none focus:border-[#AD9065]"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={addingUrl}
                          onClick={handleAddImageUrl}
                          className="px-3.5 py-2 border border-[#282521] text-[#282521] uppercase tracking-[0.12em] hover:bg-[#282521] hover:text-[#F8F5EF] disabled:opacity-50 transition-colors shrink-0"
                        >
                          {addingUrl ? 'Adding...' : 'Add Image'}
                        </button>
                      </div>
                      {imageUrlError && (
                        <p className="text-[11px] text-red-700">{imageUrlError}</p>
                      )}
                    </div>
                  </div>

                  {/* Right / Below: Horizontal Preview Slider */}
                  <div className="lg:col-span-7 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] uppercase tracking-[0.14em] text-[#282521]/65">
                        Preview ({form.images.length} {form.images.length === 1 ? 'image' : 'images'})
                      </span>
                      {form.images.length > 2 && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => scrollSlider(-1)}
                            aria-label="Scroll images left"
                            className="p-1.5 border border-[#282521]/20 bg-[#FFFFFF] text-[#282521] hover:border-[#AD9065]"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => scrollSlider(1)}
                            aria-label="Scroll images right"
                            className="p-1.5 border border-[#282521]/20 bg-[#FFFFFF] text-[#282521] hover:border-[#AD9065]"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {form.images.length === 0 && pendingPreviews.length === 0 ? (
                      <div className="h-36 border border-dashed border-[#282521]/20 bg-[#FFFFFF]/70 flex items-center justify-center text-[11px] text-[#282521]/50 px-4 text-center">
                        No images added yet. Upload files or paste an HTTPS image URL.
                      </div>
                    ) : (
                      <div
                        ref={sliderRef}
                        className="flex items-stretch gap-3 overflow-x-auto pb-2 scroll-smooth"
                      >
                        {form.images.map((img, idx) => (
                          <div
                            key={`${img.url}-${idx}`}
                            className="relative w-24 shrink-0 border border-[#282521]/15 bg-[#FFFFFF] flex flex-col"
                          >
                            <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#E4D7C5]/25">
                              <img
                                src={img.url}
                                alt={`Product preview ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              {idx === 0 && (
                                <span className="absolute top-1 left-1 px-1.5 py-0.5 bg-[#282521] text-[#F8F5EF] text-[9px] uppercase tracking-[0.12em]">
                                  Primary
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() =>
                                  setForm((prev) => ({
                                    ...prev,
                                    images: prev.images
                                      .filter((_, i) => i !== idx)
                                      .map((im, i) => ({ ...im, isPrimary: i === 0, order: i })),
                                  }))
                                }
                                aria-label="Remove image"
                                className="absolute top-1 right-1 bg-[#282521]/85 text-white w-5 h-5 text-[11px] flex items-center justify-center hover:bg-red-700 transition-colors"
                              >
                                ×
                              </button>
                            </div>

                            {/* Reorder & Replace Controls */}
                            <div className="flex items-center justify-between px-1 py-1 border-t border-[#282521]/10 bg-[#F7F6F3]">
                              <div className="flex items-center gap-0.5">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveImage(idx, idx - 1)}
                                  aria-label="Move image left"
                                  className="p-1 text-[#282521]/70 hover:text-[#282521] disabled:opacity-25"
                                >
                                  <ArrowLeft className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === form.images.length - 1}
                                  onClick={() => moveImage(idx, idx + 1)}
                                  aria-label="Move image right"
                                  className="p-1 text-[#282521]/70 hover:text-[#282521] disabled:opacity-25"
                                >
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                              <label
                                title="Replace image"
                                className="p-1 text-[#282521]/70 hover:text-[#AD9065] cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={(e) => handleReplaceImage(idx, e)}
                                  className="hidden"
                                />
                              </label>
                            </div>
                          </div>
                        ))}

                        {pendingPreviews.map((p) => (
                          <div
                            key={p.id}
                            className="relative w-24 shrink-0 border border-[#AD9065]/50 bg-[#FFFFFF] flex flex-col"
                          >
                            <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#E4D7C5]/25">
                              <img
                                src={p.previewUrl}
                                alt="Uploading preview"
                                className="w-full h-full object-cover opacity-60"
                              />
                              <div className="absolute inset-0 bg-[#282521]/30 flex items-center justify-center">
                                <span className="px-1.5 py-0.5 bg-[#282521] text-[#F8F5EF] text-[9px] uppercase tracking-[0.1em]">
                                  Uploading
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 2. Product Name & 3. Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">
                    Product Name <span className="text-[#AD9065]">*</span>
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2.5 border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">
                    Category <span className="text-[#AD9065]">*</span>
                  </label>
                  <select
                    required
                    value={form.categoryId}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#282521]/20 bg-white focus:outline-none focus:border-[#AD9065]"
                  >
                    <option value="">Select category</option>
                    {allCategories.map((c) => {
                      const parent = c.parentCategory ? parentMap.get(c.parentCategory) : null;
                      return (
                        <option key={c._id} value={c._id}>
                          {parent ? `${parent.name} — ${c.name}` : c.name}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {/* 4. Regular Price, Selling Unit & Custom SKU */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">
                    Regular Price (₹) <span className="text-[#AD9065]">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.regularPrice}
                    onChange={(e) => setForm({ ...form, regularPrice: e.target.value })}
                    className="w-full px-3 py-2.5 border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">
                    Selling Unit <span className="text-[#AD9065]">*</span>
                  </label>
                  <select
                    value={form.sellingUnit}
                    onChange={(e) => handleSellingUnitChange(e.target.value)}
                    className="w-full px-3 py-2.5 border border-[#282521]/20 bg-white focus:outline-none focus:border-[#AD9065]"
                  >
                    <option value="meter">Meter</option>
                    <option value="piece">Piece</option>
                    <option value="pack">Pack</option>
                    <option value="scoop">Scoops</option>
                    <option value="roll">Roll</option>
                    <option value="gram">Gram</option>
                    <option value="kilogram">Kilogram</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">
                    Product No. / SKU
                  </label>
                  <input
                    type="text"
                    placeholder="Auto if empty (e.g. UA-SILK-01)"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2.5 border border-[#282521]/20 uppercase font-mono focus:outline-none focus:border-[#AD9065]"
                  />
                </div>
              </div>

              {/* 6. Minimum Order Quantity & 7. Stock Quantity */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">
                    Minimum Order Quantity ({form.sellingUnit === 'scoop' ? 'Scoops' : form.sellingUnit}){' '}
                    <span className="text-[#AD9065]">*</span>
                  </label>
                  <input
                    type="number"
                    min={isDecimalUnit ? '0.01' : '1'}
                    step={isDecimalUnit ? '0.01' : '1'}
                    required
                    value={form.minOrderQuantity}
                    onChange={(e) => setForm({ ...form, minOrderQuantity: e.target.value })}
                    className="w-full px-3 py-2.5 border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">
                    Stock Quantity ({form.sellingUnit === 'scoop' ? 'Scoops' : form.sellingUnit}){' '}
                    <span className="text-[#AD9065]">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step={isDecimalUnit ? '0.01' : '1'}
                    required
                    value={form.stockQuantity}
                    onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                    className="w-full px-3 py-2.5 border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
                  />
                </div>
              </div>

              {/* 8. Material (Optional) & 9. Fabric Width (Optional) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">
                    Material <span className="text-[#282521]/45">(Optional)</span>
                  </label>
                  <input
                    value={form.material}
                    onChange={(e) => setForm({ ...form, material: e.target.value })}
                    placeholder="e.g. 100% Mulberry Silk"
                    className="w-full px-3 py-2.5 border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
                  />
                </div>
                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">
                    Fabric Width <span className="text-[#282521]/45">(Optional)</span>
                  </label>
                  <input
                    value={form.fabricWidth}
                    onChange={(e) => setForm({ ...form, fabricWidth: e.target.value })}
                    placeholder="e.g. 44 inches (112 cm)"
                    className="w-full px-3 py-2.5 border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
                  />
                </div>
              </div>

              {/* Color Variants (Multiple Views per Color — Flipkart-style) */}
              <div className="border border-[#282521]/15 bg-[#FDF9F4]/60 p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="uppercase tracking-[0.14em] font-semibold text-[#282521]">
                      Color Variants &amp; Multiple Photos per Color{' '}
                      <span className="text-[#282521]/45 font-normal">(Optional)</span>
                    </p>
                    <p className="text-[11px] text-[#282521]/60 mt-0.5">
                      Add each color (e.g. Sky Blue, Rose Pink) and upload multiple views for that color.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        colorVariants: [
                          ...(prev.colorVariants || []),
                          { name: '', hex: '#651728', sku: '', price: '', images: [] },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#282521] text-[#F8F5EF] text-[10px] uppercase tracking-[0.14em] hover:bg-[#651728] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Color</span>
                  </button>
                </div>

                {(form.colorVariants || []).map((cv, vIdx) => (
                  <div
                    key={vIdx}
                    className="bg-white border border-[#282521]/12 p-3.5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        placeholder="Color Name (e.g. Sky Blue)"
                        value={cv.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setForm((prev) => {
                            const next = [...(prev.colorVariants || [])];
                            next[vIdx] = { ...next[vIdx], name: val };
                            return { ...prev, colorVariants: next };
                          });
                        }}
                        className="flex-1 min-w-[140px] px-3 py-2 border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
                      />
                      <input
                        placeholder="Color SKU (Optional)"
                        value={cv.sku || ''}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          setForm((prev) => {
                            const next = [...(prev.colorVariants || [])];
                            next[vIdx] = { ...next[vIdx], sku: val };
                            return { ...prev, colorVariants: next };
                          });
                        }}
                        className="w-[150px] px-3 py-2 border border-[#282521]/20 uppercase font-mono text-[11px] focus:outline-none focus:border-[#AD9065]"
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Price ₹ (Optional)"
                        value={cv.price ?? ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setForm((prev) => {
                            const next = [...(prev.colorVariants || [])];
                            next[vIdx] = { ...next[vIdx], price: val };
                            return { ...prev, colorVariants: next };
                          });
                        }}
                        className="w-[130px] px-3 py-2 border border-[#282521]/20 text-[11px] focus:outline-none focus:border-[#AD9065]"
                      />
                      <label className="flex items-center gap-2 text-[11px] text-[#282521]/75">
                        <span>Shade</span>
                        <input
                          type="color"
                          value={cv.hex || '#651728'}
                          onChange={(e) => {
                            const val = e.target.value;
                            setForm((prev) => {
                              const next = [...(prev.colorVariants || [])];
                              next[vIdx] = { ...next[vIdx], hex: val };
                              return { ...prev, colorVariants: next };
                            });
                          }}
                          className="w-8 h-8 border border-[#282521]/20 cursor-pointer bg-transparent p-0"
                        />
                      </label>
                      <label className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#282521]/25 bg-[#F8F5EF] cursor-pointer hover:bg-[#282521] hover:text-white transition-colors">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingVariantIdx === vIdx ? 'Uploading...' : 'Upload Photos'}
                        </span>
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            if (!files.length) return;
                            setUploadingVariantIdx(vIdx);
                            try {
                              const fd = new FormData();
                              files.forEach((f) => fd.append('images', f));
                              const res = await api.post('/products/upload', fd, {
                                headers: { 'Content-Type': 'multipart/form-data' },
                              });
                              const uploaded = res.data?.data?.images || [];
                              if (uploaded.length) {
                                setForm((prev) => {
                                  const next = [...(prev.colorVariants || [])];
                                  const curImgs = next[vIdx]?.images || [];
                                  next[vIdx] = {
                                    ...next[vIdx],
                                    images: [
                                      ...curImgs,
                                      ...uploaded.map((u, idx) => ({
                                        url: u.url,
                                        publicId: u.publicId || '',
                                        isPrimary: curImgs.length + idx === 0,
                                        order: curImgs.length + idx,
                                      })),
                                    ],
                                  };
                                  return { ...prev, colorVariants: next };
                                });
                                addToast(`Uploaded ${uploaded.length} photo(s) for ${cv.name || 'color'}`);
                              }
                            } catch {
                              addToast('Failed to upload color photos', 'error');
                            } finally {
                              setUploadingVariantIdx(null);
                              e.target.value = '';
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            colorVariants: (prev.colorVariants || []).filter((_, i) => i !== vIdx),
                          }))
                        }
                        title="Remove color"
                        className="p-2 text-red-700 hover:text-red-900 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Paste URL option for this color */}
                    <div className="flex gap-2">
                      <input
                        placeholder="Or paste image URL for this color..."
                        value={variantUrlInputs[vIdx] || ''}
                        onChange={(e) =>
                          setVariantUrlInputs((prev) => ({ ...prev, [vIdx]: e.target.value }))
                        }
                        className="flex-1 px-3 py-1.5 border border-[#282521]/15 text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const url = (variantUrlInputs[vIdx] || '').trim();
                          if (!url) return;
                          setForm((prev) => {
                            const next = [...(prev.colorVariants || [])];
                            const curImgs = next[vIdx]?.images || [];
                            next[vIdx] = {
                              ...next[vIdx],
                              images: [
                                ...curImgs,
                                { url, publicId: '', isPrimary: curImgs.length === 0, order: curImgs.length },
                              ],
                            };
                            return { ...prev, colorVariants: next };
                          });
                          setVariantUrlInputs((prev) => ({ ...prev, [vIdx]: '' }));
                        }}
                        className="px-3 py-1.5 border border-[#282521]/20 text-[10px] uppercase tracking-[0.14em] hover:bg-[#282521] hover:text-white transition-colors"
                      >
                        Add URL
                      </button>
                    </div>

                    {cv.images?.length > 0 && (
                      <div className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1">
                        {cv.images.map((img, iIdx) => (
                          <div
                            key={iIdx}
                            className="relative aspect-[3/4] border border-[#282521]/15 bg-[#F8F5EF] overflow-hidden group"
                          >
                            <img
                              src={typeof img === 'string' ? img : img?.url}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setForm((prev) => {
                                  const next = [...(prev.colorVariants || [])];
                                  next[vIdx] = {
                                    ...next[vIdx],
                                    images: (next[vIdx]?.images || []).filter((_, j) => j !== iIdx),
                                  };
                                  return { ...prev, colorVariants: next };
                                })
                              }
                              aria-label="Remove photo"
                              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-[#111111]/80 text-white flex items-center justify-center opacity-85 hover:opacity-100"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* 10. Description */}
              <div>
                <label className="block uppercase tracking-[0.14em] mb-1">
                  Description <span className="text-[#282521]/45">(Optional)</span>
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2.5 border border-[#282521]/20 focus:outline-none focus:border-[#AD9065]"
                />
              </div>

              {/* 11. New Arrival, 12. Featured, 13. Dyeable, 14. Product Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center pt-1">
                <div className="flex flex-wrap gap-5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isNewArrival}
                      onChange={(e) => setForm({ ...form, isNewArrival: e.target.checked })}
                      className="accent-[#282521]"
                    />
                    New Arrival
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                      className="accent-[#282521]"
                    />
                    Featured
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isDyeable}
                      onChange={(e) => setForm({ ...form, isDyeable: e.target.checked })}
                      className="accent-[#282521]"
                    />
                    Dyeable
                  </label>
                </div>

                <div>
                  <label className="block uppercase tracking-[0.14em] mb-1">Product Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2.5 border border-[#282521]/20 bg-white focus:outline-none focus:border-[#AD9065]"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              {/* 15. Cancel and Save Product buttons */}
              <div className="flex justify-end gap-3 pt-4 border-t border-[#282521]/10">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-5 py-2.5 border border-[#282521]/25 uppercase tracking-[0.16em] hover:border-[#282521]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending || uploading}
                  className="px-6 py-2.5 bg-[#282521] text-[#F8F5EF] uppercase tracking-[0.16em] hover:bg-[#AD9065] disabled:opacity-50"
                >
                  {saveMutation.isPending ? 'Saving...' : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
