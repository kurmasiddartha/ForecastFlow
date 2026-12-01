/**
 * ForecastFlow Product Image Resolution Utility
 * Provides verified high-resolution Google/BigBasket/Amazon packshot images
 * for all retail catalog items with category and SVG fallbacks.
 */

/**
 * Builds a crisp, offline-safe SVG product packshot data URL for catalog items
 * that do not have an external packshot photo.
 */
function createPackshotSvg(brand, title, packSize, bgStart, bgEnd, accent) {
  const escapeXml = (str) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bgStart}"/>
        <stop offset="100%" stop-color="${bgEnd}"/>
      </linearGradient>
    </defs>
    <rect width="320" height="320" rx="28" fill="#f8fafc"/>
    <rect x="48" y="28" width="224" height="264" rx="24" fill="url(#bg)" stroke="${accent}" stroke-width="3"/>
    <rect x="64" y="46" width="192" height="40" rx="12" fill="rgba(255,255,255,0.92)"/>
    <text x="160" y="72" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="16" font-weight="800" fill="${bgEnd}">${escapeXml(brand)}</text>
    <circle cx="160" cy="148" r="44" fill="rgba(255,255,255,0.22)"/>
    <text x="160" y="156" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="22" font-weight="900" fill="#ffffff">${escapeXml(title)}</text>
    <rect x="96" y="222" width="128" height="36" rx="18" fill="#ffffff"/>
    <text x="160" y="245" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="14" font-weight="800" fill="${bgEnd}">${escapeXml(packSize)}</text>
  </svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const PRODUCT_IMAGE_MAP = {
  // --- Instant Foods & Snacks ---
  'PROD-MAGGI-70': 'https://www.bbassets.com/media/uploads/p/l/266160_33-maggi-masala-instant-noodles-vegetarian.jpg',
  'PROD-YIPPEE-65': 'https://www.bbassets.com/media/uploads/p/l/287005_20-sunfeast-yippee-magic-masala-noodles.jpg',
  'PROD-LAYS-MAGIC': 'https://www.bbassets.com/media/uploads/p/l/102750_22-lays-potato-chips-indias-magic-masala.jpg',
  'PROD-KURKURE-45': 'https://www.bbassets.com/media/uploads/p/l/102761_20-kurkure-namkeen-masala-munch.jpg',
  'PROD-PARLEG-100': 'https://www.bbassets.com/media/uploads/p/l/1203928_2-parle-biscuits-gluco-gold.jpg',
  'PROD-OREO-120': 'https://www.bbassets.com/media/uploads/p/l/40364575_2-cadbury-oreo-golden-vanilla-flavour-cookie-creme-sandwich-biscuit.jpg',
  'PROD-DAIRYMILK-50': 'https://www.bbassets.com/media/uploads/p/l/281026_26-cadbury-dairy-milk-chocolate.jpg',
  'PROD-GOODDAY-75': createPackshotSvg('BRITANNIA', 'Good Day', 'Butter 75g', '#f59e0b', '#b45309', '#fde68a'),
  'PROD-BHUJIA-200': createPackshotSvg("HALDIRAM'S", 'Aloo Bhujia', '200g Pack', '#ef4444', '#b91c1c', '#fecaca'),
  'PROD-DARKFANTASY-75': createPackshotSvg('SUNFEAST', 'Dark Fantasy', 'Choco 75g', '#581c87', '#3b0764', '#d8b4fe'),
  'PROD-POPCORN-90': createPackshotSvg('ACT II', 'Popcorn', 'Butter 90g', '#eab308', '#a16207', '#fef08a'),
  'PROD-KITKAT-38': createPackshotSvg('NESTLE', 'KitKat', '4-Finger 38.5g', '#dc2626', '#991b1b', '#fca5a5'),

  // --- Cold Beverages & Energy Drinks ---
  'PROD-STING-250': 'https://www.bbassets.com/media/uploads/p/l/40113908_5-sting-energy-drink.jpg',
  'PROD-THUMSUP-300': 'https://www.bbassets.com/media/uploads/p/l/40204558_3-thums-up-soft-drink.jpg',
  'PROD-REDBULL-250': 'https://www.bbassets.com/media/uploads/p/l/40362689_1-red-bull-the-pink-edition-white-peach-flavour-energy-drink.jpg',
  'PROD-NESCAFE-25': 'https://www.bbassets.com/media/uploads/p/l/267376_7-nescafe-classic-100-pure-instant-coffee.jpg',
  'PROD-MAAZA-600': createPackshotSvg('MAAZA', 'Mango Drink', '600ml PET', '#f97316', '#c2410c', '#fed7aa'),
  'PROD-SPRITE-300': createPackshotSvg('SPRITE', 'Lemon-Lime', '300ml Can', '#10b981', '#047857', '#a7f3d0'),
  'PROD-FROOTI-160': createPackshotSvg('PARLE', 'Frooti Mango', '160ml Tetra', '#fb923c', '#ea580c', '#ffedd5'),
  'PROD-LASSI-200': createPackshotSvg('AMUL', 'Rose Lassi', '200ml Tetra', '#ec4899', '#be185d', '#fbcfe8'),
  'PROD-TAJTEA-100': createPackshotSvg('TAJ MAHAL', 'Assam Tea', '100g Box', '#1d4ed8', '#1e3a8a', '#bfdbfe'),

  // --- Daily Dairy & Bakery ---
  'PROD-MILK-500': 'https://www.bbassets.com/media/uploads/p/l/306926_6-amul-homogenised-toned-milk.jpg',
  'PROD-EGGS-6': createPackshotSvg('FRESHO', 'Farm Eggs', 'Carton of 6', '#f59e0b', '#b45309', '#fde68a'),
  'PROD-BREAD-400': 'https://www.bbassets.com/media/uploads/p/l/40004461_6-modern-white-bread.jpg',
  'PROD-CURD-200': createPackshotSvg('MILKY MIST', 'Fresh Curd', 'Dahi 200g', '#0284c7', '#0369a1', '#bae6fd'),
  'PROD-BUTTER-100': createPackshotSvg('AMUL', 'Butter', 'Salted 100g', '#facc15', '#ca8a04', '#fef08a'),
  'PROD-PANEER-200': createPackshotSvg('AMUL', 'Malai Paneer', '200g Block', '#0ea5e9', '#0369a1', '#bae6fd'),
  'PROD-CHEESE-100': createPackshotSvg('BRITANNIA', 'Cheese Slices', '5-Pack 100g', '#f59e0b', '#d97706', '#fde68a'),
  'PROD-PAV-250': createPackshotSvg('HARVEST GOLD', 'Ladi Pav', '6 Buns 250g', '#d97706', '#92400e', '#fde68a'),
  'PROD-RUSK-200': createPackshotSvg('BRITANNIA', 'Milk Rusk', 'Toastea 200g', '#ea580c', '#9a3412', '#fed7aa'),

  // --- Student Stationery ---
  'PROD-NOTEBOOK-160': createPackshotSvg('CLASSMATE', 'Long Notebook', '160 Pages', '#4f46e5', '#312e81', '#c7d2fe'),
  'PROD-PEN-REYNOLDS': 'https://www.bbassets.com/media/uploads/p/l/40192803_2-reynolds-045-carbure-ball-pen-blue.jpg',
  'PROD-FEVIKWIK-1G': 'https://www.bbassets.com/media/uploads/p/l/40087825_8-pidilite-fevikwik-sm-one-drop-instant-adhesive.jpg',
  'PROD-HIGHLIGHTER-4': createPackshotSvg('FABER-CASTELL', 'Highlighters', '4-Color Set', '#84cc16', '#4d7c0f', '#d9f99d'),
  'PROD-CORRECTION-7': createPackshotSvg('CAMLIN', 'Correction Pen', '7ml Fluid', '#6366f1', '#4338ca', '#c7d2fe'),
  'PROD-STICKYNOTE-3X3': createPackshotSvg('ODDY', 'Sticky Notes', '3x3 Pastel', '#14b8a6', '#0f766e', '#99f6e4'),
  'PROD-GEOMETRY-BOX': createPackshotSvg('CAMLIN', 'Geometry Box', 'Scholar Kit', '#3b82f6', '#1d4ed8', '#bfdbfe'),

  // --- Kitchen Staples & Groceries ---
  'PROD-ATTA-5KG': 'https://www.bbassets.com/media/uploads/p/l/40127506_10-aashirvaad-shudh-chakki-atta.jpg',
  'PROD-OIL-1L': 'https://www.bbassets.com/media/uploads/p/l/274145_21-fortune-sun-lite-sunflower-refined-oil.jpg',
  'PROD-TOORDAL-1KG': createPackshotSvg('TATA SAMPANN', 'Toor Dal', 'Unpolished 1kg', '#d97706', '#92400e', '#fde68a'),
  'PROD-SUGAR-1KG': 'https://www.bbassets.com/media/uploads/p/l/40253563_2-madhur-sugar-pure-hygienic-fine-grain-natural-sulphur-free.jpg',
  'PROD-SALT-1KG': 'https://www.bbassets.com/media/uploads/p/l/241600_11-tata-salt-iodized.jpg',
  'PROD-BASMATI-1KG': createPackshotSvg('INDIA GATE', 'Basmati Rice', 'Everyday 1kg', '#7c3aed', '#4c1d95', '#ddd6fe'),
  'PROD-POHA-500': createPackshotSvg('TATA SAMPANN', 'Thick Poha', '500g Pack', '#059669', '#065f46', '#a7f3d0'),
  'PROD-SOOJI-500': createPackshotSvg('FORTUNE', 'Rava Sooji', '500g Pack', '#d97706', '#b45309', '#fde68a'),
  'PROD-HALDI-100': createPackshotSvg('EVEREST', 'Haldi Powder', 'Turmeric 100g', '#eab308', '#ca8a04', '#fef08a'),
  'PROD-GARAMMASALA-50': createPackshotSvg('MDH', 'Garam Masala', '50g Spice Box', '#dc2626', '#7f1d1d', '#fecaca'),
  'PROD-KETCHUP-500': createPackshotSvg('KISSAN', 'Tomato Ketchup', '500g Pouch', '#e11d48', '#9f1239', '#fecdd3'),

  // --- Personal Care & Hygiene ---
  'PROD-DOVE-75': 'https://www.bbassets.com/media/uploads/p/l/40016743_18-dove-cream-beauty-bathing-bar.jpg',
  'PROD-COLGATE-100': 'https://www.bbassets.com/media/uploads/p/l/40186855_19-colgate-strong-teeth-anticavity-toothpaste-with-amino-shakti-formula-provides-fresher-breath.jpg',
  'PROD-RAZOR-GILLETTE': 'https://www.bbassets.com/media/uploads/p/l/100028078_4-gillette-vector.jpg',
  'PROD-DETTOL-75': createPackshotSvg('DETTOL', 'Original Soap', '75g Bar', '#16a34a', '#166534', '#bbf7d0'),
  'PROD-HANDWASH-200': createPackshotSvg('LIFEBUOY', 'Handwash', '175ml Pouch', '#ef4444', '#991b1b', '#fecaca'),
  'PROD-HEADSHLD-180': createPackshotSvg('HEAD & SHOULDERS', 'Cool Menthol', '180ml Bottle', '#0284c7', '#075985', '#bae6fd'),
  'PROD-SURFEXCEL-500': createPackshotSvg('SURF EXCEL', 'Easy Wash', '500g Pack', '#2563eb', '#1e40af', '#bfdbfe'),
};

