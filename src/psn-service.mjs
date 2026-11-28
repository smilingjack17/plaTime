import { normalizePlayedGame } from './data.mjs';
import { sonyPsnApi } from './psn-transport.mjs';

const pageSize = 100;
const trophyPageSize = 100;
const supportedTitleId = /^(?:CUSA|PPSA)\d{5}_\d{2}$/;
const trophyGrades = ['bronze', 'silver', 'gold', 'platinum'];
const errorMessages = {
  INVALID_AUTH: 'Your PlayStation session is invalid or expired. Connect with a new NPSSO token.',
  PRIVACY_RESTRICTED: 'PlayStation privacy settings prevent access to your played games.',
  RATE_LIMITED: 'PlayStation is limiting requests. Wait a moment before trying again.',
  NETWORK_ERROR: 'PlayStation could not be reached or returned an unexpected response. Try again.',
  TROPHY_UNAVAILABLE: 'PlayStation has no trophy data available for this game.',
};

function serviceError(code) {
  return Object.assign(new Error(errorMessages[code]), { code });
}

function sanitizeError(error) {
  if (Object.hasOwn(errorMessages, error?.code)) return serviceError(error.code);

  const status = error?.status ?? error?.statusCode ?? error?.response?.status;
  if (status != null) {
    if (status === 429) return serviceError('RATE_LIMITED');
    if (status === 401 || (error.isAuthorization && (status === 400 || status === 403))) {
      return serviceError('INVALID_AUTH');
    }
    if (status === 403) return serviceError('PRIVACY_RESTRICTED');
    return serviceError('NETWORK_ERROR');
  }

  // Some SDK failures are raised without an HTTP status.
  const message = typeof error?.message === 'string' ? error.message : '';
  if (/\b(?:429|rate[ -]?limit\w*|too many requests)\b/i.test(message)) {
    return serviceError('RATE_LIMITED');
  }
  if (/\b(?:401|unauthori[sz]ed|invalid[_ -](?:auth|grant|token)|expired|NPSSO code valid)\b/i.test(message)) {
    return serviceError('INVALID_AUTH');
  }
  if (/\b(?:403|forbidden|privacy|private profile)\b/i.test(message)) {
    return serviceError('PRIVACY_RESTRICTED');
  }
  return serviceError('NETWORK_ERROR');
}

function isNonemptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function readTrophyCounts(value) {
  if (!value || typeof value !== 'object') return null;
  const counts = {};
  for (const grade of trophyGrades) {
    if (!Number.isSafeInteger(value[grade]) || value[grade] < 0) return null;
    counts[grade] = value[grade];
  }
  return counts;
}

function sumTrophyCounts(counts) {
  return trophyGrades.reduce((total, grade) => total + counts[grade], 0);
}

function addTrophyCounts(left, right) {
  for (const grade of trophyGrades) left[grade] += right[grade];
  return left;
}

function uniqueTrophySets(titles) {
  const sets = new Map();
  for (const title of titles) {
    if (!isNonemptyString(title?.npCommunicationId)) continue;
    if (title.npServiceName !== 'trophy' && title.npServiceName !== 'trophy2') continue;
    const defined = readTrophyCounts(title.definedTrophies);
    const earned = readTrophyCounts(title.earnedTrophies);
    if (!defined || !earned) continue;

    const key = `${title.npServiceName}:${title.npCommunicationId}`;
    if (sets.has(key)) continue;
    sets.set(key, {
      npCommunicationId: title.npCommunicationId,
      npServiceName: title.npServiceName,
      trophyTitleName: isNonemptyString(title.trophyTitleName) ? title.trophyTitleName : '',
      trophyTitlePlatform: isNonemptyString(title.trophyTitlePlatform) ? title.trophyTitlePlatform : '',
      definedTrophies: defined,
      earnedTrophies: earned,
    });
  }
  return [...sets.values()];
}

