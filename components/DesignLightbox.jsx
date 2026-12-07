'use client';

import { useState, useEffect } from 'react';
import {
  buildDesignWhatsAppMessage,
  buildWhatsAppLink,
  DEFAULT_SETTINGS,
  formatDesignCode,
} from '../lib/defaults';
import { WhatsAppIcon } from './Ornaments';

export function DesignLightbox({ design, settings = DEFAULT_SETTINGS, onClose, allowZoom = true }) {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setZoomed(false);
    if (!design) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [design, onClose]);

  if (!design) return null;

  const code = formatDesignCode(design);
  const waMessage = buildDesignWhatsAppMessage(design);
  const waHref = buildWhatsAppLink(settings.whatsapp_number, waMessage);

  return (
    <div className="sb-lightbox-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={design.title}>
      <div className="sb-lightbox-card" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="sb-lightbox-close"
          onClick={onClose}
          aria-label="Close image preview"
        >
          ×
        </button>

        <div className={`sb-lightbox-media ${zoomed ? 'is-zoomed' : ''}`}>
          <img
            src={design.image}
            alt={design.title}
            onClick={() => allowZoom && setZoomed((z) => !z)}
            title={allowZoom ? (zoomed ? 'Click to reset zoom' : 'Click to zoom in') : design.title}
          />
          {allowZoom && (
            <button
              type="button"
              className="sb-zoom-toggle"
              onClick={() => setZoomed((z) => !z)}
            >
              {zoomed ? 'Reset Zoom' : 'Zoom Image'}
            </button>
          )}
        </div>

        <div className="sb-lightbox-info">
          <div className="sb-lightbox-meta">
            <span className="sb-code-pill">{code}</span>
            {design.category && <span className="sb-cat-pill">{design.category}</span>}
          </div>
          <h3>{design.title}</h3>
          {design.price && <p className="sb-lightbox-price">₹{design.price}</p>}
          {design.description && <p className="sb-lightbox-desc">{design.description}</p>}

          <a href={waHref} target="_blank" rel="noreferrer" className="sb-gold-cta sb-lightbox-wa">
            <WhatsAppIcon className="sb-icon-wa-btn" />
            <span>Enquire on WhatsApp</span>
          </a>
        </div>
      </div>
    </div>
  );
}
