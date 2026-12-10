const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'near', 'from', 'that', 'this', 'have',
  'lost', 'found', 'item', 'inside', 'around', 'very', 'some', 'was',
  'are', 'left', 'desk', 'table', 'campus',
]);

export function tokenize(text = '') {
  return String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

export function jaccardSimilarity(tokensA, tokensB) {
  if (!tokensA.length && !tokensB.length) return 0.45;
  if (!tokensA.length || !tokensB.length) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  setA.forEach((t) => {
    if (setB.has(t)) intersection += 1;
  });
  const union = new Set([...tokensA, ...tokensB]).size;
  return union === 0 ? 0 : intersection / union;
}

export function compareImageSimilarity(lostItem, foundItem) {
  const lostTokens = tokenize(
    [
      lostItem.imageAnalysis?.object || '',
      lostItem.imageAnalysis?.category || '',
      ...(lostItem.imageAnalysis?.features || []),
      lostItem.imageAnalysis?.color || '',
      lostItem.itemName || '',
    ].join(' ')
  );
  const foundTokens = tokenize(
    [
      foundItem.imageAnalysis?.object || '',
      foundItem.imageAnalysis?.category || '',
      ...(foundItem.imageAnalysis?.features || []),
      foundItem.imageAnalysis?.color || '',
      foundItem.itemName || '',
    ].join(' ')
  );

  const jaccard = jaccardSimilarity(lostTokens, foundTokens);
  const sameCat =
    (lostItem.category || '').toLowerCase() === (foundItem.category || '').toLowerCase()
      ? 0.35
      : 0;
  const sameImg =
    lostItem.imageUrl && foundItem.imageUrl && lostItem.imageUrl === foundItem.imageUrl
      ? 0.25
      : 0;

  return Math.min(1, Math.max(0.1, jaccard * 0.9 + sameCat + sameImg));
}

export function compareDescriptionSimilarity(lostItem, foundItem) {
  const tokensA = tokenize(`${lostItem.itemName} ${lostItem.description} ${lostItem.brand || ''}`);
  const tokensB = tokenize(`${foundItem.itemName} ${foundItem.description} ${foundItem.brand || ''}`);
  const overlap = jaccardSimilarity(tokensA, tokensB);
  const catBoost =
    (lostItem.category || '').toLowerCase() === (foundItem.category || '').toLowerCase()
      ? 0.22
      : 0;
  return Math.min(1, overlap * 1.45 + catBoost);
}

export function compareCategoryMatch(lostCategory = '', foundCategory = '') {
  const a = lostCategory.trim().toLowerCase();
  const b = foundCategory.trim().toLowerCase();
  if (!a || !b) return 0.3;
  if (a === b) return 1.0;
  if (a.includes(b) || b.includes(a)) return 0.85;
  return 0.1;
}

export function compareColorSimilarity(colorA = '', colorB = '') {
  const a = colorA.trim().toLowerCase();
  const b = colorB.trim().toLowerCase();
  if (!a || !b) return 0.4;
  if (a === b || a.includes(b) || b.includes(a)) return 1.0;

  const families = [
    ['black', 'charcoal', 'graphite', 'dark', 'onyx'],
    ['blue', 'navy', 'cobalt', 'royal', 'cyan', 'teal'],
    ['silver', 'gray', 'grey', 'aluminum', 'metallic', 'space gray'],
    ['white', 'ivory', 'cream', 'off-white'],
    ['brown', 'tan', 'leather', 'beige'],
    ['red', 'crimson', 'maroon', 'burgundy'],
  ];

  for (const fam of families) {
    if (fam.some((c) => a.includes(c)) && fam.some((c) => b.includes(c))) {
      return 0.85;
    }
  }
  return 0.12;
}

export function compareDateTimeSimilarity(dateA, timeA, dateB, timeB) {
  const tA = new Date(`${dateA || ''}T${timeA || '12:00'}`).getTime();
  const tB = new Date(`${dateB || ''}T${timeB || '12:00'}`).getTime();
  if (Number.isNaN(tA) || Number.isNaN(tB)) {
    return dateA && dateA === dateB ? 0.9 : 0.45;
  }
  const diffHours = Math.abs(tA - tB) / (1000 * 60 * 60);
  if (diffHours <= 4) return 1.0;
  if (diffHours <= 24) return 0.88;
  if (diffHours <= 72) return 0.68;
  if (diffHours <= 168) return 0.45;
  return 0.2;
}

export function compareBrandSimilarity(brandA = '', brandB = '') {
  const a = brandA.trim().toLowerCase();
  const b = brandB.trim().toLowerCase();
  if (!a || !b || a === 'unknown' || b === 'unknown' || a === 'unspecified' || b === 'unspecified') {
    return 0.45;
  }
  if (a === b) return 1.0;
  if (a.includes(b) || b.includes(a)) return 0.9;
  return Math.min(1, jaccardSimilarity(tokenize(a), tokenize(b)) * 1.5);
}

export function normalizeAnswer(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