async function loadAllTrophies(fetchPage) {
  const trophies = [];
  let offset = 0;
  let total = null;

  while (total === null || trophies.length < total) {
    const page = await fetchPage({ limit: trophyPageSize, offset });
    if (!Array.isArray(page?.trophies) || !Number.isSafeInteger(page.totalItemCount) || page.totalItemCount < 0) {
      throw serviceError('NETWORK_ERROR');
    }
    total = page.totalItemCount;
    trophies.push(...page.trophies);
    if (trophies.length >= total) break;

    const nextOffset = Number.isSafeInteger(page.nextOffset) && page.nextOffset > offset
      ? page.nextOffset
      : offset + page.trophies.length;
    if (page.trophies.length === 0 || nextOffset <= offset) throw serviceError('NETWORK_ERROR');
    offset = nextOffset;
  }

  if (trophies.length !== total) throw serviceError('NETWORK_ERROR');
  return trophies;
}

function readCredentials(tokens, receivedAt, previous) {
  if (!isNonemptyString(tokens?.accessToken)) throw serviceError('INVALID_AUTH');

  const lifetime = tokens.expiresIn * 1000;
  const renewAt = lifetime > 0 ? receivedAt + lifetime - Math.min(60_000, lifetime / 10) : receivedAt;
  const refreshLifetime = tokens.refreshTokenExpiresIn * 1000;
  const refreshToken = tokens.refreshToken ?? previous?.refreshToken;
  const refreshExpiresAt = refreshLifetime > 0 ? receivedAt + refreshLifetime : previous?.refreshExpiresAt;
  return { accessToken: tokens.accessToken, refreshToken, renewAt, refreshExpiresAt };
}

