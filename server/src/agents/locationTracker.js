import { calculateLocationScore } from '../utils/distanceCalculator.js';
import { compareDateTimeSimilarity } from '../utils/similarityCalculator.js';

export async function runLocationTracker(context) {
  const start = Date.now();
  const { subjectItem, reportType, candidatePool } = context;

  const proximityComparisons = candidatePool.map((candidate) => {
    const lost = reportType === 'lost' ? subjectItem : candidate;
    const found = reportType === 'found' ? subjectItem : candidate;
    const loc = calculateLocationScore(lost, found);
    const timeSim = compareDateTimeSimilarity(
      lost.dateLost,
      lost.approximateTime,
      found.dateFound,
      found.approximateTime
    );
    return {
      candidateId: String(candidate._id),
      candidateLocation: candidate.location,
      distanceMeters: loc.distanceMeters,
      locationScore: Math.round(loc.score * 100),
      timeScore: Math.round(timeSim * 100),
      nearby: loc.nearby,
    };
  });

  const nearbyCount = proximityComparisons.filter((p) => p.nearby).length;

  return {
    agentName: 'Location Tracker',
    mode: 'DEMO',
    executionTimeMs: Date.now() - start,
    output: {
      subjectLocation: subjectItem.location,
      comparisons: proximityComparisons,
      nearbyCount,
    },
    inputSummary: `${subjectItem.location} (${subjectItem.latitude}, ${subjectItem.longitude})`,
    outputSummary: `Evaluated ${proximityComparisons.length} campus coordinate pairs; ${nearbyCount} nearby zone(s).`,
  };
}
