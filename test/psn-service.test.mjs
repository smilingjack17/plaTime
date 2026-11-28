import assert from 'node:assert/strict';
import { inspect } from 'node:util';
import test from 'node:test';

// This import also lets the tests report the missing export during the red run.
const serviceModule = await import('../src/psn-service.mjs').catch((error) => {
  if (error.code !== 'ERR_MODULE_NOT_FOUND' || !error.url?.endsWith('/src/psn-service.mjs')) throw error;
  return {};
});

const npsso = 'N'.repeat(64);
const start = Date.parse('2026-11-27T09:00:00Z');
const rawTitle = {
  titleId: 'PPSA12345_00',
  name: 'Test Game',
  localizedName: 'Localized Test Game',
  imageUrl: 'https://psnobj.prod.dl.playstation.net/cover.png',
  localizedImageUrl: 'https://www.playstation.com/unlisted.png',
  category: 'ps5_native_game',
  service: 'none',
  playCount: 2,
  concept: { id: 123, titleIds: ['PPSA12345_00'], name: 'Test Game', media: { audios: [], videos: [], images: [] } },
  media: {},
  firstPlayedDateTime: '2026-10-10T04:00:00+03:00',
  lastPlayedDateTime: '2026-11-20T08:30:45Z',
  playDuration: 'PT2H3M4S',
};
const tokens = {
  accessToken: 'fixture-access-token', expiresIn: 3600, refreshToken: 'fixture-refresh-token',
  idToken: 'fixture-id-token', refreshTokenExpiresIn: 7200, scope: 'psn:clientapp', tokenType: 'bearer',
};
const disconnectedStatus = { connected: false, onlineId: null, lastUpdated: null, count: 0 };

function createService(overrides = {}, now = () => start) {
  assert.equal(typeof serviceModule.createPsnService, 'function', 'Expected psn-service.mjs to export createPsnService');
  const api = {
    exchangeNpssoForAccessCode: async () => 'fixture-access-code',
    exchangeAccessCodeForAuthTokens: async () => tokens,
    exchangeRefreshTokenForAuthTokens: async () => assert.fail('Unexpected token refresh'),
    getProfileFromAccountId: async () => ({
      onlineId: 'fixture-player', aboutMe: '', avatars: [], languages: [],
      isPlus: false, isOfficiallyVerified: false, isMe: true,
    }),
    getUserPlayedGames: async () => ({ titles: [rawTitle], totalItemCount: 1 }),
    ...overrides,
  };
  return serviceModule.createPsnService({ api, now });
}

function assertDisconnected(service) {
  assert.deepEqual(service.getStatus(), disconnectedStatus);
  assert.deepEqual(service.getGames(), []);
}

function sanitizedError(code, rawMessage) {
  return (error) => {
    assert.equal(error.code, code);
    assert.ok(error.message.length > 0);
    assert.equal(error.cause, undefined);
    if (rawMessage) assert.ok(!inspect(error).includes(rawMessage));
    return true;
  };
}

test('connect_exchangesNpssoAndReturnsNoSecrets', async () => {
  const calls = [];
  const service = createService({
    async exchangeNpssoForAccessCode(value) {
      calls.push(['npsso', value]);
      return 'fixture-access-code';
    },
    async exchangeAccessCodeForAuthTokens(code) {
      calls.push(['code', code]);
      return tokens;
    },
    async getProfileFromAccountId(auth, accountId) {
      calls.push(['profile', auth, accountId]);
      return { onlineId: 'fixture-player', isMe: true };
    },
  });

  const status = await service.connect(npsso);
  assert.deepEqual(calls, [
    ['npsso', npsso], ['code', 'fixture-access-code'],
    ['profile', { accessToken: 'fixture-access-token' }, 'me'],
  ]);
  assert.deepEqual(status, {
    connected: true, onlineId: 'fixture-player', lastUpdated: '2026-11-27T09:00:00.000Z', count: 1,
  });
  assert.deepEqual(service.getStatus(), status);
  const snapshots = JSON.stringify([status, service.getStatus(), service.getGames()]);
  for (const secret of [npsso, 'fixture-access-code', tokens.accessToken, tokens.refreshToken, tokens.idToken]) {
    assert.ok(!snapshots.includes(secret));
  }
});

