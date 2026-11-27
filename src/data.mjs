const platformLabels = new Map([
  ['ps4_game', 'PS4'],
  ['ps5_native_game', 'PS5'],
  ['pspc_game', 'PC'],
  ['unknown', 'Unknown'],
]);

const artworkHosts = new Set(['image.api.playstation.com', 'psnobj.prod.dl.playstation.net']);
const sortableFields = new Set(['title', 'platform', 'durationSeconds', 'firstPlayedAt', 'lastPlayedAt']);

export function parsePsnDuration(value) {
  if (typeof value !== 'string') return null;

  const match = /^PT(?=\d)(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value);
  if (!match || match[0] !== value) return null;

  const [, hours = '0', minutes = '0', seconds = '0'] = match;
  const total = Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
  return Number.isSafeInteger(total) ? total : null;
}

function normalizeDate(value) {
  if (typeof value !== 'string') return null;

  const match = /^(\d{4}-\d{2}-\d{2})T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!match || match[0] !== value) return null;

  const calendarDate = match[1];
  const midnight = new Date(`${calendarDate}T00:00:00.000Z`);
  if (Number.isNaN(midnight.getTime()) || !midnight.toISOString().startsWith(calendarDate)) return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function normalizeImageUrl(value) {
  if (typeof value !== 'string') return null;

  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;

    return artworkHosts.has(url.hostname) ? url.href : null;
  } catch {
    return null;
  }
}

function textValue(value) {
  return typeof value === 'string' && value.trim() ? value : null;
}

export function normalizePlayedGame(raw) {
  const game = raw ?? {};

  return {
    titleId: textValue(game.titleId),
    title: textValue(game.localizedName) ?? textValue(game.name) ?? 'Unknown title',
    imageUrl: normalizeImageUrl(game.localizedImageUrl) ?? normalizeImageUrl(game.imageUrl),
    platform: platformLabels.get(game.category) ?? 'Unknown',
    durationSeconds: parsePsnDuration(game.playDuration),
    firstPlayedAt: normalizeDate(game.firstPlayedDateTime),
    lastPlayedAt: normalizeDate(game.lastPlayedDateTime),
  };
}

export function buildSummary(games) {
  let totalDurationSeconds = games.length === 0 ? 0 : null;
  let latestPlayedAt = null;

  for (const game of games) {
    if (Number.isSafeInteger(game.durationSeconds) && game.durationSeconds >= 0) {
      totalDurationSeconds = (totalDurationSeconds ?? 0) + game.durationSeconds;
    }
    if (game.lastPlayedAt && (latestPlayedAt === null || game.lastPlayedAt > latestPlayedAt)) {
      latestPlayedAt = game.lastPlayedAt;
    }
  }

  return { gameCount: games.length, totalDurationSeconds, latestPlayedAt };
}

export function filterAndSortGames(games, options = {}) {
  const { query = '', platform, sortBy = 'durationSeconds', direction = 'desc' } = options;
  const searchText = query.trim().toLowerCase();
  const key = sortableFields.has(sortBy) ? sortBy : 'durationSeconds';
  const multiplier = direction === 'asc' ? 1 : -1;

  return games
    .filter((game) => (!platform || game.platform === platform) && game.title.toLowerCase().includes(searchText))
    .sort((left, right) => {
      const leftValue = left[key];
      const rightValue = right[key];
      if (leftValue === rightValue) return 0;
      if (leftValue == null) return 1;
      if (rightValue == null) return -1;

      const comparison = typeof leftValue === 'number'
        ? leftValue - rightValue
        : leftValue.localeCompare(rightValue, undefined, { sensitivity: 'base' });
      return comparison * multiplier;
    });
}
