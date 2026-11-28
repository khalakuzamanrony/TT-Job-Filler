import { Icon } from '../icons.jsx';
import { REPO_URL, RELEASES_URL, ISSUES_URL, repoFileUrl } from '../config.js';

export default function Footer({ dark }) {
  return (
    <footer className="site-footer" id="project">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <a className="brand" href="#top">
              <span className="brand-mark" aria-hidden="true">
                <Icon name="file-check" size={21} strokeWidth={2} />
              </span>
              <span className="brand-text">
                <strong>BD Job Autofill</strong>
                <span>Government forms, once.</span>
              </span>
            </a>
            <p>
              A privacy-first browser extension for Bangladesh government job applications. Local
              by architecture, open by license, honest about what is verified.
            </p>
            <div className="footer-badges">
              <span className="pill">MIT</span>
              <span className="pill">Manifest V3</span>
              <span className="pill">No telemetry</span>
            </div>
          </div>

          <div className={`footer-cols ${REPO_URL ? '' : 'footer-cols-two'}`}>
            <div className="footer-col">
              <h4>Product</h4>
              <a href="#features">Features</a>
              <a href="#how-it-works">How it works</a>
              <a href="#screens">Screens</a>
              <a href="#install">Install &amp; use</a>
              <a href="#faq">FAQ</a>
            </div>

            <div className="footer-col">
              <h4>Project</h4>
              {REPO_URL ? (
                <a href={REPO_URL} target="_blank" rel="noreferrer">
                  Source code <Icon name="arrow-up-right" size={12} />
                </a>
              ) : null}
              {RELEASES_URL ? (
                <a href={RELEASES_URL} target="_blank" rel="noreferrer">
                  Releases <Icon name="arrow-up-right" size={12} />
                </a>
              ) : null}
              {ISSUES_URL ? (
                <a href={ISSUES_URL} target="_blank" rel="noreferrer">
                  Report an issue <Icon name="arrow-up-right" size={12} />
                </a>
              ) : null}
              {REPO_URL ? (
                <a href={repoFileUrl('CONTRIBUTING.md')} target="_blank" rel="noreferrer">
                  Contributing
                </a>
              ) : (
                <span className="footer-muted">Contributor guide in the repo</span>
              )}
            </div>

            <div className="footer-col">
              <h4>Trust</h4>
              {REPO_URL ? (
                <>
                  <a href={repoFileUrl('PRIVACY.md')} target="_blank" rel="noreferrer">
                    Privacy policy
                  </a>
                  <a href={repoFileUrl('SECURITY.md')} target="_blank" rel="noreferrer">
                    Security policy
                  </a>
                  <a href={repoFileUrl('LICENSE')} target="_blank" rel="noreferrer">
                    MIT license
                  </a>
                  <a href={repoFileUrl('PROJECT_STATUS.md')} target="_blank" rel="noreferrer">
                    What is verified
                  </a>
                </>
              ) : (
                <>
                  <a href="#safety">Safety limits</a>
                  <a href="#faq">Data &amp; privacy</a>
                  <span className="footer-muted">MIT licensed</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="footer-rule" aria-hidden="true" />

        <div className="footer-bottom">
          <p>© 2026 BD Job Autofill contributors. Not affiliated with any government body.</p>
          <p>
            Built with <a href="https://react.dev" target="_blank" rel="noreferrer">React</a> and{' '}
            <a href="https://akaspanion.github.io/ui-neumorphism/" target="_blank" rel="noreferrer">
              ui-neumorphism
            </a>
            .
          </p>
        </div>

        <p className="footer-disclaimer">
          Unofficial project. Not affiliated with, endorsed by or supported by the Bangladesh
          Competition Commission, Teletalk Bangladesh Ltd., or any government body. Always review
          every field and submit the form yourself.
        </p>
      </div>
    </footer>
  );
}
