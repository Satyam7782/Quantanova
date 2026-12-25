import { apiRequest } from './apiClient';

let publicConfigInFlight = null;

export function resetPublicConfigInFlight() {
  publicConfigInFlight = null;
}

function extractListItems(response) {
  const data = response?.data;
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.content)) return data.content;
  return [];
}

/**
 * Fetches dynamic public resources from the Spring Boot API when available.
 * Supports both list and PagedResponse envelopes.
 */
async function fetchWithSampleFallback(path, sampleItems) {
  try {
    const response = await apiRequest(path, { skipAuthRetry: true });
    return { items: extractListItems(response), source: 'api', error: null };
  } catch (err) {
    return {
      items: sampleItems,
      source: 'sample',
      error: err?.message || 'Backend API unavailable',
    };
  }
}

export const publicService = {
  getDomains: (sampleItems) => fetchWithSampleFallback('/domains', sampleItems),
  getEvents: (sampleItems) => fetchWithSampleFallback('/events', sampleItems),
  getLiveEvents: async (options = {}) => {
    const response = await apiRequest('/events', { skipAuthRetry: true, ...options });
    return extractListItems(response);
  },
  getProjects: (sampleItems) => fetchWithSampleFallback('/projects', sampleItems),
  getCommittee: (sampleItems) => fetchWithSampleFallback('/committee', sampleItems),
  getCommitteeArchive: () => fetchWithSampleFallback('/committee?includeInactive=true', []),
  getAchievements: (sampleItems) => fetchWithSampleFallback('/achievements', sampleItems),
  getResources: (sampleItems) => fetchWithSampleFallback('/resources', sampleItems),
  getGallery: (sampleItems) => fetchWithSampleFallback('/gallery', sampleItems),
  getPublicConfig: (options = {}) => {
    if (!publicConfigInFlight) {
      publicConfigInFlight = apiRequest('/admin/public-config', { skipAuthRetry: true, ...options }).finally(() => {
        publicConfigInFlight = null;
      });
    }
    return publicConfigInFlight;
  },
  submitContact: (payload) =>
    apiRequest('/contact', {
      method: 'POST',
      skipAuthRetry: true,
      body: JSON.stringify(payload),
    }),
};
