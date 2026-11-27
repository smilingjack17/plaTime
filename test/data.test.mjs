import assert from 'node:assert/strict';
import test from 'node:test';

const data = await import('../src/data.mjs');

function getExport(name) {
  assert.equal(typeof data[name], 'function', `Expected data.mjs to export ${name}`);
  return data[name];
}

const games = [
  {
    titleId: 'CUSA01433_00',
    title: 'Rocket League',
    platform: 'PS4',
    durationSeconds: 300,
    lastPlayedAt: '2024-08-01T12:00:00.000Z',
  },
  {
    titleId: 'PPSA20599_00',
    title: 'Gran Turismo 7',
    platform: 'PS5',
    durationSeconds: 120,
    lastPlayedAt: '2024-08-03T12:00:00.000Z',
  },
  {
    titleId: 'PPSA20549_00',
    title: 'Rocket League',
    platform: 'PS5',
    durationSeconds: null,
    lastPlayedAt: null,
  },
];

test('parsePsnDuration_handlesIsoHoursMinutesSeconds', () => {
  const parsePsnDuration = getExport('parsePsnDuration');
  assert.equal(parsePsnDuration('PT228H56M33S'), 824193);
  assert.equal(parsePsnDuration('PT2H'), 7200);
  assert.equal(parsePsnDuration('PT45M'), 2700);
});

test('parsePsnDuration_handlesZero', () => {
  const parsePsnDuration = getExport('parsePsnDuration');
  assert.equal(parsePsnDuration('PT0S'), 0);
});

test('parsePsnDuration_rejectsInvalidOrMissing', () => {
  const parsePsnDuration = getExport('parsePsnDuration');
  for (const value of [
    undefined, null, 120, '', 'PT', 'P1D', 'PT-1H', 'PT1S1M', 'PT3Hjunk',
    'PT1S\n', 'PT999999999999999999H',
  ]) {
    assert.equal(parsePsnDuration(value), null);
  }
});

test('normalizePlayedGame_keepsSafeFieldsAndRejectsInvalidArt', () => {
  const normalizePlayedGame = getExport('normalizePlayedGame');
  assert.deepEqual(normalizePlayedGame({
    titleId: 'CUSA01433_00',
    name: '<em>Rocket League</em>',
    category: 'ps4_game',
    playDuration: 'PT5M',
    imageUrl: 'https://image.api.playstation.com/vulcan/sample.png',
    localizedImageUrl: 'https://image.api.playstation.com.example.org/fake.png',
    firstPlayedDateTime: '2023-02-29T12:00:00Z',
    lastPlayedDateTime: '2024-08-03T19:28:27.12Z',
    service: 'none',
    concept: { titleIds: ['CUSA00000_00'] },
  }), {
    titleId: 'CUSA01433_00',
    title: '<em>Rocket League</em>',
    platform: 'PS4',
    durationSeconds: 300,
    imageUrl: 'https://image.api.playstation.com/vulcan/sample.png',
    firstPlayedAt: null,
    lastPlayedAt: '2024-08-03T19:28:27.120Z',
  });

  assert.equal(normalizePlayedGame({ category: 'ps5_native_game' }).platform, 'PS5');
  assert.equal(normalizePlayedGame({ category: 'pspc_game' }).platform, 'PC');
  assert.equal(normalizePlayedGame({ category: 'unknown' }).platform, 'Unknown');
  assert.equal(normalizePlayedGame({ category: 'constructor' }).platform, 'Unknown');
  assert.equal(normalizePlayedGame(null).lastPlayedAt, null);

  for (const imageUrl of [
    'http://image.api.playstation.com/example.png',
    'https://example.org/art.png',
    'https://account:image@image.api.playstation.com/example.png',
    'https://image.api.playstation.com:8443/example.png',
    'javascript:alert(1)',
  ]) {
    assert.equal(normalizePlayedGame({ imageUrl }).imageUrl, null);
  }
});

test('buildSummary_sumsDurations', () => {
  const buildSummary = getExport('buildSummary');
  assert.deepEqual(buildSummary(games), {
    gameCount: 3,
    totalDurationSeconds: 420,
    latestPlayedAt: '2024-08-03T12:00:00.000Z',
  });
  assert.deepEqual(buildSummary([]), {
    gameCount: 0,
    totalDurationSeconds: 0,
    latestPlayedAt: null,
  });
});

test('buildSummary distinguishes missing durations from a reported zero', () => {
  const buildSummary = getExport('buildSummary');
  const unreported = { durationSeconds: null, lastPlayedAt: '2024-08-03T12:00:00.000Z' };
  assert.deepEqual(buildSummary([unreported]), {
    gameCount: 1,
    totalDurationSeconds: null,
    latestPlayedAt: unreported.lastPlayedAt,
  });
  assert.equal(buildSummary([unreported, { durationSeconds: 0 }]).totalDurationSeconds, 0);
});

test('filterAndSortGames_matchesTitleWithoutCase', () => {
  const filterAndSortGames = getExport('filterAndSortGames');
  assert.deepEqual(
    filterAndSortGames(games, { query: '  rOcKeT  ' }).map(({ titleId }) => titleId),
    ['CUSA01433_00', 'PPSA20549_00'],
  );
});

test('filterAndSortGames_filtersPlatform', () => {
  const filterAndSortGames = getExport('filterAndSortGames');
  assert.deepEqual(
    filterAndSortGames(games, { platform: 'PS5' }).map(({ titleId }) => titleId),
    ['PPSA20599_00', 'PPSA20549_00'],
  );
});

test('filterAndSortGames_sortsInBothDirections', () => {
  const filterAndSortGames = getExport('filterAndSortGames');
  const reversedGames = [...games].reverse();
  for (const [direction, expected] of [
    ['asc', ['PPSA20599_00', 'CUSA01433_00', 'PPSA20549_00']],
    ['desc', ['CUSA01433_00', 'PPSA20599_00', 'PPSA20549_00']],
  ]) {
    assert.deepEqual(
      filterAndSortGames(reversedGames, { sortBy: 'durationSeconds', direction })
        .map(({ titleId }) => titleId),
      expected,
    );
  }
  assert.deepEqual(
    reversedGames.map(({ titleId }) => titleId),
    ['PPSA20549_00', 'PPSA20599_00', 'CUSA01433_00'],
  );
});

test('normalizePlayedGame_acceptsOnlyExactArtworkHosts', () => {
  const normalizePlayedGame = getExport('normalizePlayedGame');
  assert.equal(normalizePlayedGame({
    imageUrl: 'https://psnobj.prod.dl.playstation.net/art/sample.png',
  }).imageUrl, 'https://psnobj.prod.dl.playstation.net/art/sample.png');

  for (const imageUrl of [
    'https://www.sony.com/art/sample.png',
    'https://www.playstation.com/art/sample.png',
    'https://cdn.image.api.playstation.com/art/sample.png',
  ]) {
    assert.equal(normalizePlayedGame({ imageUrl }).imageUrl, null, imageUrl);
  }
});
