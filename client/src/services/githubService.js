import axios from 'axios';

const API_URL =
  import.meta.env.VITE_API_URL ||
  (
    import.meta.env.PROD
      ? '/api'
      : 'http://localhost:3001/api'
  );

const githubClient = axios.create({
  baseURL: `${API_URL}/github`,
  timeout: 10_000,
});


/**
 * Obtiene repositorios de GitHub y detecta si se incluyeron los privados.
 */
export async function fetchGithubRepos() {
  try {

    const response = await githubClient.get('/repos');

    if (!Array.isArray(response.data)) {
      throw new Error(
        'La respuesta de GitHub no contiene una lista de repositorios.'
      );
    }


    return {
      includesPrivate:
        response.headers['x-repository-scope'] === 'all',

      repos: response.data.map((repo) => ({

      // ==========================================
      // IDENTIFICACIÓN
      // ==========================================

      id: repo.id,

      name: repo.name,


      // ==========================================
      // DESCRIPCIÓN
      // ==========================================

      description:
        repo.description ||
        `Repositorio público de ${
          repo.language || 'tecnología diversa'
        } con enfoque práctico.`,


      // ==========================================
      // URL DEL REPOSITORIO
      // ==========================================

      html_url:
        repo.html_url || null,


      // ==========================================
      // URL DEL PROYECTO / DEMO
      // ==========================================

      homepage:
        repo.homepage || null,


      // ==========================================
      // INFORMACIÓN
      // ==========================================

      language:
        repo.language || null,

      stargazers_count:
        repo.stargazers_count || 0,

      forks_count:
        repo.forks_count || 0,

      updated_at:
        repo.updated_at || null,

      archived:
        repo.archived || false,

      fork:
        repo.fork || false,

      private:
        repo.private || false,


      // ==========================================
      // TOPICS
      // ==========================================

      topics:
        Array.isArray(repo.topics)
          ? repo.topics
          : [],


      // ==========================================
      // IMAGEN
      // ==========================================

      image_url:
        repo.image_url || null,


      // ==========================================
      // AVATAR
      // ==========================================

      owner_avatar:
        repo.owner_avatar ||
        repo.owner?.avatar_url ||
        null,


      // ==========================================
      // BRANCH
      // ==========================================

      default_branch:
        repo.default_branch || 'main',

      })),
    };

  } catch (error) {

    console.error(
      'Error obteniendo repositorios de GitHub:',
      error
    );


    if (error.response) {

      console.error(
        'GitHub respondió:',
        error.response.status,
        error.response.data
      );

    }


    throw error;
  }
}


/**
 * Obtiene información pública del perfil de GitHub.
 */
export async function fetchGithubProfile() {

  try {

    const response =
      await githubClient.get('/profile');


    return {

      login:
        response.data.login,

      name:
        response.data.name,

      avatar_url:
        response.data.avatar_url,

      bio:
        response.data.bio,

      public_repos:
        response.data.public_repos,

      followers:
        response.data.followers,

      following:
        response.data.following,

      html_url:
        response.data.html_url,

    };

  } catch (error) {

    console.error(
      'Error obteniendo perfil de GitHub:',
      error
    );

    return null;
  }
}