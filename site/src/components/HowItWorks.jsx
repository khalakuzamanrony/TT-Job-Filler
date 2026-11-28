import { Card } from 'ui-neumorphism';
import { Icon } from '../icons.jsx';

const STEPS = [
  {
    number: '01',
    title: 'Install the build',
    body: 'Download the zip for your browser, unzip it, and load the folder as an unpacked extension. No store account, no permissions beyond the portal host.',
    meta: '~2 minutes',
    icon: 'download',
  },
  {
    number: '02',
    title: 'Enter your details once',
    body: 'Fill only the sections you need. A completion meter tracks the 35 key details portals ask for most, and every saved change is available immediately.',
    meta: '~10 minutes',
    icon: 'file',
  },
  {
    number: '03',
    title: 'Open a supported form',
    body: 'The extension detects the portal and counts the fields it recognises. If a form is not supported, it does nothing at all.',
    meta: '1 click',
    icon: 'globe',
  },
  {
    number: '04',
    title: 'Review, fill, finish',
    body: 'Confirm vacancy answers, review the grouped plan, click Fill, then complete the CAPTCHA, declaration and submission yourself.',
    meta: 'You stay in control',
    icon: 'shield',
  },
];

export default function HowItWorks({ dark }) {
  return (
    <section className="section how" id="how-it-works">
      <div className="container">
        <div className="section-head section-head-split">
          <div>
            <span className="eyebrow">
              <Icon name="refresh" size={14} /> How it works
            </span>
            <h2>From installed to filled in four steps.</h2>
          </div>
          <p>
            There is no background syncing and no hidden automation. The extension only runs when
            you open a supported form and click the toolbar icon.
          </p>
        </div>

        <Card dark={dark} rounded className="steps-panel">
          <div className="steps">
            {STEPS.map((step) => (
              <div className="step" key={step.number}>
                <div className="step-top">
                  <span className="step-number">{step.number}</span>
                  <span className="step-icon">
                    <Icon name={step.icon} size={28} strokeWidth={1.5} />
                  </span>
                </div>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
                <span className="step-meta">{step.meta}</span>
              </div>
            ))}
          </div>
        </Card>

        <div className="how-note">
          <span className="how-note-icon">
            <Icon name="zap" size={18} />
          </span>
          <p>
            <strong>Everything is local.</strong> The profile lives in browser storage. Filling
            reads the page and writes to its inputs — there is no API call and no copy of your data
            anywhere else.
          </p>
        </div>
      </div>
    </section>
  );
}
