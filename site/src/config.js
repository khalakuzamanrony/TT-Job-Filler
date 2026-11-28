/**
 * Repository links are never hard-coded to a guessed URL.
 * Set VITE_REPO_URL at build time (the Pages workflow does this), or let the
 * page infer it when served from `<user>.github.io/<repo>/`.
 */
const normalizeRepoUrl = (value) =>
  (value || '').trim().replace(/\/+$/, '').replace(/\.git$/, '');

const envUrl = normalizeRepoUrl(import.meta.env.VITE_REPO_URL);

function repoFromGitHubPages() {
  if (typeof window === 'undefined') return '';
  const host = window.location.hostname;
  if (!host.endsWith('.github.io')) return '';
  const owner = host.slice(0, -'.github.io'.length);
  const repo = window.location.pathname.split('/').filter(Boolean)[0];
  if (!owner || !repo) return '';
  return normalizeRepoUrl(`https://github.com/${owner}/${repo}`);
}

export const REPO_URL = envUrl || repoFromGitHubPages();
export const RELEASES_URL = REPO_URL ? `${REPO_URL}/releases/latest` : '';
export const ISSUES_URL = REPO_URL ? `${REPO_URL}/issues` : '';

export function repoFileUrl(path) {
  return REPO_URL ? `${REPO_URL}/blob/main/${path}` : '';
}
