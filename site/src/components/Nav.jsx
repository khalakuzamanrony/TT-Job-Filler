import { useEffect, useState } from 'react';
import { Switch } from 'ui-neumorphism';
import { Icon } from '../icons.jsx';
import { REPO_URL, RELEASES_URL } from '../config.js';
import { APP_VERSION } from '../install-guide.js';

const LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#safety', label: 'Safety' },
  { href: '#screens', label: 'Screens' },
  { href: '#faq', label: 'FAQ' },
];

export default function Nav({ dark, onToggleTheme }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`site-nav ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="container nav-inner">
        <a className="brand" href="#top" aria-label="BD Job Autofill home">
          <span className="brand-mark" aria-hidden="true">
            <Icon name="file-check" size={21} strokeWidth={2} />
          </span>
          <span className="brand-text">
            <strong>BD Job Autofill</strong>
            <span>Government forms, once.</span>
          </span>
        </a>

        <nav className="nav-links" aria-label="Main navigation">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="nav-actions">
          <span className="version-pill">v{APP_VERSION}</span>
          <label className="theme-control" title={dark ? 'Switch to light theme' : 'Switch to dark theme'}>
            <Icon name={dark ? 'moon' : 'sun'} size={16} />
            <Switch
              dark={dark}
              checked={dark}
              onChange={onToggleTheme}
              aria-label="Toggle dark theme"
            />
          </label>
          {REPO_URL ? (
            <a className="btn btn-ghost btn-sm nav-github" href={REPO_URL} target="_blank" rel="noreferrer">
              <Icon name="github" size={17} />
              GitHub
            </a>
          ) : null}
          <a
            className="btn btn-primary btn-sm nav-install"
            href={RELEASES_URL || '#install'}
            {...(RELEASES_URL ? { target: '_blank', rel: 'noreferrer' } : {})}
          >
            <Icon name="download" size={16} />
            Install
          </a>
          <button
            type="button"
            className="nav-menu-button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            onClick={() => setOpen((value) => !value)}
          >
            <Icon name={open ? 'x' : 'menu'} size={20} />
          </button>
        </div>
      </div>

      <div id="mobile-menu" className={`mobile-menu ${open ? 'is-open' : ''}`}>
        {LINKS.map((link) => (
          <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
            {link.label}
          </a>
        ))}
        {REPO_URL ? (
          <a href={REPO_URL} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
            GitHub
          </a>
        ) : null}
      </div>
    </header>
  );
}
