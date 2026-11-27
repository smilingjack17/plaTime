import assert from 'node:assert/strict';
import test from 'node:test';
import { inspect } from 'node:util';
import { createPsnService } from '../src/psn-service.mjs';
import { createSonyFetch } from '../src/psn-transport.mjs';

const npsso = 'N'.repeat(64);
const authOrigin = 'https://ca.account.sony.com';
const gamesOrigin = 'https://m.np.playstation.com';
const callback = 'com.scee.psxandroid.scecompcall://redirect/?code=fixture-code';
const foreignLocation = 'https://off-origin.example/redirect-target';
const rawDetails = 'fixture-upstream-details';
const tokens = {
  access_token: 'fixture-access', refresh_token: 'fixture-refresh', expires_in: 3600, refresh_token_expires_in: 7200,
};

function fixture(context, failurePhase, fail) {
  const requests = [];
  const fetchMock = context.mock.method(globalThis, 'fetch', async (input, init) => {
    const url = new URL(input);
    const form = new URLSearchParams(init?.body);
    let phase;
    let response;
    if (url.origin === authOrigin && url.pathname === '/api/authz/v3/oauth/authorize') {
      phase = 'authorize';
      response = new Response(null, { status: 302, headers: { Location: callback } });
    } else if (url.origin === authOrigin && url.pathname === '/api/authz/v3/oauth/token') {
      phase = form.get('grant_type') === 'refresh_token' ? 'renewal' : 'exchange';
      response = Response.json(tokens);
    } else if (url.origin === gamesOrigin && url.pathname === '/api/userProfile/v1/internal/users/me/profiles') {
      phase = 'profile';
      response = Response.json({ onlineId: 'fixture-player' });
    } else if (url.origin === gamesOrigin && url.pathname === '/api/gamelist/v2/users/me/titles') {
      phase = 'games';
      response = Response.json({ titles: [], totalItemCount: 0 });
    } else {
      assert.fail(`Unexpected offline request origin or path: ${url.origin}${url.pathname}`);
    }

    requests.push({ phase, origin: url.origin, redirect: init?.redirect, method: init?.method, form });
    if (phase === failurePhase) response = fail();
    if ([307, 308].includes(response.status) && (init?.redirect ?? 'follow') === 'follow') {
      requests.push({ phase: 'redirect', origin: new URL(response.headers.get('location')).origin, form });
      return Response.json(tokens);
    }
    return response;
  });

  let clock = Date.parse('2026-11-27T09:00:00Z');
  const service = createPsnService({ now: () => clock });
  const run = async () => {
    if (failurePhase !== 'renewal') return service.connect(npsso);
    await service.connect(npsso);
    clock += 3570_000;
    return service.refresh();
  };
  return { requests, service, run, fetchMock };
}

function rejectsWithCode(code) {
  return (error) => {
    assert.equal(error.code, code);
    assert.equal(error.cause, undefined);
    for (const secret of [rawDetails, npsso, tokens.access_token, tokens.refresh_token, foreignLocation]) {
      assert.ok(!inspect(error).includes(secret));
    }
    return true;
  };
}

for (const phase of ['exchange', 'renewal']) {
  for (const status of [307, 308]) {
    test(`transport_refuses${status}FromToken${phase}`, async (context) => {
      const { requests, service, run } = fixture(context, phase, () => new Response(null, {
        status, headers: { Location: foreignLocation },
      }));
      await assert.rejects(run(), rejectsWithCode('NETWORK_ERROR'));
      const lastRequest = requests.at(-1);
      assert.equal(lastRequest.phase, phase);
      assert.equal(lastRequest.origin, authOrigin);
      assert.equal(lastRequest.method, 'POST');
      assert.equal(lastRequest.redirect, 'manual');
      assert.equal(lastRequest.form.get(phase === 'exchange' ? 'code' : 'refresh_token'),
        phase === 'exchange' ? 'fixture-code' : 'fixture-refresh');
      assert.equal(requests.some((request) => request.phase === 'redirect'), false);
      assert.equal(service.getStatus().connected, false);
    });
  }
}

test('transport_refusesUnexpectedAuthorizationRedirect', async (context) => {
  const { requests, service, run } = fixture(context, 'authorize', () => new Response(null, {
    status: 302, headers: { Location: `${foreignLocation}/redirect/?code=fixture-code` },
  }));
  await assert.rejects(run(), rejectsWithCode('NETWORK_ERROR'));
  assert.deepEqual(requests.map(({ phase, redirect }) => [phase, redirect]), [['authorize', 'manual']]);
  assert.equal(service.getStatus().connected, false);
});

for (const [status, phase, code] of [
  [429, 'authorize', 'RATE_LIMITED'],
  [429, 'exchange', 'RATE_LIMITED'],
  [429, 'renewal', 'RATE_LIMITED'],
  [429, 'games', 'RATE_LIMITED'],
  [401, 'authorize', 'INVALID_AUTH'],
  [401, 'games', 'INVALID_AUTH'],
  [403, 'authorize', 'INVALID_AUTH'],
  [403, 'exchange', 'INVALID_AUTH'],
  [403, 'renewal', 'INVALID_AUTH'],
  [403, 'games', 'PRIVACY_RESTRICTED'],
]) {
  test(`transport_maps${status}During${phase}To${code}`, async (context) => {
    const { requests, service, run, fetchMock } = fixture(context, phase, () =>
      Response.json({ error: { message: rawDetails } }, { status }));
    await assert.rejects(run(), rejectsWithCode(code));
    assert.equal(requests.at(-1).phase, phase);
    assert.equal(service.getStatus().connected, false);
    assert.deepEqual(service.getGames(), []);
    assert.equal(globalThis.fetch, fetchMock);
  });
}

test('transport_discardsUnauthorizedProfileAndContinuesLoadingGames', async (context) => {
  const { requests, run } = fixture(context, 'profile', () => new Response(rawDetails, { status: 403 }));
  const status = await run();
  assert.equal(status.connected, true);
  assert.equal(status.onlineId, null);
  assert.deepEqual(requests.map(({ phase }) => phase), ['authorize', 'exchange', 'profile', 'games']);
});

test('transport_blocksRequestsOutsideTheExactSonyHttpsOrigins', async () => {
  const forwarded = [];
  const fetch = createSonyFetch((url, options) => {
    forwarded.push([new URL(url).origin, options.redirect]);
    return new Response('OK');
  });

  for (const url of [
    'http://ca.account.sony.com/', 'https://ca.account.sony.com:444/', 'blob:https://ca.account.sony.com/id',
    'https://fake.ca.account.sony.com/', 'https://m.np.playstation.com.example/',
    'https://web.np.playstation.com/', 'https://user:password@ca.account.sony.com/',
  ]) {
    await assert.rejects(fetch(url, { redirect: 'follow' }));
  }
  assert.deepEqual(forwarded, []);
  for (const origin of [authOrigin, gamesOrigin]) {
    assert.equal((await fetch(`${origin}/data`, { redirect: 'follow' })).status, 200);
  }
  assert.deepEqual(forwarded, [[authOrigin, 'manual'], [gamesOrigin, 'manual']]);
});
