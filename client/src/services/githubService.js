import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '/api' : 'http://localhost:3001/api');

const githubClient = axios.create({
  baseURL: `${API_URL}/github`,
  timeout: 10_000,
});

/**
 * Obtiene los repositorios públicos de GitHub.
 */
export async function fetchGithubRepos() {
  try {
    const response = await githubClient.get(
      '/repos'
    );

    if (!Array.isArray(response.data)) {
      throw new Error('La respuesta de GitHub no contiene una lista de repositorios.');
    }

    return response.data.map((repo) => ({
      id: repo.id,
      name: repo.name,
      description:
        repo.description ||
        `Repositorio público de ${
          repo.language || 'tecnología diversa'
        } con enfoque práctico.`,
      html_url: repo.html_url,
      language: repo.language,
      stargazers_count: repo.stargazers_count || 0,
      forks_count: repo.forks_count || 0,
      updated_at: repo.updated_at,
      topics: repo.topics || [],
      image_url: null,
      owner_avatar: repo.owner?.avatar_url || null,
      default_branch: repo.default_branch || 'main',
      homepage: repo.homepage || null,
    }));
  } catch (error) {
    console.error('Error obteniendo repositorios de GitHub:', error);

    if (error.response) {
      console.error(
        'GitHub respondió:',
        error.response.status,
        error.response.data
      );
    }

    return [];
  }
}

/**
 * Obtiene información pública del perfil de GitHub.
 */
export async function fetchGithubProfile() {
  try {
    const response = await githubClient.get(
      '/profile'
    );

    return {
      login: response.data.login,
      name: response.data.name,
      avatar_url: response.data.avatar_url,
      bio: response.data.bio,
      public_repos: response.data.public_repos,
      followers: response.data.followers,
      following: response.data.following,
      html_url: response.data.html_url,
    };
  } catch (error) {
    console.error('Error obteniendo perfil de GitHub:', error);
    return null;
  }
}
