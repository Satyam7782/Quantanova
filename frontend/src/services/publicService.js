import { apiRequest } from './apiClient';

/**
 * Fetches dynamic public resources from the Spring Boot API when available.
 * Returns { items, source: 'api' | 'sample', error } so callers never fabricate live status.
 */
async function fetchWithSampleFallback(path, sampleItems) {
  try {
    const response = await apiRequest(path);
    const items = Array.isArray(response?.data) ? response.data : [];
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
  getEvents: (sampleItems) => fetchWithSampleFallback('/events', sampleItems),
  getProjects: (sampleItems) => fetchWithSampleFallback('/projects', sampleItems),
  getCommittee: (sampleItems) => fetchWithSampleFallback('/committee', sampleItems),
  getAchievements: (sampleItems) => fetchWithSampleFallback('/achievements', sampleItems),
  getResources: (sampleItems) => fetchWithSampleFallback('/resources', sampleItems),
  getGallery: (sampleItems) => fetchWithSampleFallback('/gallery', sampleItems),
  submitContact: (payload) =>
    apiRequest('/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
