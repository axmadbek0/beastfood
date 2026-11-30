import { env } from '../config/env.js';

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Haversine formulasi yordamida ikki GPS koordinata orasidagi masofani (km) hisoblaydi.
 */
export function calculateDistanceKM(lat1, lon1, lat2, lon2) {
  const EARTH_RADIUS_KM = 6371;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/**
 * Mijoz koordinatasi restoran radiusi ichida ekanligini tekshiradi.
 */
export function checkDeliveryRadius(
  latitude,
  longitude,
  {
    restaurantLat = env.RESTAURANT_LAT,
    restaurantLon = env.RESTAURANT_LON,
    maxRadiusKm = env.MAX_DELIVERY_RADIUS_KM,
  } = {}
) {
  const distanceKm = calculateDistanceKM(restaurantLat, restaurantLon, latitude, longitude);

  if (distanceKm > maxRadiusKm) {
    return {
      allowed: false,
      distanceKm,
      message:
        `🚫 Kechirasiz, sizning manzilingiz filialimizdan ${distanceKm.toFixed(1)} km uzoqlikda.\n` +
        `Biz faqat ${maxRadiusKm} km radius ichida yetkazib beramiz.`,
    };
  }

  return {
    allowed: true,
    distanceKm,
    message: null,
  };
}
