type VisualTheme = {
  keys: string[];
  gradient: string;
  c1: string;
  c2: string;
  accent: string;
  badge: string;
  render3D: (uid: string) => string;
};

const THEMES: VisualTheme[] = [
  {
    keys: ["cooling", "split ac", "ac service", "hvac", "air condition"],
    gradient: "from-sky-500 to-blue-700",
    c1: "#0284c7",
    c2: "#1e3a8a",
    accent: "#38bdf8",
    badge: "COOLING PRO",
    render3D: (u) => `
      <rect x="26" y="48" width="148" height="62" rx="16" fill="url(#g_${u})" stroke="#ffffff" stroke-width="3"/>
      <rect x="36" y="88" width="128" height="10" rx="5" fill="#0f172a" opacity="0.85"/>
      <circle cx="152" cy="64" r="5" fill="#4ade80"/>
      <path d="M58 112 Q50 132 62 148 M92 112 Q84 134 96 152 M126 112 Q118 132 130 148" stroke="#bae6fd" stroke-width="5" stroke-linecap="round" fill="none"/>
      <circle cx="145" cy="138" r="16" fill="#ffffff" opacity="0.9"/>
      <path d="M145 127 V149 M134 138 H156 M137 130 L153 146 M153 130 L137 146" stroke="#0284c7" stroke-width="3" stroke-linecap="round"/>
    `,
  },
  {
    keys: ["appliance", "fridge", "washing", "microwave", "geyser", "ro", "water purifier"],
    gradient: "from-teal-500 to-emerald-700",
    c1: "#0d9488",
    c2: "#064e3b",
    accent: "#5eead4",
    badge: "HOME TECH",
    render3D: (u) => `
      <rect x="46" y="30" width="108" height="140" rx="20" fill="url(#g_${u})" stroke="#ffffff" stroke-width="3"/>
      <circle cx="100" cy="108" r="34" fill="#0f172a" stroke="#99f6e4" stroke-width="5"/>
      <circle cx="100" cy="108" r="22" fill="#38bdf8" opacity="0.75"/>
      <path d="M84 108 Q100 94 116 108 Q100 124 84 108 Z" fill="#ffffff" opacity="0.85"/>
      <rect x="62" y="44" width="38" height="10" rx="5" fill="#ffffff" opacity="0.9"/>
      <circle cx="132" cy="49" r="6" fill="#fbbf24"/>
    `,
  },
  {
    keys: ["ac"],
    gradient: "from-blue-600 to-indigo-800",
    c1: "#2563eb",
    c2: "#1e1b4b",
    accent: "#93c5fd",
    badge: "AC EXPERT",
    render3D: (u) => `
      <rect x="28" y="44" width="144" height="64" rx="16" fill="url(#g_${u})" stroke="#ffffff" stroke-width="3"/>
      <rect x="42" y="86" width="116" height="8" rx="4" fill="#1e293b"/>
      <path d="M64 110 C56 128 70 138 62 154 M100 110 C92 128 106 138 98 154 M136 110 C128 128 142 138 134 154" stroke="#93c5fd" stroke-width="5" stroke-linecap="round" fill="none"/>
    `,
  },
  {
    keys: ["beauty", "salon", "parlour", "spa", "makeup", "hair", "facial"],
    gradient: "from-pink-500 to-rose-700",
    c1: "#ec4899",
    c2: "#881337",
    accent: "#fbcfe8",
    badge: "SALON & SPA",
    render3D: (u) => `
      <circle cx="100" cy="84" r="42" fill="url(#g_${u})" stroke="#ffffff" stroke-width="4"/>
      <circle cx="100" cy="84" r="28" fill="#fdf2f8" opacity="0.9"/>
      <path d="M62 154 C62 126 138 126 138 154 Z" fill="url(#g_${u})" stroke="#ffffff" stroke-width="3"/>
      <path d="M148 38 L152 50 L164 54 L152 58 L148 70 L144 58 L132 54 L144 50 Z" fill="#fde047"/>
      <circle cx="52" cy="52" r="7" fill="#fde047" opacity="0.9"/>
    `,
  },
  {
    keys: ["carpenter", "wood", "furniture", "door", "sofa"],
    gradient: "from-amber-600 to-orange-800",
    c1: "#d97706",
    c2: "#7c2d12",
    accent: "#fde68a",
    badge: "WOODWORK",
    render3D: (u) => `
      <rect x="44" y="114" width="112" height="38" rx="12" fill="url(#g_${u})" stroke="#ffffff" stroke-width="3"/>
      <path d="M88 46 L112 46 L108 114 L92 114 Z" fill="#fef3c7" stroke="#78350f" stroke-width="3"/>
      <rect x="64" y="34" width="72" height="24" rx="8" fill="#1e293b" stroke="#fbbf24" stroke-width="3"/>
      <circle cx="100" cy="46" r="5" fill="#fbbf24"/>
    `,
  },
  {
    keys: ["cctv", "security", "camera", "lock", "smart"],
    gradient: "from-slate-700 to-slate-950",
    c1: "#334155",
    c2: "#020617",
    accent: "#38bdf8",
    badge: "24x7 GUARD",
    render3D: (u) => `
      <rect x="40" y="64" width="108" height="54" rx="14" transform="rotate(-12 94 91)" fill="url(#g_${u})" stroke="#ffffff" stroke-width="3"/>
      <circle cx="144" cy="80" r="22" fill="#0f172a" stroke="#38bdf8" stroke-width="4"/>
      <circle cx="144" cy="80" r="10" fill="#38bdf8"/>
      <circle cx="140" cy="76" r="3" fill="#ffffff"/>
      <path d="M56 112 L56 150 L92 150" stroke="#cbd5e1" stroke-width="7" stroke-linecap="round" fill="none"/>
    `,
  },
  {
    keys: ["clean", "maid", "deep", "bathroom", "kitchen", "pest"],
    gradient: "from-emerald-500 to-teal-800",
    c1: "#10b981",
    c2: "#115e59",
    accent: "#a7f3d0",
    badge: "DEEP CLEAN",
    render3D: (u) => `
      <path d="M100 32 L114 78 L160 92 L114 106 L100 152 L86 106 L40 92 L86 78 Z" fill="url(#g_${u})" stroke="#ffffff" stroke-width="3"/>
      <circle cx="146" cy="48" r="12" fill="#fde047"/>
      <circle cx="54" cy="140" r="10" fill="#a7f3d0"/>
      <circle cx="148" cy="142" r="8" fill="#ffffff" opacity="0.9"/>
    `,
  },
  {
    keys: ["computer", "laptop", "pc", "digital", "web", "wifi", "internet", "printer"],
    gradient: "from-indigo-500 to-purple-800",
    c1: "#6366f1",
    c2: "#3b0764",
    accent: "#c4b5fd",
    badge: "IT & TECH",
    render3D: (u) => `
      <rect x="38" y="42" width="124" height="82" rx="14" fill="url(#g_${u})" stroke="#ffffff" stroke-width="3"/>
      <rect x="48" y="52" width="104" height="60" rx="8" fill="#0f172a"/>
      <path d="M66 84 L82 70 L96 86 L124 62" stroke="#38bdf8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <path d="M26 132 H174 L164 148 H36 Z" fill="#e2e8f0" stroke="#4f46e5" stroke-width="3"/>
    `,
  },
  {
    keys: ["electric", "wiring", "light", "fan", "inverter", "solar"],
    gradient: "from-yellow-500 to-amber-700",
    c1: "#eab308",
    c2: "#78350f",
    accent: "#fef08a",
    badge: "ELECTRICIAN",
    render3D: (u) => `
      <circle cx="100" cy="96" r="56" fill="url(#g_${u})" stroke="#ffffff" stroke-width="3"/>
      <polygon points="108,46 72,102 98,102 90,148 132,90 104,90" fill="#fef08a" stroke="#78350f" stroke-width="3" stroke-linejoin="round"/>
    `,
  },
  {
    keys: ["plumb", "pipe", "tap", "water", "tank", "motor"],
    gradient: "from-cyan-500 to-blue-800",
    c1: "#06b6d4",
    c2: "#1e3a8a",
    accent: "#a5f3fc",
    badge: "PLUMBER",
    render3D: (u) => `
      <path d="M44 92 H112 V64 H136 V92 H156 V118 H136 V142 H112 V118 H44 Z" fill="url(#g_${u})" stroke="#ffffff" stroke-width="3" stroke-linejoin="round"/>
      <path d="M124 146 C124 146 138 164 138 172 A14 14 0 1 1 110 172 C110 164 124 146 124 146 Z" fill="#38bdf8" stroke="#ffffff" stroke-width="2"/>
    `,
  },
  {
    keys: ["paint", "wall", "decor", "pop", "interior"],
    gradient: "from-fuchsia-500 to-purple-800",
    c1: "#d946ef",
    c2: "#581c87",
    accent: "#f5d0fe",
    badge: "PAINTER",
    render3D: (u) => `
      <rect x="42" y="38" width="104" height="40" rx="12" fill="url(#g_${u})" stroke="#ffffff" stroke-width="3"/>
      <path d="M146 58 H162 V96 H100 V154" stroke="#fde047" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <rect x="88" y="122" width="24" height="38" rx="8" fill="#1e293b" stroke="#ffffff" stroke-width="3"/>
    `,
  },
  {
    keys: ["shift", "pack", "mover", "parcel", "delivery", "ride", "car", "bike", "auto"],
    gradient: "from-orange-500 to-red-700",
    c1: "#f97316",
    c2: "#7f1d1d",
    accent: "#fed7aa",
    badge: "FAST MOVE",
    render3D: (u) => `
      <rect x="30" y="64" width="104" height="62" rx="14" fill="url(#g_${u})" stroke="#ffffff" stroke-width="3"/>
      <path d="M134 82 H162 L174 104 V126 H134 Z" fill="#fbbf24" stroke="#ffffff" stroke-width="3"/>
      <circle cx="64" cy="134" r="16" fill="#0f172a" stroke="#ffffff" stroke-width="4"/>
      <circle cx="148" cy="134" r="16" fill="#0f172a" stroke="#ffffff" stroke-width="4"/>
    `,
  },
  {
    keys: ["repair", "service", "fix", "maintenance", "install", "mechanic", "technician"],
    gradient: "from-indigo-600 to-slate-900",
    c1: "#4f46e5",
    c2: "#0f172a",
    accent: "#fbbf24",
    badge: "REPAIR PRO",
    render3D: (u) => `
      <circle cx="100" cy="92" r="52" fill="url(#g_${u})" stroke="#ffffff" stroke-width="3"/>
      <path d="M76 70 L124 118 M124 70 L76 118" stroke="#fbbf24" stroke-width="11" stroke-linecap="round"/>
      <circle cx="76" cy="70" r="11" fill="#ffffff"/>
      <circle cx="124" cy="118" r="11" fill="#ffffff"/>
      <circle cx="100" cy="94" r="9" fill="#0f172a" stroke="#38bdf8" stroke-width="3"/>
    `,
  },
];
const FALLBACK_PALETTES = [
  { c1: "#3b82f6", c2: "#1e1b4b", accent: "#93c5fd", gradient: "from-blue-500 to-indigo-800" },
  { c1: "#10b981", c2: "#064e3b", accent: "#6ee7b7", gradient: "from-emerald-500 to-teal-800" },
  { c1: "#f59e0b", c2: "#78350f", accent: "#fde68a", gradient: "from-amber-500 to-orange-800" },
  { c1: "#8b5cf6", c2: "#3b0764", accent: "#ddd6fe", gradient: "from-violet-500 to-purple-800" },
  { c1: "#ec4899", c2: "#831843", accent: "#fbcfe8", gradient: "from-pink-500 to-rose-800" },
];

