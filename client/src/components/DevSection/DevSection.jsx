import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import { FaStar, FaCodeBranch } from 'react-icons/fa';
import GithubIconButton from '../Buttons/GithubIconButton';
import '../../styles/dev-theme.css';

// Colores por lenguaje (como en GitHub)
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

function DevSection({
  repos = [],
  loading = false,
  error = null,
}) {
  const { t } = useTranslation();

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

  return (
    <section
      className="dev-environment section-padding"
      id="dev-section"
    >
      <Container>

        {/* Título */}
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
          <h2 className="section-title display-5 fw-bold mb-3">
            {t('dev_section.title')}
          </h2>

          <p className="text-secondary fs-5">
            {t('dev_section.subtitle')}
          </p>
        </motion.div>

        {/* =========================
            CARGANDO
        ========================== */}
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

        {/* =========================
            ERROR
        ========================== */}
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
                En este momento no fue posible obtener
                la información desde GitHub.
              </p>

              <a
                href="https://github.com/KamiloVelasquez"
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline-info"
              >
                Ver perfil de GitHub
              </a>
            </div>
          </motion.div>
        )}

        {/* =========================
            SIN REPOSITORIOS
        ========================== */}
        {!loading &&
          !error &&
          repos.length === 0 && (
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
                  className="btn btn-outline-info"
                >
                  Ver GitHub
                </a>

              </div>
            </motion.div>
          )}

        {/* =========================
            REPOSITORIOS
        ========================== */}
        {!loading &&
          !error &&
          repos.length > 0 && (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{
                once: true,
                amount: 0.1,
              }}
            >
              <Row className="g-4">

                {repos.map((repo) => {

                  const languageColor =
                    languageColors[repo.language] ||
                    '#06d6a0';

                  const stars =
                    repo.stargazers_count ?? 0;

                  const forks =
                    repo.forks_count ?? 0;

                  const topics =
                    Array.isArray(repo.topics)
                      ? repo.topics
                      : [];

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
                        className="dev-card p-4 h-100 d-flex flex-column"
                      >

                        {/* =====================
                            HEADER
                        ====================== */}
                        <div className="d-flex justify-content-between align-items-start mb-3">

                          <h5
                            className="fw-bold mb-0 text-white font-mono"
                            style={{
                              fontSize: '0.95rem',
                              wordBreak: 'break-word',
                            }}
                          >
                            {repo.name}
                          </h5>

                          {repo.language && (
                            <span className="language-badge d-flex align-items-center gap-1 ms-2">

                              <span
                                className="d-inline-block rounded-circle"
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

                        {/* =====================
                            DESCRIPCIÓN
                        ====================== */}
                        <p
                          className="text-secondary mb-3 flex-grow-1"
                          style={{
                            fontSize: '0.875rem',
                            lineHeight: 1.6,
                          }}
                        >
                          {repo.description ||
                            `Repositorio de ${
                              repo.language ||
                              'tecnología diversa'
                            } con enfoque práctico.`}
                        </p>

                        {/* =====================
                            TOPICS
                        ====================== */}
                        {topics.length > 0 && (
                          <div className="d-flex flex-wrap gap-1 mb-3">

                            {topics
                              .slice(0, 3)
                              .map((topic) => (
                                <span
                                  key={topic}
                                  className="badge"
                                  style={{
                                    background:
                                      'rgba(6, 214, 160, 0.08)',
                                    color: '#06d6a0',
                                    fontSize:
                                      '0.7rem',
                                    fontWeight: 500,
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

                        {/* =====================
                            ESTADÍSTICAS + GITHUB
                        ====================== */}
                        <div className="d-flex justify-content-between align-items-center mt-auto">

                          <div className="d-flex gap-3">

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

                          {repo.html_url && (
                            <GithubIconButton
                              url={repo.html_url}
                              label={t(
                                'dev_section.view_repo'
                              )}
                            />
                          )}

                        </div>

                      </motion.div>

                    </Col>
                  );
                })}

              </Row>
            </motion.div>
          )}

      </Container>
    </section>
  );
}

export default DevSection;