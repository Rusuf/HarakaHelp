export type Severity = "Critical" | "High" | "Medium";

export type IncidentStatus = "Unassigned" | "Assigned" | "Escalating" | "Resolved";

export type ReporterChannel = "Web" | "Mobile" | "USSD" | "Social";

export type VerificationStatus = "Community confirmed" | "Media evidence" | "Provisional";

export type Coordinates = {
  lat: number;
  lng: number;
};

export type UserRole = "citizen" | "responder" | "authority" | "ussd";

export type Session = {
  role: UserRole;
  displayName: string;
};

export type MapLocation = {
  lat: number;
  lng: number;
  label: string;
};

export type MapLayers = {
  incidents: boolean;
  responders: boolean;
  routes: boolean;
  closures: boolean;
  facilities: boolean;
  userLocation: boolean;
};

export type Incident = {
  id: string;
  title: string;
  county: string;
  severity: Severity;
  status: IncidentStatus;
  coordinates: Coordinates;
  createdAt: string;
  reporterChannel: ReporterChannel;
  verification: VerificationStatus;
  assignedResponderId?: string;
  description: string;
  affectedPeople: number;
  escalationThresholdMinutes: number;
};

export type Responder = {
  id: string;
  name: string;
  agency: string;
  availability: "Available" | "Assigned" | "Rerouting";
  coordinates: Coordinates;
  etaMinutes: number;
  capability: string;
};

export type RoadClosure = {
  roadName: string;
  affectedArea: string;
  status: "Impassable" | "Restricted";
  coordinates: Coordinates;
};

export type HealthFacility = {
  name: string;
  county: string;
  status: "Operational" | "Flooded" | "Limited";
  coordinates: Coordinates;
};

export type MissingPersonCluster = {
  id: string;
  zone: string;
  reportCount: number;
  names: string[];
  sources: string[];
  escalationStatus: "Monitoring" | "Auto-escalated" | "Search active";
};

export type InfrastructureMetric = {
  label: string;
  value: string;
  source: string;
  interpretation: string;
};