test('refresh_paginatesAllTitles', async () => {
  const requests = [];
  const firstPage = Array.from({ length: 100 }, (_, index) => ({ ...rawTitle, titleId: `title-${index}` }));
  const service = createService({
    async getUserPlayedGames(auth, accountId, options) {
      requests.push([auth, accountId, options]);
      if (requests.length === 1) return { titles: [], totalItemCount: 0 };
      if (options.offset === 0) return { titles: firstPage, nextOffset: 100, totalItemCount: 101 };
      return { titles: [rawTitle], previousOffset: 0, totalItemCount: 101 };
    },
  });

  await service.connect(npsso);
  const status = await service.refresh();
  assert.deepEqual(requests.slice(1), [
    [{ accessToken: 'fixture-access-token' }, 'me', { limit: 100, offset: 0 }],
    [{ accessToken: 'fixture-access-token' }, 'me', { limit: 100, offset: 100 }],
  ]);
  assert.equal(status.count, 101);
  assert.equal(service.getGames().length, 101);
  assert.equal(service.getGames()[0].titleId, 'title-0');
  assert.deepEqual(service.getGames().at(-1), {
    titleId: 'PPSA12345_00', title: 'Localized Test Game',
    imageUrl: 'https://psnobj.prod.dl.playstation.net/cover.png', platform: 'PS5',
    durationSeconds: 7384, firstPlayedAt: '2026-10-10T01:00:00.000Z',
    lastPlayedAt: '2026-11-20T08:30:45.000Z',
  });
});

test('disconnect_clearsStatusAndGames', async () => {
  const service = createService();
  await service.connect(npsso);
  assert.deepEqual(service.disconnect(), disconnectedStatus);
  assertDisconnected(service);
  await assert.rejects(service.refresh(), sanitizedError('INVALID_AUTH'));
});

test('upstreamPrivacyError_clearsPartialSession', async () => {
  const rawMessage = 'Cannot retrieve game history due to privacy settings: fixture-private-details';
  const service = createService({
    async getUserPlayedGames(_auth, _accountId, { offset }) {
      if (offset === 0) return { titles: [rawTitle], nextOffset: 1, totalItemCount: 2 };
      throw new Error(rawMessage);
    },
  });

  await assert.rejects(service.connect(npsso), sanitizedError('PRIVACY_RESTRICTED', rawMessage));
  assertDisconnected(service);
  await assert.rejects(service.refresh(), sanitizedError('INVALID_AUTH'));
});

test('upstreamRateLimit_mapsToRateLimited', async () => {
  const rawMessage = 'fixture-rate-limit-details';
  const service = createService({
    async getUserPlayedGames() {
      throw Object.assign(new Error(rawMessage), { status: 429 });
    },
  });

  await assert.rejects(service.connect(npsso), sanitizedError('RATE_LIMITED', rawMessage));
  assertDisconnected(service);
});

test('upstreamNetworkError_mapsWithoutRawMessage', async () => {
  const rawMessage = 'fixture-network-details';
  const service = createService({
    async exchangeNpssoForAccessCode() {
      throw new TypeError(rawMessage, { cause: new Error(npsso) });
    },
  });

  await assert.rejects(service.connect(npsso), sanitizedError('NETWORK_ERROR', rawMessage));
  assertDisconnected(service);
});

