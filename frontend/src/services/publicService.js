import { apiRequest } from './apiClient';

/**
 * Fetches dynamic public resources from the Spring Boot API when available.
 * Supports both list and PagedResponse envelopes.
 */
async function fetchWithSampleFallback(path, sampleItems) {
  try {
    const response = await apiRequest(path, { skipAuthRetry: true });
    const data = response?.data;
    const items = Array.isArray(data)
      ? data
      : Array.isArray(data?.content)
        ? data.content
        : [];
    return { items, source: 'api', error: null };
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
  getProjects: (sampleItems) => fetchWithSampleFallback('/projects', sampleItems),
  getCommittee: (sampleItems) => fetchWithSampleFallback('/committee', sampleItems),
  getCommitteeArchive: () => fetchWithSampleFallback('/committee?includeInactive=true', []),
  getAchievements: (sampleItems) => fetchWithSampleFallback('/achievements', sampleItems),
  getResources: (sampleItems) => fetchWithSampleFallback('/resources', sampleItems),
  getGallery: (sampleItems) => fetchWithSampleFallback('/gallery', sampleItems),
  getPublicConfig: () => apiRequest('/admin/public-config', { skipAuthRetry: true }),
  submitContact: (payload) =>
    apiRequest('/contact', {
      method: 'POST',
      skipAuthRetry: true,
      body: JSON.stringify(payload),
    }),
};
