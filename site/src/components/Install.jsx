import { Card, Divider } from 'ui-neumorphism';
import { Icon } from '../icons.jsx';
import {
  APP_VERSION,
  BROWSER_STATUS,
  FIREFOX_STEPS,
  RELEASE_STEPS,
  TARGETS,
  USE_STEPS,
  downloadUrl,
} from '../install-guide.js';

export default function Install({ dark, onDownload }) {
  return (
    <section className="section install" id="install">
      <div className="container">
        <div className="section-head section-head-split">
          <div>
            <span className="eyebrow">
              <Icon name="download" size={14} /> Install &amp; use
            </span>
            <h2>Install once. Apply all circular.</h2>
          </div>
          <p>
            No store listing yet, so the release is loaded unpacked. Download the zip, unzip it, and
            point your browser at the folder. The guide opens the moment the download starts.
          </p>
        </div>

        <div className="install-grid">
          <Card dark={dark} rounded className="install-card install-main">
            <div className="install-card-head">
              <span className="pill pill-green">
                <Icon name="download" size={13} /> Release v{APP_VERSION}
              </span>
              <span className="install-license">MIT · built by CI</span>
            </div>

            <h3>Download the extension</h3>
            <p className="install-sub">
              Both zips are built from the tagged source and are identical to the extension this
              page describes. Keep the unzipped folder — the browser loads the extension from it.
            </p>

            <div className="download-stack">
              <a
                className="dl-button dl-primary"
                href={downloadUrl('chrome')}
                download={TARGETS.chrome.file}
                onClick={() => onDownload('chrome')}
              >
                <span className="dl-icon">
                  <Icon name="download" size={21} />
                </span>
                <span className="dl-copy">
                  <strong>Download for Chrome, Edge, Brave &amp; Opera</strong>
                  <small>{TARGETS.chrome.file}</small>
                </span>
                <Icon name="arrow-right" size={18} className="dl-arrow" />
              </a>

              <a
                className="dl-button"
                href={downloadUrl('firefox')}
                download={TARGETS.firefox.file}
                onClick={() => onDownload('firefox')}
              >
                <span className="dl-icon dl-icon-soft">
                  <Icon name="globe" size={20} />
                </span>
                <span className="dl-copy">
                  <strong>Download for Firefox</strong>
                  <small>{TARGETS.firefox.file}</small>
                </span>
                <Icon name="arrow-right" size={18} className="dl-arrow" />
              </a>
            </div>

            <p className="install-hint">
              <Icon name="sparkles" size={15} /> Clicking a download also opens the step-by-step
              install guide.
            </p>

            <Divider dark={dark} />

            <div className="install-steps-head">
              <h4>Chromium: install from the zip</h4>
              <span className="pill">~2 min</span>
            </div>
            <ol className="install-steps">
              {RELEASE_STEPS.map((step) => (
                <li key={step.title}>
                  <span>{step.title}</span>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>

            <details className="install-details">
              <summary>
                Using Firefox instead?
                <Icon name="chevron-down" size={16} />
              </summary>
              <ol className="install-steps">
                {FIREFOX_STEPS.map((step) => (
                  <li key={step.title}>
                    <span>{step.title}</span>
                    <p>{step.body}</p>
                  </li>
                ))}
              </ol>
              <a
                className="btn btn-ghost btn-sm"
                href={downloadUrl('firefox')}
                download={TARGETS.firefox.file}
                onClick={() => onDownload('firefox')}
              >
                <Icon name="download" size={15} /> Download the Firefox zip
              </a>
            </details>
          </Card>

          <div className="install-side">
            <Card dark={dark} rounded className="install-card">
              <h3>From source</h3>
              <p className="install-sub">Node 20 or newer. No runtime dependencies.</p>
              <pre className="code-block">
                <code>{`npm install
npm run build
npm run package`}</code>
              </pre>
              <p className="source-note">
                Load <code>dist/chrome</code> in Chromium, or <code>dist/firefox/manifest.json</code>{' '}
                in Firefox. <code>npm run verify</code> typechecks, runs 72 tests and builds both
                targets.
              </p>
            </Card>

            <Card dark={dark} rounded className="install-card status-card">
              <h3>Browser status</h3>
              <ul className="browser-status">
                {BROWSER_STATUS.map((browser) => (
                  <li key={browser.name}>
                    <span className="browser-name">{browser.name}</span>
                    <span className={`pill ${browser.status === 'Verified' ? 'pill-green' : browser.status === 'Untested' ? 'pill-muted' : 'pill-amber'}`}>
                      {browser.status}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="source-note">
                “Untested” is not support. Brave and Opera should work with the Chromium build, but
                they have not been run against the end-to-end check yet.
              </p>
            </Card>
          </div>
        </div>

        <div className="use-block">
          <div className="use-heading">
            <span className="eyebrow">
              <Icon name="cursor" size={14} /> How to use it
            </span>
            <h2>On a real application.</h2>
            <p>
              Once the profile is saved, a full application form is a review screen and a click —
              with the final decision still yours.
            </p>
          </div>

          <div className="use-grid">
            {USE_STEPS.map((step, index) => (
              <Card dark={dark} rounded className="use-card" key={step.title}>
                <span className="use-top">
                  <span className="use-icon">
                    <Icon name={step.icon} size={19} />
                  </span>
                  <span className="use-number">{String(index + 1).padStart(2, '0')}</span>
                </span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </Card>
            ))}
          </div>

          <div className="finish-banner">
            <span className="finish-icon">
              <Icon name="shield" size={24} />
            </span>
            <div>
              <strong>You click Submit. Always.</strong>
              <p>
                Complete the CAPTCHA, read the declaration, check the filled values against your
                documents, and submit or pay yourself. The extension stops before any of it.
              </p>
            </div>
            <span className="finish-pill">Non-negotiable</span>
          </div>
        </div>
      </div>
    </section>
  );
}
