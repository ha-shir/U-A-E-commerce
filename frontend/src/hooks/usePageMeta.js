import { useEffect } from 'react';
import { siteConfig } from '../data/siteConfig';

export function usePageMeta(title, description) {
  useEffect(() => {
    document.title = title ? `${title} — ${siteConfig.brandName}` : `${siteConfig.brandName} — ${siteConfig.brandTagline}`;
    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement('meta');
        meta.name = 'description';
        document.head.appendChild(meta);
      }
      meta.setAttribute('content', description);
    }
  }, [title, description]);
}
