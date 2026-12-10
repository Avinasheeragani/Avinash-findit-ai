import { Router } from 'express';
import { z } from 'zod';
import {
  createLostItem,
  deleteLostItem,
  getLostItemById,
  getLostItems,
  getMyLostItems,
  updateLostItem,
} from '../controllers/lostItemController.js';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';
import { validateBody } from '../middleware/validationMiddleware.js';

const router = Router();

const createLostSchema = z.object({
  itemName: z.string().min(2).max(140),
  category: z.enum([
    'Electronics',
    'Wallets',
    'Identity Cards',
    'Books',
    'Bags',
    'Keys',
    'Clothing',
    'Accessories',
    'Other',
  ]),
  description: z.string().min(5).max(2000),
  colour: z.string().min(1).max(60),
  brand: z.string().max(100).optional(),
  dateLost: z.string().min(4),
  approximateTime: z.string().optional(),
  location: z.string().min(2).max(200),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  hiddenIdentifyingCharacteristics: z.string().min(4).max(1000),
  contactInfo: z.string().max(120).optional(),
  imageUrl: z.string().optional(),
  imageBase64: z.string().optional(),
  mimeType: z.string().optional(),
});

const updateLostSchema = z.object({
  itemName: z.string().min(2).max(140).optional(),
  category: z
    .enum([
      'Electronics',
      'Wallets',
      'Identity Cards',
      'Books',
      'Bags',
      'Keys',
      'Clothing',
      'Accessories',
      'Other',
    ])
    .optional(),
  description: z.string().min(5).max(2000).optional(),
  colour: z.string().min(1).max(60).optional(),
  brand: z.string().max(100).optional(),
  dateLost: z.string().min(4).optional(),
  approximateTime: z.string().optional(),
  location: z.string().min(2).max(200).optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  hiddenIdentifyingCharacteristics: z.string().min(4).max(1000).optional(),
  contactInfo: z.string().max(120).optional(),
  status: z
    .enum([
      'Report Submitted',
      'AI Investigation Active',
      'Potential Match Found',
      'Ownership Verification',
      'Administrator Review',
      'Recovery Approved',
      'Item Returned',
    ])
    .optional(),
  flagged: z.boolean().optional(),
});

router.get('/', optionalAuth, getLostItems);
router.get('/my-reports', requireAuth, getMyLostItems);
router.get('/:id', optionalAuth, getLostItemById);
router.post(
  '/',
  requireAuth,
  uploadImage.single('image'),
  validateBody(createLostSchema),
  createLostItem
);
router.put('/:id', requireAuth, validateBody(updateLostSchema), updateLostItem);
router.delete('/:id', requireAuth, deleteLostItem);

export default router;
