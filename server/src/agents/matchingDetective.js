import { DEFAULT_WEIGHTS, scoreItemPair, upsertMatchRecord } from '../services/matchingService.js';

export async function runMatchingDetective(context) {
  const start = Date.now();
  const { subjectItem, reportType, candidatePool, weights = DEFAULT_WEIGHTS, minScore = 45 } = context;

  const rankedMatches = [];

  for (const candidate of candidatePool) {
    const lost = reportType === 'lost' ? subjectItem : candidate;
    const found = reportType === 'found' ? subjectItem : candidate;
    const scored = scoreItemPair(lost, found, weights, 'DEMO');

    if (scored.overallConfidenceScore >= minScore) {
      const saved = await upsertMatchRecord(scored);
      rankedMatches.push(saved);
    }
  }

  rankedMatches.sort((a, b) => b.overallConfidenceScore - a.overallConfidenceScore);

  const topScore = rankedMatches[0]?.overallConfidenceScore || 0;

  return {
    agentName: 'Matching Detective',
    mode: 'DEMO',
    executionTimeMs: Date.now() - start,
    output: {
      matches: rankedMatches,
      topConfidence: topScore,
    },
    inputSummary: `Comparing against ${candidatePool.length} opposite-type report(s)`,
    outputSummary:
      rankedMatches.length > 0
        ? `Ranked ${rankedMatches.length} candidate match(es); top confidence ${topScore}%.`
        : 'No candidate matches exceeded threshold.',
  };
}
