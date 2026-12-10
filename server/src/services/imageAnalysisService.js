import fs from 'fs';
import path from 'path';
import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/environment.js';
import { UPLOADS_DIR } from '../middleware/uploadMiddleware.js';
import { logger } from '../utils/logger.js';

function createGeminiClient() {
  if (!env.geminiApiKey) return null;
  return new GoogleGenAI({
    apiKey: env.geminiApiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function deterministicImageFallback(hintTitle = '', categoryHint = 'Other', colourHint = '') {
  const lower = `${hintTitle} ${categoryHint}`.toLowerCase();
  let category = categoryHint || 'Other';
  let color = colourHint || 'Charcoal';
  let object = 'Personal belonging';
  let features = ['Compact form factor', 'Distinctive surface finish'];
  let brand = null;

  if (lower.includes('wallet')) {
    category = 'Wallets';
    color = colourHint || 'Black';
    object = 'Leather bifold wallet';
    features = ['Rectangular', 'Pebbled leather texture', 'Stitched perimeter'];
    brand = 'Classic Leathercraft';
  } else if (lower.includes('bottle') || lower.includes('flask')) {
    category = 'Accessories';
    color = colourHint || 'Cobalt Blue';
    object = 'Insulated stainless steel water bottle';
    features = ['Cylindrical body', 'Powder-coated finish', 'Screw loop lid'];
    brand = 'Hydro-Core';
  } else if (lower.includes('laptop') || lower.includes('ultrabook')) {
    category = 'Electronics';
    color = colourHint || 'Silver';
    object = 'Slim aluminum ultrabook laptop';
    features = ['Brushed aluminum lid', 'Backlit chiclet keyboard', 'Dual USB-C ports'];
    brand = 'Lumina Ultrabook 14';
  } else if (lower.includes('backpack') || lower.includes('bag')) {
    category = 'Bags';
    color = colourHint || 'Matte Black';
    object = 'Technical commuter backpack';
    features = ['Diagonal front zipper', 'Front D-ring clip', 'Padded straps'];
    brand = 'Aegis';
  } else if (lower.includes('earbud') || lower.includes('pod')) {
    category = 'Electronics';
    color = colourHint || 'Charcoal';
    object = 'Wireless earbuds charging case';
    features = ['Matte charging cradle', 'Front status LED'];
    brand = 'Aether Audio';
  } else if (lower.includes('id') || lower.includes('card')) {
    category = 'Identity Cards';
    color = colourHint || 'White & Navy';
    object = 'University smart ID card';
    features = ['CR80 PVC card', 'Campus crest print'];
    brand = 'Northbridge SmartID';
  } else if (lower.includes('calc')) {
    category = 'Electronics';
    color = colourHint || 'Graphite';
    object = 'Scientific calculator';
    features = ['Multi-line LCD', 'Solar panel strip'];
    brand = 'Casio fx-991EX';
  } else if (lower.includes('book') || lower.includes('textbook')) {
    category = 'Books';
    color = colourHint || 'Navy Blue';
    object = 'Academic textbook';
    features = ['Hardcover spine', 'Printed cover lettering'];
    brand = 'Academic Press';
  }

  return {
    category,
    color,
    object,
    features,
    brand,
    analysisMode: 'DEMO',
    summary: `DEMO analysis: identified ${object} (${color}) in ${category}.`,
  };
}

export async function analyzeItemImage({
  imagePath,
  imageBase64,
  mimeType = 'image/jpeg',
  hintTitle = '',
  categoryHint = 'Other',
  colourHint = '',
}) {
  const ai = createGeminiClient();

  let base64Data = '';
  let resolvedMime = mimeType;

  if (imageBase64 && typeof imageBase64 === 'string') {
    base64Data = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
  } else if (imagePath && typeof imagePath === 'string') {
    try {
      const filename = path.basename(imagePath);
      const resolvedPath = path.resolve(UPLOADS_DIR, filename);
      if (resolvedPath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolvedPath)) {
        base64Data = fs.readFileSync(resolvedPath).toString('base64');
        if (filename.endsWith('.png')) resolvedMime = 'image/png';
        if (filename.endsWith('.webp')) resolvedMime = 'image/webp';
      }
    } catch (err) {
      logger.warn('Could not read uploaded image for vision analysis', { err: err.message });
    }
  }

  if (!ai || !base64Data) {
    return deterministicImageFallback(hintTitle, categoryHint, colourHint);
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: resolvedMime.startsWith('image/') ? resolvedMime : 'image/jpeg',
              data: base64Data,
            },
          },
          {
            text: `Analyze this lost/found item photograph (${hintTitle || 'unspecified'}). Return JSON with: category (one of Electronics, Wallets, Identity Cards, Books, Bags, Keys, Clothing, Accessories, Other), color (main visible colour), object (short object name), features (array of 3-5 visible shape/texture characteristics), brand (visible brand/model string or null if none), and summary (1 sentence).`,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            category: { type: Type.STRING },
            color: { type: Type.STRING },
            object: { type: Type.STRING },
            features: { type: Type.ARRAY, items: { type: Type.STRING } },
            brand: { type: Type.STRING, nullable: true },
            summary: { type: Type.STRING },
          },
          required: ['category', 'color', 'object', 'features', 'summary'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{}').trim());
    return {
      category: parsed.category || categoryHint || 'Other',
      color: parsed.color || colourHint || 'Unknown',
      object: parsed.object || hintTitle || 'Personal item',
      features: Array.isArray(parsed.features) ? parsed.features : [],
      brand: parsed.brand || null,
      analysisMode: 'LIVE_AI',
      summary: parsed.summary || 'Gemini Vision visual feature extraction completed.',
    };
  } catch (err) {
    logger.warn('Gemini Vision request failed; falling back to DEMO analysis', { err: err.message });
    return deterministicImageFallback(hintTitle, categoryHint, colourHint);
  }
}
