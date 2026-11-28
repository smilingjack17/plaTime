import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { request as httpRequest } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const serverModule = await import('../src/server.mjs').catch((error) => {
  if (error.code !== 'ERR_MODULE_NOT_FOUND' || !error.url?.endsWith('/src/server.mjs')) throw error;
  return {};
});

const secret = 'N'.repeat(64);
const rawUpstreamError = `fixture secret ${secret}`;
const connectedStatus = {
  connected: true,
  onlineId: 'fixture-player',
  lastUpdated: '2026-11-27T09:00:00.000Z',
  count: 1,
};
const disconnectedStatus = { connected: false, onlineId: null, lastUpdated: null, count: 0 };
const game = {
  titleId: 'PPSA12345_00',
  title: 'Fixture Game',
  imageUrl: 'https://image.api.playstation.com/cover.png',
  platform: 'PS5',
  durationSeconds: 3600,
  firstPlayedAt: '2026-10-10T01:00:00.000Z',
  lastPlayedAt: '2026-11-20T08:30:45.000Z',
};

function createService() {
  let status = { ...connectedStatus };
  const calls = [];
  return {
    calls,
    getStatus() {
      calls.push(['getStatus']);
      return { ...status, accessToken: 'synthetic-test-status-access-token' };
    },
    getGames() {
      calls.push(['getGames']);
      return [{ ...game, refreshToken: 'synthetic-test-status-access-token' }];
    },
    async connect(value) {
      calls.push(['connect', value]);
      status = { ...connectedStatus };
      return status;
    },
    async refresh() {
      calls.push(['refresh']);
      return status;
    },
    disconnect() {
      calls.push(['disconnect']);
      status = { ...disconnectedStatus };
      return status;
    },
  };
}

function assertServerExported() {
  assert.equal(typeof serverModule.createAppServer, 'function', 'Expected server.mjs to export createAppServer');
}

function createServer(options) {
  assertServerExported();
  return serverModule.createAppServer(options);
}

