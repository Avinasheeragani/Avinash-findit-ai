import bcrypt from 'bcryptjs';
import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/environment.js';
import { repos } from '../models/index.js';
import { normalizeAnswer, tokenize } from '../utils/similarityCalculator.js';
import { logger } from '../utils/logger.js';

function createGeminiClient() {
  if (!env.geminiApiKey) return null;
  return new GoogleGenAI({
    apiKey: env.geminiApiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export async function generatePrivateQuestions(lostItem) {
  const ai = createGeminiClient();
  const category = lostItem.category || 'Other';
  const title = lostItem.itemName || 'item';

  const fallback = () => {
    if (category === 'Wallets') {
      return {
        mode: 'DEMO',
        questions: [
          { id: 'q1', question: 'Describe any unique card, transit pass, or receipt stored inside the wallet.', hint: 'Be specific without guessing.' },
          { id: 'q2', question: 'Mention any embossed initials, monogram, or inner lining wear.', hint: 'Exact letters or placement.' },
          { id: 'q3', question: 'What specific pocket or compartment held your primary ID or transit card?', hint: 'Slot position or side.' },
        ],
      };
    }
    if (category === 'Electronics') {
      return {
        mode: 'DEMO',
        questions: [
          { id: 'q1', question: 'Describe any sticker, engraving, or custom mark on the device chassis or case.', hint: 'Mention placement and shape.' },
          { id: 'q2', question: 'Provide the last 4 characters of the serial number or custom Bluetooth pairing name.', hint: 'Checked privately.' },
          { id: 'q3', question: 'Describe the lock-screen wallpaper or a specific accessory kept with the device.', hint: 'Only the owner would know.' },
        ],
      };
    }
    return {
      mode: 'DEMO',
      questions: [
        { id: 'q1', question: `What unique hidden mark, sticker, or inscription is on your ${title}?`, hint: 'Never revealed publicly.' },
        { id: 'q2', question: 'Describe any dent, scratch, or internal item visible only upon close inspection.', hint: 'Include exact position.' },
        { id: 'q3', question: 'Where precisely inside the building were you seated or standing when last seen?', hint: 'Table, floor, or landmark.' },
      ],
    };
  };

  if (!ai) return fallback();

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Generate 3 private ownership verification questions for a lost "${title}" (${category}). Protected hidden facts: "${lostItem.hiddenIdentifyingCharacteristics || ''}". Brand: "${lostItem.brand || 'unspecified'}". SECURITY REQUIREMENT: NEVER reveal, quote, or hint at the hidden facts inside the question text.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  question: { type: Type.STRING },
                  hint: { type: Type.STRING },
                },
                required: ['id', 'question', 'hint'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });
    const parsed = JSON.parse((response.text ?? '{}').trim());
    if (Array.isArray(parsed.questions) && parsed.questions.length > 0) {
      return {
        mode: 'LIVE_AI',
        questions: parsed.questions.slice(0, 3),
      };
    }
  } catch (err) {
    logger.warn('Gemini question generation fallback triggered', { err: err.message });
  }
  return fallback();
}

export async function buildExpectedHashes(lostItem) {
  const rawSecret = lostItem.hiddenIdentifyingCharacteristics || '';
  const keywords = Array.from(
    new Set(
      tokenize(`${rawSecret} ${lostItem.brand || ''} ${lostItem.location || ''}`)
    )
  ).slice(0, 12);

  const hashes = [];
  for (const kw of keywords.slice(0, 6)) {
    const normalized = normalizeAnswer(kw);
    if (normalized) {
      hashes.push(await bcrypt.hash(normalized, 6));
    }
  }
  return { expectedAnswerHashes: hashes, expectedKeywords: keywords };
}

export async function evaluateSubmittedAnswers({ lostItem, expectedAnswerHashes = [], expectedKeywords = [], submittedAnswers = {} }) {
  const combinedSubmitted = Object.values(submittedAnswers).map(normalizeAnswer).join(' ');
  const submittedTokens = Array.from(new Set(tokenize(combinedSubmitted)));

  let hashMatches = 0;
  for (const hash of expectedAnswerHashes) {
    for (const token of submittedTokens) {
      if (await bcrypt.compare(token, hash)) {
        hashMatches += 1;
        break;
      }
    }
  }

  let keywordMatches = 0;
  for (const kw of expectedKeywords) {
    if (combinedSubmitted.includes(normalizeAnswer(kw))) {
      keywordMatches += 1;
    }
  }

  const totalRefs = Math.max(1, Math.min(expectedKeywords.length || expectedAnswerHashes.length || 4, 6));
  const bestHits = Math.max(hashMatches, keywordMatches);
  const baseRatio = bestHits / totalRefs;
  const detailBonus = combinedSubmitted.length > 35 ? 0.18 : 0;
  const deterministicScore = Math.min(98, Math.max(15, Math.round((baseRatio * 0.8 + detailBonus) * 100)));

  const ai = createGeminiClient();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Evaluate claimant answers against confidential item traits without ever revealing the secret traits. Protected traits: "${lostItem.hiddenIdentifyingCharacteristics || ''}". Brand: "${lostItem.brand || ''}". Submitted answers: ${JSON.stringify(submittedAnswers)}. Return score (0-100), recommendation ("recommend_admin_review", "needs_clarification", or "insufficient_match"), and 2 concise neutral notes for an administrator.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score: { type: Type.INTEGER },
              recommendation: { type: Type.STRING },
              notes: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['score', 'recommendation', 'notes'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      return {
        score: Math.max(0, Math.min(100, Number(parsed.score) || deterministicScore)),
        recommendation: ['recommend_admin_review', 'needs_clarification', 'insufficient_match'].includes(parsed.recommendation)
          ? parsed.recommendation
          : 'needs_clarification',
        notes: Array.isArray(parsed.notes) ? parsed.notes : ['Queued for administrator review.'],
        mode: 'LIVE_AI',
      };
    } catch (err) {
      logger.warn('Gemini answer evaluation fallback triggered', { err: err.message });
    }
  }

  const recommendation =
    deterministicScore >= 65
      ? 'recommend_admin_review'
      : deterministicScore >= 40
        ? 'needs_clarification'
        : 'insufficient_match';

  return {
    score: deterministicScore,
    recommendation,
    notes: [
      `Checked ${Object.keys(submittedAnswers).length} verification answers against hashed confidential traits.`,
      deterministicScore >= 65
        ? 'Strong ownership trait alignment; escalated to Administrator for final release.'
        : 'Partial or low alignment detected; Administrator inspection required before any handover.',
    ],
    mode: 'DEMO',
  };
}

export function sanitizeVerificationForClient(verificationDoc) {
  if (!verificationDoc) return null;
  const { expectedAnswerHashes, expectedKeywords, ...safe } = verificationDoc;
  return safe;
}
