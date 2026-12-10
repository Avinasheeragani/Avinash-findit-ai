import { repos } from '../models/index.js';
import { calculateLocationScore } from '../utils/distanceCalculator.js';
import {
  compareBrandSimilarity,
  compareCategoryMatch,
  compareColorSimilarity,
  compareDateTimeSimilarity,
  compareDescriptionSimilarity,
  compareImageSimilarity,
} from '../utils/similarityCalculator.js';

export const DEFAULT_WEIGHTS = {
  image: 30,
  description: 20,
  category: 15,
  color: 10,
  location: 10,
  datetime: 10,
  brand: 5,
};

export function scoreItemPair(lostItem, foundItem, weights = DEFAULT_WEIGHTS, mode = 'DEMO') {
  const imageSim = compareImageSimilarity(lostItem, foundItem);
  const descSim = compareDescriptionSimilarity(lostItem, foundItem);
  const categorySim = compareCategoryMatch(lostItem.category, foundItem.category);
  const colorSim = compareColorSimilarity(lostItem.colour, foundItem.colour);
  const locResult = calculateLocationScore(lostItem, foundItem);
  const dateSim = compareDateTimeSimilarity(
    lostItem.dateLost,
    lostItem.approximateTime,
    foundItem.dateFound,
    foundItem.approximateTime
  );
  const brandSim = compareBrandSimilarity(lostItem.brand, foundItem.brand);

  const totalWeight =
    weights.image +
    weights.description +
    weights.category +
    weights.color +
    weights.location +
    weights.datetime +
    weights.brand || 100;

  const weighted =
    (imageSim * weights.image +
      descSim * weights.description +
      categorySim * weights.category +
      colorSim * weights.color +
      locResult.score * weights.location +
      dateSim * weights.datetime +
      brandSim * weights.brand) /
    totalWeight;

  const confidence = Math.max(1, Math.min(99, Math.round(weighted * 100)));

  const matches = [];
  const differences = [];

  if (categorySim >= 0.9) matches.push('Same category');
  else differences.push(`Category differs (${lostItem.category} vs ${foundItem.category})`);

  if (colorSim >= 0.75) matches.push('Similar colour');
  else differences.push(`Colour differs (${lostItem.colour} vs ${foundItem.colour})`);

  if (locResult.nearby) matches.push(`Nearby location (~${locResult.distanceMeters}m)`);
  else differences.push(`Locations ${locResult.distanceMeters}m apart`);

  if (dateSim >= 0.75) matches.push('Compatible date & time');
  else differences.push(`Timeline gap (${lostItem.dateLost} vs ${foundItem.dateFound})`);

  if (descSim >= 0.5) matches.push('Similar description');
  else differences.push('Distinct descriptive wording');

  if (brandSim >= 0.8) matches.push('Consistent brand/model');

  const explanation =
    confidence >= 75
      ? `Strong multi-factor alignment (${matches.slice(0, 3).join(', ')}). Ownership verification required before release.`
      : `Moderate candidate similarity (${locResult.distanceMeters}m distance). Verification required.`;

  return {
    lostItemId: String(lostItem._id),
    foundItemId: String(foundItem._id),
    overallConfidenceScore: confidence,
    imageSimilarityScore: Math.round(imageSim * 100),
    descriptionSimilarityScore: Math.round(descSim * 100),
    categoryScore: Math.round(categorySim * 100),
    colourScore: Math.round(colorSim * 100),
    locationScore: Math.round(locResult.score * 100),
    dateSimilarityScore: Math.round(dateSim * 100),
    brandSimilarityScore: Math.round(brandSim * 100),
    distanceMeters: locResult.distanceMeters,
    matchingTraits: matches,
    differences,
    matchingExplanation: explanation,
    mode,
    recommendation: 'Ownership verification required',
  };
}

export async function upsertMatchRecord(scoredMatch) {
  const existing = await repos.matches.findOne({
    lostItemId: scoredMatch.lostItemId,
    foundItemId: scoredMatch.foundItemId,
  });

  if (existing) {
    return repos.matches.findByIdAndUpdate(existing._id, scoredMatch);
  }
  return repos.matches.create({
    ...scoredMatch,
    status: 'pending',
  });
}

export async function runMatchingForLostItem(lostItem, weights = DEFAULT_WEIGHTS, minScore = 45) {
  const foundItems = await repos.foundItems.find({ flagged: false });
  const saved = [];

  for (const found of foundItems) {
    const scored = scoreItemPair(lostItem, found, weights);
    if (scored.overallConfidenceScore >= minScore) {
      const record = await upsertMatchRecord(scored);
      saved.push(record);
    }
  }
  return saved.sort((a, b) => b.overallConfidenceScore - a.overallConfidenceScore);
}

export async function runMatchingForFoundItem(foundItem, weights = DEFAULT_WEIGHTS, minScore = 45) {
  const lostItems = await repos.lostItems.find({ flagged: false });
  const saved = [];

  for (const lost of lostItems) {
    const scored = scoreItemPair(lost, foundItem, weights);
    if (scored.overallConfidenceScore >= minScore) {
      const record = await upsertMatchRecord(scored);
      saved.push(record);
    }
  }
  return saved.sort((a, b) => b.overallConfidenceScore - a.overallConfidenceScore);
}
