import { useState, useEffect } from 'react';
import { fetchGithubRepos } from '../services/githubService';

const DATA_LANGUAGES = [
  'python',
  'r',
  'jupyter notebook',
];

const DATA_TOPICS = [
  'data',
  'analytics',
  'power-bi',
  'dashboard',
  'machine-learning',
  'ml',
  'data-science',
];

function isDataRepository(repo) {
  const language = (repo.language || '').toLowerCase();

  const topics = (repo.topics || []).map((topic) =>
    topic.toLowerCase()
  );

  return (
    DATA_LANGUAGES.includes(language) ||
    topics.some((topic) => DATA_TOPICS.includes(topic))
  );
}

export function useGithubRepos() {
  const [repos, setRepos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    async function loadRepos() {
      try {
        setLoading(true);
        setError(null);

        const data = await fetchGithubRepos();

        if (cancelled) {
          return;
        }

        setRepos(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error(
          'Error cargando repositorios:',
          err
        );

        if (!cancelled) {
          setRepos([]);

          setError(
            err?.response?.data?.error ||
              err?.message ||
              'No fue posible cargar los repositorios de GitHub.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadRepos();

    return () => {
      cancelled = true;
    };
  }, []);

  const devRepos = repos.filter(
    (repo) => !isDataRepository(repo)
  );

  const dataRepos = repos.filter(
    (repo) => isDataRepository(repo)
  );

  return {
    repos,
    devRepos,
    dataRepos,
    loading,
    error,
  };
}