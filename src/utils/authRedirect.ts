import * as Linking from 'expo-linking';

export function buildEmailRedirectUrl() {
  return Linking.createURL('auth/callback');
}

export function getAuthCallbackParams(url: string) {
  const normalized = new URL(url);
  const hash = normalized.hash.startsWith('#') ? normalized.hash.slice(1) : normalized.hash;

  const hashParams = new URLSearchParams(hash);
  const queryParams = normalized.searchParams;

  const read = (key: string) => hashParams.get(key) ?? queryParams.get(key);

  return {
    code: read('code'),
    token_hash: read('token_hash'),
    type: read('type'),
    access_token: read('access_token'),
    refresh_token: read('refresh_token'),
    error_code: read('error_code'),
    error_description: read('error_description'),
  };
}
