import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer as createHttpServer } from 'node:http';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createPsnService } from './psn-service.mjs';

const maxBodyBytes = 16 * 1024;
const sonyImageHosts = new Set(['image.api.playstation.com', 'psnobj.prod.dl.playstation.net']);
const legacyTrophyImageHost = 'trophy01.np.community.playstation.net';
const staticFiles = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/theme-init.js', ['theme-init.js', 'text/javascript; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/app.js', ['app.js', 'text/javascript; charset=utf-8']],
  ['/favicon.svg', ['favicon.svg', 'image/svg+xml']],
  ['/motion.js', ['motion.js', 'text/javascript; charset=utf-8']],
  ['/vendor/gsap.min.js', ['vendor/gsap.min.js', 'text/javascript; charset=utf-8']],
  ['/media/welcome-640.webp', ['media/welcome-640.webp', 'image/webp']],
  ['/media/welcome-1120.webp', ['media/welcome-1120.webp', 'image/webp']],
  ['/media/pixel-platinum.gif', ['media/pixel-platinum.gif', 'image/gif']],
  ['/media/pixel-platinum.png', ['media/pixel-platinum.png', 'image/png']],
  ['/fonts/bricolage-grotesque-latin.woff2', ['fonts/bricolage-grotesque-latin.woff2', 'font/woff2']],
  ['/fonts/bricolage-grotesque-latin-ext.woff2', ['fonts/bricolage-grotesque-latin-ext.woff2', 'font/woff2']],
  ['/fonts/space-grotesk-latin.woff2', ['fonts/space-grotesk-latin.woff2', 'font/woff2']],
  ['/fonts/space-grotesk-latin-ext.woff2', ['fonts/space-grotesk-latin-ext.woff2', 'font/woff2']],
]);

const serviceErrors = {
  INVALID_AUTH: {
    status: 401,
    message: 'Your PlayStation session is invalid or expired. Connect with a new NPSSO token.',
  },
  PRIVACY_RESTRICTED: {
    status: 403,
    message: 'PlayStation privacy settings prevent access to your played games.',
  },
  RATE_LIMITED: {
    status: 429,
    message: 'PlayStation is limiting requests. Wait a moment before trying again.',
  },
  NETWORK_ERROR: {
    status: 502,
    message: 'PlayStation could not be reached or returned an unexpected response. Try again.',
  },
  TROPHY_UNAVAILABLE: {
    status: 404,
    message: 'PlayStation has no trophy data available for this game.',
  },
};

const localErrors = {
  BAD_REQUEST: { status: 400, message: 'The request could not be understood.' },
  FORBIDDEN_HOST: { status: 403, message: 'Request host is not allowed.' },
  FORBIDDEN_ORIGIN: { status: 403, message: 'Request origin is not allowed.' },
  REQUEST_TOO_LARGE: { status: 413, message: 'Request body is too large.' },
  NOT_FOUND: { status: 404, message: 'Not found.' },
};

function setSecurityHeaders(response) {
  response.setHeader('Content-Security-Policy', [
    "default-src 'self'",
    "base-uri 'none'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "font-src 'self'",
    "connect-src 'self'",
    `img-src 'self' https://image.api.playstation.com https://psnobj.prod.dl.playstation.net https://${legacyTrophyImageHost}/trophy/np/`,
  ].join('; '));
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Frame-Options', 'DENY');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  response.setHeader('Cache-Control', 'no-store');
}

function writeJson(response, status, body) {
  const text = JSON.stringify(body);
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
  });
  response.end(text);
}

function safeStatus(status) {
  return {
    connected: status?.connected === true,
    onlineId: typeof status?.onlineId === 'string' ? status.onlineId : null,
    lastUpdated: typeof status?.lastUpdated === 'string' ? status.lastUpdated : null,
    count: Number.isSafeInteger(status?.count) && status.count >= 0 ? status.count : 0,
  };
}

