import { Card } from 'ui-neumorphism';
import { Icon } from '../icons.jsx';
import { REPO_URL, repoFileUrl } from '../config.js';

export default function Portals({ dark }) {
  return (
    <section className="section portals" id="portals">
      <div className="container">
        <div className="section-head section-head-split">
          <div>
            <span className="eyebrow">
              <Icon name="globe" size={14} /> Supported portals
            </span>
            <h2>One portal today. Built for more.</h2>
          </div>
          <p>
            Support is added one adapter at a time, tested against the real field names. No portal
            is ever claimed before it is verified.
          </p>
        </div>

        <div className="portal-grid">
          <Card dark={dark} rounded className="portal-card portal-live">
            <div className="portal-head">
              <span className="portal-logo">
                <Icon name="file-check" size={22} />
              </span>
              <div>
                <h3>Bangladesh Competition Commission</h3>
                <p>CCB Teletalk application form</p>
              </div>
              <span className="pill pill-green">
                <span className="status-dot" /> Implemented
              </span>
            </div>

            <div className="portal-meta">
              <div>
                <span>Host</span>
                <code>ccb.teletalk.com.bd</code>
              </div>
              <div>
                <span>Form</span>
                <code>#applicationForm</code>
              </div>
              <div>
                <span>Mapped fields</span>
                <strong>70</strong>
              </div>
              <div>
                <span>Verification</span>
                <strong>Fixture + E2E</strong>
              </div>
            </div>

            <p className="portal-note">
              <Icon name="clock" size={15} />
              The live portal has not been exercised yet — it needs a real circular, session and
              CAPTCHA. The end-to-end check runs a reconstructed fixture at the real URL, so treat
              live results as pending.
            </p>
          </Card>

          <Card dark={dark} rounded className="portal-card portal-next">
            <span className="portal-logo portal-logo-soft">
              <Icon name="heart" size={22} />
            </span>
            <h3>Your portal next?</h3>
            <p>
              Adapters are small, declarative files. If you can save the HTML of an application
              form, you can contribute support without touching the engine, popup or profile UI.
            </p>
            <ul className="portal-list">
              <li>
                <Icon name="check" size={13} /> Describe fields with documented selectors
              </li>
              <li>
                <Icon name="check" size={13} /> Add a page fixture and adapter tests
              </li>
              <li>
                <Icon name="check" size={13} /> Register the host and build
              </li>
            </ul>
            {REPO_URL ? (
              <a
                className="btn btn-ghost btn-sm"
                href={repoFileUrl('CONTRIBUTING.md')}
                target="_blank"
                rel="noreferrer"
              >
                Read the contributor guide
                <Icon name="arrow-up-right" size={15} />
              </a>
            ) : (
              <span className="portal-local-note">Contributor guide: CONTRIBUTING.md in the repo</span>
            )}
          </Card>
        </div>
      </div>
    </section>
  );
}
