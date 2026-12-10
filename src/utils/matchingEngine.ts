import type {
  CampusLocation,
  LostFoundItem,
  MatchBreakdown,
  MatchResult,
  MatchWeights,
} from '../types/findit';

export const DEFAULT_MATCH_WEIGHTS: MatchWeights = {
  image: 30,
  description: 20,
  category: 15,
  color: 10,
  location: 10,
  datetime: 10,
  brand: 5,
};

export function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

function tokenize(text: string): string[] {
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'near', 'from', 'that', 'this', 'have',
    'lost', 'found', 'item', 'inside', 'around', 'very', 'some', 'was',
  ]);
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));
}

function jaccardSimilarity(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) return 0.5;
  if (a.length === 0 || b.length === 0) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  let intersection = 0;
  setA.forEach((token) => {
    if (setB.has(token)) intersection += 1;
  });
  const union = new Set([...a, ...b]).size;
  return union === 0 ? 0 : intersection / union;
}

function computeColorSimilarity(colorA: string, colorB: string): number {
  const a = colorA.toLowerCase().trim();
  const b = colorB.toLowerCase().trim();
  if (!a || !b) return 0.4;
  if (a === b || a.includes(b) || b.includes(a)) return 1.0;

  const colorFamilies: string[][] = [
    ['black', 'charcoal', 'graphite', 'dark', 'onyx', 'obsidian'],
    ['blue', 'navy', 'cobalt', 'royal', 'cyan', 'teal'],
    ['silver', 'gray', 'grey', 'aluminum', 'space gray', 'metallic'],
    ['white', 'ivory', 'cream', 'off-white'],
    ['brown', 'tan', 'leather', 'beige', 'camel'],
    ['red', 'crimson', 'maroon', 'burgundy'],
  ];

  for (const family of colorFamilies) {
    const inA = family.some((c) => a.includes(c));
    const inB = family.some((c) => b.includes(c));
    if (inA && inB) return 0.85;
  }
  return 0.12;
}

function computeBrandSimilarity(brandA: string, brandB: string): number {
  const a = brandA.toLowerCase().trim();
  const b = brandB.toLowerCase().trim();
  if (!a || !b || a === 'unknown' || b === 'unknown' || a === 'unbranded' || b === 'unbranded') {
    return 0.45;
  }
  if (a === b) return 1.0;
  if (a.includes(b) || b.includes(a)) return 0.9;
  const tokensA = tokenize(a);
  const tokensB = tokenize(b);
  return Math.min(1, jaccardSimilarity(tokensA, tokensB) * 1.6);
}

function computeDateTimeSimilarity(dateA: string, timeA: string, dateB: string, timeB: string): number {
  const tA = new Date(`${dateA}T${timeA || '12:00'}`).getTime();
  const tB = new Date(`${dateB}T${timeB || '12:00'}`).getTime();
  if (Number.isNaN(tA) || Number.isNaN(tB)) {
    return dateA === dateB ? 0.9 : 0.4;
  }
  const diffHours = Math.abs(tA - tB) / (1000 * 60 * 60);
  if (diffHours <= 4) return 1.0;
  if (diffHours <= 24) return 0.88;
  if (diffHours <= 72) return 0.68;
  if (diffHours <= 168) return 0.45;
  return 0.2;
}

function computeImageSimilarity(lost: LostFoundItem, found: LostFoundItem): number {
  const lostKeywords = [
    ...(lost.imageAnalysis?.keywords || []),
    ...(lost.imageAnalysis?.primaryColors || []),
    ...(lost.imageAnalysis?.identifyingCharacteristics || []),
    lost.title,
    lost.color,
  ]
    .join(' ')
    .toLowerCase();
  const foundKeywords = [
    ...(found.imageAnalysis?.keywords || []),
    ...(found.imageAnalysis?.primaryColors || []),
    ...(found.imageAnalysis?.identifyingCharacteristics || []),
    found.title,
    found.color,
  ]
    .join(' ')
    .toLowerCase();

  const sim = jaccardSimilarity(tokenize(lostKeywords), tokenize(foundKeywords));
  const categoryBoost = lost.category === found.category ? 0.35 : 0;
  const sameAssetBonus = lost.imageUrl && found.imageUrl && lost.imageUrl === found.imageUrl ? 0.25 : 0;
  return Math.min(1, Math.max(0.1, sim * 0.95 + categoryBoost + sameAssetBonus));
}