function safeGames(games) {
  if (!Array.isArray(games)) return [];
  return games.map((game) => ({
    titleId: game?.titleId ?? null,
    title: typeof game?.title === 'string' ? game.title : 'Unknown title',
    imageUrl: typeof game?.imageUrl === 'string' ? game.imageUrl : null,
    platform: typeof game?.platform === 'string' ? game.platform : 'Unknown',
    durationSeconds: Number.isSafeInteger(game?.durationSeconds) && game.durationSeconds >= 0
      ? game.durationSeconds
      : null,
    firstPlayedAt: typeof game?.firstPlayedAt === 'string' ? game.firstPlayedAt : null,
    lastPlayedAt: typeof game?.lastPlayedAt === 'string' ? game.lastPlayedAt : null,
  }));
}

function safeTrophyCounts(value) {
  if (!value || typeof value !== 'object') return null;
  const counts = {};
  for (const grade of ['bronze', 'silver', 'gold', 'platinum']) {
    if (!Number.isSafeInteger(value[grade]) || value[grade] < 0) return null;
    counts[grade] = value[grade];
  }
  return counts;
}

function safeTrophyIconUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.username || url.password || url.port) return null;
    if (url.protocol === 'https:' && sonyImageHosts.has(url.hostname)) return url.href;
    // Older trophy feeds use HTTP URLs for artwork that is also served over HTTPS.
    if (url.hostname === legacyTrophyImageHost && /^\/trophy\/np\/.*\.(?:png|jpe?g|webp)$/i.test(url.pathname)
        && (url.protocol === 'http:' || url.protocol === 'https:')) {
      url.protocol = 'https:';
      return url.href;
    }
    return null;
  } catch {
    return null;
  }
}

function safeTrophySummaries(summaries) {
  if (!Array.isArray(summaries)) return [];
  return summaries.map((summary) => {
    const status = ['available', 'unavailable', 'error'].includes(summary?.status)
      ? summary.status
      : 'unavailable';
    return {
      titleId: typeof summary?.titleId === 'string' && /^(?:CUSA|PPSA)\d{5}_\d{2}$/.test(summary.titleId)
        ? summary.titleId
        : null,
      status,
      code: status === 'error' && typeof summary?.code === 'string' && Object.hasOwn(serviceErrors, summary.code)
        ? summary.code
        : null,
      earned: status === 'available' && Number.isSafeInteger(summary?.earned) && summary.earned >= 0
        ? summary.earned
        : null,
      total: status === 'available' && Number.isSafeInteger(summary?.total) && summary.total >= 0
        ? summary.total
        : null,
      earnedTrophies: status === 'available' ? safeTrophyCounts(summary.earnedTrophies) : null,
      definedTrophies: status === 'available' ? safeTrophyCounts(summary.definedTrophies) : null,
    };
  });
}

function safeTrophyDetails(details) {
  if (!details || typeof details !== 'object' || !Array.isArray(details.sets)) return { sets: [] };
  const safeText = (value, limit) => typeof value === 'string' ? value.slice(0, limit) : '';
  const grades = new Set(['bronze', 'silver', 'gold', 'platinum']);
  return {
    titleId: typeof details.titleId === 'string' && /^(?:CUSA|PPSA)\d{5}_\d{2}$/.test(details.titleId)
      ? details.titleId
      : null,
    sets: details.sets.map((set) => ({
      title: safeText(set?.title, 200),
      platform: safeText(set?.platform, 80),
      groups: Array.isArray(set?.groups) ? set.groups.map((group) => ({
        groupId: safeText(group?.groupId, 80),
        name: safeText(group?.name, 200),
        trophies: Array.isArray(group?.trophies) ? group.trophies.map((trophy) => ({
          id: Number.isSafeInteger(trophy?.id) && trophy.id >= 0 ? trophy.id : null,
          groupId: safeText(trophy?.groupId, 80),
          name: safeText(trophy?.name, 240),
          description: safeText(trophy?.description, 2400),
          grade: grades.has(trophy?.grade) ? trophy.grade : 'bronze',
          hidden: trophy?.hidden === true,
          earned: trophy?.earned === true,
          iconUrl: safeTrophyIconUrl(trophy?.iconUrl),
          earnedAt: typeof trophy?.earnedAt === 'string' && !Number.isNaN(Date.parse(trophy.earnedAt))
            ? trophy.earnedAt
            : null,
        })) : [],
      })) : [],
    })),
  };
}

