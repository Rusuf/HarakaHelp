import { useCallback, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Ambulance,
  Bot,
  ChevronRight,
  LogOut,
  PhoneCall,
  ShieldCheck,
  Smartphone,
  Users,
} from "lucide-react";
import { CitizenReportPanel } from "./components/CitizenReportPanel";
import { HarakaMap } from "./components/HarakaMap";
import { HarakaWordmark } from "./components/HarakaLogo";
import { LoginScreen } from "./components/LoginScreen";
import {
  crisisStats,
  healthFacilities,
  infrastructureMetrics,
  missingPersonClusters,
  responders,
  seedIncidents,
  ussdScreens,
} from "./data";
import {
  createIncidentFromReportWithResponders,
  type EmergencyReport,
} from "./lib/incidents";
import type { Incident, Session, Severity, UserRole } from "./types";

const roleMeta: Record<UserRole, { label: string; icon: typeof Users; description: string }> = {
  citizen: { label: "Citizen", icon: Users, description: "Report danger, track responder ETA, receive updates." },
  responder: { label: "Responder", icon: Ambulance, description: "Accept assignments, route around closures, update status." },
  authority: { label: "Authority", icon: ShieldCheck, description: "GIS command, AI verification, agency coordination." },
  ussd: { label: "USSD", icon: Smartphone, description: "Feature-phone reporting, SMS milestones, AI recovery." },
};

const severityStyles: Record<Severity, string> = {
  Critical: "border-red-400/40 bg-red-500/15 text-red-100",
  High: "border-amber-300/40 bg-amber-400/15 text-amber-100",
  Medium: "border-sky-300/40 bg-sky-400/15 text-sky-100",
};

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [liveIncidents, setLiveIncidents] = useState<Incident[]>(() => [...seedIncidents]);
  const [selectedIncidentId, setSelectedIncidentId] = useState(seedIncidents[0].id);
  const [newIncidentIds, setNewIncidentIds] = useState<Set<string>>(() => new Set());

  const addEmergency = useCallback((report: EmergencyReport) => {
    const { incident, responder } = createIncidentFromReportWithResponders(report, responders);
    setLiveIncidents((prev) => [incident, ...prev]);
    setNewIncidentIds((prev) => new Set(prev).add(incident.id));
    setSelectedIncidentId(incident.id);
    return { incident, responder };
  }, []);

  const sortedForAdmin = useMemo(
    () => [...liveIncidents].sort((a, b) => (a.id > b.id ? -1 : 1)),
    [liveIncidents],
  );
  const responderIncidents = useMemo(
    () => liveIncidents.filter((incident) => incident.assignedResponderId),
    [liveIncidents],
  );

  if (!session) {
    return (
      <main className="min-h-screen text-zinc-50">
        <LoginScreen onLogin={(role, displayName) => setSession({ role, displayName })} />
      </main>
    );
  }

  const selectedIncident = liveIncidents.find((i) => i.id === selectedIncidentId) ?? liveIncidents[0];
  const responderSelectedIncident =
    responderIncidents.find((incident) => incident.id === selectedIncidentId) ?? responderIncidents[0] ?? selectedIncident;
  const authoritySelectedIncident = sortedForAdmin.find((incident) => incident.id === selectedIncidentId) ?? sortedForAdmin[0] ?? selectedIncident;
  const meta = roleMeta[session.role];
  const RoleIcon = meta.icon;
  const floodedCount = healthFacilities.filter((f) => f.status === "Flooded").length;

  return (
    <main className="h-[100svh] overflow-hidden text-zinc-50">
      <div className="mx-auto flex h-full w-full max-w-[1500px] flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <header className="shrink-0 rounded-xl border border-white/10 bg-haraka-navy/85 p-4 shadow-lg shadow-black/20 backdrop-blur">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="" className="h-11 w-11 rounded-lg bg-white p-1 object-contain" />
              <div>
                <HarakaWordmark className="!text-2xl sm:!text-3xl [&_span:first-child]:text-white" />
                <p className="text-xs uppercase tracking-[0.2em] text-blue-200/70">Relay-based emergency coordination</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-sm">
                <RoleIcon className="h-4 w-4 text-blue-300" />
                <span className="text-white">{meta.label}</span>
                <span className="text-zinc-500">·</span>
                <span className="text-zinc-400">{session.displayName}</span>
              </span>
              <button
                type="button"
                onClick={() => setSession(null)}
                className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-1.5 text-sm text-zinc-300 transition hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {Object.entries(roleMeta).map(([role, details]) => {
              const Icon = details.icon;
              const active = session.role === role;
              return (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    setSession((prev) => (prev ? { ...prev, role: role as UserRole } : prev));
                    if (role === "responder" && responderIncidents[0]) {
                      setSelectedIncidentId(responderIncidents[0].id);
                    } else if (role === "authority" && sortedForAdmin[0]) {
                      setSelectedIncidentId(sortedForAdmin[0].id);
                    } else if (liveIncidents[0]) {
                      setSelectedIncidentId(liveIncidents[0].id);
                    }
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                    active
                      ? "border-blue-400/50 bg-blue-500/15 text-white"
                      : "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {details.label}
                </button>
              );
            })}
          </div>
          {session.role === "authority" && (
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {crisisStats.map((stat) => (
                <div key={stat.label} className="rounded-lg border border-white/10 bg-black/25 px-3 py-2">
                  <p className="text-xs text-zinc-500">{stat.label}</p>
                  <p className="text-xl font-semibold text-white">{stat.value}</p>
                </div>
              ))}
            </div>
          )}
        </header>

        <section className="hide-scrollbar flex-1 min-h-0 overflow-auto rounded-xl border border-white/10 bg-white/[0.03] p-3 sm:p-4">
          <div className="mb-4 border-b border-white/10 pb-3">
            <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">{meta.label} workspace</p>
            <h2 className="text-xl font-semibold text-white">{meta.label} dashboard</h2>
            <p className="mt-1 text-sm text-zinc-400">{meta.description}</p>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={session.role}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
              className="min-h-0"
            >
              {session.role === "citizen" && (
                <CitizenView
                  reporterName={session.displayName}
                  onSubmitEmergency={addEmergency}
                />
              )}
              {session.role === "responder" && (
                <ResponderView
                  incidentsList={responderIncidents}
                  selectedIncident={responderSelectedIncident}
                  setSelectedIncidentId={setSelectedIncidentId}
                />
              )}
              {session.role === "authority" && (
                <AuthorityView
                  incidentsList={sortedForAdmin}
                  newIncidentIds={newIncidentIds}
                  selectedIncident={authoritySelectedIncident}
                  setSelectedIncidentId={setSelectedIncidentId}
                  floodedCount={floodedCount}
                  onLogEmergency={addEmergency}
                />
              )}
              {session.role === "ussd" && <UssdView />}
            </motion.div>
          </AnimatePresence>
        </section>
      </div>
    </main>
  );
}

