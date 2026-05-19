import { haversineKm, type LatLng } from "./mapUtils";
import type { Incident, MapLocation, ReporterChannel, Responder, Severity } from "../types";

export const EMERGENCY_TYPES = [
  { value: "flood", label: "Flood / trapped", defaultSeverity: "Critical" as Severity },
  { value: "fire", label: "Fire", defaultSeverity: "Critical" as Severity },
  { value: "medical", label: "Medical emergency", defaultSeverity: "Critical" as Severity },
  { value: "missing", label: "Missing person", defaultSeverity: "High" as Severity },
  { value: "road", label: "Road blocked / impassable", defaultSeverity: "High" as Severity },
  { value: "landslide", label: "Landslide / structural collapse", defaultSeverity: "Critical" as Severity },
  { value: "other", label: "Other danger", defaultSeverity: "Medium" as Severity },
] as const;

export type EmergencyReport = {
  emergencyType: string;
  county: string;
  message: string;
  location: MapLocation;
  reporterName?: string;
  channel?: ReporterChannel;
};

function inferTitle(type: string, message: string) {
  const preset = EMERGENCY_TYPES.find((t) => t.value === type);
  const short = message.trim().slice(0, 48);
  if (short.length > 8) return short + (message.length > 48 ? "…" : "");
  return preset?.label ?? "Emergency report";
}

function inferSeverity(type: string): Severity {
  return EMERGENCY_TYPES.find((t) => t.value === type)?.defaultSeverity ?? "High";
}

function timeLabel() {
  return new Date().toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function assignNearestResponder(incidentCoords: LatLng, pool: Responder[]): Responder | undefined {
  const candidates = pool.filter((r) => r.availability === "Available" || r.availability === "Assigned");
  if (candidates.length === 0) return undefined;

  return candidates.reduce((best, r) => {
    const d = haversineKm(incidentCoords, r.coordinates);
    const bestD = haversineKm(incidentCoords, best.coordinates);
    return d < bestD ? r : best;
  });
}

export function createIncidentFromReportWithResponders(
  report: EmergencyReport,
  responders: Responder[],
): { incident: Incident; responder?: Responder } {
  const responder = assignNearestResponder(report.location, responders);
  const severity = inferSeverity(report.emergencyType);

  const incident: Incident = {
    id: `inc-${Date.now()}`,
    title: inferTitle(report.emergencyType, report.message),
    county: report.county.trim() || "Kenya",
    severity,
    status: responder ? "Assigned" : "Unassigned",
    coordinates: { lat: report.location.lat, lng: report.location.lng },
    createdAt: timeLabel(),
    reporterChannel: report.channel ?? "Web",
    verification: "Provisional",
    assignedResponderId: responder?.id,
    description: report.message.trim() || inferTitle(report.emergencyType, report.message),
    affectedPeople: severity === "Critical" ? 12 : severity === "High" ? 6 : 2,
    escalationThresholdMinutes: severity === "Critical" ? 15 : 30,
  };

  return { incident, responder };
}

export function extractCountyFromLabel(label: string, fallback = "Nairobi") {
  const known = [
    "Nairobi",
    "Mombasa",
    "Kisumu",
    "Nakuru",
    "Murang'a",
    "Tana River",
    "Tharaka Nithi",
    "Garissa",
    "Kiambu",
    "Machakos",
  ];
  const hit = known.find((c) => label.toLowerCase().includes(c.toLowerCase()));
  return hit ?? fallback;
}
