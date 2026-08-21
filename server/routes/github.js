import express from 'express';

const router = express.Router();

// ======================================================
// CONFIGURACIÓN DE GITHUB
// ======================================================

const GITHUB_API = 'https://api.github.com';

const GITHUB_USERNAME =
  process.env.GITHUB_USERNAME || 'KamiloVelasquez';

const GITHUB_PER_PAGE = 100;

// Caché simple en memoria
let reposCache = null;
let cacheTimestamp = 0;

const CACHE_TTL = 5 * 60 * 1000; // 5 minutos


// ======================================================
// HEADERS PARA GITHUB
// ======================================================

function getGithubHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  return headers;
}


// ======================================================
// OBTENER TODOS LOS REPOSITORIOS
// ======================================================

async function fetchGithubReposFromApi() {
  const headers = getGithubHeaders();

  let allRepos = [];
  let page = 1;

  while (true) {
    const url =
      `${GITHUB_API}/users/${encodeURIComponent(GITHUB_USERNAME)}` +
      `/repos?sort=updated&per_page=${GITHUB_PER_PAGE}` +
      `&page=${page}&type=public`;

    const response = await fetch(url, {
      headers,
    });

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `GitHub API responded with ${response.status}: ${errorText}`
      );
    }

    const repos = await response.json();

    if (!Array.isArray(repos)) {
      throw new Error('GitHub response was not an array');
    }

    allRepos = allRepos.concat(repos);

    if (repos.length < GITHUB_PER_PAGE) {
      break;
    }

    page += 1;
  }

  return allRepos;
}


// ======================================================
// DESCRIPCIONES AUTOMÁTICAS
// ======================================================

function generateRepoDescription(name, language) {
  const normalized = name.toLowerCase();

  const fallbackMap = {
    'desarrollo-de-software-seguro':
      'Proyecto enfocado en seguridad de aplicaciones con buenas prácticas de desarrollo.',

    'node_js':
      'Backend en Node.js diseñado para servicios API y manejo de datos.',

    'backend':
      'API y lógica de servidor para aplicaciones web escalables.',

    'credismart_react':
      'Interfaz React para un producto financiero inteligente.',

    'frameworks_springboot_java_iudigital':
      'Aplicación Java con Spring Boot desarrollada como ejercicio académico.',

    'creditsmart':
      'Proyecto web para gestión de créditos y soluciones financieras.',

    'actividad_3':
      'Ejercicio de programación práctica con enfoque en lógica y estructura.',

    'actividad_2_poo':
      'Actividad de programación orientada a objetos en Java.',
  };

  if (fallbackMap[normalized]) {
    return fallbackMap[normalized];
  }

  if (language) {
    return `Repositorio público de ${language} con un enfoque práctico y demostrativo.`;
  }

  return 'Repositorio público con código de proyecto y ejemplos de desarrollo.';
}


// ======================================================
// CONSTRUIR URL DE IMAGEN DEL README
// ======================================================