test('connect_rejectsMalformedOrExpiredNpsso', async () => {
  const rawMessage = 'There was a problem retrieving your PSN access code. Is your NPSSO code valid?';
  const calls = [];
  const service = createService({
    async exchangeNpssoForAccessCode(value) {
      calls.push(value);
      throw new Error(rawMessage);
    },
  });

  for (const malformed of [null, { npsso }, 'too-short', `${'A'.repeat(63)};`, `${'A'.repeat(63)}\n`, `${npsso}\n`]) {
    await assert.rejects(service.connect(malformed), sanitizedError('INVALID_AUTH'));
  }
  assert.deepEqual(calls, []);
  await assert.rejects(service.connect(npsso), sanitizedError('INVALID_AUTH', rawMessage));
  assert.deepEqual(calls, [npsso]);
  assertDisconnected(service);
});

test('refresh_renewsAccessBeforeExpiryAndUsesRotatedRefreshToken', async () => {
  let time = start;
  const accessTokens = [];
  const renewalTokens = [];
  const service = createService({
    async exchangeRefreshTokenForAuthTokens(refreshToken) {
      renewalTokens.push(refreshToken);
      return { ...tokens, accessToken: `renewed-access-${renewalTokens.length}`, refreshToken: 'rotated-refresh-token' };
    },
    async getUserPlayedGames(auth) {
      accessTokens.push(auth.accessToken);
      return { titles: [], totalItemCount: 0 };
    },
  }, () => time);

  await service.connect(npsso);
  time += 3570_000;
  assert.equal((await service.refresh()).lastUpdated, '2026-11-27T09:59:30.000Z');
  time += 3570_000;
  await service.refresh();
  assert.deepEqual(renewalTokens, ['fixture-refresh-token', 'rotated-refresh-token']);
  assert.deepEqual(accessTokens, ['fixture-access-token', 'renewed-access-1', 'renewed-access-2']);
});

test('connect_continuesWhenProfileLookupFails', async () => {
  const service = createService({
    async getProfileFromAccountId() {
      throw new Error('fixture-profile-details');
    },
  });

  const { connected, onlineId, count } = await service.connect(npsso);
  assert.deepEqual({ connected, onlineId, count }, { connected: true, onlineId: null, count: 1 });
});

test('refresh_usesTotalItemCountWhenNextOffsetIsMissing', async () => {
  const offsets = [];
  const service = createService({
    async getUserPlayedGames(_auth, _accountId, { offset }) {
      offsets.push(offset);
      return { titles: [{ ...rawTitle, titleId: `title-${offset}` }], totalItemCount: 2 };
    },
  });

  assert.equal((await service.connect(npsso)).count, 2);
  assert.deepEqual(offsets, [0, 1]);
});

test('disconnect_invalidatesAnInFlightConnection', async () => {
  let markRequestStarted;
  let finishPage;
  const requestStarted = new Promise((resolve) => { markRequestStarted = resolve; });
  const page = new Promise((resolve) => { finishPage = resolve; });
  const service = createService({
    getUserPlayedGames() {
      markRequestStarted();
      return page;
    },
  });

  const connecting = service.connect(npsso);
  await requestStarted;
  assertDisconnected(service);
  service.disconnect();
  finishPage({ titles: [rawTitle], totalItemCount: 1 });
  await assert.rejects(connecting, sanitizedError('INVALID_AUTH'));
  assertDisconnected(service);
});

test('refresh_sharesAnInFlightLoad', async () => {
  let finishPage;
  const page = new Promise((resolve) => { finishPage = resolve; });
  let requests = 0;
  const service = createService({
    async getUserPlayedGames() {
      requests += 1;
      return requests === 1 ? { titles: [], totalItemCount: 0 } : page;
    },
  });

  await service.connect(npsso);
  const first = service.refresh();
  const second = service.refresh();
  finishPage({ titles: [rawTitle], totalItemCount: 1 });
  assert.deepEqual(await first, await second);
  assert.equal(service.getStatus().count, 1);
  assert.equal(requests, 2);
});