export function createPsnService({ api = sonyPsnApi, now = Date.now } = {}) {
  let session = null;
  let generation = 0;
  let refreshing = null;
  let credentialRenewal = null;
  let trophySummaryLoading = null;

  function getStatus() {
    return {
      connected: session !== null,
      onlineId: session?.onlineId ?? null,
      lastUpdated: session?.lastUpdated ?? null,
      count: session?.games.length ?? 0,
    };
  }

  function disconnect() {
    generation += 1;
    session = null;
    refreshing = null;
    credentialRenewal = null;
    trophySummaryLoading = null;
    return getStatus();
  }

  function assertCurrent(operation) {
    if (operation !== generation) throw serviceError('INVALID_AUTH');
  }

  function assertSession(operation, expectedSession) {
    assertCurrent(operation);
    if (session !== expectedSession) throw serviceError('INVALID_AUTH');
  }

  function failOperation(operation, error) {
    assertCurrent(operation);
    disconnect();
    throw sanitizeError(error);
  }

  async function readOnlineId(accessToken) {
    try {
      const profile = await api.getProfileFromAccountId?.({ accessToken }, 'me');
      return isNonemptyString(profile?.onlineId) ? profile.onlineId : null;
    } catch {
      return null;
    }
  }

  async function loadGames(operation, credentials) {
    const games = [];
    let offset = 0;
    while (true) {
      assertCurrent(operation);
      const { accessToken } = credentials;
      const page = await api.getUserPlayedGames({ accessToken }, 'me', { limit: pageSize, offset });
      if (!Array.isArray(page?.titles)) throw serviceError('NETWORK_ERROR');

      for (const title of page.titles) games.push(normalizePlayedGame(title));
      const consumed = offset + page.titles.length;
      const hasTotal = Number.isSafeInteger(page.totalItemCount) && page.totalItemCount >= 0;
      if (hasTotal && consumed >= page.totalItemCount) return games;
      if (Number.isSafeInteger(page.nextOffset) && page.nextOffset > offset) {
        offset = page.nextOffset;
      } else if (!hasTotal) {
        return games;
      } else if (consumed > offset) {
        offset = consumed;
      } else {
        throw serviceError('NETWORK_ERROR');
      }
    }
  }

  async function renewCredentials(operation, current) {
    assertSession(operation, current);
    if (now() < current.credentials.renewAt) return current.credentials;
    if (!isNonemptyString(current.credentials.refreshToken) || now() >= current.credentials.refreshExpiresAt) {
      throw serviceError('INVALID_AUTH');
    }

    if (!credentialRenewal) {
      const renewalTask = (async () => {
        try {
          const tokens = await api.exchangeRefreshTokenForAuthTokens(current.credentials.refreshToken);
          assertSession(operation, current);
          const credentials = readCredentials(tokens, now(), current.credentials);
          current.credentials = credentials;
          return credentials;
        } catch (error) {
          assertSession(operation, current);
          throw sanitizeError(error);
        } finally {
          if (credentialRenewal === renewalTask) credentialRenewal = null;
        }
      })();
      credentialRenewal = renewalTask;
    }

    return credentialRenewal;
  }

  async function connect(npsso) {
    disconnect();
    const operation = generation;
    if (typeof npsso !== 'string' || npsso.length !== 64 || !/^[A-Za-z0-9_-]+$/.test(npsso)) {
      throw serviceError('INVALID_AUTH');
    }

    try {
      const accessCode = await api.exchangeNpssoForAccessCode(npsso);
      assertCurrent(operation);
      if (!isNonemptyString(accessCode)) throw serviceError('INVALID_AUTH');
      const tokens = await api.exchangeAccessCodeForAuthTokens(accessCode);
      assertCurrent(operation);
      const credentials = readCredentials(tokens, now());
      const onlineId = await readOnlineId(credentials.accessToken);
      const games = await loadGames(operation, credentials);
      assertCurrent(operation);
      session = {
        credentials,
        onlineId,
        games,
        trophySummaries: new Map(),
        trophySummaryRequests: new Map(),
        trophyDetails: new Map(),
        lastUpdated: new Date(now()).toISOString(),
      };
      return getStatus();
    } catch (error) {
      failOperation(operation, error);
    }
  }

  async function refreshSession(operation, current) {
    try {
      const credentials = await renewCredentials(operation, current);
      const games = await loadGames(operation, credentials);
      assertCurrent(operation);
      session = {
        ...current,
        credentials,
        games,
        trophySummaries: new Map(),
        trophySummaryRequests: new Map(),
        trophyDetails: new Map(),
        lastUpdated: new Date(now()).toISOString(),
      };
      trophySummaryLoading = null;
      return getStatus();
    } catch (error) {
      failOperation(operation, error);
    }
  }

  async function refresh() {
    if (!session) throw serviceError('INVALID_AUTH');
    if (refreshing) return refreshing;

    const operation = generation;
    refreshing = refreshSession(operation, session);
    try {
      return await refreshing;
    } finally {
      if (operation === generation) refreshing = null;
    }
  }

  function getGames() {
    return session?.games.map((game) => ({ ...game })) ?? [];
  }

  async function readTrophyBatch(initialSession, operation, authorization, titleIds) {
    const cache = initialSession.trophySummaries;
    assertSession(operation, initialSession);
    try {
      const response = await api.getUserTrophiesForSpecificTitle(
        authorization,
        'me',
        { npTitleIds: titleIds.join(',') },
      );
      assertSession(operation, initialSession);
      if (!Array.isArray(response?.titles)) throw serviceError('NETWORK_ERROR');

      const requested = new Set(titleIds);
      const returned = new Map();
      for (const entry of response.titles) {
        if (!requested.has(entry?.npTitleId)) continue;
        const sets = uniqueTrophySets(Array.isArray(entry.trophyTitles) ? entry.trophyTitles : []);
        const definedTrophies = { bronze: 0, silver: 0, gold: 0, platinum: 0 };
        const earnedTrophies = { bronze: 0, silver: 0, gold: 0, platinum: 0 };
        for (const set of sets) {
          addTrophyCounts(definedTrophies, set.definedTrophies);
          addTrophyCounts(earnedTrophies, set.earnedTrophies);
        }
        returned.set(entry.npTitleId, sets.length > 0
          ? {
            status: 'available',
            earned: sumTrophyCounts(earnedTrophies),
            total: sumTrophyCounts(definedTrophies),
            earnedTrophies,
            definedTrophies,
            sets,
          }
          : { status: 'unavailable' });
      }

      for (const titleId of titleIds) {
        cache.set(titleId, returned.get(titleId) ?? { status: 'unavailable' });
      }
    } catch (error) {
      assertSession(operation, initialSession);
      const status = error?.status ?? error?.statusCode ?? error?.response?.status;
      if (status === 404 && titleIds.length > 1) {
        for (const titleId of titleIds) await readTrophyBatch(initialSession, operation, authorization, [titleId]);
        return;
      }

      const safeError = status === 404 ? serviceError('TROPHY_UNAVAILABLE') : sanitizeError(error);
      for (const titleId of titleIds) {
        cache.set(titleId, safeError.code === 'TROPHY_UNAVAILABLE'
          ? { status: 'unavailable' }
          : { status: 'error', code: safeError.code });
      }
    }
  }

  async function requestTrophyBatch(current, operation, authorization, titleIds) {
    assertSession(operation, current);
    const requests = current.trophySummaryRequests;
    const uncached = titleIds.filter((titleId) => {
      const summary = current.trophySummaries.get(titleId);
      return !requests.has(titleId) && (!summary || summary.status === 'pending');
    });
    if (uncached.length > 0) {
      const request = readTrophyBatch(current, operation, authorization, uncached).finally(() => {
        for (const titleId of uncached) requests.delete(titleId);
      });
      for (const titleId of uncached) requests.set(titleId, request);
    }
    await Promise.all(titleIds.map((titleId) => requests.get(titleId)));
  }

  async function getTrophySummaries({ retry = false } = {}) {
    if (!session) throw serviceError('INVALID_AUTH');
    if (trophySummaryLoading) return trophySummaryLoading;

    const operation = generation;
    const initialSession = session;
    const task = (async () => {
      const cache = initialSession.trophySummaries;
      if (retry) {
        for (const [titleId, summary] of cache) {
          if (summary.status === 'error') cache.delete(titleId);
        }
      }

      const supportedIds = [...new Set(initialSession.games
        .map((game) => game.titleId)
        .filter((titleId) => isNonemptyString(titleId) && supportedTitleId.test(titleId)))];
      for (const titleId of supportedIds) {
        if (!cache.has(titleId)) cache.set(titleId, { status: 'pending' });
      }

      const pendingIds = supportedIds.filter((titleId) => cache.get(titleId)?.status === 'pending');
      let authorization = null;
      if (pendingIds.length > 0) {
        try {
          const credentials = await renewCredentials(operation, initialSession);
          assertSession(operation, initialSession);
          authorization = { accessToken: credentials.accessToken };
        } catch (error) {
          assertSession(operation, initialSession);
          const safeError = sanitizeError(error);
          for (const titleId of pendingIds) cache.set(titleId, { status: 'error', code: safeError.code });
        }
      }

      if (authorization) {
        for (let index = 0; index < pendingIds.length; index += 5) {
          const batch = pendingIds.slice(index, index + 5);
          if (batch.every((titleId) => cache.get(titleId)?.status !== 'pending')) continue;
          await requestTrophyBatch(initialSession, operation, authorization, batch);
        }
      }

      assertSession(operation, initialSession);
      return initialSession.games.map((game) => {
        const summary = isNonemptyString(game.titleId) && supportedTitleId.test(game.titleId)
          ? cache.get(game.titleId)
          : null;
        if (!summary || summary.status !== 'available') {
          return {
            titleId: game.titleId,
            status: summary?.status ?? 'unavailable',
            code: summary?.code ?? null,
            earned: null,
            total: null,
            earnedTrophies: null,
            definedTrophies: null,
          };
        }
        return {
          titleId: game.titleId,
          status: summary.status,
          code: null,
          earned: summary.earned,
          total: summary.total,
          earnedTrophies: { ...summary.earnedTrophies },
          definedTrophies: { ...summary.definedTrophies },
        };
      });
    })();

    trophySummaryLoading = task;
    try {
      return await task;
    } finally {
      if (operation === generation && trophySummaryLoading === task) trophySummaryLoading = null;
    }
  }

  async function getGameTrophies(titleId, { retry = false } = {}) {
    if (!session) throw serviceError('INVALID_AUTH');
    if (!isNonemptyString(titleId) || !supportedTitleId.test(titleId) ||
        !session.games.some((game) => game.titleId === titleId)) {
      throw serviceError('TROPHY_UNAVAILABLE');
    }

    const operation = generation;
    const activeSession = session;
    const cached = activeSession.trophyDetails.get(titleId);
    if (cached) return cached;

    const detailTask = (async () => {
      try {
        const credentials = await renewCredentials(operation, activeSession);
        const authorization = { accessToken: credentials.accessToken };
        const summaries = activeSession.trophySummaries;
        if (retry && summaries.get(titleId)?.status === 'error') summaries.delete(titleId);
        await requestTrophyBatch(activeSession, operation, authorization, [titleId]);
        assertSession(operation, activeSession);
        const summary = summaries.get(titleId);
        if (!summary || summary.status === 'unavailable') throw serviceError('TROPHY_UNAVAILABLE');
        if (summary.status === 'error') throw serviceError(summary.code);
        const sets = [];

        for (const set of summary.sets) {
          assertSession(operation, activeSession);
          const options = { npServiceName: set.npServiceName };
          const readDefinitions = async ({ limit, offset }) => {
            assertSession(operation, activeSession);
            const page = await api.getTitleTrophies(
              authorization,
              set.npCommunicationId,
              'all',
              { ...options, limit, offset },
            );
            assertSession(operation, activeSession);
            return page;
          };
          const readEarned = async ({ limit, offset }) => {
            assertSession(operation, activeSession);
            const page = await api.getUserTrophiesEarnedForTitle(
              authorization,
              'me',
              set.npCommunicationId,
              'all',
              { ...options, limit, offset },
            );
            assertSession(operation, activeSession);
            return page;
          };
          const [groupResponse, definitions, earnedStatuses] = await Promise.all([
            api.getTitleTrophyGroups(authorization, set.npCommunicationId, options),
            loadAllTrophies(readDefinitions),
            loadAllTrophies(readEarned),
          ]);
          assertSession(operation, activeSession);

          const earnedById = new Map(earnedStatuses.map((trophy) => [trophy.trophyId, trophy]));
          const groupNames = new Map((Array.isArray(groupResponse?.trophyGroups) ? groupResponse.trophyGroups : [])
            .filter((group) => isNonemptyString(group?.trophyGroupId) && isNonemptyString(group?.trophyGroupName))
            .map((group) => [group.trophyGroupId, group.trophyGroupName]));
          const groups = new Map();

          for (const definition of definitions) {
            if (!Number.isSafeInteger(definition?.trophyId)) continue;
            const groupId = isNonemptyString(definition.trophyGroupId) ? definition.trophyGroupId : 'default';
            if (!groups.has(groupId)) {
              groups.set(groupId, {
                groupId,
                name: groupNames.get(groupId) ?? (groupId === 'default' ? set.trophyTitleName : `Additional ${groupId}`),
                trophies: [],
              });
            }
            const earned = earnedById.get(definition.trophyId);
            groups.get(groupId).trophies.push({
              id: definition.trophyId,
              groupId,
              name: typeof definition.trophyName === 'string' ? definition.trophyName : '',
              description: typeof definition.trophyDetail === 'string' ? definition.trophyDetail : '',
              grade: trophyGrades.includes(definition.trophyType) ? definition.trophyType : 'bronze',
              hidden: definition.trophyHidden === true,
              earned: earned?.earned === true,
              earnedAt: typeof earned?.earnedDateTime === 'string' ? earned.earnedDateTime : null,
              iconUrl: typeof definition.trophyIconUrl === 'string' ? definition.trophyIconUrl : null,
            });
          }

          sets.push({
            title: set.trophyTitleName,
            platform: set.trophyTitlePlatform,
            groups: [...groups.values()],
          });
        }

        return { titleId, sets };
      } catch (error) {
        assertSession(operation, activeSession);
        throw sanitizeError(error);
      }
    })();

    activeSession.trophyDetails.set(titleId, detailTask);
    try {
      const details = await detailTask;
      assertSession(operation, activeSession);
      activeSession.trophyDetails.set(titleId, details);
      return details;
    } catch (error) {
      activeSession.trophyDetails.delete(titleId);
      throw error;
    }
  }

  return { connect, refresh, getStatus, getGames, getTrophySummaries, getGameTrophies, disconnect };
}
