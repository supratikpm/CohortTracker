/**
 * Tests for the pure view-logic functions from src/pages/ContributionDashboard.tsx:
 *   - buildLeaderboardView
 *   - compareContributorSummaries
 *
 * Because these functions live in a TSX file that imports React and third-party
 * UI packages, they cannot be imported directly from a Node test runner.
 * The functions are reproduced here verbatim so that:
 *   (a) the algorithm is exercised with a broad set of cases, and
 *   (b) any future refactor that moves them to a separate module will have
 *       a clear test contract to migrate against.
 *
 * The implementations must stay in sync with ContributionDashboard.tsx.
 */

import assert from 'node:assert/strict';
import test from 'node:test';

// ---------------------------------------------------------------------------
// Inline implementations (verbatim copies from ContributionDashboard.tsx)
// ---------------------------------------------------------------------------

function compareContributorSummaries(left, right) {
  return (right.totals.score - left.totals.score)
    || (right.totals.prMerged - left.totals.prMerged)
    || (right.totals.issuesClosed - left.totals.issuesClosed)
    || (right.totals.reviews - left.totals.reviews)
    || left.username.localeCompare(right.username);
}

function buildLeaderboardView(summary) {
  if (!summary) {
    return {
      entries: [],
      mode: 'weekly',
    };
  }

  if (summary.leaderboard.length > 0) {
    return {
      entries: summary.leaderboard,
      mode: 'weekly',
    };
  }

  const recentEntries = [...summary.contributors]
    .sort(compareContributorSummaries)
    .map((contributor, index) => ({
      ...contributor.totals,
      username: contributor.username,
      displayName: contributor.displayName,
      avatarUrl: contributor.avatarUrl,
      profileUrl: contributor.profileUrl,
      latestContributionDate: contributor.latestContributionDate,
      rank: index + 1,
    }));

  return {
    entries: recentEntries,
    mode: 'recent',
  };
}

// ---------------------------------------------------------------------------
// Test helpers
// ---------------------------------------------------------------------------

function makeContributor(username, totals, overrides = {}) {
  return {
    username,
    displayName: username.charAt(0).toUpperCase() + username.slice(1),
    avatarUrl: null,
    profileUrl: null,
    latestContributionDate: '2024-01-15',
    totals: {
      prOpened: 0,
      prMerged: 0,
      issuesClosed: 0,
      reviews: 0,
      commits: 0,
      score: 0,
      ...totals,
    },
    weeklySeries: [],
    ...overrides,
  };
}

function makeLeaderboardEntry(username, rank, score = 100) {
  return {
    username,
    displayName: username,
    avatarUrl: null,
    profileUrl: null,
    latestContributionDate: '2024-01-15',
    rank,
    score,
    prOpened: 0,
    prMerged: 0,
    issuesClosed: 0,
    reviews: 0,
    commits: 0,
  };
}

function makeSummary(leaderboard = [], contributors = []) {
  return {
    leaderboard,
    contributors,
    status: {},
    repositories: [],
    weights: { prOpened: 1, prMerged: 4, issuesClosed: 2, reviews: 2, commits: 0.5 },
    window: { leaderboardDays: 7, historyWeeks: 8, startDate: '', endDate: '' },
    totals: { prOpened: 0, prMerged: 0, issuesClosed: 0, reviews: 0, commits: 0, score: 0 },
    weeklyActivity: [],
  };
}

// ---------------------------------------------------------------------------
// buildLeaderboardView tests
// ---------------------------------------------------------------------------

test('buildLeaderboardView returns empty weekly view when summary is null', () => {
  const result = buildLeaderboardView(null);
  assert.equal(result.mode, 'weekly');
  assert.equal(result.entries.length, 0);
});

test('buildLeaderboardView returns weekly mode when leaderboard is non-empty', () => {
  const entries = [
    makeLeaderboardEntry('alice', 1, 200),
    makeLeaderboardEntry('bob', 2, 100),
  ];
  const summary = makeSummary(entries, []);
  const result = buildLeaderboardView(summary);

  assert.equal(result.mode, 'weekly');
  assert.equal(result.entries.length, 2);
  assert.equal(result.entries[0].username, 'alice');
  assert.equal(result.entries[1].username, 'bob');
});

test('buildLeaderboardView passes leaderboard entries through unchanged', () => {
  const entries = [makeLeaderboardEntry('alice', 1, 350)];
  const summary = makeSummary(entries);
  const result = buildLeaderboardView(summary);

  assert.equal(result.entries, entries);
});

test('buildLeaderboardView falls back to recent mode when leaderboard is empty', () => {
  const contributors = [
    makeContributor('alice', { score: 80 }),
    makeContributor('bob', { score: 40 }),
  ];
  const summary = makeSummary([], contributors);
  const result = buildLeaderboardView(summary);

  assert.equal(result.mode, 'recent');
  assert.equal(result.entries.length, 2);
});

test('buildLeaderboardView assigns sequential ranks in recent mode', () => {
  const contributors = [
    makeContributor('alice', { score: 80 }),
    makeContributor('bob', { score: 40 }),
    makeContributor('carol', { score: 20 }),
  ];
  const summary = makeSummary([], contributors);
  const result = buildLeaderboardView(summary);

  assert.equal(result.entries[0].rank, 1);
  assert.equal(result.entries[1].rank, 2);
  assert.equal(result.entries[2].rank, 3);
});

test('buildLeaderboardView sorts contributors by score descending in recent mode', () => {
  const contributors = [
    makeContributor('carol', { score: 20 }),
    makeContributor('alice', { score: 80 }),
    makeContributor('bob', { score: 40 }),
  ];
  const summary = makeSummary([], contributors);
  const result = buildLeaderboardView(summary);

  assert.equal(result.entries[0].username, 'alice');
  assert.equal(result.entries[1].username, 'bob');
  assert.equal(result.entries[2].username, 'carol');
});