// Category default fallback images
export const CATEGORY_FALLBACK_IMAGES = {
  'Instant Foods & Snacks': 'https://www.bbassets.com/media/uploads/p/l/266160_33-maggi-masala-instant-noodles-vegetarian.jpg',
  'Cold Beverages & Energy Drinks': 'https://www.bbassets.com/media/uploads/p/l/40113908_5-sting-energy-drink.jpg',
  'Daily Dairy & Bakery': 'https://www.bbassets.com/media/uploads/p/l/306926_6-amul-homogenised-toned-milk.jpg',
  'Student Stationery': 'https://www.bbassets.com/media/uploads/p/l/40192803_2-reynolds-045-carbure-ball-pen-blue.jpg',
  'Kitchen Staples & Groceries': 'https://www.bbassets.com/media/uploads/p/l/40127506_10-aashirvaad-shudh-chakki-atta.jpg',
  'Personal Care & Hygiene': 'https://www.bbassets.com/media/uploads/p/l/40016743_18-dove-cream-beauty-bathing-bar.jpg',
};

/**
 * Resolves the best available image URL for any product item.
 * 1. Checks if the product has a custom or database image_url.
 * 2. Checks exact SKU in PRODUCT_IMAGE_MAP.
 * 3. Checks keyword match in product name.
 * 4. Falls back to category image.
 * 5. Falls back to a clean placeholder.
 */
