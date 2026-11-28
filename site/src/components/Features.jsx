import { Card, ProgressCircular } from 'ui-neumorphism';
import { Icon } from '../icons.jsx';

const SECTIONS = [
  'Personal',
  'Identity',
  'Contact',
  'Present address',
  'Permanent address',
  'SSC',
  'HSC',
  'Graduation',
  'Master’s',
  'Experience',
  'Additional',
  'Defaults',
];

const FEATURES = [
  {
    icon: 'cursor',
    title: 'Review before it writes',
    body: 'See exactly which fields are ready, already filled, missing from your profile, or waiting for a vacancy-specific answer. Nothing changes until you click Fill.',
  },
  {
    icon: 'layers',
    title: 'Dependent dropdowns',
    body: 'District → upazila, exam → group, result type → value. The engine waits for options to load and matches labels instead of blindly picking the first one.',
  },
  {
    icon: 'rows',
    title: 'Repeated job rows',
    body: 'Experience entries are added through the portal’s own ADD MORE control, in your order, without duplicating or skipping a row.',
  },
  {
    icon: 'shield',
    title: 'Keeps what you typed',
    body: 'Existing page values are preserved by default. Replacing them is a deliberate switch, not a side effect.',
  },
  {
    icon: 'check-circle',
    title: 'Verifies every fill',
    body: 'Each value is read back after writing. You get filled, preserved, unmatched and needs-attention counts — not a vague success toast.',
  },
  {
    icon: 'database',
    title: 'Backups you control',
    body: 'Export a JSON backup, import one with validation first, or delete everything behind a typed confirmation. Local storage is not encrypted — the UI says so.',
  },
  {
    icon: 'sparkles',
    title: 'Vacancy-specific answers',
    body: 'Quota, typing speed and departmental status are never silently assumed. The extension asks you to confirm each new vacancy.',
  },
  {
    icon: 'layers',
    title: 'Built to add portals',
    body: 'Portal adapters are declarative field maps. Adding the next form does not touch the engine, popup or profile UI.',
  },
];

export default function Features({ dark }) {
  return (
    <section className="section features" id="features">
      <div className="container">
        <div className="section-head">
          <span className="eyebrow">
            <Icon name="sparkles" size={14} /> Features
          </span>
          <h2>Small extension. Serious autofill.</h2>
          <p>
            Built around one rule: your data stays yours, and you stay in charge of every field.
            Here is what that looks like in practice.
          </p>
        </div>

        <div className="feature-grid">
          <Card dark={dark} rounded className="feature-card feature-hero">
            <span className="feature-icon feature-icon-large">
              <Icon name="lock" size={24} />
            </span>
            <h3>A profile that never leaves your browser</h3>
            <p>
              Personal details, identity, contact, both addresses, SSC, HSC, graduation,
              master’s, job experience and application defaults — saved once in
              <code> chrome.storage.local</code>.
            </p>

            <div className="mini-profile">
              <div className="mini-profile-head">
                <div>
                  <span className="mini-label">PROFILE COMPLETION</span>
                  <strong>31 of 35 key details</strong>
                  <span className="mini-caption">Partial profiles work too</span>
                </div>
                <ProgressCircular dark={dark} value={89} size={72} width={6} color="#0c6b45" label="89%" />
              </div>
              <div className="mini-section-grid">
                {SECTIONS.map((section, index) => (
                  <span key={section} className={`mini-section ${index > 8 ? 'is-muted' : ''}`}>
                    <Icon name={index > 8 ? 'clock' : 'check'} size={10} strokeWidth={2.6} />
                    {section}
                  </span>
                ))}
              </div>
            </div>

            <div className="feature-hero-foot">
              <span>
                <Icon name="cloud-off" size={15} /> No account, server or analytics
              </span>
              <span>
                <Icon name="download" size={15} /> Portable JSON backup
              </span>
            </div>
          </Card>

          {FEATURES.map((feature) => (
            <Card dark={dark} rounded className="feature-card" key={feature.title}>
              <span className="feature-icon">
                <Icon name={feature.icon} size={19} />
              </span>
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
