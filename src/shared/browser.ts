/**
 * Minimal cross-browser WebExtension wrapper.
 *
 * Firefox exposes a promise-based `browser` namespace; Chrome/Edge/Brave/Opera
 * expose `chrome` whose MV3 APIs return promises when called without callbacks.
 * Everything in the extension goes through this module instead of globals.
 */

export interface StorageAreaLike {
  get(keys: string | string[] | null): Promise<Record<string, unknown>>;
  set(items: Record<string, unknown>): Promise<void>;
  remove(keys: string | string[]): Promise<void>;
}

export interface TabLike {
  id?: number;
  url?: string;
}

export interface ExtensionApi {
  runtime: {
    id?: string;
    lastError?: { message?: string };
    getURL(path: string): string;
    sendMessage(message: unknown): Promise<unknown>;
    openOptionsPage(): Promise<void>;
    onInstalled?: {
      addListener(listener: (details: { reason: string }) => void): void;
    };
    onMessage: {
      addListener(
        listener: (
          message: unknown,
          sender: unknown,
          sendResponse: (response: unknown) => void,
        ) => boolean | void,
      ): void;
    };
  };
  storage?: { local?: StorageAreaLike };
  tabs?: {
    query(query: Record<string, unknown>): Promise<TabLike[]>;
    sendMessage(tabId: number, message: unknown): Promise<unknown>;
    create(properties: Record<string, unknown>): Promise<unknown>;
  };
  permissions?: {
    contains(permissions: Record<string, unknown>): Promise<boolean>;
  };
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const globalScope = globalThis as any;

function detectApi(): ExtensionApi | undefined {
  const candidate: ExtensionApi | undefined =
    globalScope.browser?.runtime?.getURL ? globalScope.browser : globalScope.chrome;
  return candidate?.runtime?.getURL ? candidate : undefined;
}

/**
 * Local development / test fallback. It never reaches a network or a browser
 * API, so modules that only need types or storage keep working in Node.
 */
function stubApi(): ExtensionApi {
  return {
    runtime: {
      id: 'unavailable',
      getURL: (path: string) => path,
      sendMessage: async () => undefined,
      openOptionsPage: async () => undefined,
      onMessage: { addListener: () => undefined },
    },
  };
}

export const ext: ExtensionApi = detectApi() ?? stubApi();

export const isFirefox = /Firefox\//.test(
  typeof navigator !== 'undefined' ? navigator.userAgent : '',
);

/** `storage.local` access with a small in-memory fallback for tests. */
export class MemoryArea implements StorageAreaLike {
  private data = new Map<string, unknown>();
  async get(keys: string | string[] | null): Promise<Record<string, unknown>> {
    const list = keys === null ? [...this.data.keys()] : Array.isArray(keys) ? keys : [keys];
    const out: Record<string, unknown> = {};
    for (const key of list) {
      if (this.data.has(key)) out[key] = this.data.get(key);
    }
    return out;
  }
  async set(items: Record<string, unknown>): Promise<void> {
    for (const [key, value] of Object.entries(items)) {
      this.data.set(key, structuredClone(value));
    }
  }
  async remove(keys: string | string[]): Promise<void> {
    for (const key of Array.isArray(keys) ? keys : [keys]) this.data.delete(key);
  }
}

const fallbackArea = new MemoryArea();

export function localArea(): StorageAreaLike {
  return ext.storage?.local ?? fallbackArea;
}

export function hasStorageApi(): boolean {
  return Boolean(ext.storage?.local);
}

export function createMemoryArea(): StorageAreaLike {
  return new MemoryArea();
}

export interface Unsubscribe {
  (): void;
}

/**
 * Register a typed message handler. A returned promise is sent as the response.
 */
export function onRuntimeMessage<T>(
  handler: (message: unknown) => Promise<T> | T | undefined,
): Unsubscribe {
  const listener = (
    message: unknown,
    _sender: unknown,
    sendResponse: (response: unknown) => void,
  ): boolean | void => {
    let result: Promise<T> | T | undefined;
    try {
      result = handler(message);
    } catch {
      sendResponse({ ok: false, error: 'handler_failed' });
      return false;
    }
    if (result && typeof (result as Promise<T>).then === 'function') {
      (result as Promise<T>).then(
        (value) => sendResponse(value),
        () => sendResponse({ ok: false, error: 'handler_failed' }),
      );
      return true;
    }
    if (result !== undefined) sendResponse(result);
    return false;
  };
  ext.runtime.onMessage.addListener(listener);
  return () => undefined;
}

export async function getActiveTab(): Promise<TabLike | undefined> {
  try {
    const tabs = (await ext.tabs?.query({ active: true, currentWindow: true })) ?? [];
    return tabs[0];
  } catch {
    return undefined;
  }
}

export async function sendToTab(tabId: number, message: unknown): Promise<unknown> {
  try {
    return await ext.tabs!.sendMessage(tabId, message);
  } catch {
    return undefined;
  }
}

export function extensionUrl(path: string): string {
  return ext.runtime.getURL(path);
}

export async function openProfilePage(hash?: string): Promise<void> {
  const url = `${extensionUrl('profile/profile.html')}${hash ? `#${hash}` : ''}`;
  if (ext.tabs?.create) {
    await ext.tabs.create({ url });
    return;
  }
  await ext.runtime.openOptionsPage();
}
