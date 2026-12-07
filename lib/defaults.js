export const DEFAULT_CATEGORIES = [
  {
    id: 'cat-maggam-designs',
    name: 'Maggam Designs',
    name_te: 'మగ్గం డిజైన్లు',
    slug: 'maggam-designs',
    cover_image: '/images/cat-maggam.jpg',
    icon_key: 'maggam',
    code_prefix: 'M',
    next_seq: 1,
    sort_order: 1,
    visible: true,
  },
  {
    id: 'cat-computer-designs',
    name: 'Computer Designs',
    name_te: 'కంప్యూటర్ డిజైన్లు',
    slug: 'computer-designs',
    cover_image: '/images/cat-computer.jpg',
    icon_key: 'computer',
    code_prefix: 'C',
    next_seq: 1,
    sort_order: 2,
    visible: true,
  },
  {
    id: 'cat-dresses',
    name: 'Dresses',
    name_te: 'డ్రెస్ డిజైన్లు',
    slug: 'dresses',
    cover_image: '/images/cat-dresses.jpg',
    icon_key: 'dresses',
    code_prefix: 'D',
    next_seq: 1,
    sort_order: 3,
    visible: true,
  },
  {
    id: 'cat-blouses',
    name: 'Blouses',
    name_te: 'బ్లౌజ్ డిజైన్లు',
    slug: 'blouses',
    cover_image: '/images/cat-blouses.jpg',
    icon_key: 'blouses',
    code_prefix: 'B',
    next_seq: 1,
    sort_order: 4,
    visible: true,
  },
];

export const DEFAULT_BANNERS = [
  {
    id: 'banner-maggam-hero',
    eyebrow: 'CUSTOM BLOUSE DESIGNS',
    title_gold: 'Maggam Work',
    title_ivory: 'Blouse Designs',
    telugu_text: 'మీకు నచ్చినట్లు మీ బ్లౌజ్ డిజైన్ చేయించుకోవచ్చు',
    cta_text: 'ఇప్పుడే సంప్రదించండి',
    image: '/images/hero-maggam-1.jpg',
    sort_order: 1,
    active: true,
  },
  {
    id: 'banner-computer-hero',
    eyebrow: 'PRECISION EMBROIDERY',
    title_gold: 'Computer Work',
    title_ivory: 'Designer Blouses',
    telugu_text: 'అత్యాధునిక కంప్యూటర్ ఎంబ్రాయిడరీ డిజైన్లు మీ అభిరుచికి తగ్గట్టుగా',
    cta_text: 'ఇప్పుడే సంప్రదించండి',
    image: '/images/hero-computer-2.jpg',
    sort_order: 2,
    active: true,
  },
  {
    id: 'banner-bridal-hero',
    eyebrow: 'BRIDAL COUTURE & STITCHING',
    title_gold: 'Bridal Couture',
    title_ivory: 'Custom Stitching',
    telugu_text: 'పెళ్ళి కూతురు బ్లౌజులు మరియు డ్రెస్సులు ప్రత్యేకంగా రూపొందించబడును',
    cta_text: 'ఇప్పుడే సంప్రదించండి',
    image: '/images/hero-bridal-3.jpg',
    sort_order: 3,
    active: true,
  },
];

