import { Category } from '../models/Category.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { recordAuditLog } from '../services/auditService.js';
import { safeDeleteCloudinaryImage } from '../services/cloudinaryService.js';

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function buildTree(categories) {
  const map = new Map();
  const roots = [];

  categories.forEach((cat) => {
    map.set(cat._id.toString(), { ...cat.toObject(), children: [] });
  });

  map.forEach((node) => {
    if (node.parentCategory) {
      const parent = map.get(node.parentCategory.toString());
      if (parent) parent.children.push(node);
      else roots.push(node);
    } else {
      roots.push(node);
    }
  });

  return roots;
}

async function wouldCreateCycle(categoryId, newParentId) {
  if (!newParentId) return false;
  if (categoryId && categoryId.toString() === newParentId.toString()) return true;

  let currentId = newParentId;
  const visited = new Set();
  while (currentId) {
    const key = currentId.toString();
    if (visited.has(key)) return true;
    visited.add(key);
    if (categoryId && key === categoryId.toString()) return true;
    const parent = await Category.findById(currentId).select('parentCategory');
    currentId = parent?.parentCategory || null;
  }
  return false;
}

export const listCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === 'true' && ['staff', 'super_admin'].includes(req.user?.role);
  const filter = includeInactive ? {} : { isActive: true };
  const categories = await Category.find(filter).sort({ displayOrder: 1, name: 1 });
  const tree = buildTree(categories);
  return sendSuccess(res, { categories, tree });
});

export const getCategoryBySlug = asyncHandler(async (req, res) => {
  const s = req.params.slug.toLowerCase().trim();
  const candidates = [s];
  if (s.endsWith('ies')) candidates.push(s.slice(0, -3) + 'y');
  else if (s.endsWith('s') && s.length > 2) candidates.push(s.slice(0, -1));
  else candidates.push(`${s}s`);

  const category = await Category.findOne({ slug: { $in: candidates }, isActive: true });
  if (!category) throw new ApiError(404, 'Category not found', 'CATEGORY_NOT_FOUND');

  const children = await Category.find({ parentCategory: category._id, isActive: true }).sort({
    displayOrder: 1,
    name: 1,
  });
  return sendSuccess(res, { category, children });
});

export const createCategory = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  payload.slug = payload.slug ? slugify(payload.slug) : slugify(payload.name);

  if (payload.parentCategory) {
    const parentExists = await Category.exists({ _id: payload.parentCategory });
    if (!parentExists) throw new ApiError(400, 'Parent category does not exist', 'INVALID_PARENT');
  }

  const category = await Category.create(payload);
  await recordAuditLog({
    req,
    action: 'CREATE_CATEGORY',
    resourceType: 'Category',
    resourceId: category._id,
    summary: `Created category ${category.name}`,
  });

  return sendSuccess(res, { category }, 'Category created', 201);
});

export const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await Category.findById(id);
  if (!existing) throw new ApiError(404, 'Category not found', 'CATEGORY_NOT_FOUND');

  const updates = { ...req.body };
  if (updates.slug) updates.slug = slugify(updates.slug);

  if (updates.parentCategory !== undefined && updates.parentCategory !== null) {
    const cycle = await wouldCreateCycle(id, updates.parentCategory);
    if (cycle) {
      throw new ApiError(400, 'Circular category hierarchy is not allowed', 'CIRCULAR_CATEGORY');
    }
  }

  const oldPublicId = existing.image?.publicId;
  const updated = await Category.findByIdAndUpdate(id, updates, { new: true, runValidators: true });

  if (oldPublicId && updates.image && updates.image.publicId !== oldPublicId) {
    try {
      await safeDeleteCloudinaryImage(oldPublicId);
    } catch {
      // Ignore Cloudinary cleanup errors so category update never fails
    }
  }

  await recordAuditLog({
    req,
    action: 'UPDATE_CATEGORY',
    resourceType: 'Category',
    resourceId: updated._id,
    summary: `Updated category ${updated.name}`,
  });

  return sendSuccess(res, { category: updated }, 'Category updated');
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const hasChildren = await Category.exists({ parentCategory: id });
  if (hasChildren) {
    throw new ApiError(400, 'Cannot delete a category with active subcategories', 'HAS_SUBCATEGORIES');
  }
  const deleted = await Category.findByIdAndDelete(id);
  if (!deleted) throw new ApiError(404, 'Category not found', 'CATEGORY_NOT_FOUND');

  if (deleted.image?.publicId) {
    await safeDeleteCloudinaryImage(deleted.image.publicId);
  }

  await recordAuditLog({
    req,
    action: 'DELETE_CATEGORY',
    resourceType: 'Category',
    resourceId: id,
    summary: `Deleted category ${deleted.name}`,
  });

  return sendSuccess(res, null, 'Category deleted');
});
