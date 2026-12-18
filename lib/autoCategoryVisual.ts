// Smart Dynamic Auto-Image & Visual Generator for Categories, Sub-Categories & Services
// Automatically generates clean photorealistic HD visuals for any existing or newly added name

const KEYWORD_PROMPTS: Array<{ keys: string[]; prompt: string; gradient: string }> = [
  { keys: ['ac', 'cooling', 'air condition'], prompt: 'modern split air conditioner technician servicing clean luxury living room wall photorealistic studio lighting', gradient: 'from-sky-500 to-blue-600' },
  { keys: ['appliance', 'fridge', 'washing', 'microwave'], prompt: 'modern home appliances refrigerator washing machine sleek kitchen photorealistic product shot', gradient: 'from-cyan-500 to-teal-600' },
  { keys: ['beauty', 'salon', 'parlour', 'makeup', 'spa', 'facial'], prompt: 'luxury home beauty salon spa cosmetics skincare kit clean aesthetic studio photo', gradient: 'from-pink-500 to-rose-600' },
  { keys: ['carpenter', 'wood', 'furniture'], prompt: 'modern custom wooden furniture craftsmanship clean interior design photorealistic', gradient: 'from-amber-600 to-orange-700' },
  { keys: ['cctv', 'security', 'camera'], prompt: 'smart white dome cctv security camera mounted on modern home exterior photorealistic', gradient: 'from-slate-700 to-slate-900' },
  { keys: ['clean', 'maid', 'deep clean', 'sofa', 'bathroom'], prompt: 'sparkling clean modern luxury home living room sofa professional cleaning photorealistic', gradient: 'from-emerald-500 to-teal-600' },
  { keys: ['computer', 'laptop', 'pc', 'it'], prompt: 'sleek modern laptop computer workstation repair hardware studio lighting photorealistic', gradient: 'from-indigo-500 to-blue-700' },
  { keys: ['digital', 'web', 'marketing', 'software'], prompt: 'modern digital workspace smartphone tablet analytics interface clean 3d studio render', gradient: 'from-violet-600 to-indigo-700' },
  { keys: ['electric', 'wiring', 'inverter', 'fan', 'light'], prompt: 'modern smart home electrical panel LED lighting clean minimalist photorealistic', gradient: 'from-yellow-500 to-amber-600' },
  { keys: ['plumb', 'pipe', 'tap', 'water', 'bath'], prompt: 'luxury modern chrome bathroom faucet sink plumbing fixtures photorealistic', gradient: 'from-blue-500 to-cyan-600' },
  { keys: ['paint', 'wall', 'decor'], prompt: 'freshly painted modern pastel living room wall paint roller aesthetic interior photo', gradient: 'from-fuchsia-500 to-purple-600' },
  { keys: ['pest', 'termite', 'cockroach'], prompt: 'clean hygienic modern home kitchen pest free protection shield photorealistic', gradient: 'from-lime-600 to-emerald-700' },
  { keys: ['shift', 'pack', 'mover', 'transport', 'delivery', 'parcel'], prompt: 'neat cardboard moving boxes delivery van modern home shifting service photorealistic', gradient: 'from-orange-500 to-red-600' },
  { keys: ['laundry', 'dry clean', 'iron', 'wash'], prompt: 'neatly folded fresh clothes laundry basket modern laundry service photorealistic', gradient: 'from-sky-400 to-indigo-500' },
  { keys: ['mobile', 'phone', 'screen'], prompt: 'modern flagship smartphone repair sleek glass screen studio lighting photorealistic', gradient: 'from-blue-600 to-violet-700' },
  { keys: ['construction', 'civil', 'mason', 'tile', 'renovat'], prompt: 'modern architectural home renovation interior construction clean photorealistic', gradient: 'from-stone-600 to-amber-800' },
  { keys: ['labour', 'helper', 'worker'], prompt: 'professional uniformed home maintenance helper toolkit clean photorealistic', gradient: 'from-amber-500 to-yellow-600' },
  { keys: ['tuition', 'education', 'teach', 'study', 'class'], prompt: 'modern study desk books tablet online education warm lighting photorealistic', gradient: 'from-emerald-600 to-green-700' },
  { keys: ['wifi', 'internet', 'broadband', 'router'], prompt: 'sleek modern high speed wifi router glowing signal modern home desk photorealistic', gradient: 'from-cyan-600 to-blue-700' },
  { keys: ['loan', 'finance', 'gold', 'business'], prompt: 'modern financial growth gold coins calculator clean banking concept photorealistic', gradient: 'from-amber-500 to-orange-600' },
  { keys: ['bike', 'car', 'ride', 'auto', 'taxi'], prompt: 'modern sleek city car and scooter urban mobility clean studio photorealistic', gradient: 'from-indigo-600 to-purple-700' },
];

export function generateAutoCategoryImageUrl(name: string): string {
  const cleanName = (name || 'Home Service').trim();
  const lower = cleanName.toLowerCase();
  const matched = KEYWORD_PROMPTS.find((item) => item.keys.some((k) => lower.includes(k)));
  const promptText = matched
    ? matched.prompt
    : `${cleanName} professional Indian home service clean modern studio photography high quality`;
  const seed = Array.from(lower).reduce((acc, ch) => acc + ch.charCodeAt(0), 101);
  return `https://pollinations.ai{encodeURIComponent(promptText)}?width=512&height=512&nologo=true&seed=${seed}`;
}

export function getSmartCategoryVisual(name: string, existingUrl?: string | null) {
  const cleanName = (name || 'Service').trim();
  const lower = cleanName.toLowerCase();
  const matched = KEYWORD_PROMPTS.find((item) => item.keys.some((k) => lower.includes(k)));
  const gradient = matched?.gradient || 'from-blue-600 to-indigo-700';

  // Use custom uploaded photo only if it is NOT the old generic bucket or empty; otherwise generate crisp HD visual
  const isOldGeneric = !existingUrl || existingUrl.includes('product-images');
  const imageUrl = isOldGeneric ? generateAutoCategoryImageUrl(cleanName) : existingUrl;

  return { imageUrl, gradient };
}
