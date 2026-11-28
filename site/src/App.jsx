import { useCallback, useEffect, useState } from 'react';
import Nav from './components/Nav.jsx';
import Hero from './components/Hero.jsx';
import Features from './components/Features.jsx';
import HowItWorks from './components/HowItWorks.jsx';
import Safety from './components/Safety.jsx';
import Gallery from './components/Gallery.jsx';
import Portals from './components/Portals.jsx';
import Faq from './components/Faq.jsx';
import Install from './components/Install.jsx';
import Footer from './components/Footer.jsx';
import InstallDialog from './components/InstallDialog.jsx';

const THEME_KEY = 'bd-job-autofill-theme';

function initialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved === 'dark';
  } catch {
    /* localStorage can be unavailable in private modes */
  }
  return false;
}

export default function App() {
  const [dark, setDark] = useState(initialTheme);
  const [downloadTarget, setDownloadTarget] = useState(null);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = dark ? 'dark' : 'light';
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      /* ignore */
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#1a2320' : '#e7ece8');
  }, [dark]);

  // The download itself is a real <a download> link; this only opens the guide.
  const handleDownload = useCallback((target = 'chrome') => setDownloadTarget(target), []);

  const closeDialog = useCallback(() => setDownloadTarget(null), []);

  return (
    <div className="page">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Nav dark={dark} onToggleTheme={() => setDark((value) => !value)} />
      <main id="main">
        <Hero dark={dark} onDownload={handleDownload} />
        <Features dark={dark} />
        <HowItWorks dark={dark} />
        <Safety dark={dark} />
        <Gallery dark={dark} />
        <Portals dark={dark} />
        <Faq dark={dark} />
        <Install dark={dark} onDownload={handleDownload} />
      </main>
      <Footer dark={dark} />
      <InstallDialog
        dark={dark}
        target={downloadTarget}
        onClose={closeDialog}
        onDownload={handleDownload}
      />
    </div>
  );
}
