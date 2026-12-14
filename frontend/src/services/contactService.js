import api from './api.js';

/**
 * Submit a Contact Us form inquiry to POST /api/contact.
 */
export async function submitContactForm(payload) {
  const { data } = await api.post('/contact', payload);
  return data;
}

