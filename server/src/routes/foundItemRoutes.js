import { Router } from 'express';
import { z } from 'zod';
import {
  createFoundItem,
  deleteFoundItem,
  getFoundItemById,
  getFoundItems,
  getMyFoundItems,
  updateFoundItem,
} from '../controllers/foundItemController.js';
import { optionalAuth, requireAuth } from '../middleware/authMiddleware.js';
import { uploadImage } from '../middleware/uploadMiddleware.js';
import { validateBody } from '../middleware/validationMiddleware.js';

const router = Router();

const createFoundSchema = z.object({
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
  dateFound: z.string().min(4),
  approximateTime: z.string().optional(),
  location: z.string().min(2).max(200),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  currentStorageLocation: z.string().min(2).max(200),
  privateFinderNotes: z.string().max(1000).optional(),
  imageUrl: z.string().optional(),
  imageBase64: z.string().optional(),
  mimeType: z.string().optional(),
});

const updateFoundSchema = z.object({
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
  dateFound: z.string().min(4).optional(),
  approximateTime: z.string().optional(),
  location: z.string().min(2).max(200).optional(),
  latitude: z.coerce.number().optional(),
  longitude: z.coerce.number().optional(),
  currentStorageLocation: z.string().min(2).max(200).optional(),
  privateFinderNotes: z.string().max(1000).optional(),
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

router.get('/', optionalAuth, getFoundItems);
router.get('/my-reports', requireAuth, getMyFoundItems);
router.get('/:id', optionalAuth, getFoundItemById);
router.post(
  '/',
  requireAuth,
  uploadImage.single('image'),
  validateBody(createFoundSchema),
  createFoundItem
);
router.put('/:id', requireAuth, validateBody(updateFoundSchema), updateFoundItem);
router.delete('/:id', requireAuth, deleteFoundItem);

export default router;
