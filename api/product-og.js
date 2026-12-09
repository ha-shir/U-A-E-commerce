import { connectDatabase } from '../backend/src/config/db.js';
import { productOgHandler } from '../backend/src/controllers/productOgController.js';

export default async function handler(req, res) {
  try {
    await connectDatabase();
  } catch {
    // Allow handler API fallback if DB connection fails
  }
  return productOgHandler(req, res);
}
