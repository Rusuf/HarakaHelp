type HarakaLogoProps = {
  className?: string;
  variant?: "light" | "dark";
};

export function HarakaLogo({ className = "h-10 w-10", variant = "light" }: HarakaLogoProps) {
  const fill = variant === "light" ? "#ffffff" : "#0f2744";

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <rect x="8" y="8" width="14" height="84" fill={fill} />
      <rect x="78" y="8" width="14" height="84" fill={fill} />
      <rect x="30" y="8" width="14" height="38" fill={fill} />
      <rect x="56" y="54" width="14" height="38" fill={fill} />
      <rect x="8" y="8" width="36" height="14" fill={fill} />
      <rect x="56" y="78" width="36" height="14" fill={fill} />
    </svg>
  );
}

export function HarakaWordmark({ className = "" }: { className?: string }) {
  return (
    <h1 className={`text-2xl font-bold tracking-tight sm:text-3xl ${className}`}>
      <span className="text-haraka-navy dark:text-slate-100">HARAKA</span>
      <span className="text-haraka-red">HELP</span>
    </h1>
  );
}
