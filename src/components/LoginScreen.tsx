import { useState } from "react";
import { motion } from "framer-motion";
import { Ambulance, LogIn, ShieldCheck, Smartphone, Users } from "lucide-react";
import { HarakaWordmark } from "./HarakaLogo";
import type { UserRole } from "../types";

const loginRoles = [
  {
    id: "citizen" as const,
    name: "Citizen",
    subtitle: "Report emergencies",
    description: "Submit SOS reports, track responder ETA, receive SMS updates.",
    icon: Users,
    accent: "border-blue-400/40 hover:bg-blue-500/10",
    active: "border-blue-400 bg-blue-500/15 ring-1 ring-blue-400/50",
  },
  {
    id: "responder" as const,
    name: "Responder",
    subtitle: "Field operations",
    description: "Accept relay assignments, navigate around closures, update status.",
    icon: Ambulance,
    accent: "border-haraka-red/40 hover:bg-haraka-red/10",
    active: "border-haraka-red bg-haraka-red/15 ring-1 ring-haraka-red/50",
  },
  {
    id: "authority" as const,
    name: "Authority",
    subtitle: "Coordination & oversight",
    description: "Live GIS command, AI verification, agency coordination, escalation.",
    icon: ShieldCheck,
    accent: "border-emerald-400/40 hover:bg-emerald-500/10",
    active: "border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/50",
  },
  {
    id: "ussd" as const,
    name: "USSD / Feature phone",
    subtitle: "No smartphone required",
    description: "Dial *384#, SMS milestones, AI recovery call if session drops.",
    icon: Smartphone,
    accent: "border-amber-400/40 hover:bg-amber-500/10",
    active: "border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/50",
  },
];

type LoginScreenProps = {
  onLogin: (role: UserRole, displayName: string) => void;
};

export function LoginScreen({ onLogin }: LoginScreenProps) {
  const [selectedRole, setSelectedRole] = useState<UserRole>("citizen");
  const [displayName, setDisplayName] = useState("");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onLogin(selectedRole, displayName.trim() || "Demo user");
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#0f2744]/80 p-6 shadow-2xl shadow-black/40 backdrop-blur sm:p-8"
      >
        <div className="flex flex-col items-center text-center sm:flex-row sm:items-start sm:text-left">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-white p-2 shadow-lg">
            <img src="/logo.png" alt="HarakaHelp" className="h-full w-full object-contain" />
          </div>
          <div className="mt-4 sm:mt-0 sm:ml-5">
            <HarakaWordmark />
            <p className="mt-1 text-xs uppercase tracking-[0.2em] text-blue-200/80">Relay-based emergency coordination</p>
            <p className="mt-2 text-sm leading-6 text-slate-300">Building a safer, more resilient Kenya — sign in with your role to continue.</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div>
            <label htmlFor="displayName" className="text-xs uppercase tracking-[0.18em] text-slate-400">
              Your name or ID (optional)
            </label>
            <input
              id="displayName"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Nairobi field unit"
              className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400/50"
            />
          </div>

          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-slate-400">Sign in as</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {loginRoles.map((role) => {
                const Icon = role.icon;
                const isActive = selectedRole === role.id;
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => setSelectedRole(role.id)}
                    className={`rounded-xl border p-4 text-left transition ${isActive ? role.active : `border-white/10 bg-white/[0.03] ${role.accent}`}`}
                  >
                    <span className="flex items-start gap-3">
                      <span className={`rounded-lg p-2 ${isActive ? "bg-white/15 text-white" : "bg-white/10 text-slate-300"}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span>
                        <span className="block font-semibold text-white">{role.name}</span>
                        <span className="text-xs text-slate-400">{role.subtitle}</span>
                        <span className="mt-1 block text-xs leading-5 text-slate-500">{role.description}</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-haraka-red px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-600"
          >
            <LogIn className="h-4 w-4" />
            Continue as {loginRoles.find((r) => r.id === selectedRole)?.name}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-500">
          Together, we respond faster. Together, we save more lives.
        </p>
      </motion.div>
    </div>
  );
}
