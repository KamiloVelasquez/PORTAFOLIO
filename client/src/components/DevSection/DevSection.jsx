import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';

import {
  FaStar,
  FaCodeBranch,
  FaExternalLinkAlt,
} from 'react-icons/fa';

import GithubIconButton from '../Buttons/GithubIconButton';

import '../../styles/dev-theme.css';


// ======================================================
// COLORES POR LENGUAJE
// ======================================================

const languageColors = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Java: '#b07219',
  'C#': '#178600',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Go: '#00ADD8',
  Rust: '#dea584',
  Ruby: '#701516',
  PHP: '#4F5D95',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Dart: '#00B4AB',
  R: '#198CE7',
};


// ======================================================
// URLS DE LOS PROYECTOS
// ======================================================
//
// El nombre debe coincidir con el nombre del repositorio
// de GitHub.
// ======================================================

const projectUrls = {

  PORTAFOLIO:
    'https://portafoliocamilovelasquez.vercel.app',

  'aerolinea-app':
    'https://aerolinea-app.vercel.app',

  Aerolinea_MongoDB_V3:
    'https://aerolinea-api.vercel.app',

  CrediSmart_React:
    'https://credi-smart-react.vercel.app',

  NODE_JS:
    'https://node-js-eight-omega.vercel.app/login',

};

const featuredRepositories = [
  'aerolinea-app',
  'Aerolinea_MongoDB_V3',
  'CrediSmart_React',
  'PORTAFOLIO',
  'API_RESTfull',
  'NODE_JS',
  'DESARROLLO-DE-SOFTWARE-SEGURO',
];

function sortRepositories(repos) {
  const featuredOrder = new Map(
    featuredRepositories.map((name, index) => [
      name.toLowerCase(),
      index,
    ])
  );

  return [...repos].sort((a, b) => {
    const aName = (a.name || '').toLowerCase();
    const bName = (b.name || '').toLowerCase();
    const aFeatured = featuredOrder.has(aName);
    const bFeatured = featuredOrder.has(bName);

    if (aFeatured !== bFeatured) {
      return aFeatured ? -1 : 1;
    }

    if (aFeatured && bFeatured) {
      return featuredOrder.get(aName) - featuredOrder.get(bName);
    }

    const starsDifference =
      (b.stargazers_count || 0) - (a.stargazers_count || 0);

    if (starsDifference !== 0) {
      return starsDifference;
    }

    return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
  });
}


// ======================================================
// OBTENER URL DEL PROYECTO
// ======================================================

function getProjectUrl(repo) {

  // ----------------------------------------------------
  // 1. Primero intentar utilizar homepage de GitHub
  // ----------------------------------------------------

  if (
    repo.homepage &&
    typeof repo.homepage === 'string' &&
    repo.homepage.trim() !== ''
  ) {

    return repo.homepage.trim();

  }


  // ----------------------------------------------------
  // 2. Buscar URL manual
  // ----------------------------------------------------

  const repoName =
    (repo.name || '')
      .trim()
      .toLowerCase();


  const projectKey =
    Object.keys(projectUrls).find(
      (key) =>
        key.toLowerCase() === repoName
    );


  // ----------------------------------------------------
  // 3. Si encontró el proyecto
  // ----------------------------------------------------

  if (projectKey) {

    return projectUrls[projectKey];

  }


  // ----------------------------------------------------
  // 4. Si no existe URL
  // ----------------------------------------------------

  return null;

}


// ======================================================
// COMPONENTE DEV SECTION
// ======================================================

