import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/environment.js';
import { tokenize } from '../utils/similarityCalculator.js';
import { logger } from '../utils/logger.js';

function createGeminiClient() {
  if (!env.geminiApiKey) return null;
  return new GoogleGenAI({
    apiKey: env.geminiApiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

export async function runDescriptionAnalyst(context) {
  const start = Date.now();
  const { subjectItem } = context;
  const ai = createGeminiClient();

  const fallback = () => {
    const keywords = Array.from(
      new Set(
        tokenize(
          `${subjectItem.itemName} ${subjectItem.description} ${subjectItem.category} ${subjectItem.colour} ${subjectItem.brand || ''}`
        )
      )
    ).slice(0, 12);

    const conflicts = [];
    const descLower = (subjectItem.description || '').toLowerCase();
    const colorLower = (subjectItem.colour || '').toLowerCase();
    const palette = ['black', 'blue', 'silver', 'white', 'red', 'brown', 'green'];
    const mentioned = palette.find((c) => descLower.includes(c));
    if (mentioned && colorLower && !colorLower.includes(mentioned)) {
      conflicts.push(`Colour field (${subjectItem.colour}) differs from text (${mentioned}).`);
    }

    return {
      mode: 'DEMO',
      keywords,
      extractedTraits: [
        `Category: ${subjectItem.category}`,
        `Colour: ${subjectItem.colour}`,
        `Brand: ${subjectItem.brand || 'Unspecified'}`,
      ],
      conflicts,
      summary: `DEMO NLP extracted ${keywords.length} descriptors with ${conflicts.length} conflict(s).`,
    };
  };

  let result;
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this lost/found item description. Title: "${subjectItem.itemName}". Category: "${subjectItem.category}". Colour: "${subjectItem.colour}". Brand: "${subjectItem.brand || ''}". Description: "${subjectItem.description}". Extract up to 10 keywords, 3-4 traits, any conflicting details between fields, and a 1-sentence summary.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
              extractedTraits: { type: Type.ARRAY, items: { type: Type.STRING } },
              conflicts: { type: Type.ARRAY, items: { type: Type.STRING } },
              summary: { type: Type.STRING },
            },
            required: ['keywords', 'extractedTraits', 'conflicts', 'summary'],
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      result = {
        mode: 'LIVE_AI',
        keywords: Array.isArray(parsed.keywords) ? parsed.keywords : [],
        extractedTraits: Array.isArray(parsed.extractedTraits) ? parsed.extractedTraits : [],
        conflicts: Array.isArray(parsed.conflicts) ? parsed.conflicts : [],
        summary: parsed.summary || 'Gemini description analysis completed.',
      };
    } catch (err) {
      logger.warn('Description Analyst fallback triggered', { err: err.message });
      result = fallback();
    }
  } else {
    result = fallback();
  }

  return {
    agentName: 'Description Analyst',
    mode: result.mode,
    executionTimeMs: Date.now() - start,
    output: result,
    inputSummary: `Text length: ${(subjectItem.description || '').length} chars`,
    outputSummary: result.summary,
  };
}
