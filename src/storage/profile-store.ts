import { localArea, type StorageAreaLike } from '../shared/browser';
import { DEFAULT_SETTINGS, type ApplicantProfile, type ProfileSettings } from '../shared/types';
import { createEmptyProfile, migrateProfile, touchProfile } from './defaults';

export const PROFILE_KEY = 'applicantProfile';
export const SETTINGS_KEY = 'settings';

export interface LoadedProfile {
  profile: ApplicantProfile;
  /** Set when stored bytes could not be interpreted; the profile is then empty. */
  issue?: 'invalid-stored-profile' | 'newer-schema';
}

/**
 * Local-only persistence. There is no network path in this module: profile data
 * never leaves the browser unless the user exports a backup file.
 */
export class ProfileStore {
  constructor(private readonly area: StorageAreaLike = localArea()) {}

  async load(): Promise<LoadedProfile> {
    return this.loadDetailed();
  }

  async loadDetailed(): Promise<LoadedProfile> {
    let raw: unknown;
    try {
      const stored = await this.area.get(PROFILE_KEY);
      raw = stored[PROFILE_KEY];
    } catch {
      return { profile: createEmptyProfile(), issue: 'invalid-stored-profile' };
    }
    if (raw === undefined || raw === null) return { profile: createEmptyProfile() };

    const profile = migrateProfile(raw);
    if (!profile) {
      const newer =
        typeof raw === 'object' &&
        raw !== null &&
        typeof (raw as { schemaVersion?: unknown }).schemaVersion === 'number' &&
        (raw as { schemaVersion: number }).schemaVersion > 1;
      return {
        profile: createEmptyProfile(),
        issue: newer ? 'newer-schema' : 'invalid-stored-profile',
      };
    }
    return { profile };
  }

  /** Save (validating/coercing) and return the stored profile. */
  async save(profile: ApplicantProfile): Promise<ApplicantProfile> {
    const clean = migrateProfile(touchProfile(profile)) ?? createEmptyProfile();
    await this.area.set({ [PROFILE_KEY]: clean });
    return clean;
  }

  async clear(): Promise<void> {
    await this.area.remove([PROFILE_KEY, SETTINGS_KEY]);
  }

  async loadSettings(): Promise<ProfileSettings> {
    try {
      const stored = await this.area.get(SETTINGS_KEY);
      const raw = stored[SETTINGS_KEY];
      if (raw && typeof raw === 'object') {
        const value = (raw as { preserveExistingValues?: unknown }).preserveExistingValues;
        if (typeof value === 'boolean') {
          return { preserveExistingValues: value };
        }
      }
    } catch {
      // fall through to defaults
    }
    return { ...DEFAULT_SETTINGS };
  }

  async saveSettings(settings: ProfileSettings): Promise<void> {
    await this.area.set({
      [SETTINGS_KEY]: { preserveExistingValues: Boolean(settings.preserveExistingValues) },
    });
  }
}

export const profileStore = new ProfileStore();
