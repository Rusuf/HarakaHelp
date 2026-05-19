export type LatLng = { lat: number; lng: number };

export type GeocodeResult = {
  lat: number;
  lng: number;
  label: string;
  county?: string;
};

const KENYA_VIEWBOX = "33.5,-4.9,42.2,5.2";

export function formatCoords({ lat, lng }: LatLng, precision = 4) {
  const latDir = lat >= 0 ? "N" : "S";
  const lngDir = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(precision)}°${latDir}, ${Math.abs(lng).toFixed(precision)}°${lngDir}`;
}

export function haversineKm(a: LatLng, b: LatLng) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

export function navigationUrl(dest: LatLng, label?: string) {
  const q = label ? encodeURIComponent(label) : `${dest.lat},${dest.lng}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${dest.lat},${dest.lng}&destination_place_id=&query=${q}`;
}

export async function searchKenyaLocation(query: string): Promise<GeocodeResult[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const params = new URLSearchParams({
    q: trimmed,
    format: "json",
    addressdetails: "1",
    limit: "6",
    countrycodes: "ke",
    viewbox: KENYA_VIEWBOX,
    bounded: "1",
  });

  const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) return [];

  const data = (await response.json()) as Array<{
    lat: string;
    lon: string;
    display_name: string;
    address?: { county?: string; state?: string; city?: string };
  }>;

  return data.map((item) => ({
    lat: parseFloat(item.lat),
    lng: parseFloat(item.lon),
    label: item.display_name.split(",").slice(0, 3).join(", "),
    county: item.address?.county ?? item.address?.state ?? item.address?.city,
  }));
}

export async function reverseGeocode({ lat, lng }: LatLng): Promise<string> {
  const params = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: "json",
    zoom: "14",
    addressdetails: "1",
  });

  const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
    headers: { Accept: "application/json" },
  });

  if (!response.ok) return formatCoords({ lat, lng });

  const data = (await response.json()) as { display_name?: string };
  return data.display_name?.split(",").slice(0, 4).join(", ") ?? formatCoords({ lat, lng });
}

export const KENYA_COUNTY_PRESETS: Array<{ name: string; lat: number; lng: number; zoom: number }> = [
  { name: "Nairobi", lat: -1.2864, lng: 36.8172, zoom: 11 },
  { name: "Mombasa", lat: -4.0435, lng: 39.6682, zoom: 11 },
  { name: "Kisumu", lat: -0.0917, lng: 34.768, zoom: 11 },
  { name: "Nakuru", lat: -0.3031, lng: 36.08, zoom: 11 },
  { name: "Garissa", lat: -0.453, lng: 39.646, zoom: 10 },
  { name: "Kenya (national)", lat: -0.6, lng: 37.9, zoom: 6 },
];