test('buildLeaderboardView maps contributor fields to LeaderboardEntry shape', () => {
  const contributor = makeContributor('alice', { score: 50, prMerged: 3 }, {
    avatarUrl: 'https://example.com/alice.png',
    profileUrl: 'https://github.com/alice',
    latestContributionDate: '2024-03-10',
  });
  const summary = makeSummary([], [contributor]);
  const result = buildLeaderboardView(summary);
  const entry = result.entries[0];

  assert.equal(entry.username, 'alice');
  assert.equal(entry.displayName, 'Alice');
  assert.equal(entry.avatarUrl, 'https://example.com/alice.png');
  assert.equal(entry.profileUrl, 'https://github.com/alice');
  assert.equal(entry.latestContributionDate, '2024-03-10');
  assert.equal(entry.score, 50);
  assert.equal(entry.prMerged, 3);
  assert.equal(entry.rank, 1);
});

test('buildLeaderboardView does not mutate the original contributors array', () => {
  const contributors = [
    makeContributor('bob', { score: 40 }),
    makeContributor('alice', { score: 80 }),
  ];
  const originalOrder = contributors.map((c) => c.username);
  const summary = makeSummary([], contributors);
  buildLeaderboardView(summary);

  assert.deepEqual(
    contributors.map((c) => c.username),
    originalOrder,
  );
});

test('buildLeaderboardView returns empty entries in recent mode when contributors is empty', () => {
  const summary = makeSummary([], []);
  const result = buildLeaderboardView(summary);

  assert.equal(result.mode, 'recent');
  assert.equal(result.entries.length, 0);
});

// ---------------------------------------------------------------------------
// compareContributorSummaries tests
// ---------------------------------------------------------------------------

test('compareContributorSummaries sorts by score descending', () => {
  const left = makeContributor('alice', { score: 100 });
  const right = makeContributor('bob', { score: 200 });
  assert.equal(compareContributorSummaries(left, right) > 0, true);
  assert.equal(compareContributorSummaries(right, left) < 0, true);
});

test('compareContributorSummaries breaks score tie by prMerged descending', () => {
  const left = makeContributor('alice', { score: 100, prMerged: 1 });
  const right = makeContributor('bob', { score: 100, prMerged: 5 });
  assert.equal(compareContributorSummaries(left, right) > 0, true);
  assert.equal(compareContributorSummaries(right, left) < 0, true);
});

test('compareContributorSummaries breaks prMerged tie by issuesClosed descending', () => {
  const left = makeContributor('alice', { score: 100, prMerged: 2, issuesClosed: 1 });
  const right = makeContributor('bob', { score: 100, prMerged: 2, issuesClosed: 4 });
  assert.equal(compareContributorSummaries(left, right) > 0, true);
  assert.equal(compareContributorSummaries(right, left) < 0, true);
});

test('compareContributorSummaries breaks issuesClosed tie by reviews descending', () => {
  const left = makeContributor('alice', { score: 100, prMerged: 2, issuesClosed: 3, reviews: 1 });
  const right = makeContributor('bob', { score: 100, prMerged: 2, issuesClosed: 3, reviews: 6 });
  assert.equal(compareContributorSummaries(left, right) > 0, true);
  assert.equal(compareContributorSummaries(right, left) < 0, true);
});

test('compareContributorSummaries breaks full tie by username ascending', () => {
  const left = makeContributor('zara', { score: 100, prMerged: 2, issuesClosed: 3, reviews: 1 });
  const right = makeContributor('alice', { score: 100, prMerged: 2, issuesClosed: 3, reviews: 1 });
  assert.equal(compareContributorSummaries(left, right) > 0, true);
  assert.equal(compareContributorSummaries(right, left) < 0, true);
});

test('compareContributorSummaries returns 0 for identical contributors', () => {
  const left = makeContributor('alice', { score: 100, prMerged: 2, issuesClosed: 3, reviews: 1 });
  const right = makeContributor('alice', { score: 100, prMerged: 2, issuesClosed: 3, reviews: 1 });
  assert.equal(compareContributorSummaries(left, right), 0);
});

test('compareContributorSummaries handles zero scores correctly', () => {
  const left = makeContributor('alice', { score: 0 });
  const right = makeContributor('bob', { score: 0 });
  // Both have zero score, zero everything - falls back to username
  const result = compareContributorSummaries(left, right);
  assert.equal(result < 0, true); // 'alice' < 'bob'
});

test('compareContributorSummaries is stable when used in Array.sort for leaderboard ordering', () => {
  const contributors = [
    makeContributor('dave', { score: 50 }),
    makeContributor('alice', { score: 100 }),
    makeContributor('carol', { score: 50, prMerged: 3 }),
    makeContributor('bob', { score: 100 }),
  ];

  contributors.sort(compareContributorSummaries);

  // Top two by score = 100
  const topTwo = contributors.slice(0, 2).map((c) => c.username).sort();
  assert.deepEqual(topTwo, ['alice', 'bob']);

  // carol (score=50, prMerged=3) beats dave (score=50, prMerged=0)
  assert.equal(contributors[2].username, 'carol');
  assert.equal(contributors[3].username, 'dave');
});

test('compareContributorSummaries does not consider commits as a tiebreaker', () => {
  // commits are explicitly NOT in the tiebreaker chain per the implementation
  const manyCommits = makeContributor('alice', { score: 100, commits: 999 });
  const fewCommits = makeContributor('bob', { score: 100, commits: 1 });
  // only difference is commits - tiebreaker should be username ('alice' < 'bob')
  assert.equal(compareContributorSummaries(manyCommits, fewCommits) < 0, true);
});