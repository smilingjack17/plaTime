import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { compileFunction, createContext } from 'node:vm';

const authOrigin = 'https://ca.account.sony.com';
const sonyOrigins = new Set([authOrigin, 'https://m.np.playstation.com']);
const authorizePath = '/api/authz/v3/oauth/authorize';
const authorizationCallback = 'com.scee.psxandroid.scecompcall://redirect/?';
const redirectStatuses = new Set([301, 302, 303, 307, 308]);
const trophyRequestTimeout = 10_000;

export function createSonyFetch(fetch) {
  return async (input, options) => {
    const url = new URL(input);
    if (url.protocol !== 'https:' || !sonyOrigins.has(url.origin) || url.username || url.password) {
      throw new Error('PlayStation request destination rejected');
    }

    const request = { ...options, redirect: 'manual' };
    if (url.pathname.startsWith('/api/trophy/')) {
      const deadline = AbortSignal.timeout(trophyRequestTimeout);
      request.signal = request.signal && typeof AbortSignal.any === 'function'
        ? AbortSignal.any([request.signal, deadline])
        : request.signal ?? deadline;
    }
    const response = await fetch(url, request);
    if (response.ok && !response.redirected) return response;

    // The SDK reads this native-app callback to get the OAuth code. It is never fetched.
    const isAuthorization = url.origin === authOrigin;
    const isOAuthCallback = isAuthorization && url.pathname === authorizePath &&
      (options?.method ?? 'GET') === 'GET' && !response.redirected && redirectStatuses.has(response.status) &&
      response.headers.get('location')?.startsWith(authorizationCallback);
    await response.body?.cancel().catch(() => {});
    if (isOAuthCallback) return response;

    throw Object.assign(new Error('PlayStation request failed'), { status: response.status, isAuthorization });
  };
}

const requiredMethods = [
  'exchangeNpssoForAccessCode',
  'exchangeAccessCodeForAuthTokens',
  'exchangeRefreshTokenForAuthTokens',
  'getProfileFromAccountId',
  'getUserPlayedGames',
  'getUserTrophiesForSpecificTitle',
  'getTitleTrophyGroups',
  'getTitleTrophies',
  'getUserTrophiesEarnedForTitle',
];

// The locked psn-api version exposes a self-contained CommonJS entry with no Fetch injection API.
// Evaluate that installed entry with its own Fetch binding and no Node module loader.
function loadPsnApi() {
  const filename = createRequire(import.meta.url).resolve('psn-api');
  const fetch = createSonyFetch((...args) => globalThis.fetch(...args));
  const parsingContext = createContext({ fetch, URL, URLSearchParams });
  const execute = compileFunction(readFileSync(filename, 'utf8'), ['exports'], { filename, parsingContext });
  const exports = {};
  execute(exports);
  if (!requiredMethods.every((name) => typeof exports[name] === 'function')) {
    throw new Error('Installed PlayStation client has an unsupported entry point');
  }
  return exports;
}

export const sonyPsnApi = loadPsnApi();
