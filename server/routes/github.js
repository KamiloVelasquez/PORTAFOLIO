import express from 'express';

const router = express.Router();

// ======================================================
// CONFIGURACIÓN
// ======================================================

const GITHUB_API = 'https://api.github.com';

const GITHUB_USERNAME =
  process.env.GITHUB_USERNAME || 'KamiloVelasquez';

const GITHUB_PER_PAGE = 100;

// Caché de 5 minutos
let reposCache = null;
let cacheTimestamp = 0;
let reposCacheIncludesPrivate = false;

const CACHE_TTL = 5 * 60 * 1000;


// ======================================================
// HEADERS DE GITHUB
// ======================================================

function getGithubHeaders() {
  const headers = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  const token = process.env.GITHUB_TOKEN?.trim();

  if (token) {
    headers.Authorization =
      `Bearer ${token}`;
  }

  return headers;
}


// ======================================================
// OBTENER REPOSITORIOS DE GITHUB
// ======================================================

async function validateGithubToken(headers) {
  const accountResponse = await fetch(`${GITHUB_API}/user`, { headers });

  if (!accountResponse.ok) {
    throw new Error(
      `No se pudo validar el token de GitHub (HTTP ${accountResponse.status}).`
    );
  }

  const account = await accountResponse.json();

  if (
    account.login?.toLowerCase() !==
    GITHUB_USERNAME.toLowerCase()
  ) {
    const error = new Error(
      `GITHUB_TOKEN debe pertenecer a la cuenta ${GITHUB_USERNAME}.`
    );
    error.statusCode = 403;
    throw error;
  }
}

async function fetchGithubReposFromApi(headers, includesPrivate) {

  let allRepos = [];
  let page = 1;

  while (true) {
    const url = includesPrivate
      ? `${GITHUB_API}/user/repos?visibility=all` +
        `&affiliation=owner&sort=updated` +
        `&per_page=${GITHUB_PER_PAGE}&page=${page}`
      : `${GITHUB_API}/users/${encodeURIComponent(GITHUB_USERNAME)}` +
        `/repos?sort=updated&per_page=${GITHUB_PER_PAGE}` +
        `&page=${page}&type=public`;

    const response = await fetch(url, {
      headers,
    });

    if (!response.ok) {
      const errorText = await response.text();

      throw new Error(
        `GitHub API respondió ${response.status}: ${errorText}`
      );
    }

    const repos = await response.json();

    if (!Array.isArray(repos)) {
      throw new Error(
        'La respuesta de GitHub no es un array'
      );
    }

    allRepos = allRepos.concat(repos);

    if (repos.length < GITHUB_PER_PAGE) {
      break;
    }

    page += 1;
  }

  return { repos: allRepos, includesPrivate };
}


