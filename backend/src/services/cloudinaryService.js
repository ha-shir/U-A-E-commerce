import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { Product } from '../models/Product.js';
import { ProductVariant } from '../models/ProductVariant.js';
import { Category } from '../models/Category.js';
import { Banner } from '../models/Banner.js';
import { Collection } from '../models/Collection.js';
import { HomepageSection } from '../models/HomepageSection.js';
import { Settings } from '../models/Settings.js';
import { ApiError } from '../utils/apiResponse.js';

export async function uploadBufferToCloudinary(buffer, folder = 'maison-etoffe/general') {
  if (!isCloudinaryConfigured) {
    throw new ApiError(
      503,
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
      'CLOUDINARY_UNCONFIGURED'
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(new ApiError(502, `Cloudinary upload failed: ${error.message}`));
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
        });
      }
    );
    stream.end(buffer);
  });
}

export async function isPublicIdReferenced(publicId) {
  if (!publicId) return false;
  const checks = await Promise.all([
    Product.exists({ 'images.publicId': publicId }),
    ProductVariant.exists({ 'image.publicId': publicId }),
    Category.exists({ 'image.publicId': publicId }),
    Banner.exists({ $or: [{ 'desktopImage.publicId': publicId }, { 'mobileImage.publicId': publicId }] }),
    Collection.exists({ 'image.publicId': publicId }),
    HomepageSection.exists({ 'image.publicId': publicId }),
    Settings.exists({ $or: [{ 'logo.publicId': publicId }, { 'favicon.publicId': publicId }] }),
  ]);
  return checks.some(Boolean);
}

export async function safeDeleteCloudinaryImage(publicId) {
  if (!publicId || !isCloudinaryConfigured) return { deleted: false, reason: 'skipped' };
  const inUse = await isPublicIdReferenced(publicId);
  if (inUse) return { deleted: false, reason: 'still_referenced' };

  await cloudinary.uploader.destroy(publicId);
  return { deleted: true };
}