async function withApp({ service = createService(), publicDir, onExit } = {}, run) {
  const server = createServer({
    service,
    publicDir: publicDir ?? fileURLToPath(new URL('../public/', import.meta.url)),
    onExit,
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    await run({ server, origin, service });
  } finally {
    if (server.listening) {
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  }
}

function jsonHeaders(origin) {
  return { Origin: origin, 'Content-Type': 'application/json' };
}

async function sendJson(origin, path, value, headers = {}) {
  return fetch(`${origin}${path}`, {
    method: 'POST',
    headers: { ...jsonHeaders(origin), ...headers },
    body: JSON.stringify(value),
  });
}

async function readJson(response) {
  assert.match(response.headers.get('content-type') ?? '', /^application\/json\b/i);
  return response.json();
}

function requestWithHost(origin, path, host) {
  const url = new URL(origin);
  return new Promise((resolve, reject) => {
    const request = httpRequest({
      hostname: url.hostname,
      port: url.port,
      path,
      method: 'POST',
      headers: { Host: host, Origin: origin, 'Content-Type': 'application/json' },
    }, (response) => {
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => resolve({ status: response.statusCode, body: Buffer.concat(chunks).toString('utf8') }));
    });
    request.on('error', reject);
    request.end(JSON.stringify({ npsso: secret }));
  });
}

test('server_exportsCreateAppServer', () => {
  assertServerExported();
});

test('startApp_bindsLoopbackAndOpensBrowserAfterListening', async () => {
  assert.equal(typeof serverModule.startApp, 'function', 'Expected server.mjs to export startApp');
  const service = createService();
  let openedUrl;
  const server = await serverModule.startApp({
    service,
    publicDir: fileURLToPath(new URL('../public/', import.meta.url)),
    openBrowser(url) {
      openedUrl = url;
    },
  });

  try {
    const url = new URL(openedUrl);
    assert.equal(url.protocol, 'http:');
    assert.equal(url.hostname, '127.0.0.1');
    assert.ok(Number(url.port) > 0);
    assert.equal(server.address().address, '127.0.0.1');
    assert.equal(server.address().port, Number(url.port));
    const response = await fetch(`${openedUrl}/api/status`);
    assert.equal(response.status, 200);
    const closed = once(server, 'close');
    const exitResponse = await sendJson(openedUrl, '/api/exit', {});
    assert.equal(exitResponse.status, 200);
    assert.deepEqual(await readJson(exitResponse), { exiting: true });
    await closed;
    assert.equal(server.listening, false);
  } finally {
    if (server.listening) {
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    }
  }
});

test('status_returnsSafeSnapshot', async () => {
  const service = createService();
  await withApp({ service }, async ({ origin }) => {
    const response = await fetch(`${origin}/api/status`);
    assert.equal(response.status, 200);
    assert.deepEqual(await readJson(response), connectedStatus);
    assert.equal(response.headers.get('access-control-allow-origin'), null);
    assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  });
  assert.deepEqual(service.calls, [['getStatus']]);
});

test('games_returnsOnlySafeFields', async () => {
  const service = createService();
  await withApp({ service }, async ({ origin }) => {
    const response = await fetch(`${origin}/api/games`);
    assert.equal(response.status, 200);
    assert.deepEqual(await readJson(response), [game]);
  });
  assert.deepEqual(service.calls, [['getGames']]);
});

test('gameTrophies_rejectsInvalidAndUnplayedTitleIdsBeforeCallingService', async () => {
  const service = createService();
  service.getGameTrophies = async (titleId) => {
    service.calls.push(['getGameTrophies', titleId]);
    return { titleId, sets: [] };
  };

  await withApp({ service }, async ({ origin }) => {
    const malformed = await fetch(`${origin}/api/games/invalid/trophies`);
    assert.equal(malformed.status, 400);
    assert.deepEqual(await readJson(malformed), { code: 'BAD_REQUEST', message: 'The request could not be understood.' });

    const unplayed = await fetch(`${origin}/api/games/PPSA99999_00/trophies`);
    assert.equal(unplayed.status, 404);
    assert.deepEqual(await readJson(unplayed), {
      code: 'TROPHY_UNAVAILABLE', message: 'PlayStation has no trophy data available for this game.',
    });
  });

  assert.deepEqual(service.calls, [['getGames']]);
});

test('trophyRoutes_allowlistFieldsAndKeepResponsesNoStore', async () => {
  const service = createService();
  const secretDetails = 'private fixture content';
  service.getTrophySummaries = async (options) => {
    service.calls.push(['getTrophySummaries', options]);
    return [{
      titleId: game.titleId,
      status: 'available',
      earned: 2,
      total: 3,
      earnedTrophies: { bronze: 1, silver: 1, gold: 0, platinum: 0 },
      definedTrophies: { bronze: 1, silver: 1, gold: 1, platinum: 0 },
      accessToken: secretDetails,
    }];
  };
  service.getGameTrophies = async (titleId, options) => {
    service.calls.push(['getGameTrophies', titleId, options]);
    return {
      titleId,
      accessToken: secretDetails,
      sets: [{ title: 'Fixture Set', platform: 'PS5', groups: [{
        groupId: 'default',
        name: 'Main Story',
        trophies: [{
          id: 7, groupId: 'default', name: '<img src=x onerror=alert(1)>',
          description: 'D'.repeat(2500), grade: 'unexpected', hidden: true,
          earned: false, earnedAt: 'invalid-date', accessToken: secretDetails,
          iconUrl: 'https://image.api.playstation.com/trophy/fixture.png',
        }, {
          id: 8, groupId: 'default', name: 'Untrusted artwork', description: '', grade: 'bronze',
          hidden: false, earned: false, earnedAt: null, iconUrl: 'https://attacker.example/trophy.svg',
        }, {
          id: 9, groupId: 'default', name: 'Plain HTTP artwork', description: '', grade: 'bronze',
          hidden: false, earned: false, earnedAt: null, iconUrl: 'http://image.api.playstation.com/trophy/fixture.png',
        }, {
          id: 10, groupId: 'default', name: 'Credential-bearing artwork', description: '', grade: 'bronze',
          hidden: false, earned: false, earnedAt: null, iconUrl: 'https://user@image.api.playstation.com/trophy/fixture.png',
        }, {
          id: 11, groupId: 'default', name: 'Nonstandard-port artwork', description: '', grade: 'bronze',
          hidden: false, earned: false, earnedAt: null, iconUrl: 'https://image.api.playstation.com:444/trophy/fixture.png',
        }, {
          id: 12, groupId: 'default', name: 'Legacy Sony artwork', description: '', grade: 'bronze',
          hidden: false, earned: false, earnedAt: null,
          iconUrl: 'http://trophy01.np.community.playstation.net/trophy/np/NPWR00001_00/fixture.PNG',
        }, {
          id: 13, groupId: 'default', name: 'Unlisted path', description: '', grade: 'bronze',
          hidden: false, earned: false, earnedAt: null,
          iconUrl: 'https://trophy01.np.community.playstation.net/other/fixture.PNG',
        }, {
          id: 14, groupId: 'default', name: 'Unlisted media type', description: '', grade: 'bronze',
          hidden: false, earned: false, earnedAt: null,
          iconUrl: 'https://trophy01.np.community.playstation.net/trophy/np/NPWR00001_00/fixture.svg',
        }],
      }] }],
    };
  };

  await withApp({ service }, async ({ origin }) => {
    const summaryResponse = await fetch(`${origin}/api/trophies?retry=1`);
    assert.equal(summaryResponse.status, 200);
    assert.equal(summaryResponse.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await readJson(summaryResponse), [{
      titleId: game.titleId,
      status: 'available',
      code: null,
      earned: 2,
      total: 3,
      earnedTrophies: { bronze: 1, silver: 1, gold: 0, platinum: 0 },
      definedTrophies: { bronze: 1, silver: 1, gold: 1, platinum: 0 },
    }]);

    const detailResponse = await fetch(`${origin}/api/games/${game.titleId}/trophies`);
    assert.equal(detailResponse.status, 200);
    assert.equal(detailResponse.headers.get('cache-control'), 'no-store');
    const details = await readJson(detailResponse);
    assert.deepEqual(Object.keys(details).sort(), ['sets', 'titleId']);
    const trophy = details.sets[0].groups[0].trophies[0];
    assert.equal(trophy.name, '<img src=x onerror=alert(1)>');
    assert.equal(trophy.description.length, 2400);
    assert.equal(trophy.grade, 'bronze');
    assert.equal(trophy.earnedAt, null);
    assert.equal(trophy.iconUrl, 'https://image.api.playstation.com/trophy/fixture.png');
    assert.equal(details.sets[0].groups[0].trophies[1].iconUrl, null);
    assert.equal(details.sets[0].groups[0].trophies[2].iconUrl, null);
    assert.equal(details.sets[0].groups[0].trophies[3].iconUrl, null);
    assert.equal(details.sets[0].groups[0].trophies[4].iconUrl, null);
    assert.equal(details.sets[0].groups[0].trophies[5].iconUrl,
      'https://trophy01.np.community.playstation.net/trophy/np/NPWR00001_00/fixture.PNG');
    assert.equal(details.sets[0].groups[0].trophies[6].iconUrl, null);
    assert.equal(details.sets[0].groups[0].trophies[7].iconUrl, null);
    assert.ok(!JSON.stringify(details).includes(secretDetails));

    const detailRetry = await fetch(`${origin}/api/games/${game.titleId}/trophies?retry=1`);
    assert.equal(detailRetry.status, 200);
    assert.deepEqual(await readJson(detailRetry), details);

    const invalidDetailRetry = await fetch(`${origin}/api/games/${game.titleId}/trophies?retry=true`);
    assert.equal(invalidDetailRetry.status, 400);

    const invalidRetry = await fetch(`${origin}/api/trophies?retry=true`);
    assert.equal(invalidRetry.status, 400);
  });

  assert.deepEqual(service.calls, [
    ['getTrophySummaries', { retry: true }],
    ['getGames'],
    ['getGameTrophies', game.titleId, { retry: false }],
    ['getGames'],
    ['getGameTrophies', game.titleId, { retry: true }],
  ]);
});

test('connect_acceptsValidNpssoWithoutReturningIt', async () => {
  const service = createService();
  await withApp({ service }, async ({ origin }) => {
    const response = await sendJson(origin, '/api/connect', { npsso: secret });
    assert.equal(response.status, 200);
    const body = await readJson(response);
    assert.deepEqual(body, connectedStatus);
    assert.ok(!JSON.stringify(body).includes(secret));
  });
  assert.deepEqual(service.calls, [['connect', secret]]);
});

test('disconnect_clearsService', async () => {
  const service = createService();
  await withApp({ service }, async ({ origin }) => {
    const response = await sendJson(origin, '/api/disconnect', {});
    assert.equal(response.status, 200);
    assert.deepEqual(await readJson(response), disconnectedStatus);
  });
  assert.deepEqual(service.calls.map(([name]) => name), ['disconnect']);
  assert.deepEqual(service.getStatus(), { ...disconnectedStatus, accessToken: 'synthetic-test-status-access-token' });
});

test('exit_clearsThenCloses', async () => {
  const service = createService();
  const order = [];
  let serverRef;
  await withApp({
    service,
    onExit() {
      order.push(service.getStatus().connected ? 'exit-while-connected' : 'exit-after-clear');
      serverRef.close();
    },
  }, async ({ origin, server }) => {
    serverRef = server;
    const closed = once(server, 'close');
    const response = await sendJson(origin, '/api/exit', {});
    assert.equal(response.status, 200);
    assert.deepEqual(await readJson(response), { exiting: true });
    await closed;
    assert.equal(server.listening, false);
  });
  assert.equal(order[0], 'exit-after-clear');
  assert.ok(service.calls.findIndex(([name]) => name === 'disconnect') < service.calls.findIndex(([name]) => name === 'getStatus'));
});

test('post_rejectsMissingOrForeignOrigin', async () => {
  const service = createService();
  await withApp({ service }, async ({ origin }) => {
    const missingOrigin = await fetch(`${origin}/api/disconnect`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
    });
    assert.equal(missingOrigin.status, 403);
    assert.deepEqual(await readJson(missingOrigin), { code: 'FORBIDDEN_ORIGIN', message: 'Request origin is not allowed.' });

    const foreignOrigin = await sendJson(origin, '/api/disconnect', {}, { Origin: 'https://attacker.example' });
    assert.equal(foreignOrigin.status, 403);
    assert.deepEqual(await readJson(foreignOrigin), { code: 'FORBIDDEN_ORIGIN', message: 'Request origin is not allowed.' });
  });
  assert.deepEqual(service.calls, []);
});

