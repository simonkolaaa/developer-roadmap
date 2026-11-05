export type ArtPresetId =
  | 'CYBER_NEXUS'
  | 'ACID_TERMINAL'
  | 'SOLAR_OBSIDIAN'
  | 'CRYO_ETHEREAL';

export interface ArtDirectionConfig {
  preset: ArtPresetId;
  name: string;
  tagline: string;
  colors: {
    bg: string;
    surface: string;
    primary: string;
    secondary: string;
    accent: string;
    primaryRgb: [number, number, number];
    secondaryRgb: [number, number, number];
    accentRgb: [number, number, number];
  };
  shader: {
    enabled: boolean;
    speed: number;
    distortion: number;
    chromaticDispersion: number;
    gridIntensity: number;
    cursorForce: number;
  };
  editorial: {
    showFuiTelemetry: boolean;
    kineticSkewIntensity: number;
    filmGrainOpacity: number;
    cardTiltIntensity: number;
  };
}

export const ART_PRESETS: Record<ArtPresetId, ArtDirectionConfig> = {
  CYBER_NEXUS: {
    preset: 'CYBER_NEXUS',
    name: '01 // CYBER NEXUS',
    tagline: 'Bioluminescent Violet + Cyan & Acid Lime FUI',
    colors: {
      bg: '#030307',
      surface: '#0a0a14',
      primary: '#8b5cf6',
      secondary: '#06b6d4',
      accent: '#d4ff00',
      primaryRgb: [0.545, 0.361, 0.965],
      secondaryRgb: [0.024, 0.714, 0.831],
      accentRgb: [0.831, 1.0, 0.0],
    },
    shader: {
      enabled: true,
      speed: 0.65,
      distortion: 1.35,
      chromaticDispersion: 0.45,
      gridIntensity: 0.25,
      cursorForce: 1.4,
    },
    editorial: {
      showFuiTelemetry: true,
      kineticSkewIntensity: 1.0,
      filmGrainOpacity: 0.04,
      cardTiltIntensity: 1.0,
    },
  },
  ACID_TERMINAL: {
    preset: 'ACID_TERMINAL',
    name: '02 // ACID BRUTALISM',
    tagline: 'High-ContrastVolt Lime, Emerald & Raw Monochrome',
    colors: {
      bg: '#020403',
      surface: '#070d0a',
      primary: '#ccff00',
      secondary: '#10b981',
      accent: '#ffffff',
      primaryRgb: [0.8, 1.0, 0.0],
      secondaryRgb: [0.063, 0.725, 0.506],
      accentRgb: [1.0, 1.0, 1.0],
    },
    shader: {
      enabled: true,
      speed: 0.85,
      distortion: 1.7,
      chromaticDispersion: 0.6,
      gridIntensity: 0.4,
      cursorForce: 1.8,
    },
    editorial: {
      showFuiTelemetry: true,
      kineticSkewIntensity: 1.3,
      filmGrainOpacity: 0.055,
      cardTiltIntensity: 1.2,
    },
  },
  SOLAR_OBSIDIAN: {
    preset: 'SOLAR_OBSIDIAN',
    name: '03 // SOLAR OBSIDIAN',
    tagline: 'Deep Volcanic Obsidian, Hyper Crimson & Molten Gold',
    colors: {
      bg: '#060304',
      surface: '#12080b',
      primary: '#f43f5e',
      secondary: '#f59e0b',
      accent: '#38bdf8',
      primaryRgb: [0.957, 0.247, 0.369],
      secondaryRgb: [0.961, 0.62, 0.043],
      accentRgb: [0.22, 0.741, 0.973],
    },
    shader: {
      enabled: true,
      speed: 0.55,
      distortion: 1.2,
      chromaticDispersion: 0.35,
      gridIntensity: 0.2,
      cursorForce: 1.3,
    },
    editorial: {
      showFuiTelemetry: true,
      kineticSkewIntensity: 0.9,
      filmGrainOpacity: 0.04,
      cardTiltIntensity: 1.0,
    },
  },
  CRYO_ETHEREAL: {
    preset: 'CRYO_ETHEREAL',
    name: '04 // CRYO ARCHIVE',
    tagline: 'Glacial Cyan, Indigo Plasma & Prismatic Silver',
    colors: {
      bg: '#02050a',
      surface: '#07101e',
      primary: '#38bdf8',
      secondary: '#6366f1',
      accent: '#2dd4bf',
      primaryRgb: [0.22, 0.741, 0.973],
      secondaryRgb: [0.388, 0.4, 0.945],
      accentRgb: [0.176, 0.831, 0.749],
    },
    shader: {
      enabled: true,
      speed: 0.45,
      distortion: 1.0,
      chromaticDispersion: 0.3,
      gridIntensity: 0.3,
      cursorForce: 1.2,
    },
    editorial: {
      showFuiTelemetry: true,
      kineticSkewIntensity: 0.8,
      filmGrainOpacity: 0.03,
      cardTiltIntensity: 0.85,
    },
  },
};

export const ART_STORAGE_KEY = 'simonkola_art_direction_v1';
export const ART_CHANGE_EVENT = 'simonkola:art-direction-change';

export function getActiveArtDirection(): ArtDirectionConfig {
  if (typeof window === 'undefined') {
    return ART_PRESETS.CYBER_NEXUS;
  }
  try {
    const raw = window.localStorage.getItem(ART_STORAGE_KEY);
    if (!raw) return ART_PRESETS.CYBER_NEXUS;
    const parsed = JSON.parse(raw) as Partial<ArtDirectionConfig>;
    const base =
      parsed.preset && ART_PRESETS[parsed.preset]
        ? ART_PRESETS[parsed.preset]
        : ART_PRESETS.CYBER_NEXUS;
    return {
      ...base,
      ...parsed,
      colors: { ...base.colors, ...(parsed.colors || {}) },
      shader: { ...base.shader, ...(parsed.shader || {}) },
      editorial: { ...base.editorial, ...(parsed.editorial || {}) },
    };
  } catch {
    return ART_PRESETS.CYBER_NEXUS;
  }
}

export function applyArtDirectionToDOM(config: ArtDirectionConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--ad-bg', config.colors.bg);
  root.style.setProperty('--ad-surface', config.colors.surface);
  root.style.setProperty('--ad-primary', config.colors.primary);
  root.style.setProperty('--ad-secondary', config.colors.secondary);
  root.style.setProperty('--ad-accent', config.colors.accent);
  root.style.setProperty(
    '--ad-grain-opacity',
    String(config.editorial.filmGrainOpacity)
  );
  root.dataset.artPreset = config.preset;
  root.dataset.fuiTelemetry = config.editorial.showFuiTelemetry
    ? 'true'
    : 'false';
}

export function saveAndBroadcastArtDirection(config: ArtDirectionConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ART_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage quota errors
  }
  applyArtDirectionToDOM(config);
  window.dispatchEvent(
    new CustomEvent<ArtDirectionConfig>(ART_CHANGE_EVENT, { detail: config })
  );
}

