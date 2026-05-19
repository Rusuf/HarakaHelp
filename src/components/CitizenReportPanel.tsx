import { useState } from "react";
import { motion } from "framer-motion";
import { Bell, CheckCircle2 } from "lucide-react";
import { HarakaMap } from "./HarakaMap";
import { EMERGENCY_TYPES, extractCountyFromLabel, type EmergencyReport } from "../lib/incidents";
import type { Incident, MapLocation, Responder } from "../types";

type Props = {
  reporterName: string;
  onSubmit: (report: EmergencyReport) => { incident: Incident; responder?: Responder };
};

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs text-zinc-500">{label}</span>
      <motion.div className="mt-1">{children}</motion.div>
    </label>
  );
}

export function CitizenReportPanel({ reporterName, onSubmit }: Props) {
  const [emergencyType, setEmergencyType] = useState<string>(EMERGENCY_TYPES[0].value);
  const [county, setCounty] = useState("Nairobi");
  const [message, setMessage] = useState("");
  const [reportLocation, setReportLocation] = useState<MapLocation>({
    lat: -1.2864,
    lng: 36.8172,
    label: "Nairobi — tap map or use GPS",
  });
  const [submitted, setSubmitted] = useState<{ incident: Incident; responder?: Responder } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLocationChange = (loc: MapLocation) => {
    setReportLocation(loc);
    setCounty(extractCountyFromLabel(loc.label, county));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const result = onSubmit({
      emergencyType,
      county,
      message: message || EMERGENCY_TYPES.find((t) => t.value === emergencyType)?.label || "Emergency",
      location: reportLocation,
      reporterName,
      channel: "Mobile",
    });
    setSubmitted(result);
    setSubmitting(false);
  };

  const draftIncident: Incident = {
    id: "draft",
    title: "New report",
    county,
    severity: "Critical",
    status: "Unassigned",
    coordinates: reportLocation,
    createdAt: "",
    reporterChannel: "Mobile",
    verification: "Provisional",
    description: message,
    affectedPeople: 0,
    escalationThresholdMinutes: 15,
  };

  const tracking = submitted?.incident;
  const unit = submitted?.responder;

  return (
    <div className="grid min-h-0 gap-3 xl:grid-cols-[380px_minmax(0,1fr)]">
      <section className="hide-scrollbar rounded-lg border border-white/10 bg-black/25 p-4 xl:max-h-[calc(100svh-19rem)] xl:overflow-auto">
        {submitted ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="flex items-start gap-3 rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-4">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-300" />
              <div>
                <p className="font-semibold text-white">Emergency logged</p>
                <p className="mt-1 text-sm text-emerald-100">Authority GIS updated · {tracking?.id}</p>
              </div>
            </div>
            <button type="button" onClick={() => setSubmitted(null)} className="mt-4 w-full rounded-lg border border-white/15 py-2 text-sm hover:bg-white/10">
              Report another emergency
            </button>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit}>
            <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Quick SOS</p>
            <h3 className="mt-2 text-lg font-semibold text-white">Report an emergency</h3>
            <div className="mt-4 space-y-3">
              <FormField label="Emergency type">
                <select value={emergencyType} onChange={(e) => setEmergencyType(e.target.value)} className="field-input">
                  {EMERGENCY_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </FormField>
              <FormField label="County">
                <input value={county} onChange={(e) => setCounty(e.target.value)} className="field-input" required />
              </FormField>
              <FormField label="Pin on map / GPS">
                <p className="rounded-lg border border-blue-400/25 bg-blue-500/10 px-3 py-2 text-sm text-blue-50">
                  {reportLocation.label}
                  <span className="mt-1 block font-mono text-[11px] opacity-80">
                    {reportLocation.lat.toFixed(4)}, {reportLocation.lng.toFixed(4)}
                  </span>
                </p>
              </FormField>
              <FormField label="What is happening?">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={3}
                  required
                  minLength={4}
                  placeholder="People trapped, fire spreading, landmark nearby…"
                  className="field-input min-h-[80px]"
                />
              </FormField>
            </div>
            <button type="submit" disabled={submitting || message.trim().length < 4} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-haraka-red py-3 text-sm font-semibold text-white disabled:opacity-50">
              <Bell className="h-4 w-4" />
              {submitting ? "Relaying…" : "Send SOS — live in admin"}
            </button>
          </form>
        )}
      </section>

      <section className="grid min-h-0 gap-3 lg:grid-cols-[minmax(0,1fr)_260px]">
        <HarakaMap
          mode="citizen"
          incidentsList={tracking ? [tracking] : []}
          selectedIncident={tracking ?? draftIncident}
          responder={unit}
          minHeight={420}
          reportLocation={submitted ? undefined : reportLocation}
          onReportLocationChange={submitted ? undefined : handleLocationChange}
        />
        <aside className="hide-scrollbar rounded-lg border border-white/10 bg-black/25 p-4 xl:max-h-[calc(100svh-19rem)] xl:overflow-auto">
          <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Relay status</p>
          <h3 className="mt-2 font-semibold text-white">{submitted ? unit?.name ?? "Dispatching…" : "Awaiting SOS"}</h3>
          {submitted && (
            <div className="mt-4 rounded-lg border border-blue-400/20 bg-blue-500/10 p-4">
              <p className="text-sm text-blue-100">ETA</p>
              <p className="text-3xl font-bold text-white">{unit?.etaMinutes ?? "--"} min</p>
            </div>
          )}
        </aside>
      </section>
    </div>
  );
}
