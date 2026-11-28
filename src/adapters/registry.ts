import type { DetectionResult, PageLocation, PortalAdapter } from './types';
import { ccbTeletalkAdapter } from './ccb-teletalk';

/**
 * Add new recruitment portals here. The engine, popup, and content script are
 * portal-agnostic and pick up new adapters from this list.
 */
export const adapters: PortalAdapter[] = [ccbTeletalkAdapter];

export function currentLocation(): PageLocation | undefined {
  if (typeof location === 'undefined') return undefined;
  return {
    hostname: location.hostname,
    pathname: location.pathname,
    href: location.href,
  };
}

export function findAdapter(location: PageLocation | undefined): PortalAdapter | undefined {
  if (!location) return undefined;
  return adapters.find((adapter) => adapter.matches(location));
}

export interface PortalDetection {
  adapter: PortalAdapter;
  result: DetectionResult;
}

export function detectPortal(
  doc: Document,
  location: PageLocation | undefined,
): PortalDetection | undefined {
  for (const adapter of adapters) {
    if (location && !adapter.matches(location)) continue;
    const result = adapter.detect(doc, location);
    if (result.detected) return { adapter, result };
  }
  return undefined;
}