function localError(code) {
  const spec = localErrors[code];
  return Object.assign(new Error(spec.message), { code, status: spec.status });
}

async function readJsonBody(request) {
  const chunks = [];
  let total = 0;
  let tooLarge = false;

  for await (const chunk of request) {
    total += chunk.length;
    if (total > maxBodyBytes) {
      tooLarge = true;
      chunks.length = 0;
    } else if (!tooLarge) {
      chunks.push(chunk);
    }
  }

  if (tooLarge) throw localError('REQUEST_TOO_LARGE');
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] ?? '')) {
    throw localError('BAD_REQUEST');
  }

  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (value === null || Array.isArray(value) || typeof value !== 'object') throw new Error('Expected an object');
    return value;
  } catch {
    throw localError('BAD_REQUEST');
  }
}

function sendError(response, error) {
  const code = typeof error?.code === 'string' && Object.hasOwn(serviceErrors, error.code)
    ? error.code
    : typeof error?.code === 'string' && Object.hasOwn(localErrors, error.code)
      ? error.code
      : 'NETWORK_ERROR';
  const spec = serviceErrors[code] ?? localErrors[code];
  writeJson(response, spec.status, { code, message: spec.message });
}

async function serveStatic(url, publicDir, response) {
  const file = staticFiles.get(url.pathname);
  if (!file) return false;

  let contents;
  try {
    contents = await readFile(resolve(publicDir, file[0]));
  } catch {
    return false;
  }

  response.writeHead(200, {
    'Content-Type': file[1],
    'Content-Length': contents.byteLength,
  });
  response.end(contents);
  return true;
}

