import express from 'express';

const router = express.Router();
const GITHUB_API = 'https://api.github.com';
const GITHUB_USERNAME = process.env.GITHUB_USERNAME || 'KamiloVelasquez';
const GITHUB_PER_PAGE = 100;

// Cache simple en memoria
let reposCache = null;
let cacheTimestamp = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutos

async function fetchGithubReposFromApi() {
  const headers = { 'Accept': 'application/vnd.github.v3+json' };
  if (process.env.GITHUB_TOKEN) {
    headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
  }

  let allRepos = [];
  let page = 1;

  while (true) {
    const response = await fetch(
      `${GITHUB_API}/users/${GITHUB_USERNAME}/repos?sort=updated&per_page=${GITHUB_PER_PAGE}&page=${page}&type=public`,
      { headers }
    );

    if (!response.ok) {
      throw new Error(`GitHub API responded with ${response.status}`);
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

function generateRepoDescription(name, language) {
  const normalized = name.toLowerCase();
  const fallbackMap = {
    'desarrollo-de-software-seguro': 'Proyecto enfocado en seguridad de aplicaciones con buenas prácticas de desarrollo.',
    'node_js': 'Backend en Node.js diseñado para servicios API y manejo de datos.',
    'backend': 'API y lógica de servidor para aplicaciones web escalables.',
    'credismart_react': 'Interfaz React para un producto financiero inteligente.',
    'frameworks_springboot_java_iudigital': 'Aplicación Java con Spring Boot desarrollada como ejercicio académico.',
    'creditsmart': 'Proyecto web para gestión de créditos y soluciones financieras.',
    'actividad_3': 'Ejercicio de programación práctica con enfoque en lógica y estructura.',
    'actividad_2_poo': 'Actividad de programación orientada a objetos en Java.',
  };

  if (fallbackMap[normalized]) {
    return fallbackMap[normalized];
  }

  if (language) {
    return `Repositorio público de ${language} con un enfoque práctico y demostrativo.`;
  }

  return 'Repositorio público con código de proyecto y ejemplos de desarrollo.';
}

// GET /api/github/repos — obtener repos del usuario
router.get('/repos', async (req, res) => {
  try {
    const now = Date.now();

    if (reposCache && (now - cacheTimestamp) < CACHE_TTL) {
      return res.json(reposCache);
    }

    const headers = { 'Accept': 'application/vnd.github.v3+json' };
    if (process.env.GITHUB_TOKEN) {
      headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
    }

    const repos = await fetchGithubReposFromApi();

    // Intentar extraer la primera imagen del README de cada repo
    async function extractImageForRepo(repo) {
      try {
        const readmeRes = await fetch(`${GITHUB_API}/repos/${GITHUB_USERNAME}/${repo.name}/readme`, { headers });
        if (!readmeRes.ok) return null;

        const readmeJson = await readmeRes.json();
        const encoded = readmeJson.content || '';
        const decoded = Buffer.from(encoded, readmeJson.encoding || 'base64').toString('utf8');

        // Buscar imágenes en formato Markdown: ![alt](url)
        const mdImageMatch = decoded.match(/!\[[^\]]*\]\(([^)]+)\)/i);
        if (mdImageMatch && mdImageMatch[1]) {
          let url = mdImageMatch[1].trim();
          // Eliminar posibles comillas
          url = url.replace(/^"|"$/g, '').replace(/^'|'$/g, '');

          // Si es ruta relativa, construir URL raw
          if (!/^https?:\/\//i.test(url)) {
            const branch = repo.default_branch || 'main';
            url = `https://raw.githubusercontent.com/${GITHUB_USERNAME}/${repo.name}/${branch}/${url.replace(/^\.\//, '')}`;
          }

          return url;
        }

        // También buscar imágenes en HTML <img src="...">
        const htmlImageMatch = decoded.match(/<img[^>]+src=["']?([^"'>\s]+)["']?[^>]*>/i);
        if (htmlImageMatch && htmlImageMatch[1]) {
          let url = htmlImageMatch[1].trim();
          if (!/^https?:\/\//i.test(url)) {
            const branch = repo.default_branch || 'main';
            url = `https://raw.githubusercontent.com/${GITHUB_USERNAME}/${repo.name}/${branch}/${url.replace(/^\.\//, '')}`;
          }
          return url;
        }

        return null;
      } catch (err) {
        console.debug(`No se pudo extraer README para ${repo.name}:`, err.message);
        return null;
      }
    }

    const reposWithImages = await Promise.all(repos.map(async (r) => {
      const image = await extractImageForRepo(r);
      return { ...r, image_url: image || null, owner_avatar: r.owner?.avatar_url || null };
    }));

    const filtered = reposWithImages.map(repo => ({
      id: repo.id,
      name: repo.name,
      description: repo.description || generateRepoDescription(repo.name, repo.language),
      html_url: repo.html_url,
      language: repo.language,
      stargazers_count: repo.stargazers_count,
      forks_count: repo.forks_count,
      updated_at: repo.updated_at,
      topics: repo.topics || [],
      image_url: repo.image_url,
      owner_avatar: repo.owner_avatar,
    }));

    reposCache = filtered;
    cacheTimestamp = now;

    res.json(filtered);
  } catch (error) {
    console.error('Error fetching GitHub repos:', error.message);
    res.status(500).json({ error: 'Error al obtener repositorios de GitHub' });
  }
});

// GET /api/github/profile — obtener perfil del usuario
router.get('/profile', async (req, res) => {
  try {
    const headers = { 'Accept': 'application/vnd.github.v3+json' };
    if (process.env.GITHUB_TOKEN) {
      headers['Authorization'] = `token ${process.env.GITHUB_TOKEN}`;
    }

    const response = await fetch(`${GITHUB_API}/users/${GITHUB_USERNAME}`, { headers });

    if (!response.ok) {
      throw new Error(`GitHub API responded with ${response.status}`);
    }

    const profile = await response.json();

    res.json({
      login: profile.login,
      name: profile.name,
      avatar_url: profile.avatar_url,
      bio: profile.bio,
      public_repos: profile.public_repos,
      followers: profile.followers,
      html_url: profile.html_url,
    });
  } catch (error) {
    console.error('Error fetching GitHub profile:', error.message);
    res.status(500).json({ error: 'Error al obtener perfil de GitHub' });
  }
});

// GET /api/github/debug — información de depuración rápida
router.get('/debug', async (req, res) => {
  try {
    const now = Date.now();
    const usingCache = Boolean(reposCache && (now - cacheTimestamp) < CACHE_TTL);

    let repoCount = 0;
    let sample = [];

    if (usingCache && Array.isArray(reposCache)) {
      repoCount = reposCache.length;
      sample = reposCache.slice(0, 5).map(r => r.name);
    } else {
      try {
        const apiRepos = await fetchGithubReposFromApi();
        repoCount = Array.isArray(apiRepos) ? apiRepos.length : 0;
        sample = (Array.isArray(apiRepos) ? apiRepos.slice(0, 5).map(r => r.name) : []);
      } catch (err) {
        console.error('Debug fetch error:', err.message);
        return res.status(500).json({ error: 'Error al obtener repos para debug' });
      }
    }

    res.json({
      username: GITHUB_USERNAME,
      repoCount,
      cached: usingCache,
      sample,
    });
  } catch (error) {
    console.error('Debug route error:', error.message);
    res.status(500).json({ error: 'Error en ruta de depuración' });
  }
});

export default router;