export function getProductImage(product) {
  if (!product) return 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80';

  if (product.image_url && typeof product.image_url === 'string' && product.image_url.startsWith('http')) {
    return product.image_url;
  }

  const sku = (product.sku || '').toUpperCase();
  if (PRODUCT_IMAGE_MAP[sku]) {
    return PRODUCT_IMAGE_MAP[sku];
  }

  // Check product name keywords
  const name = (product.name || '').toLowerCase();
  if (name.includes('maggi')) return PRODUCT_IMAGE_MAP['PROD-MAGGI-70'];
  if (name.includes('yippee')) return PRODUCT_IMAGE_MAP['PROD-YIPPEE-65'];
  if (name.includes('lays') || name.includes("lay's")) return PRODUCT_IMAGE_MAP['PROD-LAYS-MAGIC'];
  if (name.includes('kurkure')) return PRODUCT_IMAGE_MAP['PROD-KURKURE-45'];
  if (name.includes('parle')) return PRODUCT_IMAGE_MAP['PROD-PARLEG-100'];
  if (name.includes('oreo')) return PRODUCT_IMAGE_MAP['PROD-OREO-120'];
  if (name.includes('dairy milk') || name.includes('chocolate')) return PRODUCT_IMAGE_MAP['PROD-DAIRYMILK-50'];
  if (name.includes('sting')) return PRODUCT_IMAGE_MAP['PROD-STING-250'];
  if (name.includes('thums up') || name.includes('cola')) return PRODUCT_IMAGE_MAP['PROD-THUMSUP-300'];
  if (name.includes('red bull')) return PRODUCT_IMAGE_MAP['PROD-REDBULL-250'];
  if (name.includes('nescafe') || name.includes('coffee')) return PRODUCT_IMAGE_MAP['PROD-NESCAFE-25'];
  if (name.includes('milk') || name.includes('amul')) return PRODUCT_IMAGE_MAP['PROD-MILK-500'];
  if (name.includes('egg')) return PRODUCT_IMAGE_MAP['PROD-EGGS-6'];
  if (name.includes('bread')) return PRODUCT_IMAGE_MAP['PROD-BREAD-400'];
  if (name.includes('curd') || name.includes('dahi')) return PRODUCT_IMAGE_MAP['PROD-CURD-200'];
  if (name.includes('notebook') || name.includes('register') || name.includes('book')) return PRODUCT_IMAGE_MAP['PROD-NOTEBOOK-160'];
  if (name.includes('pen') || name.includes('reynolds')) return PRODUCT_IMAGE_MAP['PROD-PEN-REYNOLDS'];
  if (name.includes('fevikwik') || name.includes('glue')) return PRODUCT_IMAGE_MAP['PROD-FEVIKWIK-1G'];
  if (name.includes('atta') || name.includes('wheat') || name.includes('flour')) return PRODUCT_IMAGE_MAP['PROD-ATTA-5KG'];
  if (name.includes('oil') || name.includes('fortune')) return PRODUCT_IMAGE_MAP['PROD-OIL-1L'];
  if (name.includes('dal') || name.includes('toor')) return PRODUCT_IMAGE_MAP['PROD-TOORDAL-1KG'];
  if (name.includes('sugar') || name.includes('madhur')) return PRODUCT_IMAGE_MAP['PROD-SUGAR-1KG'];
  if (name.includes('salt') || name.includes('tata salt')) return PRODUCT_IMAGE_MAP['PROD-SALT-1KG'];
  if (name.includes('dove') || name.includes('soap')) return PRODUCT_IMAGE_MAP['PROD-DOVE-75'];
  if (name.includes('colgate') || name.includes('paste')) return PRODUCT_IMAGE_MAP['PROD-COLGATE-100'];
  if (name.includes('razor') || name.includes('gillette')) return PRODUCT_IMAGE_MAP['PROD-RAZOR-GILLETTE'];

  // Check category fallback
  const cat = product.category_name || '';
  if (CATEGORY_FALLBACK_IMAGES[cat]) {
    return CATEGORY_FALLBACK_IMAGES[cat];
  }

  return 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80';
}