test('post_rejectsForeignHost', async () => {
  const service = createService();
  await withApp({ service }, async ({ origin }) => {
    const response = await requestWithHost(origin, '/api/connect', 'attacker.example');
    assert.equal(response.status, 403);
    assert.deepEqual(JSON.parse(response.body), { code: 'FORBIDDEN_HOST', message: 'Request host is not allowed.' });
  });
  assert.deepEqual(service.calls, []);
});

test('connect_rejectsOversizedJson', async () => {
  const service = createService();
  await withApp({ service }, async ({ origin }) => {
    const response = await fetch(`${origin}/api/connect`, {
      method: 'POST',
      headers: jsonHeaders(origin),
      body: JSON.stringify({ npsso: secret, padding: 'x'.repeat(128 * 1024) }),
    });
    assert.equal(response.status, 413);
    assert.deepEqual(await readJson(response), { code: 'REQUEST_TOO_LARGE', message: 'Request body is too large.' });
  });
  assert.deepEqual(service.calls, []);
});

test('unknownPath_returns404', async () => {
  const service = createService();
  await withApp({ service }, async ({ origin }) => {
    const response = await fetch(`${origin}/api/not-a-route`);
    assert.equal(response.status, 404);
    assert.deepEqual(await readJson(response), { code: 'NOT_FOUND', message: 'Not found.' });
  });
  assert.deepEqual(service.calls, []);
});