function DevSection({
  repos = [],
  loading = false,
  error = null,
  includesPrivate = false,
}) {

  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('all');
  const [showAll, setShowAll] = useState(false);
  const sortedRepositories = useMemo(
    () => sortRepositories(repos),
    [repos]
  );
  const languages = useMemo(
    () =>
      [...new Set(sortedRepositories.map((repo) => repo.language).filter(Boolean))]
        .sort(),
    [sortedRepositories]
  );
  const filteredRepositories = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return sortedRepositories.filter((repo) => {
      const matchesLanguage =
        language === 'all' || repo.language === language;
      const matchesQuery =
        !normalizedQuery ||
        repo.name?.toLowerCase().includes(normalizedQuery) ||
        repo.description?.toLowerCase().includes(normalizedQuery);
      return matchesLanguage && matchesQuery;
    });
  }, [sortedRepositories, query, language]);
  const visibleRepositories = showAll
    ? filteredRepositories
    : filteredRepositories.slice(0, 6);


  // ====================================================
  // ANIMACIONES DEL CONTENEDOR
  // ====================================================

  const containerVariants = {

    hidden: {
      opacity: 0,
    },

    visible: {

      opacity: 1,

      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },

    },

  };


  // ====================================================
  // ANIMACIONES DE TARJETAS
  // ====================================================

  const cardVariants = {

    hidden: {
      opacity: 0,
      y: 40,
    },

    visible: {

      opacity: 1,
      y: 0,

      transition: {
        duration: 0.5,
        ease: 'easeOut',
      },

    },

  };


  // ====================================================
  // RENDER
  // ====================================================

  return (

    <section
      className="dev-environment section-padding"
      id="dev-section"
    >

      <Container>


        {/* =================================================
            TÍTULO
        ================================================== */}

        <motion.div

          className="text-center mb-5"

          initial={{
            opacity: 0,
            y: 30,
          }}

          whileInView={{
            opacity: 1,
            y: 0,
          }}

          viewport={{
            once: true,
          }}

          transition={{
            duration: 0.6,
          }}

        >

          <h2
            className="
              section-title
              display-5
              fw-bold
              mb-3
            "
          >

            {t('dev_section.title')}

          </h2>


          <p className="text-secondary fs-5">

            {t('dev_section.subtitle')}

          </p>

          {!loading && !error && !includesPrivate && (
            <p className="small text-secondary mb-0">
              {t('dev_section.public_only_notice')}
            </p>
          )}

        </motion.div>


        {/* =================================================
            CARGANDO
        ================================================== */}

        {loading && (

          <div className="text-center py-5">

            <div
              className="spinner-border text-info"
              role="status"
              aria-label="Cargando repositorios"
            >

              <span className="visually-hidden">

                Cargando repositorios...

              </span>

            </div>


            <p className="mt-3 text-secondary">

              Cargando repositorios de GitHub...

            </p>

          </div>

        )}


        {/* =================================================
            ERROR
        ================================================== */}

        {!loading && error && (

          <motion.div

            className="text-center py-5"

            initial={{
              opacity: 0,
              y: 20,
            }}

            animate={{
              opacity: 1,
              y: 0,
            }}

          >

            <div className="dev-card p-4 mx-auto">

              <h5 className="text-white mb-3">

                No se pudieron cargar los repositorios

              </h5>


              <p className="text-secondary mb-4">

                {error}

              </p>


              <a
                href="https://github.com/KamiloVelasquez"

                target="_blank"

                rel="noopener noreferrer"

                className="
                  btn
                  btn-outline-info
                "
              >

                Ver perfil de GitHub

              </a>

            </div>

          </motion.div>

        )}


        {/* =================================================
            SIN REPOSITORIOS
        ================================================== */}

        {!loading &&
          !error &&
          sortedRepositories.length === 0 && (

            <motion.div

              className="text-center py-5"

              initial={{
                opacity: 0,
                y: 20,
              }}

              animate={{
                opacity: 1,
                y: 0,
              }}

            >

              <div className="dev-card p-4 mx-auto">

                <h5 className="text-white mb-3">

                  No hay repositorios disponibles

                </h5>


                <p className="text-secondary mb-4">

                  No se encontraron repositorios públicos
                  disponibles en GitHub.

                </p>


                <a

                  href="https://github.com/KamiloVelasquez"

                  target="_blank"

                  rel="noopener noreferrer"

                  className="
                    btn
                    btn-outline-info
                  "
                >

                  Ver GitHub

                </a>

              </div>

            </motion.div>

          )}


        {/* =================================================
            REPOSITORIOS
        ================================================== */}

        {!loading &&
          !error &&
          sortedRepositories.length > 0 && (

            <motion.div

              variants={containerVariants}

              initial="hidden"

              whileInView="visible"

              viewport={{
                once: true,
                amount: 0.1,
              }}

            >
              <div className="dev-controls mb-4">
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t('dev_section.search')}
                  aria-label={t('dev_section.search')}
                />
                <select
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                  aria-label={t('dev_section.filter_language')}
                >
                  <option value="all">{t('dev_section.all_languages')}</option>
                  {languages.map((item) => (
                    <option key={item} value={item}>{item}</option>
                  ))}
                </select>
              </div>

              <Row className="g-4">

                {visibleRepositories.map((repo) => {


                  // ========================================
                  // COLOR DEL LENGUAJE
                  // ========================================

                  const languageColor =
                    languageColors[repo.language] ||
                    '#06d6a0';


                  // ========================================
                  // ESTADÍSTICAS
                  // ========================================

                  const stars =
                    repo.stargazers_count ?? 0;


                  const forks =
                    repo.forks_count ?? 0;


                  // ========================================
                  // TOPICS
                  // ========================================

                  const topics =
                    Array.isArray(repo.topics)
                      ? repo.topics
                      : [];


                  // ========================================
                  // URL DE GITHUB
                  // ========================================

                  const githubUrl =
                    repo.html_url || null;


                  // ========================================
                  // URL DEL PROYECTO
                  // ========================================

                  const projectUrl =
                    getProjectUrl(repo);


                  // ========================================
                  // TARJETA
                  // ========================================

                  return (

                    <Col

                      key={
                        repo.id ||
                        repo.name
                      }

                      md={6}

                      lg={4}

                    >

                      <motion.div

                        variants={cardVariants}

                        className="
                          dev-card
                          p-4
                          h-100
                          d-flex
                          flex-column
                        "

                      >


                        {/* ==================================
                            HEADER
                        =================================== */}

                        <div

                          className="
                            d-flex
                            justify-content-between
                            align-items-start
                            mb-3
                          "

                        >

                          <h5

                            className="
                              fw-bold
                              mb-0
                              text-white
                              font-mono
                            "

                            style={{
                              fontSize: '0.95rem',
                              wordBreak: 'break-word',
                            }}

                          >

                            {repo.name}

                          </h5>


                          {repo.language && (

                            <span

                              className="
                                language-badge
                                d-flex
                                align-items-center
                                gap-1
                                ms-2
                              "

                            >

                              <span

                                className="
                                  d-inline-block
                                  rounded-circle
                                "

                                style={{
                                  width: 8,
                                  height: 8,
                                  backgroundColor:
                                    languageColor,
                                  flexShrink: 0,
                                }}

                              />


                              {repo.language}

                            </span>

                          )}

                        </div>

                        {repo.private && (
                          <span className="badge bg-secondary align-self-start mb-3">
                            {t('dev_section.private_repo')}
                          </span>
                        )}


                        {/* ==================================
                            DESCRIPCIÓN
                        =================================== */}

                        <p

                          className="
                            text-secondary
                            mb-3
                            flex-grow-1
                          "

                          style={{
                            fontSize: '0.875rem',
                            lineHeight: 1.6,
                          }}

                        >

                          {repo.description ||

                            `Repositorio de ${
                              repo.language ||
                              'tecnología diversa'
                            } con enfoque práctico.`

                          }

                        </p>


                        {/* ==================================
                            TOPICS
                        =================================== */}

                        {topics.length > 0 && (

                          <div

                            className="
                              d-flex
                              flex-wrap
                              gap-1
                              mb-3
                            "

                          >

                            {topics
                              .slice(0, 3)
                              .map((topic) => (

                                <span

                                  key={topic}

                                  className="badge"

                                  style={{

                                    background:
                                      'rgba(6, 214, 160, 0.08)',

                                    color:
                                      '#06d6a0',

                                    fontSize:
                                      '0.7rem',

                                    fontWeight:
                                      500,

                                    padding:
                                      '3px 8px',

                                    borderRadius:
                                      '6px',

                                  }}

                                >

                                  {topic}

                                </span>

                              ))}

                          </div>

                        )}


                        {/* ==================================
                            ESTADÍSTICAS
                        =================================== */}

                        <div

                          className="
                            d-flex
                            gap-3
                            align-items-center
                            mb-3
                          "

                        >

                          <span className="stat-item">

                            <FaStar />

                            {' '}

                            {stars}

                          </span>


                          <span className="stat-item">

                            <FaCodeBranch />

                            {' '}

                            {forks}

                          </span>

                        </div>


                        {/* ==================================
                            BOTONES
                        =================================== */}

                        <div

                          className="
                            d-flex
                            flex-wrap
                            gap-2
                            align-items-center
                            mt-auto
                          "

                        >


                          {/* =================================
                              BOTÓN GITHUB
                          ================================== */}

                          {githubUrl && (

                            <GithubIconButton

                              url={githubUrl}

                              label={t(
                                'dev_section.view_repo'
                              )}

                            />

                          )}


                          {/* =================================
                              BOTÓN VER PROYECTO
                          ================================== */}

                          {projectUrl && (

                            <a

                              href={projectUrl}

                              target="_blank"

                              rel="noopener noreferrer"

                              className="
                                btn
                                btn-outline-info
                                d-inline-flex
                                align-items-center
                                gap-2
                              "

                              aria-label={
                                `Ver proyecto ${repo.name}`
                              }

                            >

                              <FaExternalLinkAlt
                                size={12}
                              />

                              <span>

                                Ver proyecto

                              </span>

                            </a>

                          )}

                        </div>

                      </motion.div>

                    </Col>

                  );

                })}

              </Row>
              {visibleRepositories.length === 0 && (
                <div className="text-center text-secondary py-4">
                  {t('dev_section.no_results')}
                </div>
              )}
              {!showAll && filteredRepositories.length > 6 && (
                <div className="text-center mt-4">
                  <button
                    type="button"
                    className="btn btn-outline-info"
                    onClick={() => setShowAll(true)}
                  >
                    {t('dev_section.show_all')}
                  </button>
                </div>
              )}

            </motion.div>

          )}

      </Container>

    </section>

  );

}


export default DevSection;