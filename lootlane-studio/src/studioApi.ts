import type { LootlaneStudioApi } from './types';

export type StudioRuntimeMode = 'electron' | 'unavailable';

export interface UnifiedStudioApi extends LootlaneStudioApi {
  mode: StudioRuntimeMode;
  uploadBrowserImage?: (
    folder: 'homepage' | 'rewards' | 'tasks' | 'offers' | 'events',
    file: File,
  ) => Promise<{ imagePath: string; assets: Record<string, string[]> }>;
}

export function resolveStudioImageSrc(
  rawPath: string | undefined | null,
  mode: StudioRuntimeMode,
): string | null {
  if (!rawPath) return null;
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/assets/') || trimmed.includes('..')) return null;
  if (mode === 'electron') {
    return `lootlane-asset://local${trimmed}`;
  }
  return trimmed;
}

export async function createStudioApi(): Promise<UnifiedStudioApi> {
  if (window.lootlaneStudio) {
    return {
      mode: 'electron',
      ...window.lootlaneStudio,
    };
  }

  return {
    mode: 'unavailable',
    getInitialState: async () => ({ projectRoot: null, files: null, assets: {} }),
    pickProject: async () => null,
    reloadProject: async () => ({ projectRoot: null, files: null, assets: {} }),
    saveFile: async () => {
      throw new Error('Open Lootlane Studio as the Windows desktop app to edit local files.');
    },
    importImage: async () => null,
    validateContent: async () => ({
      ok: false,
      report: null,
      rawOutput: 'Open Lootlane Studio as the Windows desktop app to validate local files.',
    }),
    buildSite: async () => ({
      ok: false,
      output: 'Open Lootlane Studio as the Windows desktop app to build the site.',
    }),
    openPreview: async () => ({ url: '' }),
    getPreviewUrl: async () => ({ url: '' }),
    openPreviewWindow: async () => ({ url: '' }),
    getSiteStatus: async () => ({ building: false, lastBuild: null }),
    onSiteUpdated: () => () => undefined,
    openDistFolder: async () => ({ path: '' }),
  };
}
