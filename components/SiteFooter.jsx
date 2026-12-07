'use client';

import Link from 'next/link';
import { buildWhatsAppLink, DEFAULT_SETTINGS } from '../lib/defaults';
import { InstagramIcon, SupportHeadsetIcon, WhatsAppIcon } from './Ornaments';

export function SiteFooter({ settings = DEFAULT_SETTINGS }) {
  const waHref = buildWhatsAppLink(
    settings.whatsapp_number,
    'Hello Surya Boutique, I would like to enquire about blouse designs & stitching.'
  );
  const instagramHref = settings.instagram_url || 'https://www.instagram.com/Surya_Boutique_Jrg/';
  const phone = settings.phone || '8500441833';
  const location = settings.location || 'Jangareddygudem, Andhra Pradesh';
  const contactTelugu =
    settings.contact_telugu || 'బ్లౌజ్ డిజైన్స్, స్టిచింగ్ కోసం ఇప్పుడే సంప్రదించండి !';
  const contactCta = settings.contact_cta || 'WhatsApp Now';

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
            <p>{settings.about_text || DEFAULT_SETTINGS.about_text}</p>
          </div>
          <div className="sb-subfooter-col">
            <h4>Visit &amp; Contact</h4>
            <p>{location}</p>
            <p>
              Phone: <a href={`tel:+91${phone.replace(/[^0-9]/g, '')}`}>+91 {phone}</a>
            </p>
            <p>
              Instagram:{' '}
              <a href={instagramHref} target="_blank" rel="noreferrer">
                {settings.instagram_handle || '@Surya_Boutique_Jrg'}
              </a>
            </p>
          </div>
          <div className="sb-subfooter-col">
            <h4>Collections</h4>
            <div className="sb-subfooter-links">
              <Link href="/category/maggam-designs">Maggam Designs</Link>
              <Link href="/category/computer-designs">Computer Designs</Link>
              <Link href="/category/dresses">Dresses</Link>
              <Link href="/category/blouses">Blouses</Link>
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
          © {new Date().getFullYear()} Surya Boutique · {location} · Royal Bridal Craftsmanship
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
