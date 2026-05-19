import type {
  HealthFacility,
  Incident,
  InfrastructureMetric,
  MissingPersonCluster,
  Responder,
  RoadClosure,
} from "./types";

export const crisisStats = [
  { label: "Deaths", value: "140", detail: "as of May 10, 2026" },
  { label: "Missing", value: "63", detail: "search and rescue active" },
  { label: "Affected", value: "272,870", detail: "54,574 households" },
  { label: "Counties", value: "39", detail: "Rift Valley and Coast expansion" },
  { label: "Roads closed", value: "17", detail: "A8 and Thika Superhighway included" },
];

export const seedIncidents: Incident[] = [
  {
    id: "inc-001",
    title: "River breach near residential blocks",
    county: "Nairobi",
    severity: "Critical",
    status: "Assigned",
    coordinates: { lat: -1.2921, lng: 36.8219 },
    createdAt: "08:06",
    reporterChannel: "USSD",
    verification: "Community confirmed",
    assignedResponderId: "res-001",
    description: "Multiple households trapped near a fast-rising drainage channel after overnight rainfall.",
    affectedPeople: 86,
    escalationThresholdMinutes: 15,
  },
  {
    id: "inc-002",
    title: "Clinic access route submerged",
    county: "Tana River",
    severity: "High",
    status: "Escalating",
    coordinates: { lat: -1.7512, lng: 40.0619 },
    createdAt: "08:18",
    reporterChannel: "Mobile",
    verification: "Media evidence",
    assignedResponderId: "res-003",
    description: "Flood water has cut off the nearest operational clinic from three villages in a high-risk zone.",
    affectedPeople: 240,
    escalationThresholdMinutes: 30,
  },
  {
    id: "inc-003",
    title: "Missing child cluster after landslide",
    county: "Murang'a",
    severity: "Critical",
    status: "Assigned",
    coordinates: { lat: -0.7839, lng: 37.04 },
    createdAt: "08:23",
    reporterChannel: "Social",
    verification: "Provisional",
    assignedResponderId: "res-002",
    description: "Social posts and family reports indicate several children last seen near the flooded market road.",
    affectedPeople: 14,
    escalationThresholdMinutes: 15,
  },
  {
    id: "inc-004",
    title: "Dam spillway alert downstream",
    county: "Tharaka Nithi",
    severity: "High",
    status: "Unassigned",
    coordinates: { lat: -0.2965, lng: 37.7238 },
    createdAt: "08:31",
    reporterChannel: "Web",
    verification: "Community confirmed",
    description: "Downstream settlements require evacuation guidance after water levels rose around a MINA risk zone.",
    affectedPeople: 520,
    escalationThresholdMinutes: 30,
  },
  {
    id: "inc-005",
    title: "Crop storage fire after power fault",
    county: "Mombasa",
    severity: "Medium",
    status: "Assigned",
    coordinates: { lat: -4.0435, lng: 39.6682 },
    createdAt: "08:44",
    reporterChannel: "Mobile",
    verification: "Media evidence",
    assignedResponderId: "res-004",
    description: "Community volunteers report a contained fire near flood-damaged storage facilities.",
    affectedPeople: 33,
    escalationThresholdMinutes: 45,
  },
];

export const incidents = seedIncidents;

export const responders: Responder[] = [
  {
    id: "res-001",
    name: "Alpha Rescue 12",
    agency: "Kenya Red Cross",
    availability: "Assigned",
    coordinates: { lat: -1.285, lng: 36.835 },
    etaMinutes: 7,
    capability: "Boat rescue, first aid",
  },
  {
    id: "res-002",
    name: "Murang'a SAR Unit",
    agency: "County Search and Rescue",
    availability: "Rerouting",
    coordinates: { lat: -0.762, lng: 37.058 },
    etaMinutes: 11,
    capability: "Missing persons, rope rescue",
  },
  {
    id: "res-003",
    name: "Delta Medical 4",
    agency: "Ministry of Health",
    availability: "Assigned",
    coordinates: { lat: -1.68, lng: 40.03 },
    etaMinutes: 23,
    capability: "Mobile clinic, triage",
  },
  {
    id: "res-004",
    name: "Coast Fire 2",
    agency: "County Fire Service",
    availability: "Assigned",
    coordinates: { lat: -4.02, lng: 39.65 },
    etaMinutes: 13,
    capability: "Fire suppression",
  },
  {
    id: "res-005",
    name: "Starlink Relay Node",
    agency: "KE-CIRT/CC Support",
    availability: "Available",
    coordinates: { lat: -0.45, lng: 37.9 },
    etaMinutes: 18,
    capability: "Satellite connectivity fallback",
  },
];

