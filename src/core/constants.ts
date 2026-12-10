export const DEFAULT_SETTINGS = {
  sound: true,
  music: true,
  graphics: 'medium' as const,
  animation: 'normal' as const,
  difficulty: 'medium' as const,
};

export const TIMING_CONTACT: Record<string, number> = {
  perfect: 0.95,
  good: 0.80,
  early: 0.55,
  late: 0.55,
  too_early: 0.25,
  too_late: 0.25,
  miss: 0.10,
};

export const TIMING_POWER: Record<string, number> = {
  perfect: 1.0,
  good: 0.85,
  early: 0.7,
  late: 0.75,
  too_early: 0.4,
  too_late: 0.45,
  miss: 0.1,
};

export const SHOT_BASE_POWER: Record<string, number> = {
  defend: 0.2,
  drive: 0.6,
  loft: 0.8,
  power: 1.0,
};

export const SHOT_ELEVATION: Record<string, number> = {
  defend: 0.1,
  drive: 0.25,
  loft: 0.85,
  power: 0.75,
};

export const DELIVERY_WICKET_MOD: Record<string, number> = {
  fast: 1.0,
  medium: 0.85,
  spin: 0.95,
  yorker: 1.35,
  bouncer: 1.15,
  swing: 1.1,
};

export const STORAGE_KEY = 'cricket_pro_settings';