test('trophySummaries_batchesExactPlayedTitleIdsAndDeduplicatesTrophySets', async () => {
  const titleIds = Array.from({ length: 6 }, (_, index) => `PPSA${12345 + index}_00`);
  const batches = [];
  const gameTitles = [...titleIds, 'SLUS12345_00'].map((titleId) => ({ ...rawTitle, titleId }));
  const set = {
    npCommunicationId: 'NPWR12345_00',
    npServiceName: 'trophy2',
    trophyTitleName: 'Fixture Trophy Set',
    trophyTitlePlatform: 'PS5',
    definedTrophies: { bronze: 1, silver: 1, gold: 0, platinum: 0 },
    earnedTrophies: { bronze: 1, silver: 0, gold: 0, platinum: 0 },
  };
  const service = createService({
    async getUserPlayedGames() { return { titles: gameTitles, totalItemCount: gameTitles.length }; },
    async getUserTrophiesForSpecificTitle(_auth, accountId, options) {
      batches.push({ accountId, options });
      return { titles: options.npTitleIds.split(',').map((npTitleId) => ({
        npTitleId,
        trophyTitles: [{ ...set }, { ...set }],
      })) };
    },
  });

  await service.connect(npsso);
  const summaries = await service.getTrophySummaries();
  assert.deepEqual(batches.map(({ accountId, options }) => [accountId, options.npTitleIds.split(',').length]), [
    ['me', 5], ['me', 1],
  ]);
  assert.deepEqual(batches.flatMap(({ options }) => options.npTitleIds.split(',')), titleIds);
  assert.deepEqual(summaries.slice(0, 6).map(({ status, earned, total }) => [status, earned, total]),
    Array.from({ length: 6 }, () => ['available', 1, 2]));
  assert.deepEqual(summaries[0].definedTrophies, { bronze: 1, silver: 1, gold: 0, platinum: 0 });
  assert.deepEqual(summaries[6], {
    titleId: 'SLUS12345_00', status: 'unavailable', code: null,
    earned: null, total: null, earnedTrophies: null, definedTrophies: null,
  });
  await service.getTrophySummaries();
  assert.equal(batches.length, 2);
});

