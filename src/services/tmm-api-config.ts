const HOSTED_TMM_API_BASE_URL = 'https://transport.civentral.tech/api/v1';

function resolveTmmApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_TMM_API_BASE_URL?.trim();
  if (configured && configured.toLowerCase() !== 'auto') {
    return configured.replace(/\/+$/, '');
  }

  return HOSTED_TMM_API_BASE_URL;
}

export const TMM_API_BASE_URL = resolveTmmApiBaseUrl();
