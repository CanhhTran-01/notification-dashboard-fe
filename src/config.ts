const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

if (!configuredApiBaseUrl) {
  throw new Error('Missing VITE_API_BASE_URL in the environment configuration.');
}

export const API_BASE_URL = configuredApiBaseUrl.replace(/\/+$/, '');
