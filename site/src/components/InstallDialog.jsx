import { useEffect, useRef } from 'react';
import { Button, Divider } from 'ui-neumorphism';
import { Icon } from '../icons.jsx';
import {
  APP_VERSION,
  FIREFOX_STEPS,
  RELEASE_STEPS,
  TARGETS,
} from '../install-guide.js';

export default function InstallDialog({ dark, target, onClose, onDownload }) {
  const dialogRef = useRef(null);
  const open = Boolean(target);

  useEffect(() => {
    if (!open) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    dialogRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const build = TARGETS[target] || TARGETS.chrome;
  const steps = target === 'firefox' ? FIREFOX_STEPS : RELEASE_STEPS.slice(0, 5);

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-dialog-title"
        aria-describedby="install-dialog-desc"
        tabIndex={-1}
        ref={dialogRef}
      >
        <button
          type="button"
          className="modal-close"
          onClick={onClose}
          aria-label="Close install guide"
        >
          <Icon name="x" size={18} />
        </button>

        <div className="modal-status">
          <span className="modal-check">
            <Icon name="download" size={20} />
          </span>
          <span className="pill pill-green">
            <span className="status-dot" /> Download started
          </span>
        </div>

        <h2 id="install-dialog-title">
          {target === 'firefox' ? 'Load it in Firefox.' : 'Install it in about two minutes.'}
        </h2>
        <p id="install-dialog-desc" className="modal-sub">
          <code>{build.file}</code> is downloading. The browser will build it as an unpacked
          extension — there is no store listing and no auto-update.
        </p>

        <div className="modal-browser-switch">
          <span>Build</span>
          <div className="modal-browser-buttons">
            {Object.values(TARGETS).map((item) => (
              <Button
                key={item.id}
                dark={dark}
                rounded
                size="small"
                outlined={item.id !== target}
                active={item.id === target}
                color={item.id === target ? '#0c6b45' : undefined}
                className={item.id === target ? 'is-selected-build' : ''}
                onClick={() => onDownload(item.id)}
              >
                {item.short}
              </Button>
            ))}
          </div>
        </div>

        <Divider dark={dark} />

        <ol className="modal-steps">
          {steps.map((step, index) => (
            <li key={step.title}>
              <span className="modal-step-number">{index + 1}</span>
              <div>
                <strong>{step.title}</strong>
                <p>{step.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="modal-note">
          <Icon name="shield" size={18} />
          <p>
            Built from the tagged source by CI. Version {APP_VERSION} · MIT license · no account
            required. Keep the unzipped folder in place.
          </p>
        </div>

        <div className="modal-actions">
          <a className="btn btn-primary" href="#install" onClick={onClose}>
            Full install &amp; usage guide
            <Icon name="arrow-right" size={16} />
          </a>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