test('staticPathTraversal_returns404', async () => {
  const sourceDir = fileURLToPath(new URL('../src/', import.meta.url));
  await withApp({ publicDir: sourceDir }, async ({ origin }) => {
    const response = await fetch(`${origin}/..%2Fpsn-service.mjs`);
    assert.equal(response.status, 404);
    const text = await response.text();
    assert.ok(!text.includes('createPsnService'));
  });
});

test('staticRootServesOnlyAllowlistedFilesWithSecurityHeaders', async () => {
  const publicDir = await mkdtemp(join(tmpdir(), 'psn-playtime-public-'));
  try {
    await writeFile(join(publicDir, 'index.html'), '<!doctype html><title>Local dashboard</title>');
    await writeFile(join(publicDir, 'theme-init.js'), 'document.documentElement.dataset.ready = "true";');
    await writeFile(join(publicDir, 'secret.txt'), 'must not be served');
    await withApp({ publicDir }, async ({ origin }) => {
      const response = await fetch(`${origin}/`);
      assert.equal(response.status, 200);
      assert.equal(await response.text(), '<!doctype html><title>Local dashboard</title>');
      assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8');
      const policy = response.headers.get('content-security-policy') ?? '';
      assert.match(policy, /default-src 'self'/);
      assert.match(policy, /object-src 'none'/);
      assert.match(policy, /https:\/\/image\.api\.playstation\.com/);
      assert.match(policy, /https:\/\/psnobj\.prod\.dl\.playstation\.net/);
      assert.match(policy, /https:\/\/trophy01\.np\.community\.playstation\.net\/trophy\/np\//);
      assert.equal(response.headers.get('cache-control'), 'no-store');

      const themeScript = await fetch(`${origin}/theme-init.js`);
      assert.equal(themeScript.status, 200);
      assert.equal(themeScript.headers.get('content-type'), 'text/javascript; charset=utf-8');
      assert.equal(await themeScript.text(), 'document.documentElement.dataset.ready = "true";');
      assert.match(themeScript.headers.get('content-security-policy') ?? '', /script-src 'self'/);

      const unlisted = await fetch(`${origin}/secret.txt`);
      assert.equal(unlisted.status, 404);
      assert.ok(!(await unlisted.text()).includes('must not be served'));
    });
  } finally {
    await rm(publicDir, { recursive: true, force: true });
  }
});

test('staticFontFilesServedOnlyFromExactLocalAllowlist', async () => {
  const publicDir = await mkdtemp(join(tmpdir(), 'psn-playtime-fonts-'));
  const fontDir = join(publicDir, 'fonts');
  const fixtures = [
    ['space-grotesk-latin.woff2', Buffer.from([0x77, 0x4f, 0x46, 0x32, 0x01])],
    ['space-grotesk-latin-ext.woff2', Buffer.from([0x77, 0x4f, 0x46, 0x32, 0x02])],
  ];
  try {
    await mkdir(fontDir);
    for (const [filename, contents] of fixtures) await writeFile(join(fontDir, filename), contents);
    await writeFile(join(fontDir, 'space-grotesk-latin-bold.woff2'), Buffer.from('unlisted font'));

    await withApp({ publicDir }, async ({ origin }) => {
      const page = await fetch(`${origin}/api/status`);
      assert.equal(page.status, 200);
      const policy = page.headers.get('content-security-policy') ?? '';
      assert.match(policy, /font-src 'self'/);
      assert.doesNotMatch(policy, /fonts\.googleapis\.com|fonts\.gstatic\.com/);

      for (const [filename, expected] of fixtures) {
        const response = await fetch(`${origin}/fonts/${filename}`);
        assert.equal(response.status, 200);
        assert.equal(response.headers.get('content-type'), 'font/woff2');
        assert.deepEqual(Buffer.from(await response.arrayBuffer()), expected);
        assert.match(response.headers.get('content-security-policy') ?? '', /font-src 'self'/);
      }

      const lookalike = await fetch(`${origin}/fonts/space-grotesk-latin-bold.woff2`);
      assert.equal(lookalike.status, 404);
      assert.ok(!(await lookalike.text()).includes('unlisted font'));
    });
  } finally {
    await rm(publicDir, { recursive: true, force: true });
  }
});

test('upstreamErrors_returnSanitizedJson', async () => {
  const service = createService();
  service.connect = async () => {
    throw Object.assign(new Error(rawUpstreamError), { code: 'INVALID_AUTH' });
  };
  await withApp({ service }, async ({ origin }) => {
    const response = await sendJson(origin, '/api/connect', { npsso: secret });
    assert.equal(response.status, 401);
    const body = await readJson(response);
    assert.deepEqual(body, {
      code: 'INVALID_AUTH',
      message: 'Your PlayStation session is invalid or expired. Connect with a new NPSSO token.',
    });
    assert.ok(!JSON.stringify(body).includes(rawUpstreamError));
    assert.ok(!JSON.stringify(body).includes(secret));
  });
});
