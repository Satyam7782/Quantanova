import { useEffect } from 'react';

const DEFAULT_DESCRIPTION =
  'MRU–QuantaNova — Future and Emerging Technologies Club at Malla Reddy University, Hyderabad. Innovate. Research. Collaborate. Lead.';

/**
 * Updates document title and meta description per route for search-friendly metadata.
 */
export function usePageMeta({ title, description = DEFAULT_DESCRIPTION }) {
  useEffect(() => {
    document.title = title ? `${title} | MRU–QuantaNova` : 'MRU–QuantaNova | Future & Emerging Technologies Club';

    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement('meta');
      metaDesc.setAttribute('name', 'description');
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute('content', description);
  }, [title, description]);
}