export const roadClosures: RoadClosure[] = [
  {
    roadName: "Mombasa Road (A8)",
    affectedArea: "Athi River interchange",
    status: "Impassable",
    coordinates: { lat: -1.456, lng: 36.963 },
  },
  {
    roadName: "Thika Superhighway",
    affectedArea: "Kasarani underpass",
    status: "Restricted",
    coordinates: { lat: -1.219, lng: 36.894 },
  },
  {
    roadName: "Garissa-Tana corridor",
    affectedArea: "River crossing",
    status: "Impassable",
    coordinates: { lat: -1.38, lng: 39.77 },
  },
];

export const healthFacilities: HealthFacility[] = [
  {
    name: "Bura Sub County Hospital",
    county: "Tana River",
    status: "Flooded",
    coordinates: { lat: -1.1, lng: 39.95 },
  },
  {
    name: "Murang'a County Referral",
    county: "Murang'a",
    status: "Operational",
    coordinates: { lat: -0.72, lng: 37.15 },
  },
  {
    name: "Nairobi East Emergency Hub",
    county: "Nairobi",
    status: "Limited",
    coordinates: { lat: -1.31, lng: 36.86 },
  },
];

export const missingPersonClusters: MissingPersonCluster[] = [
  {
    id: "mp-001",
    zone: "Murang'a market road",
    reportCount: 9,
    names: ["Achieng O.", "Brian M.", "Kamau W."],
    sources: ["Facebook Graph", "WhatsApp Business", "X/Twitter"],
    escalationStatus: "Auto-escalated",
  },
  {
    id: "mp-002",
    zone: "Tharaka Nithi riverbank",
    reportCount: 6,
    names: ["Nasra A.", "Muthoni K."],
    sources: ["WhatsApp Business", "Community USSD"],
    escalationStatus: "Search active",
  },
  {
    id: "mp-003",
    zone: "Tana River evacuation belt",
    reportCount: 3,
    names: ["Hassan D."],
    sources: ["Facebook Graph"],
    escalationStatus: "Monitoring",
  },
];

export const infrastructureMetrics: InfrastructureMetric[] = [
  {
    label: "Mobile subscriptions",
    value: "78.3M",
    source: "Communications Authority of Kenya",
    interpretation: "Near-universal reach for SMS, USSD, and mobile alerts.",
  },
  {
    label: "Mobile data subscribers",
    value: "60.2M",
    source: "CA sector statistics",
    interpretation: "Enough broadband reach for live maps while USSD covers feature phones.",
  },
  {
    label: "Smartphone penetration",
    value: "59.5%",
    source: "CA connected devices data",
    interpretation: "App-first workflows are viable but cannot replace text-only access.",
  },
  {
    label: "Mobile money subscribers",
    value: "48.6M",
    source: "CA sector statistics",
    interpretation: "Future relief disbursement and responder stipend rails are already familiar.",
  },
  {
    label: "Cyber threat events",
    value: "842.3M",
    source: "Q1 FY2025/26 CA report",
    interpretation: "Deployment must include KE-CIRT/CC aligned cybersecurity controls.",
  },
  {
    label: "Starlink capacity growth",
    value: "152%",
    source: "CA sector statistics",
    interpretation: "Satellite fallback can keep disaster zones connected when towers fail.",
  },
];

export const ussdScreens = [
  {
    code: "*384#",
    title: "Main menu",
    lines: ["1. Report emergency", "2. Missing person", "3. Road blocked", "4. Shelter or food", "0. SOS now"],
  },
  {
    code: "*384*0#",
    title: "SOS shortcut",
    lines: ["Location received", "Nearest responder assigned", "SMS updates enabled", "AI callback if user goes silent"],
  },
  {
    code: "SMS",
    title: "Milestones",
    lines: ["08:07 Alpha Rescue 12 assigned", "08:10 Responder 2.4 km away", "08:13 Rerouted around Thika closure", "08:15 Arrival expected in 7 min"],
  },
  {
    code: "999",
    title: "Voice intake",
    lines: ["AI agent answers emergency call", "Extracts county, landmark, danger type", "Starts verification", "Hands off to human dispatcher"],
  },
];