function buildGithubImageUrl(repo, imageUrl) {
  if (!imageUrl) {
    return null;
  }

  let url = imageUrl.trim();

  // Eliminar comillas
  url = url.replace(/^["']|["']$/g, '');

  // Si ya es una URL absoluta
  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  const branch = repo.default_branch || 'main';

  // Eliminar ./ del comienzo
  url = url.replace(/^\.\/+/, '');

  // Eliminar / inicial
  url = url.replace(/^\/+/, '');

  // Convertir URL relativa a raw.githubusercontent.com
  return `https://raw.githubusercontent.com/${encodeURIComponent(
    GITHUB_USERNAME
  )}/${encodeURIComponent(repo.name)}/${encodeURIComponent(branch)}/${url}`;
}


// ======================================================
// EXTRAER IMAGEN DEL README
// ======================================================

async function extractImageForRepo(repo) {
  try {
    const headers = getGithubHeaders();

    const readmeUrl =
      `${GITHUB_API}/repos/` +
      `${encodeURIComponent(GITHUB_USERNAME)}/` +
      `${encodeURIComponent(repo.name)}/readme`;

    const readmeResponse = await fetch(readmeUrl, {
      headers,
    });

    if (!readmeResponse.ok) {
      return null;
    }

    const readmeJson = await readmeResponse.json();

    const encoded = readmeJson.content || '';

    if (!encoded) {
      return null;
    }

    const decoded = Buffer.from(
      encoded,
      readmeJson.encoding || 'base64'
    ).toString('utf8');


    // ==================================================
    // BUSCAR IMAGEN MARKDOWN
    // Ejemplo:
    // ![imagen](https://...)
    // ==================================================

    const markdownImageRegex =
      /!\[[^\]]*\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/i;

    const markdownMatch = decoded.match(markdownImageRegex);

    if (markdownMatch && markdownMatch[1]) {
      return buildGithubImageUrl(
        repo,
        markdownMatch[1]
      );
    }


    // ==================================================
    // BUSCAR IMAGEN HTML
    // Ejemplo:
    // <img src="imagen.png">
    // ==================================================

    const htmlImageRegex =
      /<img[^>]+src=["']([^"']+)["']/i;

    const htmlMatch = decoded.match(htmlImageRegex);

    if (htmlMatch && htmlMatch[1]) {
      return buildGithubImageUrl(
        repo,
        htmlMatch[1]
      );
    }

    return null;

  } catch (error) {
    console.debug(
      `No se pudo extraer README para ${repo.name}:`,
      error.message
    );

    return null;
  }
}


// ======================================================
// GET /api/github/repos
// ======================================================

router.get('/repos', async (req, res) => {
  try {
    const now = Date.now();

    // ==================================================
    // UTILIZAR CACHÉ
    // ==================================================

    if (
      reposCache &&
      now - cacheTimestamp < CACHE_TTL
    ) {
      return res.json(reposCache);
    }


    // ==================================================
    // OBTENER REPOSITORIOS
    // ==================================================

    const repos = await fetchGithubReposFromApi();


    // ==================================================
    // OBTENER IMÁGENES DE README
    // ==================================================

    const reposWithImages = await Promise.all(
      repos.map(async (repo) => {
        const image = await extractImageForRepo(repo);

        return {
          ...repo,

          image_url: image || null,

          owner_avatar:
            repo.owner?.avatar_url || null,
        };
      })
    );


    // ==================================================
    // PREPARAR RESPUESTA
    // ==================================================

    const filtered = reposWithImages.map((repo) => ({
      id: repo.id,

      name: repo.name,

      description:
        repo.description ||
        generateRepoDescription(
          repo.name,
          repo.language
        ),

      // ================================================
      // URL DEL REPOSITORIO
      // ================================================

      html_url: repo.html_url,

      // ================================================
      // URL DE LA PÁGINA / DEMO
      // ================================================

      homepage: repo.homepage || null,

      language: repo.language,

      stargazers_count:
        repo.stargazers_count,

      forks_count:
        repo.forks_count,

      updated_at:
        repo.updated_at,

      topics:
        repo.topics || [],

      image_url:
        repo.image_url,

      owner_avatar:
        repo.owner_avatar,

      default_branch:
        repo.default_branch || 'main',
    }));


    // ==================================================
    // GUARDAR EN CACHÉ
    // ==================================================

    reposCache = filtered;
    cacheTimestamp = now;


    // ==================================================
    // RESPONDER
    // ==================================================

    return res.json(filtered);

  } catch (error) {
    console.error(
      'Error fetching GitHub repos:',
      error.message
    );

    return res.status(500).json({
      error:
        'Error al obtener repositorios de GitHub',
    });
  }
});


// ======================================================
// GET /api/github/profile
// ======================================================

router.get('/profile', async (req, res) => {
  try {
    const headers = getGithubHeaders();

    const response = await fetch(
      `${GITHUB_API}/users/${encodeURIComponent(
        GITHUB_USERNAME
      )}`,
      {
        headers,
      }
    );

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `GitHub API responded with ${response.status}: ${errorText}`
      );
    }

    const profile = await response.json();


    return res.json({
      login: profile.login,

      name: profile.name,

      avatar_url:
        profile.avatar_url,

      bio:
        profile.bio,

      public_repos:
        profile.public_repos,

      followers:
        profile.followers,

      html_url:
        profile.html_url,
    });

  } catch (error) {
    console.error(
      'Error fetching GitHub profile:',
      error.message
    );

    return res.status(500).json({
      error:
        'Error al obtener perfil de GitHub',
    });
  }
});


// ======================================================
// GET /api/github/debug
// ======================================================

router.get('/debug', async (req, res) => {
  try {
    const now = Date.now();

    const usingCache = Boolean(
      reposCache &&
      now - cacheTimestamp < CACHE_TTL
    );

    let repoCount = 0;
    let sample = [];


    // ==================================================
    // USAR CACHÉ
    // ==================================================

    if (
      usingCache &&
      Array.isArray(reposCache)
    ) {
      repoCount = reposCache.length;

      sample = reposCache
        .slice(0, 5)
        .map((repo) => repo.name);

    } else {

      // ================================================
      // CONSULTAR GITHUB
      // ================================================

      try {
        const apiRepos =
          await fetchGithubReposFromApi();

        repoCount =
          Array.isArray(apiRepos)
            ? apiRepos.length
            : 0;

        sample =
          Array.isArray(apiRepos)
            ? apiRepos
                .slice(0, 5)
                .map((repo) => repo.name)
            : [];

      } catch (err) {
        console.error(
          'Debug fetch error:',
          err.message
        );

        return res.status(500).json({
          error:
            'Error al obtener repos para debug',
        });
      }
    }


    return res.json({
      username:
        GITHUB_USERNAME,

      repoCount,

      cached:
        usingCache,

      sample,
    });

  } catch (error) {
    console.error(
      'Debug route error:',
      error.message
    );

    return res.status(500).json({
      error:
        'Error en ruta de depuración',
    });
  }
});


// ======================================================
// EXPORTAR ROUTER
// ======================================================

export default router;