export function generateAutoCategoryImageUrl(name: string): string {
  const cleanName = (name || "Service").trim();
  const lower = cleanName.toLowerCase();
  const hash = cleanName.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const uid = `u${hash}`;

  const matched = THEMES.find((t) => t.keys.some((k) => lower.includes(k)));
  const fb = FALLBACK_PALETTES[hash % FALLBACK_PALETTES.length];
  const c1 = matched ? matched.c1 : fb.c1;
  const c2 = matched ? matched.c2 : fb.c2;
  const accent = matched ? matched.accent : fb.accent;
  const badge = matched ? matched.badge : "VERIFIED PRO";

  const initials = cleanName
    .split(/[\s&]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("") || "VS";

  const visualBody = matched
    ? matched.render3D(uid)
    : `
      <circle cx="100" cy="96" r="54" fill="url(#g_${uid})" stroke="#ffffff" stroke-width="4"/>
      <text x="100" y="114" text-anchor="middle" font-size="44" font-weight="900" fill="#ffffff" font-family="sans-serif">${initials}</text>
    `;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
    <defs>
      <linearGradient id="bg_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="${c2}" stop-opacity="0.38"/>
      </linearGradient>
      <linearGradient id="g_${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="100%" stop-color="${c2}"/>
      </linearGradient>
    </defs>
    <rect width="200" height="200" rx="28" fill="url(#bg_${uid})"/>
    <circle cx="170" cy="30" r="45" fill="${accent}" opacity="0.25"/>
    ${visualBody}
    <rect x="44" y="168" width="112" height="20" rx="10" fill="#0f172a" opacity="0.88"/>
    <text x="100" y="182" text-anchor="middle" font-size="10" font-weight="800" fill="#fbbf24" font-family="sans-serif" letter-spacing="1">${badge}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function getSmartCategoryVisual(name: string, existingUrl?: string | null) {
  const cleanName = (name || "Service").trim();
  const lower = cleanName.toLowerCase();
  const matched = THEMES.find((t) => t.keys.some((k) => lower.includes(k)));
  const gradient = matched ? matched.gradient : "from-indigo-600 to-blue-800";

  const isRealUploaded =
    existingUrl &&
    (existingUrl.includes("product-images") ||
      existingUrl.includes("supabase.co/storage") ||
      existingUrl.startsWith("http"));

  const imageUrl = isRealUploaded ? existingUrl! : generateAutoCategoryImageUrl(cleanName);
  return { imageUrl, gradient };
}
