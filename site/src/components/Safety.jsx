import { Card, Divider } from 'ui-neumorphism';
import { Icon } from '../icons.jsx';

const NEVER = [
  'Solve, read or fill the CAPTCHA or any OTP',
  'Tick the legal declaration or click Submit, Next or Pay',
  'Send your profile to a server, analytics service or AI API',
  'Overwrite a field you already typed, unless you enable it',
  'Guess a dropdown option when no match is found',
  'Store passwords, payment details or vacancy tokens',
];

export default function Safety({ dark }) {
  return (
    <section className="section safety" id="safety">
      <div className="container">
        <div className="safety-grid">
          <div className="safety-copy">
            <span className="eyebrow">
              <Icon name="shield" size={14} /> Safety by design
            </span>
            <h2>Automation with a seatbelt.</h2>
            <p className="section-lede">
              The extension fills fields. It never makes a decision for you, and it never sends
              your data anywhere. These are requirements in the code, not preferences.
            </p>

            <div className="safety-flow">
              <div className="flow-node">
                <span className="flow-icon">
                  <Icon name="file" size={18} />
                </span>
                <span>
                  <strong>Your profile</strong>
                  <small>Entered by you</small>
                </span>
              </div>
              <span className="flow-arrow" aria-hidden="true">
                <Icon name="arrow-right" size={16} />
              </span>
              <div className="flow-node">
                <span className="flow-icon">
                  <Icon name="database" size={18} />
                </span>
                <span>
                  <strong>Browser storage</strong>
                  <small>Local &amp; unencrypted</small>
                </span>
              </div>
              <span className="flow-arrow" aria-hidden="true">
                <Icon name="arrow-right" size={16} />
              </span>
              <div className="flow-node">
                <span className="flow-icon">
                  <Icon name="file-check" size={18} />
                </span>
                <span>
                  <strong>This form</strong>
                  <small>Only when you click</small>
                </span>
              </div>
              <div className="flow-blocked">
                <Icon name="cloud-off" size={16} />
                <span>No server in the middle</span>
              </div>
            </div>

            <div className="safety-callout">
              <Icon name="map-pin" size={18} />
              <p>
                Only one host is requested: <code>https://ccb.teletalk.com.bd/*</code>. The
                extension cannot read other sites.
              </p>
            </div>
          </div>

          <Card dark={dark} rounded className="safety-card">
            <div className="safety-card-head">
              <span className="pill pill-red">
                <Icon name="shield-off" size={13} /> Hard limits
              </span>
              <span className="safety-count">Always enforced</span>
            </div>

            <ul className="never-list">
              {NEVER.map((item) => (
                <li key={item}>
                  <span className="never-icon">
                    <Icon name="x" size={12} strokeWidth={2.6} />
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <Divider dark={dark} />

            <div className="safety-footer">
              <span className="safety-lock">
                <Icon name="lock" size={17} />
              </span>
              <p>
                Local storage is <strong>not encrypted at rest</strong>. Anyone with access to this
                browser profile can read it. Export backups with the same care.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
