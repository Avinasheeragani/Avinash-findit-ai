import { repos } from '../models/index.js';

export async function computeAnalyticsSnapshot() {
  const [lostItems, foundItems, matches, verifications, recoveries, agentActivities] =
    await Promise.all([
      repos.lostItems.find({}),
      repos.foundItems.find({}),
      repos.matches.find({}),
      repos.verifications.find({}),
      repos.recoveries.find({}),
      repos.agentActivities.find({}),
    ]);

  const totalItems = lostItems.length + foundItems.length;
  const returnedCount = lostItems.filter(
    (i) => i.status === 'Item Returned' || i.status === 'Recovery Approved'
  ).length;
  const recoveryRate = lostItems.length ? Math.round((returnedCount / lostItems.length) * 100) : 0;

  const avgConfidence = matches.length
    ? Math.round(
        matches.reduce((acc, m) => acc + (m.overallConfidenceScore || 0), 0) / matches.length
      )
    : 0;

  const avgAgentDurationMs = agentActivities.length
    ? Math.round(
        agentActivities.reduce((acc, a) => acc + (a.executionTimeMs || 0), 0) /
          agentActivities.length
      )
    : 180;

  const categoryCounts = {};
  [...lostItems, ...foundItems].forEach((item) => {
    categoryCounts[item.category] = (categoryCounts[item.category] || 0) + 1;
  });

  const locationCounts = {};
  [...lostItems, ...foundItems].forEach((item) => {
    locationCounts[item.location] = (locationCounts[item.location] || 0) + 1;
  });

  const agentCounts = {};
  agentActivities.forEach((act) => {
    if (!agentCounts[act.agentName]) {
      agentCounts[act.agentName] = { name: act.agentName, completed: 0, failed: 0, totalMs: 0 };
    }
    if (act.status === 'failed') agentCounts[act.agentName].failed += 1;
    else agentCounts[act.agentName].completed += 1;
    agentCounts[act.agentName].totalMs += act.executionTimeMs || 0;
  });

  const approvedVerifications = verifications.filter((v) => v.adminReviewStatus === 'approved').length;
  const verificationSuccessRate = verifications.length
    ? Math.round((approvedVerifications / verifications.length) * 100)
    : 0;

  return {
    overview: {
      totalLost: lostItems.length,
      totalFound: foundItems.length,
      totalReports: totalItems,
      totalMatches: matches.length,
      recoveredItems: returnedCount,
      recoveryRate,
      pendingVerifications: verifications.filter(
        (v) => v.adminReviewStatus === 'pending_admin' || v.adminReviewStatus === 'pending_answers'
      ).length,
      verificationSuccessRate,
      avgConfidence,
      avgMatchingTimeMs: avgAgentDurationMs,
      totalRecoveries: recoveries.length,
    },
    categories: Object.entries(categoryCounts)
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
    locations: Object.entries(locationCounts)
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => b.count - a.count),
    agents: Object.values(agentCounts),
    recoveries: {
      total: recoveries.length,
      approved: recoveries.filter((r) => r.approvalStatus === 'approved').length,
      pending: recoveries.filter((r) => r.approvalStatus === 'pending').length,
      returned: recoveries.filter((r) => r.recoveryStatus === 'Item Returned').length,
    },
  };
}

export async function getOverview(_req, res, next) {
  try {
    const snap = await computeAnalyticsSnapshot();
    res.json(snap.overview);
  } catch (err) {
    next(err);
  }
}

export async function getCategories(_req, res, next) {
  try {
    const snap = await computeAnalyticsSnapshot();
    res.json({ categories: snap.categories });
  } catch (err) {
    next(err);
  }
}

export async function getRecoveriesStats(_req, res, next) {
  try {
    const snap = await computeAnalyticsSnapshot();
    res.json(snap.recoveries);
  } catch (err) {
    next(err);
  }
}

export async function getLocations(_req, res, next) {
  try {
    const snap = await computeAnalyticsSnapshot();
    res.json({ locations: snap.locations });
  } catch (err) {
    next(err);
  }
}

export async function getMatchingPerformance(_req, res, next) {
  try {
    const snap = await computeAnalyticsSnapshot();
    res.json({
      totalMatches: snap.overview.totalMatches,
      avgConfidence: snap.overview.avgConfidence,
      avgMatchingTimeMs: snap.overview.avgMatchingTimeMs,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAgentPerformance(_req, res, next) {
  try {
    const snap = await computeAnalyticsSnapshot();
    res.json({ agents: snap.agents });
  } catch (err) {
    next(err);
  }
}
