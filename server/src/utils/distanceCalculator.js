export function haversineMeters(lat1, lng1, lat2, lng2) {
  if (
    typeof lat1 !== 'number' ||
    typeof lng1 !== 'number' ||
    typeof lat2 !== 'number' ||
    typeof lng2 !== 'number'
  ) {
    return 350;
  }

  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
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

export function calculateLocationScore(lostItem, foundItem) {
  const distanceMeters = haversineMeters(
    lostItem.latitude,
    lostItem.longitude,
    foundItem.latitude,
    foundItem.longitude
  );

  const sameLabel =
    (lostItem.location || '').trim().toLowerCase() ===
    (foundItem.location || '').trim().toLowerCase();

  if (sameLabel || distanceMeters <= 60) {
    return { score: 1.0, distanceMeters, nearby: true };
  }
  if (distanceMeters <= 180) {
    return { score: 0.88, distanceMeters, nearby: true };
  }
  if (distanceMeters <= 400) {
    return { score: 0.65, distanceMeters, nearby: true };
  }
  if (distanceMeters <= 800) {
    return { score: 0.4, distanceMeters, nearby: false };
  }
  return { score: 0.18, distanceMeters, nearby: false };
}
