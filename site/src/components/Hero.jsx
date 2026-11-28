import { Button, Card, ProgressCircular } from 'ui-neumorphism';
import { Icon } from '../icons.jsx';
import { APP_VERSION, TARGETS, downloadUrl } from '../install-guide.js';
import { REPO_URL } from '../config.js';

const STATS = [
  { value: '70', label: 'form fields mapped' },
  { value: '13', label: 'profile sections' },
  { value: '0', label: 'server requests' },
  { value: 'MIT', label: 'open-source license' },
];

const ROWS = [
  ['Full name (English)', 'Md. Rahim Uddin'],
  ["Father's name (Bangla)", 'আব্দুল করিম'],
  ['National ID', '1995 •••• ••••'],
  ['Present address', 'Savar, Dhaka'],
];

export default function Hero({ dark, onDownload }) {
  return (
    <section className="hero" id="top">
      <div className="hero-glow" aria-hidden="true" />
      <div className="hero-grid-lines" aria-hidden="true" />

      <div className="container hero-grid">
        <div className="hero-copy">
          <span className="eyebrow">
            <span className="pulse-dot" aria-hidden="true" />
            Privacy-first · Open source · Manifest V3
          </span>

          <h1>
            Stop retyping.
            <br />
            <span className="ink-accent">Start applying.</span>
          </h1>

          <p className="lede">
            A browser extension that fills Bangladesh government job application forms from one
            profile stored <strong>only in your browser</strong>. Review every field, verify every
            value, then finish the form yourself.
          </p>

          <div className="hero-cta">
            <a
              className="btn btn-primary btn-lg"
              href={downloadUrl('chrome')}
              download={TARGETS.chrome.file}
              onClick={() => onDownload('chrome')}
            >
              <Icon name="download" size={18} />
              Download v{APP_VERSION}
            </a>
            <a className="btn btn-ghost btn-lg" href="#how-it-works">
              See how it works
              <Icon name="arrow-right" size={18} />
            </a>
          </div>

          {REPO_URL ? (
            <p className="hero-source">
              <Icon name="github" size={14} />
              <a href={REPO_URL} target="_blank" rel="noreferrer">
                Open source on GitHub
              </a>
            </p>
          ) : null}

          <ul className="hero-assurances" aria-label="Key promises">
            <li>
              <Icon name="check" size={15} /> No account
            </li>
            <li>
              <Icon name="check" size={15} /> No telemetry
            </li>
            <li>
              <Icon name="check" size={15} /> CAPTCHA untouched
            </li>
          </ul>
        </div>

        <div className="hero-visual">
          <div className="visual-halo" aria-hidden="true" />

          <div className="float-chip float-chip-a">
            <span className="float-icon float-icon-green">
              <Icon name="shield" size={18} />
            </span>
            <span>
              <strong>CAPTCHA untouched</strong>
              <small>You solve it, not us</small>
            </span>
          </div>

          <div className="float-chip float-chip-b">
            <span className="float-icon">
              <Icon name="cloud-off" size={18} />
            </span>
            <span>
              <strong>0 network calls</strong>
              <small>Profile stays local</small>
            </span>
          </div>

          <Card dark={dark} rounded className="browser-card">
            <div className="browser-bar">
              <span className="browser-dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="browser-url">
                <Icon name="lock" size={11} /> ccb.teletalk.com.bd
              </span>
              <span className="browser-extension" aria-hidden="true">
                <Icon name="file-check" size={13} />
              </span>
            </div>

            <div className="popup">
              <div className="popup-head">
                <span className="popup-logo">
                  <Icon name="file-check" size={20} strokeWidth={2.1} />
                </span>
                <div>
                  <strong>BD Job Autofill</strong>
                  <span>Bangladesh government job applications</span>
                </div>
              </div>

              <div className="popup-body">
                <div className="detect-card">
                  <span className="detect-label">
                    <span className="pulse-dot" aria-hidden="true" /> CURRENT PAGE
                  </span>
                  <strong>ccb.teletalk.com.bd</strong>
                  <p>Bangladesh Competition Commission (CCB) — Teletalk application</p>
                </div>

                <div className="profile-block">
                  <div className="profile-copy">
                    <span className="detect-label">APPLICANT PROFILE</span>
                    <strong>31 of 35 key details saved</strong>
                    <p>Missing: 2 Bangla names, university, +1 more</p>
                  </div>
                  <ProgressCircular
                    dark={dark}
                    value={89}
                    size={74}
                    width={6}
                    color="#0c6b45"
                    label="89%"
                  />
                </div>

                <div className="fill-preview">
                  {ROWS.map(([label, value]) => (
                    <div className="fill-row" key={label}>
                      <span className="fill-check">
                        <Icon name="check" size={10} strokeWidth={3} />
                      </span>
                      <span className="fill-label">{label}</span>
                      <span className="fill-value">{value}</span>
                    </div>
                  ))}
                  <div className="fill-more">+ 34 more ready to fill</div>
                </div>

                <Button dark={dark} rounded block className="popup-primary" color="#0c6b45">
                  Review &amp; Autofill
                  <Icon name="arrow-right" size={15} />
                </Button>

                <div className="popup-actions">
                  <span>Open My Profile</span>
                  <span>Manage Data</span>
                </div>

                <p className="popup-foot">
                  <Icon name="lock" size={11} /> Saved in this browser only. Never sent to a server.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="container">
        <div className="hero-stats">
          {STATS.map((stat) => (
            <div className="stat" key={stat.label}>
              <strong>{stat.value}</strong>
              <span>{stat.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
