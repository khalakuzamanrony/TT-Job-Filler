import { Icon } from '../icons.jsx';

const QUESTIONS = [
  {
    q: 'Does it submit the application for me?',
    a: 'No. The extension never ticks the legal declaration and never clicks Submit, Next or Pay. It fills approved fields, reports what it did, and hands the form back to you.',
  },
  {
    q: 'Where is my data stored? Is it encrypted?',
    a: 'In this browser profile, using the extension’s local storage. It is not encrypted at rest, and there is no server copy. Export a JSON backup if you want portability, and store that file as carefully as your national ID.',
  },
  {
    q: 'Does it fill the CAPTCHA or OTP?',
    a: 'Never. The verification code, declaration, payment and final submission are always yours. The extension also never stores passwords, OTPs or payment details.',
  },
  {
    q: 'Will it overwrite answers I already typed?',
    a: 'By default, no. Existing page values are preserved and reported as “already filled”. Replacing them is an explicit option you turn on in the review screen.',
  },
  {
    q: 'Which browsers are actually verified?',
    a: 'Chrome and Edge have passed the full end-to-end autofill check. Firefox passes lint and installs as a temporary add-on, but its autofill flow has not been exercised. Brave and Opera use the same Chromium build but are untested — we do not claim support until a test passes.',
  },
  {
    q: 'What happens when a field or option is missing?',
    a: 'It is reported as “not on this page” or “option not found”. The extension does not guess and never falls back to the first option in a dropdown. Add the missing detail to your profile, or fill that field yourself.',
  },
  {
    q: 'Is this an official government tool?',
    a: 'No. It is an unofficial open-source project and is not affiliated with, endorsed by or supported by the Bangladesh Competition Commission, Teletalk, or any government body. Always review the form before submitting.',
  },
  {
    q: 'Can I use it with another job portal?',
    a: 'Only portals with an adapter are supported, because field mappings must be verified. Adding one is a contained change: a field map, a page fixture, tests and a host permission. The contributor guide walks through it.',
  },
];

export default function Faq() {
  return (
    <section className="section faq" id="faq">
      <div className="container">
        <div className="faq-grid">
          <div className="faq-intro">
            <span className="eyebrow">
              <Icon name="list" size={14} /> FAQ
            </span>
            <h2>Questions worth asking.</h2>
            <p>
              No hidden behaviour, no fine print. If something is not verified yet, it is labelled
              that way.
            </p>
            <span className="faq-note">
              <Icon name="lock" size={15} /> Privacy policy and security notes ship with the source.
            </span>
          </div>

          <div className="faq-list">
            {QUESTIONS.map((item, index) => (
              <details className="faq-item" key={item.q} open={index === 0}>
                <summary>
                  <span>{item.q}</span>
                  <span className="faq-icon">
                    <Icon name="chevron-down" size={17} />
                  </span>
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