test('gameTrophies_paginatesAndMergesDefinitionsWithTheConnectedPlayersEarnedStatus', async () => {
  const definitions = Array.from({ length: 101 }, (_, trophyId) => ({
    trophyId,
    trophyGroupId: trophyId === 0 ? 'default' : 'dlc-1',
    trophyName: `Fixture trophy ${trophyId}`,
    trophyDetail: `Fixture detail ${trophyId}`,
    ...(trophyId === 0 ? { trophyIconUrl: 'https://image.api.playstation.com/trophy/fixture.png' } : {}),
    trophyType: trophyId === 0 ? 'gold' : 'bronze',
    trophyHidden: trophyId === 1,
  }));
  const earnedStatuses = definitions.map((trophy) => ({
    trophyId: trophy.trophyId,
    earned: trophy.trophyId === 0,
    ...(trophy.trophyId === 0 ? { earnedDateTime: '2026-11-01T12:00:00Z' } : {}),
  }));
  const definitionOffsets = [];
  const earnedOffsets = [];
  const set = {
    npCommunicationId: 'NPWR54321_00',
    npServiceName: 'trophy2',
    trophyTitleName: 'Fixture Game Trophies',
    trophyTitlePlatform: 'PS5',
    definedTrophies: { bronze: 100, silver: 0, gold: 1, platinum: 0 },
    earnedTrophies: { bronze: 0, silver: 0, gold: 1, platinum: 0 },
  };
  const service = createService({
    async getUserTrophiesForSpecificTitle() {
      return { titles: [{ npTitleId: 'PPSA12345_00', trophyTitles: [set] }] };
    },
    async getTitleTrophyGroups(_auth, communicationId, options) {
      assert.equal(communicationId, 'NPWR54321_00');
      assert.equal(options.npServiceName, 'trophy2');
      return { trophyGroups: [
        { trophyGroupId: 'default', trophyGroupName: 'Main Story' },
        { trophyGroupId: 'dlc-1', trophyGroupName: 'Expansion' },
      ] };
    },
    async getTitleTrophies(_auth, communicationId, platform, options) {
      assert.equal(communicationId, 'NPWR54321_00');
      assert.equal(platform, 'all');
      assert.equal(options.npServiceName, 'trophy2');
      definitionOffsets.push(options.offset);
      const page = definitions.slice(options.offset, options.offset + options.limit);
      return { trophies: page, totalItemCount: definitions.length, nextOffset: options.offset + page.length };
    },
    async getUserTrophiesEarnedForTitle(_auth, accountId, communicationId, platform, options) {
      assert.equal(accountId, 'me');
      assert.equal(communicationId, 'NPWR54321_00');
      assert.equal(platform, 'all');
      assert.equal(options.npServiceName, 'trophy2');
      earnedOffsets.push(options.offset);
      const page = earnedStatuses.slice(options.offset, options.offset + options.limit);
      return { trophies: page, totalItemCount: earnedStatuses.length, nextOffset: options.offset + page.length };
    },
  });

  await service.connect(npsso);
  const details = await service.getGameTrophies('PPSA12345_00');
  assert.deepEqual(definitionOffsets, [0, 100]);
  assert.deepEqual(earnedOffsets, [0, 100]);
  assert.equal(details.sets[0].title, 'Fixture Game Trophies');
  assert.equal(details.sets[0].groups.length, 2);
  const mainTrophy = details.sets[0].groups[0].trophies[0];
  assert.deepEqual(mainTrophy, {
    id: 0, groupId: 'default', name: 'Fixture trophy 0', description: 'Fixture detail 0',
    grade: 'gold', hidden: false, earned: true, earnedAt: '2026-11-01T12:00:00Z',
    iconUrl: 'https://image.api.playstation.com/trophy/fixture.png',
  });
  const hiddenTrophy = details.sets[0].groups[1].trophies[0];
  assert.equal(hiddenTrophy.hidden, true);
  assert.equal(hiddenTrophy.earned, false);
  assert.equal(details.sets[0].groups[1].name, 'Expansion');
  await service.getGameTrophies('PPSA12345_00');
  assert.deepEqual(definitionOffsets, [0, 100]);
});

test('trophyLookupErrorsAreSanitizedAndDoNotDisconnectPlaytime', async () => {
  const rawMessage = 'fixture trophy endpoint detail containing private token data';
  let throwDetails = false;
  const set = {
    npCommunicationId: 'NPWR12345_00', npServiceName: 'trophy', trophyTitleName: 'Fixture',
    trophyTitlePlatform: 'PS4',
    definedTrophies: { bronze: 1, silver: 0, gold: 0, platinum: 0 },
    earnedTrophies: { bronze: 0, silver: 0, gold: 0, platinum: 0 },
  };
  const service = createService({
    async getUserTrophiesForSpecificTitle() {
      return { titles: [{ npTitleId: 'PPSA12345_00', trophyTitles: [set] }] };
    },
    async getTitleTrophyGroups() {
      if (throwDetails) throw Object.assign(new Error(rawMessage), { status: 429 });
      return { trophyGroups: [] };
    },
    async getTitleTrophies() { return { trophies: [], totalItemCount: 0 }; },
    async getUserTrophiesEarnedForTitle() { return { trophies: [], totalItemCount: 0 }; },
  });

  await service.connect(npsso);
  const summaries = await service.getTrophySummaries();
  assert.equal(summaries[0].status, 'available');
  throwDetails = true;
  await assert.rejects(service.getGameTrophies('PPSA12345_00'), sanitizedError('RATE_LIMITED', rawMessage));
  assert.equal(service.getStatus().connected, true);
  assert.equal(service.getGames().length, 1);
});

