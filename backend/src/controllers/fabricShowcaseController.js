import { FabricShowcase } from '../models/FabricShowcase.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { recordAuditLog } from '../services/auditService.js';

const DEFAULT_VARIANTS = [
  {
    name: 'Silk',
    slug: 'silk',
    fabricType: 'silk',
    description: 'Luminous 19-momme mulberry silk charmeuse with a fluid, liquid drape.',
    previewImage: '/images/hero-silk.jpg',
    displayOrder: 1,
    isActive: true,
    colors: [
      { name: 'Warm Ivory', hex: '#F4EFE6' },
      { name: 'Champagne', hex: '#E5D3B3' },
      { name: 'Muted Gold', hex: '#AD9065' },
      { name: 'Charcoal', hex: '#282521' },
    ],
  },
  {
    name: 'Organza',
    slug: 'organza',
    fabricType: 'organza',
    description: 'Crisp, translucent pure silk organza engineered for architectural volume.',
    previewImage: '/images/prod-silk-organza.jpg',
    displayOrder: 2,
    isActive: true,
    colors: [
      { name: 'Alabaster', hex: '#F7F3EA' },
      { name: 'Warm Sand', hex: '#DFD2BE' },
      { name: 'Blush Cream', hex: '#EEDFD3' },
    ],
  },
  {
    name: 'Cotton',
    slug: 'cotton',
    fabricType: 'cotton',
    description: 'Long-staple combed cotton cambric with a breathable, matte editorial hand.',
    previewImage: '/images/cat-fabrics.jpg',
    displayOrder: 3,
    isActive: true,
    colors: [
      { name: 'Natural White', hex: '#F9F7F2' },
      { name: 'Oatmeal', hex: '#E3D7C6' },
      { name: 'Espresso', hex: '#3B342D' },
    ],
  },
  {
    name: 'Georgette',
    slug: 'georgette',
    fabricType: 'georgette',
    description: 'High-twist crepe georgette offering graceful movement and soft opacity.',
    previewImage: '/images/hero-atelier.jpg',
    displayOrder: 4,
    isActive: true,
    colors: [
      { name: 'Ivory', hex: '#F6F2EA' },
      { name: 'Taupe', hex: '#B9AA96' },
      { name: 'Antique Gold', hex: '#B99C6B' },
    ],
  },
  {
    name: 'Embroidered Fabric',
    slug: 'embroidered-fabric',
    fabricType: 'embroidered',
    description: 'Tone-on-tone botanical threadwork across a fine silk-cotton ground.',
    previewImage: '/images/prod-embroidery-fabric.jpg',
    displayOrder: 5,
    isActive: true,
    colors: [
      { name: 'Ecru Ivory', hex: '#F3EEE4' },
      { name: 'Soft Oat', hex: '#DFD4C3' },
      { name: 'Champagne Gold', hex: '#D4BE98' },
    ],
  },
  {
    name: 'Designer Fabric',
    slug: 'designer-fabric',
    fabricType: 'designer',
    description: 'Limited-edition couture weaves curated for sculptural silhouettes.',
    previewImage: '/images/dyeable-canvas.jpg',
    displayOrder: 6,
    isActive: true,
    colors: [
      { name: 'Raw Silk', hex: '#EFE7D6' },
      { name: 'Bronze Sand', hex: '#AD9065' },
      { name: 'Obsidian', hex: '#282521' },
    ],
  },
];

async function getOrCreateShowcase() {
  let doc = await FabricShowcase.findOne({ key: 'default' })
    .populate('variants.linkedProductId', 'name slug regularPriceMinor salePriceMinor sellingUnit')
    .populate('variants.linkedCollectionId', 'title slug');

  if (!doc) {
    doc = await FabricShowcase.create({
      key: 'default',
      variants: DEFAULT_VARIANTS,
    });
  }
  return doc;
}

export const getPublicFabricShowcase = asyncHandler(async (req, res) => {
  const doc = await getOrCreateShowcase();
  const isAdmin = ['staff', 'super_admin'].includes(req.user?.role);

  if (!isAdmin && !doc.isActive) {
    return sendSuccess(res, { showcase: null });
  }

  const obj = doc.toObject();
  if (!isAdmin) {
    obj.variants = (obj.variants || [])
      .filter((v) => v.isActive)
      .sort((a, b) => a.displayOrder - b.displayOrder);
  } else {
    obj.variants = (obj.variants || []).sort((a, b) => a.displayOrder - b.displayOrder);
  }

  return sendSuccess(res, { showcase: obj });
});

export const updateFabricShowcase = asyncHandler(async (req, res) => {
  const doc = await getOrCreateShowcase();
  const allowedFields = [
    'eyebrow',
    'title',
    'subtitle',
    'description',
    'isActive',
    'desktopBackground',
    'mobileBackground',
    'modelUrl',
    'fallbackImage',
    'defaultVariant',
    'defaultColor',
    'autoRotate',
    'rotationSpeed',
    'ctaLabel',
    'ctaUrl',
    'displayOrder',
    'variants',
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      doc[field] = req.body[field];
    }
  });

  await doc.save();

  await recordAuditLog({
    req,
    action: 'UPDATE_FABRIC_SHOWCASE',
    resourceType: 'FabricShowcase',
    resourceId: doc._id,
    summary: 'Updated Interactive 3D Fabric Showcase configuration',
  });

  return sendSuccess(res, { showcase: doc }, 'Fabric showcase updated');
});

export const addShowcaseVariant = asyncHandler(async (req, res) => {
  const doc = await getOrCreateShowcase();
  const b = req.body;
  const slug = (b.slug || b.name)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-');

  doc.variants.push({
    name: b.name,
    slug,
    modelUrl: b.modelUrl || '',
    textureUrl: b.textureUrl || '',
    previewImage: b.previewImage || '',
    description: b.description || '',
    fabricType: b.fabricType || 'silk',
    colors: b.colors || [],
    linkedProductId: b.linkedProductId || null,
    linkedCollectionId: b.linkedCollectionId || null,
    displayOrder: b.displayOrder ?? doc.variants.length + 1,
    isActive: b.isActive !== undefined ? b.isActive : true,
  });

  await doc.save();
  return sendSuccess(res, { showcase: doc }, 'Fabric variant added', 201);
});

export const updateShowcaseVariant = asyncHandler(async (req, res) => {
  const doc = await getOrCreateShowcase();
  const variant = doc.variants.id(req.params.variantId);
  if (!variant) throw new ApiError(404, 'Showcase variant not found', 'VARIANT_NOT_FOUND');

  Object.assign(variant, req.body);
  await doc.save();
  return sendSuccess(res, { showcase: doc }, 'Fabric variant updated');
});

export const deleteShowcaseVariant = asyncHandler(async (req, res) => {
  const doc = await getOrCreateShowcase();
  const variant = doc.variants.id(req.params.variantId);
  if (!variant) throw new ApiError(404, 'Showcase variant not found', 'VARIANT_NOT_FOUND');

  variant.deleteOne();
  await doc.save();
  return sendSuccess(res, { showcase: doc }, 'Fabric variant deleted');
});
