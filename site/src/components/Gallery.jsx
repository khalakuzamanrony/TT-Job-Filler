import profileShot from '../../../docs/screenshots/profile.png';
import popupShot from '../../../docs/screenshots/popup.png';
import formShot from '../../../docs/screenshots/ccb-application-form.png';
import { Card } from 'ui-neumorphism';
import { Icon } from '../icons.jsx';

export default function Gallery({ dark }) {
  return (
    <section className="section gallery" id="screens">
      <div className="container">
        <div className="section-head section-head-split">
          <div>
            <span className="eyebrow">
              <Icon name="monitor" size={14} /> Screens
            </span>
            <h2>The real UI, not a render.</h2>
          </div>
          <p>
            Captured from the built extension in Chrome, with synthetic demo data. Your own values
            never appear anywhere except your browser.
          </p>
        </div>

        <div className="gallery-grid">
          <Card dark={dark} rounded className="shot-card shot-profile">
            <div className="shot-frame">
              <img
                src={profileShot}
                alt="The extension's profile page showing a completion meter, section navigation and personal information fields"
                loading="lazy"
              />
            </div>
            <figcaption>
              <span>
                <strong>Your profile, in one place.</strong>
                Completion is measured on the 35 details portals need most.
              </span>
              <span className="pill">13 sections</span>
            </figcaption>
          </Card>

          <div className="gallery-side">
            <Card dark={dark} rounded className="shot-card">
              <div className="shot-frame shot-frame-small">
                <img
                  src={popupShot}
                  alt="Toolbar popup detecting the CCB Teletalk form and showing 89 percent profile completion"
                  loading="lazy"
                />
              </div>
              <figcaption>
                <span>
                  <strong>Detect, then decide.</strong>
                  The popup previews the portal before touching the page.
                </span>
              </figcaption>
            </Card>

            <Card dark={dark} rounded className="shot-card">
              <div className="shot-frame shot-frame-form">
                <img
                  src={formShot}
                  alt="Empty CCB Teletalk job application form used as the adapter's target"
                  loading="lazy"
                />
              </div>
              <figcaption>
                <span>
                  <strong>70 mapped fields.</strong>
                  Including dependent dropdowns and repeated job rows.
                </span>
                <span className="pill">CCB Teletalk</span>
              </figcaption>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