test('gameTrophies_retryRecoversAfterCachedSummaryFailure', async () => {
  let summaryRequests = 0;
  const set = {
    npCommunicationId: 'NPWR12345_00', npServiceName: 'trophy2', trophyTitleName: 'Fixture',
    trophyTitlePlatform: 'PS5',
    definedTrophies: { bronze: 1, silver: 0, gold: 0, platinum: 0 },
    earnedTrophies: { bronze: 1, silver: 0, gold: 0, platinum: 0 },
  };
  const service = createService({
    async getUserTrophiesForSpecificTitle() {
      summaryRequests += 1;
      if (summaryRequests === 1) throw Object.assign(new Error('temporary Sony outage'), { status: 503 });
      return { titles: [{ npTitleId: 'PPSA12345_00', trophyTitles: [set] }] };
    },
    async getTitleTrophyGroups() { return { trophyGroups: [{ trophyGroupId: 'default', trophyGroupName: 'Main' }] }; },
    async getTitleTrophies() {
      return { trophies: [{ trophyId: 1, trophyGroupId: 'default', trophyName: 'First trophy', trophyDetail: 'A fixture.', trophyType: 'bronze' }], totalItemCount: 1 };
    },
    async getUserTrophiesEarnedForTitle() {
      return { trophies: [{ trophyId: 1, earned: true, earnedDateTime: '2026-11-01T12:00:00Z' }], totalItemCount: 1 };
    },
  });

  await service.connect(npsso);
  const [failedSummary] = await service.getTrophySummaries();
  assert.equal(failedSummary.status, 'error');
  await assert.rejects(service.getGameTrophies('PPSA12345_00'), sanitizedError('NETWORK_ERROR'));

  const details = await service.getGameTrophies('PPSA12345_00', { retry: true });
  assert.equal(summaryRequests, 2);
  assert.equal(details.sets[0].groups[0].trophies[0].name, 'First trophy');
  assert.equal(service.getStatus().connected, true);
});

test('selected trophy details bypass unrelated batches and reuse the selected title lookup', async () => {
  const titleIds = Array.from({ length: 7 }, (_, index) => `PPSA1234${index}_00`);
  const selected = titleIds.at(-1);
  const batches = [];
  let releaseBulk;
  let startedBulk;
  const bulkGate = new Promise((resolve) => { releaseBulk = resolve; });
  const firstBatchStarted = new Promise((resolve) => { startedBulk = resolve; });
  const counts = { bronze: 1, silver: 0, gold: 0, platinum: 0 };
  const service = createService({
    async getUserPlayedGames() {
      return { titles: titleIds.map((titleId) => ({ ...rawTitle, titleId })), totalItemCount: titleIds.length };
    },
    async getUserTrophiesForSpecificTitle(_authorization, _account, { npTitleIds }) {
      const ids = npTitleIds.split(',');
      batches.push(ids);
      if (ids.includes(titleIds[0])) {
        startedBulk();
        await bulkGate;
      }
      return { titles: ids.map((npTitleId) => ({
        npTitleId,
        trophyTitles: [{
          npCommunicationId: 'NPWR12345_00', npServiceName: 'trophy2',
          definedTrophies: counts, earnedTrophies: counts,
        }],
      })) };
    },
    async getTitleTrophyGroups() { return { trophyGroups: [] }; },
    async getTitleTrophies() {
      return { trophies: [{ trophyId: 1, trophyName: 'Fixture trophy', trophyType: 'bronze' }], totalItemCount: 1 };
    },
    async getUserTrophiesEarnedForTitle() {
      return { trophies: [{ trophyId: 1, earned: true }], totalItemCount: 1 };
    },
  });
  await service.connect(npsso);
  const bulk = service.getTrophySummaries();
  await firstBatchStarted;
  let firstResult;
  const details = service.getGameTrophies(selected).then((result) => { firstResult = result; return result; });
  const duplicate = service.getGameTrophies(selected);
  await new Promise(setImmediate);
  releaseBulk();
  const selectedBeforeBulkFinished = firstResult?.titleId;
  await Promise.all([bulk, details, duplicate]);
  assert.equal(selectedBeforeBulkFinished, selected);
  assert.equal(batches.flat().filter((id) => id === selected).length, 1);
});