export function evaluateMatchPair(
  lost: LostFoundItem,
  found: LostFoundItem,
  weights: MatchWeights,
  locations: CampusLocation[]
): MatchResult {
  const locA = locations.find((l) => l.id === lost.locationId);
  const locB = locations.find((l) => l.id === found.locationId);

  const distanceMeters =
    locA && locB ? haversineMeters(locA.lat, locA.lng, locB.lat, locB.lng) : 350;

  const imageSim = computeImageSimilarity(lost, found);
  const descSim = Math.min(
    1,
    jaccardSimilarity(
      tokenize(`${lost.title} ${lost.description} ${lost.brandModel}`),
      tokenize(`${found.title} ${found.description} ${found.brandModel}`)
    ) * 1.45 + (lost.category === found.category ? 0.25 : 0)
  );
  const categorySim = lost.category === found.category ? 1.0 : 0.1;
  const colorSim = computeColorSimilarity(lost.color, found.color);
  const locationSim =
    lost.locationId === found.locationId
      ? 1.0
      : distanceMeters <= 150
        ? 0.88
        : distanceMeters <= 350
          ? 0.65
          : 0.28;
  const datetimeSim = computeDateTimeSimilarity(lost.date, lost.time, found.date, found.time);
  const brandSim = computeBrandSimilarity(lost.brandModel, found.brandModel);

  const totalWeight =
    weights.image +
    weights.description +
    weights.category +
    weights.color +
    weights.location +
    weights.datetime +
    weights.brand || 100;

  const breakdown: MatchBreakdown = {
    image: Math.round(imageSim * 100),
    description: Math.round(descSim * 100),
    category: Math.round(categorySim * 100),
    color: Math.round(colorSim * 100),
    location: Math.round(locationSim * 100),
    datetime: Math.round(datetimeSim * 100),
    brand: Math.round(brandSim * 100),
  };

  const weightedScore =
    (imageSim * weights.image +
      descSim * weights.description +
      categorySim * weights.category +
      colorSim * weights.color +
      locationSim * weights.location +
      datetimeSim * weights.datetime +
      brandSim * weights.brand) /
    totalWeight;

  const confidenceScore = Math.max(1, Math.min(99, Math.round(weightedScore * 100)));

  const matchingTraits: string[] = [];
  const differences: string[] = [];

  if (categorySim >= 0.9) {
    matchingTraits.push(`Category aligned (${lost.category})`);
  } else {
    differences.push(`Category mismatch (${lost.category} vs ${found.category})`);
  }

  if (colorSim >= 0.75) {
    matchingTraits.push(`Colour match (${lost.color} / ${found.color})`);
  } else {
    differences.push(`Colour variance (${lost.color} vs ${found.color})`);
  }

  if (locationSim >= 0.8) {
    matchingTraits.push(
      lost.locationId === found.locationId
        ? `Same campus zone (${lost.locationName})`
        : `Nearby campus zones (~${distanceMeters}m apart)`
    );
  } else {
    differences.push(`Reported ${distanceMeters}m apart across campus`);
  }

  if (datetimeSim >= 0.8) {
    matchingTraits.push(`Timeline aligns (${lost.date} / ${found.date})`);
  } else {
    differences.push(`Timeline gap (${lost.date} vs ${found.date})`);
  }

  if (descSim >= 0.55) {
    matchingTraits.push('High keyword overlap in visual & item descriptions');
  } else {
    differences.push('Distinct wording in public descriptions');
  }

  if (brandSim >= 0.8) {
    matchingTraits.push(`Brand/model consistent (${lost.brandModel || found.brandModel})`);
  }

  const explanation =
    confidenceScore >= 80
      ? `Strong multi-signal alignment across ${matchingTraits.length} dimensions. Recommend private ownership verification before any handover.`
      : confidenceScore >= 55
        ? `Moderate similarity detected (${distanceMeters}m spatial delta). Verification questions advised to resolve ambiguity.`
        : `Low overall signal overlap; retained for manual review if additional details emerge.`;

  return {
    id: `match_${lost.id}_${found.id}`,
    lostItemId: lost.id,
    foundItemId: found.id,
    confidenceScore,
    breakdown,
    matchingTraits,
    differences,
    explanation,
    distanceMeters,
    createdAt: new Date().toISOString(),
  };
}

export function generateAllMatches(
  items: LostFoundItem[],
  weights: MatchWeights,
  locations: CampusLocation[],
  minScore = 45
): MatchResult[] {
  const lostItems = items.filter((i) => i.reportType === 'lost' && !i.flagged);
  const foundItems = items.filter((i) => i.reportType === 'found' && !i.flagged);
  const results: MatchResult[] = [];

  for (const lost of lostItems) {
    for (const found of foundItems) {
      const match = evaluateMatchPair(lost, found, weights, locations);
      if (match.confidenceScore >= minScore) {
        results.push(match);
      }
    }
  }

  return results.sort((a, b) => b.confidenceScore - a.confidenceScore);
}