// ======================================================
// DESCRIPCIONES PERSONALIZADAS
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

  // Quitar comillas
  url = url.replace(/^["']|["']$/g, '');

  // Si ya es una URL completa
  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  // Rama principal
  const branch =
    repo.default_branch || 'main';

  // Limpiar rutas relativas
  url = url.replace(/^\.\/+/, '');
  url = url.replace(/^\/+/, '');

  return (
    `https://raw.githubusercontent.com/` +
    `${encodeURIComponent(GITHUB_USERNAME)}/` +
    `${encodeURIComponent(repo.name)}/` +
    `${encodeURIComponent(branch)}/` +
    url
  );
}


// ======================================================
// EXTRAER IMAGEN DEL README
// ======================================================

async function extractImageForRepo(repo) {
  if (repo.private) {
    return null;
  }

  try {
    const headers = getGithubHeaders();

    const readmeUrl =
      `${GITHUB_API}/repos/` +
      `${encodeURIComponent(GITHUB_USERNAME)}/` +
      `${encodeURIComponent(repo.name)}/readme`;

    const readmeResponse =
      await fetch(readmeUrl, {
        headers,
      });

    if (!readmeResponse.ok) {
      return null;
    }

    const readmeJson =
      await readmeResponse.json();

    const encoded =
      readmeJson.content || '';

    if (!encoded) {
      return null;
    }

    const decoded =
      Buffer.from(
        encoded,
        readmeJson.encoding || 'base64'
      ).toString('utf8');


    // ==================================================
    // IMAGEN MARKDOWN
    // ![imagen](imagen.png)
    // ==================================================

    const markdownImageRegex =
      /!\[[^\]]*\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/i;

    const markdownMatch =
      decoded.match(markdownImageRegex);

    if (
      markdownMatch &&
      markdownMatch[1]
    ) {
      return buildGithubImageUrl(
        repo,
        markdownMatch[1]
      );
    }


    // ==================================================
    // IMAGEN HTML
    // <img src="imagen.png">
    // ==================================================

    const htmlImageRegex =
      /<img[^>]+src=["']([^"']+)["']/i;

    const htmlMatch =
      decoded.match(htmlImageRegex);

    if (
      htmlMatch &&
      htmlMatch[1]
    ) {
      return buildGithubImageUrl(
        repo,
        htmlMatch[1]
      );
    }

    return null;

  } catch (error) {
    console.debug(
      `No se pudo extraer README de ${repo.name}:`,
      error.message
    );

    return null;
  }
}


// ======================================================
// GET /api/github/repos
// ======================================================

function sendRepositories(res, repositories, includesPrivate) {
  res.set(
    'X-Repository-Scope',
    includesPrivate ? 'all' : 'public'
  );
  return res.json(repositories);
}

router.get('/repos', async (req, res) => {
  try {
    const includesPrivate = Boolean(
      process.env.GITHUB_TOKEN?.trim()
    );
    const headers = getGithubHeaders();

    if (includesPrivate) {
      await validateGithubToken(headers);
    }

    const now = Date.now();
    const cacheIsFresh =
      reposCache && now - cacheTimestamp < CACHE_TTL;

    // --------------------------------------------------
    // USAR CACHÉ
    // --------------------------------------------------

    if (cacheIsFresh) {
      if (includesPrivate && reposCacheIncludesPrivate) {
        return sendRepositories(res, reposCache, true);
      }

      if (!includesPrivate && !reposCacheIncludesPrivate) {
        return sendRepositories(res, reposCache, false);
      }

      if (!includesPrivate && reposCacheIncludesPrivate) {
        return sendRepositories(
          res,
          reposCache.filter((repo) => !repo.private),
          false
        );
      }
    }


    // --------------------------------------------------
    // OBTENER REPOSITORIOS
    // --------------------------------------------------

    const { repos } =
      await fetchGithubReposFromApi(headers, includesPrivate);


    // --------------------------------------------------
    // OBTENER IMÁGENES
    // --------------------------------------------------

    const reposWithImages =
      await Promise.all(
        repos.map(async (repo) => {

          const image =
            await extractImageForRepo(repo);

          return {
            ...repo,

            image_url:
              image || null,

            owner_avatar:
              repo.owner?.avatar_url || null,
          };
        })
      );


    // --------------------------------------------------
    // PREPARAR DATOS PARA EL FRONTEND
    // --------------------------------------------------

    const allRepositories =
      reposWithImages.map((repo) => {

        return {

          id: repo.id,

          name: repo.name,

          description:
            repo.description ||
            generateRepoDescription(
              repo.name,
              repo.language
            ),


          // ==========================================
          // URL DEL REPOSITORIO
          // ==========================================

          html_url:
            repo.html_url,


          // ==========================================
          // URL DE LA DEMO / PÁGINA
          // ==========================================

          homepage:
            repo.homepage || null,


          // ==========================================
          // INFORMACIÓN
          // ==========================================

          language:
            repo.language,

          stargazers_count:
            repo.stargazers_count,

          forks_count:
            repo.forks_count,

          archived:
            repo.archived || false,

          fork:
            repo.fork || false,

          private:
            repo.private || false,

          updated_at:
            repo.updated_at,

          topics:
            repo.topics || [],


          // ==========================================
          // IMÁGENES
          // ==========================================

          image_url:
            repo.image_url,

          owner_avatar:
            repo.owner_avatar,


          // ==========================================
          // RAMA
          // ==========================================

          default_branch:
            repo.default_branch || 'main',
        };
      });


    // --------------------------------------------------
    // GUARDAR CACHÉ
    // --------------------------------------------------

    reposCache = allRepositories;
    cacheTimestamp = now;
    reposCacheIncludesPrivate = includesPrivate;


    // --------------------------------------------------
    // RESPONDER
    // --------------------------------------------------

    return sendRepositories(
      res,
      allRepositories,
      includesPrivate
    );

  } catch (error) {

    console.error(
      'Error fetching GitHub repos:',
      error.message
    );

    return res.status(error.statusCode || 502).json({
      error:
        error.statusCode
          ? error.message
          : 'GitHub no pudo entregar el inventario completo de repositorios. Verifica los permisos del token.',
    });
  }
});


// ======================================================
// GET /api/github/profile
// ======================================================

router.get('/profile', async (req, res) => {

  try {

    const headers =
      getGithubHeaders();

    const response =
      await fetch(
        `${GITHUB_API}/users/` +
        `${encodeURIComponent(GITHUB_USERNAME)}`,
        {
          headers,
        }
      );

    if (!response.ok) {

      const errorText =
        await response.text();

      throw new Error(
        `GitHub API respondió ${response.status}: ${errorText}`
      );
    }

    const profile =
      await response.json();


    return res.json({

      login:
        profile.login,

      name:
        profile.name,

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

    const now =
      Date.now();

    const usingCache =
      Boolean(
        reposCache &&
        now - cacheTimestamp < CACHE_TTL
      );

    let repoCount = 0;
    let sample = [];


    if (
      usingCache &&
      Array.isArray(reposCache)
    ) {

      repoCount =
        reposCache.length;

      sample =
        reposCache
          .slice(0, 5)
          .map((repo) => repo.name);

    } else {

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

      } catch (error) {

        console.error(
          'Debug fetch error:',
          error.message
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


export default router;