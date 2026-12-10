import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import githubRoutes from './github.js';

const nativeFetch = globalThis.fetch;

async function requestReposWithMock(apiFetch) {
  const app = express();
  app.use('/api/github', githubRoutes);

  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  globalThis.fetch = apiFetch;

  try {
    const { port } = server.address();
    return await nativeFetch(`http://127.0.0.1:${port}/api/github/repos`);
  } finally {
    globalThis.fetch = nativeFetch;
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeRepository(index, isPrivate = true) {
  return {
    id: index,
    name: `private-project-${index}`,
    description: `Project ${index}`,
    html_url: `https://github.com/KamiloVelasquez/private-project-${index}`,
    homepage: null,
    language: 'JavaScript',
    stargazers_count: 0,
    forks_count: 0,
    archived: false,
    fork: false,
    private: isPrivate,
    updated_at: '2026-12-01T00:00:00Z',
    topics: [],
    owner: { avatar_url: null },
    default_branch: 'main',
  };
}

test('loads all public repositories without a token and reports public-only scope', async () => {
  const originalToken = process.env.GITHUB_TOKEN;
  delete process.env.GITHUB_TOKEN;

  try {
    const response = await requestReposWithMock(async (input, options) => {
      const url = new URL(input);
      assert.equal(options.headers.Authorization, undefined);

      if (url.pathname.includes('/readme')) {
        return jsonResponse({}, 404);
      }

      assert.equal(
        url.pathname,
        '/users/KamiloVelasquez/repos'
      );
      assert.equal(url.searchParams.get('type'), 'public');
      return jsonResponse([
        makeRepository(1, false),
        makeRepository(2, false),
      ]);
    });

    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-repository-scope'), 'public');
    const repositories = await response.json();
    assert.equal(repositories.length, 2);
    assert.equal(repositories[0].private, false);
  } finally {
    if (originalToken === undefined) {
      delete process.env.GITHUB_TOKEN;
    } else {
      process.env.GITHUB_TOKEN = originalToken;
    }
  }
});

test('does not enumerate repositories when the token belongs to another account', async () => {
  const originalToken = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = 'test-token';
  let repositoryListRequested = false;

  try {
    const response = await requestReposWithMock(async (input) => {
      const url = new URL(input);

      if (url.pathname === '/user') {
        return jsonResponse({ login: 'another-account' });
      }

      repositoryListRequested = true;
      return jsonResponse([]);
    });

    assert.equal(response.status, 403);
    assert.equal(repositoryListRequested, false);
  } finally {
    if (originalToken === undefined) {
      delete process.env.GITHUB_TOKEN;
    } else {
      process.env.GITHUB_TOKEN = originalToken;
    }
  }
});

test('returns all owned private repositories across GitHub API pages', async () => {
  const originalToken = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = 'test-token';
  const requestedPages = [];

  try {
    const response = await requestReposWithMock(async (input, options) => {
      const url = new URL(input);
      assert.equal(options.headers.Authorization, 'Bearer test-token');

      if (url.pathname === '/user') {
        return jsonResponse({ login: 'KamiloVelasquez' });
      }

      assert.equal(url.pathname, '/user/repos');
      assert.equal(url.searchParams.get('visibility'), 'all');
      assert.equal(url.searchParams.get('affiliation'), 'owner');

      const page = Number(url.searchParams.get('page'));
      requestedPages.push(page);

      if (page === 1) {
        return jsonResponse(
          Array.from({ length: 100 }, (_, index) =>
            makeRepository(index + 1)
          )
        );
      }

      return jsonResponse([makeRepository(101)]);
    });

    assert.equal(response.status, 200);
    const repositories = await response.json();
    assert.deepEqual(requestedPages, [1, 2]);
    assert.equal(repositories.length, 101);
    assert.equal(repositories[100].private, true);
  } finally {
    if (originalToken === undefined) {
      delete process.env.GITHUB_TOKEN;
    } else {
      process.env.GITHUB_TOKEN = originalToken;
    }
  }
});
