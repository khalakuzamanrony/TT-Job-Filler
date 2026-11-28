/**
 * Background service worker / background script.
 *
 * It has no profile logic and never touches page content. Its only job is
 * onboarding: open the profile page once after install so the user can create
 * their local profile. No data leaves the device.
 */
import { ext, extensionUrl } from '../shared/browser';

ext.runtime.onInstalled?.addListener((details) => {
  if (details.reason !== 'install') return;
  void ext.tabs?.create({ url: extensionUrl('profile/profile.html?welcome=1') });
});

ext.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message && typeof message === 'object' && (message as { type?: string }).type === 'OPEN_PROFILE') {
    void ext.tabs?.create({ url: extensionUrl('profile/profile.html') });
    sendResponse({ ok: true });
  }
  return false;
});
