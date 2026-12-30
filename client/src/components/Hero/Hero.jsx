import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';
import Col from 'react-bootstrap/Col';
import GithubButton from '../Buttons/GithubButton';
import './Hero.css';

function Hero() {
  const { t } = useTranslation();
  const proofItems = t('hero.proof', { returnObjects: true });

  const scrollToProjects = () => {
    const el = document.getElementById('dev-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="hero-section" id="hero">
      {/* Animated Background */}
      <div className="hero-bg">
        <div className="hero-gradient-orb orb-1" />
        <div className="hero-gradient-orb orb-2" />
        <div className="hero-gradient-orb orb-3" />
        <div className="hero-grid" />
      </div>

      <Container className="hero-container">
        <Row className="align-items-center justify-content-center min-vh-100">
          <Col lg={11} xl={10}>
            <motion.article
              className="hero-profile"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.2 }}
            >
              <img
                className="hero-banner"
                src="/images/linkedin-banner.png"
                alt={t('hero.banner_alt')}
              />

              <div className="hero-profile-content">
                <motion.img
                  className="hero-profile-photo"
                  src="/images/profile-photo.jpeg"
                  alt={t('hero.photo_alt')}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, delay: 0.4 }}
                />

                <div className="hero-profile-copy">
                  <motion.p
                    className="hero-greeting"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.3 }}
                  >
                    {t('hero.greeting')}
                  </motion.p>

                  <motion.h1
                    className="hero-name"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.4 }}
                  >
                    {t('hero.name')}
                  </motion.h1>

                  <motion.h2
                    className="hero-title"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.5 }}
                  >
                    {t('hero.title')}
                  </motion.h2>

                  <motion.p
                    className="hero-description"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.6 }}
                  >
                    {t('hero.description_short')}
                  </motion.p>

                  <div className="hero-proof" aria-label={t('hero.proof_label')}>
                    {(Array.isArray(proofItems) ? proofItems : []).map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>

                  <motion.div
                    className="hero-buttons"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: 0.7 }}
                  >
                    <button
                      className="hero-cta-primary"
                      onClick={scrollToProjects}
                      id="hero-cta-primary"
                    >
                      {t('hero.cta_primary')}
                    </button>
                    <GithubButton
                      variant="secondary"
                      label={t('hero.cta_secondary')}
                      url="https://github.com/KamiloVelasquez"
                    />
                  </motion.div>
                </div>
              </div>
            </motion.article>

            {/* Scroll indicator */}
            <motion.div
              className="scroll-indicator"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5 }}
            >
              <div className="scroll-mouse">
                <div className="scroll-wheel" />
              </div>
            </motion.div>
          </Col>
        </Row>
      </Container>
    </section>
  );
}

export default Hero;
