'use client';

import Link from 'next/link';
import { buildWhatsAppLink, DEFAULT_CATEGORIES, DEFAULT_SETTINGS, toSlug } from '../lib/defaults';
import { getCategoryDisplayName } from '../lib/i18n';
import { useLanguage } from './LanguageProvider';
import { InstagramIcon, LocationPinIcon, SupportHeadsetIcon, WhatsAppIcon } from './Ornaments';

export function SiteFooter({
  settings = DEFAULT_SETTINGS,
  categories = DEFAULT_CATEGORIES,
  showDirections = false,
}) {
  const { lang, t } = useLanguage();

  const waHref = buildWhatsAppLink(
    settings.whatsapp_number,
    'నమస్తే సూర్య బొటిక్ 🙏\n\nబ్లౌజ్ డిజైన్స్ మరియు స్టిచింగ్ గురించి వివరాలు తెలుసుకోవాలి.'
  );
  const instagramHref = settings.instagram_url || 'https://www.instagram.com/Surya_Boutique_Jrg/';
  const phone = settings.phone || '8500441833';
  const locationText =
    lang === 'te'
      ? settings.location_te || DEFAULT_SETTINGS.location_te
      : settings.location || DEFAULT_SETTINGS.location;
  const aboutText =
    lang === 'te'
      ? settings.about_text_te || DEFAULT_SETTINGS.about_text_te
      : settings.about_text || DEFAULT_SETTINGS.about_text;

  const contactTelugu =
    settings.contact_telugu || 'బ్లౌజ్ డిజైన్స్, స్టిచింగ్ కోసం ఇప్పుడే సంప్రదించండి !';
  const contactCta = lang === 'te' ? t.whatsappNow : settings.contact_cta || t.whatsappNow;
  const mapsUrl = String(settings.google_maps_url || '').trim();

  const visibleCategories = (categories && categories.length ? categories : DEFAULT_CATEGORIES)
    .filter((c) => c.visible !== false)
    .slice(0, 6);

  return (
    <footer id="contact-us" className="sb-footer-wrap">
      {/* Bottom Royal Maroon WhatsApp Contact Banner */}
      <section className="sb-contact-banner">
        <div className="sb-contact-top-edge" aria-hidden="true" />
        <div className="sb-container sb-contact-inner">
          <div className="sb-contact-left">
            <SupportHeadsetIcon className="sb-contact-headset" />
            <p className="sb-contact-telugu">{contactTelugu}</p>
          </div>
          <span className="sb-contact-vrule" aria-hidden="true" />
          <a href={waHref} target="_blank" rel="noreferrer" className="sb-whatsapp-banner-btn">
            <WhatsAppIcon className="sb-icon-wa-lg" />
            <span>{contactCta}</span>
          </a>
        </div>
      </section>

      {/* Boutique Address, About & Social Sub-Footer */}
      <div id="about-us" className="sb-subfooter">
        <div className="sb-container sb-subfooter-grid">
          <div className="sb-subfooter-brand">
            <h3>{settings.brand_name || 'SURYA BOUTIQUE'}</h3>
            <p>{aboutText}</p>
          </div>

          <div className="sb-subfooter-col">
            <h4>{t.visitContact}</h4>
            <p>{locationText}</p>

            {/* Show Get Directions ONLY in homepage footer when admin has configured exact Maps URL */}
            {showDirections && mapsUrl && (
              <p className="sb-directions-wrap">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="sb-directions-link"
                >
                  <LocationPinIcon className="sb-directions-pin" />
                  <span>{t.getDirections}</span>
                </a>
              </p>
            )}

            <p>
              {t.phoneLabel}: <a href={`tel:+91${phone.replace(/[^0-9]/g, '')}`}>+91 {phone}</a>
            </p>
            <p>
              {t.instagramLabel}:{' '}
              <a href={instagramHref} target="_blank" rel="noreferrer">
                {settings.instagram_handle || '@Surya_Boutique_Jrg'}
              </a>
            </p>
          </div>

          <div className="sb-subfooter-col">
            <h4>{t.collectionsHeading}</h4>
            <div className="sb-subfooter-links">
              {visibleCategories.map((cat) => (
                <Link key={cat.id || cat.name} href={`/category/${cat.slug || toSlug(cat.name)}`}>
                  {getCategoryDisplayName(cat, lang)}
                </Link>
              ))}
            </div>
            <div className="sb-subfooter-socials">
              <a href={instagramHref} target="_blank" rel="noreferrer" aria-label="Instagram">
                <InstagramIcon className="sb-icon-social" />
              </a>
              <a href={waHref} target="_blank" rel="noreferrer" aria-label="WhatsApp">
                <WhatsAppIcon className="sb-icon-social" />
              </a>
            </div>
          </div>
        </div>
        <div className="sb-subfooter-copy">
          © {new Date().getFullYear()} Surya Boutique · {locationText} · {t.footerRights}
        </div>
      </div>

      {/* Subtle Floating WhatsApp Quick Button */}
      <a
        href={waHref}
        target="_blank"
        rel="noreferrer"
        className="sb-floating-wa"
        aria-label="Chat with Surya Boutique on WhatsApp"
        title="Chat on WhatsApp"
      >
        <WhatsAppIcon className="sb-floating-wa-icon" />
      </a>
    </footer>
  );
}