export const DEFAULT_SETTINGS = {
  brand_name: 'SURYA BOUTIQUE',
  header_tagline: 'BRIDAL WEAR • MAGGAM WORK • CUSTOM DESIGNS',
  location: 'Jangareddygudem, Andhra Pradesh',
  location_te: 'జంగారెడ్డిగూడెం, ఆంధ్రప్రదేశ్',
  google_maps_url: process.env.NEXT_PUBLIC_GOOGLE_MAPS_URL || '',
  phone: '8500441833',
  whatsapp_number: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '918500441833',
  instagram_handle: '@Surya_Boutique_Jrg',
  instagram_url:
    process.env.NEXT_PUBLIC_INSTAGRAM_URL || 'https://www.instagram.com/Surya_Boutique_Jrg/',
  craft_title: 'Your Design ♦ Our Craftsmanship',
  craft_title_te: 'మీ డిజైన్ ♦ మా నైపుణ్యం',
  craft_subtitle: 'Maggam Work | Computer Work | Stitching | Custom Designs',
  craft_subtitle_te: 'మగ్గం వర్క్ | కంప్యూటర్ వర్క్ | స్టిచింగ్ | కస్టమ్ డిజైన్లు',
  craft_left_image: '/images/craft-mannequin.jpg',
  craft_right_image: '/images/craft-tools.jpg',
  contact_telugu: 'బ్లౌజ్ డిజైన్స్, స్టిచింగ్ కోసం ఇప్పుడే సంప్రదించండి !',
  contact_cta: 'WhatsApp Now',
  about_text:
    'Surya Boutique in Jangareddygudem, Andhra Pradesh crafts bespoke royal Indian bridal Maggam work, intricate computer embroidery, designer blouses, custom ethnic dresses, and precision tailoring.',
  about_text_te:
    'జంగారెడ్డిగూడెం, ఆంధ్రప్రదేశ్‌లోని సూర్య బొటిక్‌లో పెళ్ళికూతురు మగ్గం వర్క్, కంప్యూటర్ ఎంబ్రాయిడరీ, డిజైనర్ బ్లౌజ్‌లు, డ్రెస్సులు మరియు ఖచ్చితమైన స్టిచింగ్ మీ అభిరుచికి తగ్గట్టుగా తయారు చేయబడతాయి.',
};

export function toSlug(name) {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'collection';
}

export function sanitizeCodePrefix(rawPrefix, fallbackName = '') {
  const cleaned = String(rawPrefix || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4);
  if (cleaned) return cleaned;
  const words = String(fallbackName || '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.slice(0, 3);
  return (words[0] || 'X').slice(0, 2);
}

export function formatSequentialCode(prefix, seqNumber) {
  const cleanPrefix = sanitizeCodePrefix(prefix);
  const num = Math.max(1, Number(seqNumber) || 1);
  return `SB-${cleanPrefix}${String(num).padStart(3, '0')}`;
}

export function formatDesignCode(design) {
  if (design?.design_code && String(design.design_code).trim()) {
    return String(design.design_code).trim().toUpperCase();
  }
  const raw = String(design?.id || '00000000').replace(/[^a-zA-Z0-9]/g, '');
  return `SB-${raw.slice(0, 8).toUpperCase()}`;
}

export function buildWhatsAppLink(whatsappNumber, message = '') {
  const digits = String(whatsappNumber || DEFAULT_SETTINGS.whatsapp_number).replace(/[^0-9]/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits || '918500441833';
  return message
    ? `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`
    : `https://wa.me/${normalized}`;
}

export function buildDesignPublicUrl(design, originOverride = '') {
  const code = formatDesignCode(design);
  const base =
    originOverride ||
    (typeof window !== 'undefined' && window.location?.origin) ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    '';
  const path = `/design/${encodeURIComponent(code)}`;
  return base ? `${base.replace(/\/$/, '')}${path}` : path;
}

/**
 * Short Telugu WhatsApp enquiry message (always Telugu regardless of UI language).
 */
export function buildDesignWhatsAppMessage(design, originOverride = '') {
  const code = formatDesignCode(design);
  const designUrl = buildDesignPublicUrl(design, originOverride);

  return [
    'నమస్తే సూర్య బొటిక్ 🙏',
    '',
    'నాకు ఈ డిజైన్ నచ్చింది.',
    '',
    `డిజైన్ కోడ్: ${code}`,
    `డిజైన్ లింక్: ${designUrl}`,
    '',
    'దీని ధర మరియు ఇతర వివరాలు తెలియజేయండి.',
  ].join('\n');
}
