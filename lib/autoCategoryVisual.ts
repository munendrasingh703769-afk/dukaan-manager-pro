// 100% Instant In-Built HD SVG Visual Generator (Zero external network failure)

type VisualTheme = {
  keys: string[];
  gradient: string;
  bgLight: string;
  accent: string;
  svgInner: string;
};

const THEMES: VisualTheme[] = [
  {
    keys: ['ac', 'cooling', 'air'],
    gradient: 'from-sky-500 to-blue-600',
    bgLight: '#E0F2FE',
    accent: '#0284C7',
    svgInner: `<rect x="28" y="42" width="144" height="58" rx="14" fill="#fff" stroke="#0284C7" stroke-width="5"/><line x1="44" y1="84" x2="156" y2="84" stroke="#38BDF8" stroke-width="5" stroke-linecap="round"/><path d="M62 114 Q55 130 65 144 M100 114 Q93 130 103 144 M138 114 Q131 130 141 144" stroke="#0284C7" stroke-width="5" fill="none" stroke-linecap="round"/>`
  },
  {
    keys: ['appliance', 'fridge', 'washing', 'microwave'],
    gradient: 'from-cyan-500 to-teal-600',
    bgLight: '#CCFBF1',
    accent: '#0D9488',
    svgInner: `<rect x="52" y="28" width="96" height="144" rx="16" fill="#fff" stroke="#0D9488" stroke-width="5"/><circle cx="100" cy="112" r="30" fill="#CCFBF1" stroke="#0D9488" stroke-width="5"/><circle cx="72" cy="48" r="5" fill="#0D9488"/><circle cx="90" cy="48" r="5" fill="#14B8A6"/>`
  },
  {
    keys: ['beauty', 'salon', 'parlour', 'spa', 'makeup'],
    gradient: 'from-pink-500 to-rose-600',
    bgLight: '#FCE7F3',
    accent: '#DB2777',
    svgInner: `<circle cx="100" cy="86" r="38" fill="#fff" stroke="#DB2777" stroke-width="5"/><path d="M74 146 C74 126 126 126 126 146" fill="#FBCFE8" stroke="#DB2777" stroke-width="5" stroke-linecap="round"/><path d="M142 42 L146 54 L158 58 L146 62 L142 74 L138 62 L126 58 L138 54 Z" fill="#F43F5E"/>`
  },
  {
    keys: ['carpenter', 'wood', 'furniture'],
    gradient: 'from-amber-600 to-orange-700',
    bgLight: '#FEF3C7',
    accent: '#B45309',
    svgInner: `<path d="M44 134 L124 54 L146 76 L66 156 Z" fill="#fff" stroke="#B45309" stroke-width="5"/><rect x="112" y="38" width="44" height="22" rx="6" transform="rotate(45 112 38)" fill="#F59E0B" stroke="#B45309" stroke-width="4"/>`
  },
  {
    keys: ['cctv', 'security', 'camera'],
    gradient: 'from-slate-700 to-slate-900',
    bgLight: '#E2E8F0',
    accent: '#1E293B',
    svgInner: `<path d="M42 72 L134 52 L146 92 L54 112 Z" fill="#fff" stroke="#1E293B" stroke-width="5"/><circle cx="144" cy="72" r="14" fill="#38BDF8" stroke="#1E293B" stroke-width="4"/><path d="M76 108 L76 146 L112 146" fill="none" stroke="#1E293B" stroke-width="6" stroke-linecap="round"/>`
  },
  {
    keys: ['clean', 'maid', 'deep', 'sofa', 'bathroom'],
    gradient: 'from-emerald-500 to-teal-600',
    bgLight: '#D1FAE5',
    accent: '#059669',
    svgInner: `<path d="M100 34 L112 72 L150 84 L112 96 L100 134 L88 96 L50 84 L88 72 Z" fill="#fff" stroke="#059669" stroke-width="5"/><circle cx="144" cy="134" r="14" fill="#6EE7B7" stroke="#059669" stroke-width="4"/><circle cx="58" cy="138" r="10" fill="#A7F3D0" stroke="#059669" stroke-width="4"/>`
  },
  {
    keys: ['computer', 'laptop', 'pc', 'digital', 'web', 'wifi', 'internet'],
    gradient: 'from-indigo-500 to-blue-700',
    bgLight: '#E0E7FF',
    accent: '#4338CA',
    svgInner: `<rect x="44" y="44" width="112" height="76" rx="10" fill="#fff" stroke="#4338CA" stroke-width="5"/><path d="M28 128 L172 128 L160 144 L40 144 Z" fill="#C7D2FE" stroke="#4338CA" stroke-width="4"/>`
  },
  {
    keys: ['electric', 'wiring', 'light', 'fan', 'inverter'],
    gradient: 'from-yellow-500 to-amber-600',
    bgLight: '#FEF9C3',
    accent: '#CA8A04',
    svgInner: `<polygon points="110,28 58,106 98,106 88,170 144,90 104,90" fill="#FACC15" stroke="#A16207" stroke-width="5" stroke-linejoin="round"/>`
  },
  {
    keys: ['plumb', 'pipe', 'tap', 'water'],
    gradient: 'from-blue-500 to-cyan-600',
    bgLight: '#DBEAFE',
    accent: '#1D4ED8',
    svgInner: `<path d="M44 92 L116 92 L116 64 L144 64 L144 118 L44 118 Z" fill="#fff" stroke="#1D4ED8" stroke-width="5"/><path d="M130 130 C130 130 116 150 130 162 C144 150 130 130 130 130 Z" fill="#38BDF8" stroke="#1D4ED8" stroke-width="4"/>`
  },
  {
    keys: ['paint', 'wall', 'decor'],
    gradient: 'from-fuchsia-500 to-purple-600',
    bgLight: '#FAE8FF',
    accent: '#A21CAF',
    svgInner: `<rect x="46" y="42" width="96" height="36" rx="10" fill="#F0ABFC" stroke="#A21CAF" stroke-width="5"/><path d="M142 60 L158 60 L158 102 L100 102 L100 156" fill="none" stroke="#A21CAF" stroke-width="6" stroke-linecap="round"/>`
  },
  {
    keys: ['shift', 'pack', 'mover', 'parcel', 'delivery', 'ride', 'car', 'bike'],
    gradient: 'from-orange-500 to-red-600',
    bgLight: '#FFEDD5',
    accent: '#C2410C',
    svgInner: `<rect x="44" y="54" width="112" height="92" rx="14" fill="#fff" stroke="#C2410C" stroke-width="5"/><line x1="44" y1="88" x2="156" y2="88" stroke="#F97316" stroke-width="5"/><rect x="86" y="54" width="28" height="48" fill="#FDBA74" stroke="#C2410C" stroke-width="4"/>`
  },
  {
    keys: ['loan', 'gold', 'business', 'finance'],
    gradient: 'from-amber-500 to-orange-600',
    bgLight: '#FEF3C7',
    accent: '#B45309',
    svgInner: `<circle cx="100" cy="100" r="54" fill="#FDE047" stroke="#B45309" stroke-width="6"/><text x="100" y="118" text-anchor="middle" font-size="56" font-weight="900" fill="#92400E" font-family="sans-serif">₹</text>`
  },
  {
    keys: ['mobile', 'phone'],
    gradient: 'from-violet-600 to-indigo-700',
    bgLight: '#EDE9FE',
    accent: '#5B21B6',
    svgInner: `<rect x="64" y="30" width="72" height="140" rx="16" fill="#fff" stroke="#5B21B6" stroke-width="5"/><circle cx="100" cy="150" r="6" fill="#5B21B6"/>`
  },
  {
    keys: ['tuition', 'education', 'study'],
    gradient: 'from-emerald-600 to-green-700',
    bgLight: '#DCFCE7',
    accent: '#15803D',
    svgInner: `<path d="M36 64 L100 40 L164 64 L100 88 Z" fill="#4ADE80" stroke="#15803D" stroke-width="5"/><path d="M58 76 L58 122 C58 136 142 136 142 122 L142 76" fill="#fff" stroke="#15803D" stroke-width="5"/>`
  }
];