export function createAppServer({ service, publicDir, onExit = () => {} }) {
  if (!service || typeof service.getStatus !== 'function' || typeof service.getGames !== 'function' ||
      typeof service.connect !== 'function' || typeof service.refresh !== 'function' ||
      typeof service.disconnect !== 'function') {
    throw new TypeError('A complete PSN service is required');
  }
  if (typeof publicDir !== 'string' || !publicDir) throw new TypeError('A public directory is required');
  const staticRoot = resolve(publicDir);
  const server = createHttpServer((request, response) => {
    setSecurityHeaders(response);

    void (async () => {
      try {
        const port = server.address()?.port;
        const expectedHost = `127.0.0.1:${port}`;
        if (request.headers.host !== expectedHost) throw localError('FORBIDDEN_HOST');

        const expectedOrigin = `http://${expectedHost}`;
        const url = new URL(request.url ?? '/', expectedOrigin);
        if (url.origin !== expectedOrigin) throw localError('FORBIDDEN_HOST');

        if (request.method === 'GET' && url.pathname === '/api/status') {
          writeJson(response, 200, safeStatus(service.getStatus()));
          return;
        }
        if (request.method === 'GET' && url.pathname === '/api/games') {
          writeJson(response, 200, safeGames(service.getGames()));
          return;
        }
        if (request.method === 'GET' && url.pathname === '/api/trophies') {
          if (typeof service.getTrophySummaries !== 'function') throw localError('NOT_FOUND');
          const retryValues = url.searchParams.getAll('retry');
          if (url.searchParams.size > (retryValues.length > 0 ? 1 : 0) || retryValues.length > 1 ||
              (retryValues.length === 1 && retryValues[0] !== '1')) {
            throw localError('BAD_REQUEST');
          }
          const summaries = await service.getTrophySummaries({ retry: retryValues.length === 1 });
          writeJson(response, 200, safeTrophySummaries(summaries));
          return;
        }
        const trophyDetailRoute = request.method === 'GET'
          ? /^\/api\/games\/([^/]+)\/trophies$/.exec(url.pathname)
          : null;
        if (trophyDetailRoute) {
          if (typeof service.getGameTrophies !== 'function') throw localError('NOT_FOUND');
          let titleId;
          try {
            titleId = decodeURIComponent(trophyDetailRoute[1]);
          } catch {
            throw localError('BAD_REQUEST');
          }
          const retryValues = url.searchParams.getAll('retry');
          if (url.searchParams.size > (retryValues.length > 0 ? 1 : 0) || retryValues.length > 1 ||
              (retryValues.length === 1 && retryValues[0] !== '1')) {
            throw localError('BAD_REQUEST');
          }
          if (!/^(?:CUSA|PPSA)\d{5}_\d{2}$/.test(titleId)) throw localError('BAD_REQUEST');
          if (!service.getGames().some((game) => game?.titleId === titleId)) {
            throw Object.assign(new Error(serviceErrors.TROPHY_UNAVAILABLE.message), { code: 'TROPHY_UNAVAILABLE' });
          }
          const details = await service.getGameTrophies(titleId, { retry: retryValues.length === 1 });
          writeJson(response, 200, safeTrophyDetails(details));
          return;
        }
        if (request.method === 'GET' && await serveStatic(url, staticRoot, response)) return;

        if (request.method !== 'POST' || !url.pathname.startsWith('/api/')) {
          throw localError('NOT_FOUND');
        }
        if (request.headers.origin !== expectedOrigin) throw localError('FORBIDDEN_ORIGIN');

        const body = await readJsonBody(request);
        if (url.pathname === '/api/connect') {
          if (typeof body.npsso !== 'string' || body.npsso.length === 0) throw localError('BAD_REQUEST');
          const result = await service.connect(body.npsso);
          writeJson(response, 200, safeStatus(result));
          return;
        }
        if (url.pathname === '/api/refresh') {
          const result = await service.refresh();
          writeJson(response, 200, safeStatus(result));
          return;
        }
        if (url.pathname === '/api/disconnect') {
          const result = await service.disconnect();
          writeJson(response, 200, safeStatus(result));
          return;
        }
        if (url.pathname === '/api/exit') {
          service.disconnect();
          response.once('finish', () => {
            setImmediate(() => {
              try {
                const result = onExit();
                if (result && typeof result.then === 'function') result.catch(() => {});
              } catch {
                // Exit callbacks are best-effort after the response has been sent.
              }
            });
          });
          writeJson(response, 200, { exiting: true });
          return;
        }

        throw localError('NOT_FOUND');
      } catch (error) {
        if (!response.headersSent) sendError(response, error);
        else response.destroy();
      }
    })();
  });

  return server;
}

function openWindowsDefaultBrowser(url) {
  return new Promise((resolve, reject) => {
    execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url], { windowsHide: true }, (error) => {
      if (error) reject(error);
      else resolve();
    });
  });
}

export async function startApp({
  service = createPsnService(),
  publicDir = fileURLToPath(new URL('../public/', import.meta.url)),
  openBrowser = openWindowsDefaultBrowser,
  showLocalUrl = false,
} = {}) {
  if (typeof openBrowser !== 'function') throw new TypeError('A browser opener is required');

  let server;
  server = createAppServer({
    service,
    publicDir,
    onExit: () => new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    }),
  });

  await new Promise((resolve, reject) => {
    const handleListenError = (error) => reject(error);
    server.once('error', handleListenError);
    server.listen(0, '127.0.0.1', () => {
      server.off('error', handleListenError);
      resolve();
    });
  });

  const address = server.address();
  if (address === null || typeof address === 'string') {
    await new Promise((resolve) => server.close(resolve));
    throw new Error('The local PlayStation Playtime address is unavailable');
  }

  const url = `http://127.0.0.1:${address.port}`;
  if (showLocalUrl) console.info(`PlayStation Playtime is running at ${url}. Use Disconnect and exit to close it.`);
  try {
    await openBrowser(url);
  } catch {
    console.error('The default browser did not open. Run launch-debug.bat to view the local URL.');
  }

  return server;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  startApp({ showLocalUrl: true }).catch(() => {
    console.error('PlayStation Playtime could not start. Run launch-debug.bat for details.');
    process.exitCode = 1;
  });
}
