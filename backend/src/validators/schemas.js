import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: z.string().max(25).optional().default(''),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  rememberMe: z.boolean().optional().default(true),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(128),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10),
  password: z.string().min(8).max(128),
});

export const addressSchema = z.object({
  label: z.string().max(40).optional().default('Home'),
  fullName: z.string().min(2).max(120),
  phone: z.string().min(6).max(25),
  line1: z.string().min(3).max(200),
  line2: z.string().max(200).optional().default(''),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
  pincode: z.string().min(4).max(12),
  country: z.string().max(60).optional().default('India'),
  isDefault: z.boolean().optional().default(false),
});

export const categorySchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(120).optional(),
  description: z.string().max(1000).optional().default(''),
  parentCategory: z.string().nullable().optional().default(null),
  displayOrder: z.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  seoTitle: z.string().max(160).optional().default(''),
  seoDescription: z.string().max(320).optional().default(''),
  image: z
    .object({
      url: z.string(),
      publicId: z.string().optional().default(''),
    })
    .nullable()
    .optional(),
});

export const productSchema = z.object({
  name: z.string().min(2).max(180),
  slug: z.string().min(2).max(200).optional(),
  sku: z.string().min(2).max(60).optional(),
  mainCategory: z.string().min(1),
  subcategory: z.string().nullable().optional().default(null),
  shortDescription: z.string().max(320).optional().default(''),
  description: z.string().optional().default(''),
  regularPrice: z.number().nonnegative(),
  salePrice: z.number().nonnegative().nullable().optional().default(null),
  sellingUnit: z
    .enum(['meter', 'piece', 'pack', 'scoop', 'roll', 'gram', 'kilogram', 'other'])
    .default('meter'),
  customUnitLabel: z.string().max(40).optional().default(''),
  material: z.string().max(160).optional().default(''),
  fabricWidth: z.string().max(120).optional().default(''),
  color: z.string().max(80).optional().default(''),
  colorHex: z.string().max(20).optional().default(''),
  pattern: z.string().max(100).optional().default(''),
  careInstructions: z.string().max(500).optional().default(''),
  stockQuantity: z.number().nonnegative().default(0),
  minOrderQuantity: z.number().positive().default(1),
  quantityIncrement: z.number().positive().optional(),
  lowStockThreshold: z.number().nonnegative().default(5),
  hasVariants: z.boolean().optional().default(false),
  isFeatured: z.boolean().optional().default(false),
  isNewArrival: z.boolean().optional().default(false),
  isTrending: z.boolean().optional().default(false),
  isDyeable: z.boolean().optional().default(false),
  hasWatermark: z.boolean().optional().default(false),
  isVisible: z.boolean().optional().default(true),
  status: z.enum(['draft', 'published', 'archived']).optional().default('published'),
  seoTitle: z.string().max(160).optional().default(''),
  seoDescription: z.string().max(320).optional().default(''),
  images: z
    .array(
      z.object({
        url: z
          .string()
          .min(1)
          .refine((u) => !u.startsWith('blob:'), 'Temporary blob URLs cannot be saved'),
        publicId: z.string().optional().default(''),
        isPrimary: z.boolean().optional().default(false),
        order: z.number().int().optional().default(0),
      })
    )
    .optional(),
  colorVariants: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        hex: z.string().max(20).optional().default('#F4EFE6'),
        images: z
          .array(
            z.object({
              url: z
                .string()
                .min(1)
                .refine((u) => !u.startsWith('blob:'), 'Temporary blob URLs cannot be saved'),
              publicId: z.string().optional().default(''),
              isPrimary: z.boolean().optional().default(false),
              order: z.number().int().optional().default(0),
            })
          )
          .optional()
          .default([]),
      })
    )
    .optional()
    .default([]),
});

export const variantSchema = z.object({
  sku: z.string().min(2).max(60),
  attributes: z.object({
    color: z.string().optional().default(''),
    colorHex: z.string().optional().default(''),
    material: z.string().optional().default(''),
    fabricWidth: z.string().optional().default(''),
    pattern: z.string().optional().default(''),
    packSize: z.string().optional().default(''),
  }),
  price: z.number().nonnegative(),
  stockQuantity: z.number().nonnegative().default(0),
  image: z
    .object({
      url: z.string().optional().default(''),
      publicId: z.string().optional().default(''),
    })
    .optional(),
  isActive: z.boolean().optional().default(true),
});

export const cartItemInputSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().nullable().optional().default(null),
  quantity: z.number().positive(),
  selectedColor: z.string().optional().default(''),
});

export const checkoutSchema = z.object({
  customerName: z.string().min(2).max(120),
  customerEmail: z.string().email(),
  customerPhone: z.string().min(6).max(25),
  shippingAddress: addressSchema,
  billingAddress: addressSchema.optional(),
  paymentMethod: z.enum(['cod', 'razorpay', 'whatsapp']),
  shippingMethod: z.string().optional().default('standard'),
  couponCode: z.string().optional().default(''),
  notes: z.string().max(500).optional().default(''),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantId: z.string().nullable().optional().default(null),
        quantity: z.number().positive(),
      })
    )
    .optional(),
});

export const couponSchema = z.object({
  code: z.string().min(2).max(40),
  description: z.string().max(240).optional().default(''),
  type: z.enum(['percentage', 'fixed']),
  value: z.number().positive(),
  minOrderAmount: z.number().nonnegative().optional().default(0),
  maxDiscountAmount: z.number().nonnegative().nullable().optional().default(null),
  validFrom: z.string().or(z.date()),
  validUntil: z.string().or(z.date()),
  usageLimit: z.number().int().positive().nullable().optional().default(null),
  perCustomerLimit: z.number().int().positive().optional().default(1),
  applicableProducts: z.array(z.string()).optional().default([]),
  applicableCategories: z.array(z.string()).optional().default([]),
  isActive: z.boolean().optional().default(true),
});

export const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(140).optional().default(''),
  comment: z.string().min(3).max(2000),
});