export function generateAutoCategoryImageUrl(name: string): string {
  const cleanName = (name || 'Service').trim();
  const lower = cleanName.toLowerCase();
  const matched = THEMES.find((t) => t.keys.some((k) => lower.includes(k)));
  const bg = matched?.bgLight || '#E0E7FF';
  const accent = matched?.accent || '#4338CA';
  const initials = cleanName.slice(0, 2).toUpperCase();
  const inner = matched?.svgInner || `<circle cx="100" cy="100" r="52" fill="#fff" stroke="${accent}" stroke-width="6"/><text x="100" y="118" text-anchor="middle" font-size="46" font-weight="900" fill="${accent}" font-family="sans-serif">${initials}</text>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200"><defs><radialGradient id="g" cx="30%" cy="25%" r="80%"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="${bg}"/></radialGradient></defs><rect width="200" height="200" fill="url(#g)"/>${inner}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function getSmartCategoryVisual(name: string, existingUrl?: string | null) {
  const cleanName = (name || 'Service').trim();
  const lower = cleanName.toLowerCase();
  const matched = THEMES.find((t) => t.keys.some((k) => lower.includes(k)));
  const gradient = matched?.gradient || 'from-indigo-600 to-blue-700';

  const useAuto = !existingUrl || existingUrl.includes('product-images') || existingUrl.includes('pollinations.ai');
  const imageUrl = useAuto ? generateAutoCategoryImageUrl(cleanName) : existingUrl;

  return { imageUrl, gradient };
}