function CitizenView({
  reporterName,
  onSubmitEmergency,
}: {
  reporterName: string;
  onSubmitEmergency: (report: EmergencyReport) => { incident: Incident };
}) {
  return <CitizenReportPanel reporterName={reporterName} onSubmit={onSubmitEmergency} />;
}

function ResponderView({
  incidentsList,
  selectedIncident,
  setSelectedIncidentId,
}: {
  incidentsList: Incident[];
  selectedIncident: Incident;
  setSelectedIncidentId: (id: string) => void;
}) {
  const responder = responders.find((r) => r.id === selectedIncident.assignedResponderId) ?? responders[0];

  return (
    <div className="grid gap-3 xl:grid-cols-[300px_minmax(0,1fr)_280px]">
      <section className="rounded-lg border border-white/10 bg-black/25 p-3">
        <p className="px-1 text-xs uppercase tracking-[0.18em] text-zinc-500">Assigned incidents</p>
        <div className="mt-3 space-y-2">
          {incidentsList.length === 0 && (
            <div className="rounded-lg border border-dashed border-white/10 bg-white/[0.03] px-3 py-6 text-sm text-zinc-400">
              No assigned incidents yet.
            </div>
          )}
          {incidentsList.map((incident) => (
            <button
              key={incident.id}
              type="button"
              onClick={() => setSelectedIncidentId(incident.id)}
              className={`w-full rounded-lg border p-3 text-left transition ${
                selectedIncident.id === incident.id ? "border-blue-400/50 bg-blue-500/15" : "border-white/10 bg-white/[0.04] hover:bg-white/[0.07]"
              }`}
            >
              <span className="flex items-start justify-between gap-2">
                <span>
                  <span className="block text-sm font-medium text-white">{incident.title}</span>
                  <span className="mt-1 block text-xs text-zinc-400">
                    {incident.county} · {incident.createdAt}
                  </span>
                </span>
                <span className={`rounded-full border px-2 py-0.5 text-[11px] ${severityStyles[incident.severity]}`}>{incident.severity}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <HarakaMap
        mode="responder"
        incidentsList={incidentsList}
        selectedIncident={selectedIncident}
        responder={responder}
        minHeight={500}
        onIncidentSelect={setSelectedIncidentId}
      />

      <section className="rounded-lg border border-white/10 bg-black/25 p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Task panel</p>
        <h3 className="mt-2 text-lg font-semibold text-white">{responder.name}</h3>
        <p className="mt-1 text-sm text-zinc-400">{responder.capability}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Metric label="ETA" value={`${responder.etaMinutes} min`} />
          <Metric label="Status" value={responder.availability} />
        </div>
        <div className="mt-4 space-y-2">
          {["Accept relay", "Start route", "Mark arrived", "Request backup"].map((action, index) => (
            <button
              key={action}
              type="button"
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-medium ${
                index === 0 ? "bg-haraka-red text-white" : "bg-white/[0.06] text-zinc-200 hover:bg-white/10"
              }`}
            >
              {action}
              <ChevronRight className="h-4 w-4" />
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}

function AuthorityView({
  incidentsList,
  newIncidentIds,
  selectedIncident,
  setSelectedIncidentId,
  floodedCount,
  onLogEmergency,
}: {
  incidentsList: Incident[];
  newIncidentIds: Set<string>;
  selectedIncident: Incident;
  setSelectedIncidentId: (id: string) => void;
  floodedCount: number;
  onLogEmergency: (report: EmergencyReport) => { incident: Incident };
}) {
  const critical = incidentsList.filter((incident) => incident.severity === "Critical").length;
  const escalating = incidentsList.filter((incident) => incident.status === "Escalating").length;
  const missingEscalated = missingPersonClusters.filter((c) => c.reportCount >= 5).length;
  const responder = responders.find((r) => r.id === selectedIncident.assignedResponderId) ?? responders[0];

  return (
    <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_340px]">
      <section className="space-y-3">
        <div className="grid gap-2 sm:grid-cols-4">
          <Metric label="Critical incidents" value={critical.toString()} />
          <Metric label="Escalating" value={escalating.toString()} />
          <Metric label="Missing clusters" value={missingEscalated.toString()} />
          <Metric label="Flooded facilities" value={floodedCount.toString()} />
        </div>
        <div className="grid gap-3 xl:grid-cols-[minmax(0,1fr)_280px]">
          <HarakaMap
            mode="authority"
            incidentsList={incidentsList}
            selectedIncident={selectedIncident}
            responder={responder}
            minHeight={520}
            onIncidentSelect={setSelectedIncidentId}
          />
          <div className="rounded-lg border border-white/10 bg-black/25 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Responder progress</p>
            <h3 className="mt-2 text-lg font-semibold text-white">{responder.name}</h3>
            <div className="mt-4 rounded-lg border border-emerald-400/20 bg-emerald-500/10 p-4">
              <p className="text-sm text-emerald-100">ETA (closures considered)</p>
              <p className="mt-1 text-4xl font-semibold text-white">{responder.etaMinutes} min</p>
            </div>
            <Timeline items={["Assigned by relay engine", "Route checked against closures", "Responder en route", "Arrival confirmation pending"]} />
          </div>
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          <AdminList
            title="Incident command"
            items={incidentsList.map((i) => ({
              id: i.id,
              title: i.title,
              meta: `${i.county} · ${i.status}`,
              badge: i.severity,
              isNew: newIncidentIds.has(i.id),
            }))}
            onSelect={setSelectedIncidentId}
          />
          <AdminList
            title="Missing persons clusters"
            items={missingPersonClusters.map((c) => ({
              id: c.id,
              title: c.zone,
              meta: `${c.reportCount} reports · ${c.escalationStatus}`,
              badge: c.reportCount >= 5 ? "Escalate" : "Monitor",
            }))}
          />
          <AiVerificationPanel />
        </div>
      </section>

      <section className="rounded-lg border border-white/10 bg-black/25 p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Coordination</p>
        <h3 className="mt-2 text-lg font-semibold text-white">Authority overview</h3>
        <button
          type="button"
          onClick={() =>
            onLogEmergency({
              emergencyType: "medical",
              county: "Nairobi",
              message: "Admin relay logged: severe medical emergency near CBD pickup point.",
              location: { lat: -1.2864, lng: 36.8172, label: "Nairobi CBD" },
              reporterName: "Command center",
              channel: "Web",
            })
          }
          className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-haraka-red px-4 py-3 text-sm font-semibold text-white hover:bg-red-600"
        >
          <ChevronRight className="h-4 w-4" />
          Log emergency to admin
        </button>
        <Timeline
          items={[
            "AI filters duplicate reports and low-confidence noise",
            "Verified incidents surfaced on Kenya GIS map",
            "Bolt-style routing tracks responder progress",
            "Escalate missing-person clusters above five reports",
            "Audit-ready response timer on every incident",
          ]}
        />
        <div className="mt-4 space-y-2">
          {infrastructureMetrics.slice(0, 4).map((metric) => (
            <div key={metric.label} className="rounded-lg bg-white/[0.05] px-3 py-2">
              <p className="text-xs text-zinc-500">{metric.label}</p>
              <p className="text-sm font-semibold text-white">{metric.value}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function UssdView() {
  return (
    <div className="grid gap-3 xl:grid-cols-[360px_minmax(0,1fr)]">
      <section className="rounded-lg border border-white/10 bg-black/25 p-4">
        <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Feature phone</p>
        <h3 className="mt-2 text-lg font-semibold text-white">USSD first, AI call fallback</h3>
        <p className="mt-2 text-sm leading-6 text-zinc-300">
          Reporting works through numbered menus. Incomplete sessions trigger an AI confirmation call with the same relay pipeline.
        </p>
        <Timeline
          items={[
            "Dial *384# or *384*0#",
            "45s silence triggers recovery call",
            "AI confirms location and emergency type",
            "999 voice intake uses same verification",
            "Responder assignment via SMS",
          ]}
        />
      </section>
      <section className="grid gap-3 lg:grid-cols-2 xl:grid-cols-4">
        {ussdScreens.map((screen) => (
          <div key={screen.title} className="rounded-lg border border-white/10 bg-zinc-950/75 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">{screen.code}</p>
                <h3 className="mt-1 text-base font-semibold text-white">{screen.title}</h3>
              </div>
              <Smartphone className="h-5 w-5 text-amber-300" />
            </div>
            <div className="mt-4 rounded-lg bg-black px-3 py-3 font-mono text-sm leading-7 text-emerald-100">
              {screen.lines.map((line) => (
                <p key={line}>{line}</p>
              ))}
            </div>
          </div>
        ))}
        <div className="rounded-lg border border-amber-400/20 bg-amber-500/10 p-4 lg:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-amber-200/70">AI recovery call</p>
              <h3 className="mt-1 text-base font-semibold text-white">Incomplete session</h3>
            </div>
            <PhoneCall className="h-5 w-5 text-amber-200" />
          </div>
          <div className="mt-4 space-y-2 text-sm text-amber-50">
            <p>&quot;Uko salama? Press 1 if danger iko hapo.&quot;</p>
            <p>&quot;Sema county ama nearest landmark.&quot;</p>
            <p>&quot;Responder amepata location yako.&quot;</p>
          </div>
        </div>
      </section>
    </div>
  );
}

function AiVerificationPanel() {
  const checks = [
    { title: "Duplicate flood posts", meta: "17 social reports merged into 1 incident", badge: "Noise reduced" },
    { title: "Missing person signal", meta: "amepotea + last seen + same zone", badge: "Escalate" },
    { title: "Low confidence image", meta: "old media detected, hold for review", badge: "Review" },
  ];

  return (
    <div className="rounded-lg border border-white/10 bg-black/25 p-3">
      <div className="flex items-center gap-2">
        <Bot className="h-4 w-4 text-blue-300" />
        <p className="text-sm font-semibold text-white">AI verification</p>
      </div>
      <div className="mt-3 space-y-2">
        {checks.map((check) => (
          <div key={check.title} className="rounded-lg bg-white/[0.05] px-3 py-2 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-white">{check.title}</span>
              <span className="shrink-0 rounded-full bg-blue-500/15 px-2 py-0.5 text-xs text-blue-100">{check.badge}</span>
            </div>
            <p className="mt-1 text-xs text-zinc-500">{check.meta}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function Timeline({ items }: { items: string[] }) {
  return (
    <div className="mt-4 space-y-3">
      {items.map((item, index) => (
        <div key={item} className="flex gap-3">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-haraka-red/20 text-xs font-semibold text-red-100">{index + 1}</span>
          <p className="text-sm leading-6 text-zinc-300">{item}</p>
        </div>
      ))}
    </div>
  );
}

function AdminList({
  title,
  items,
  onSelect,
}: {
  title: string;
  items: Array<{ id: string; title: string; meta: string; badge: string; isNew?: boolean }>;
  onSelect?: (id: string) => void;
}) {
  return (
    <div className="rounded-lg border border-white/10 bg-black/25 p-3">
      <p className="text-sm font-semibold text-white">{title}</p>
      <div className="mt-3 space-y-2">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect?.(item.id)}
            className="flex w-full items-center justify-between gap-3 rounded-lg bg-white/[0.05] px-3 py-2 text-left text-sm hover:bg-white/10"
          >
            <span className="min-w-0">
              <span className="flex items-center gap-2">
                <span className="block truncate text-white">{item.title}</span>
                {item.isNew && <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] uppercase tracking-[0.18em] text-red-100">New</span>}
              </span>
              <span className="block truncate text-xs text-zinc-500">{item.meta}</span>
            </span>
            <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-xs text-zinc-200">{item.badge}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
