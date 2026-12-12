import type { CharacterId, RecordsMap, UserPreferences } from './types';

const RECORDS_KEY = 'crowdshift_records_v1';
const PREFS_KEY = 'crowdshift_prefs_v1';

const DEFAULT_RECORDS: RecordsMap = {
  nico: { bestScore: 0, bestWave: 0 },
  fyodor: { bestScore: 0, bestWave: 0 },
  aleftina: { bestScore: 0, bestWave: 0 },
};

const DEFAULT_PREFS: UserPreferences = {
  muted: false,
  showTouchControls: false,
};

export function loadRecords(): RecordsMap {
  if (typeof window === 'undefined') return { ...DEFAULT_RECORDS };
  try {
    const raw = window.localStorage.getItem(RECORDS_KEY);
    if (!raw) return { ...DEFAULT_RECORDS };
    const parsed = JSON.parse(raw) as Partial<RecordsMap>;
    return {
      nico: parsed.nico ?? { bestScore: 0, bestWave: 0 },
      fyodor: parsed.fyodor ?? { bestScore: 0, bestWave: 0 },
      aleftina: parsed.aleftina ?? { bestScore: 0, bestWave: 0 },
    };
  } catch {
    return { ...DEFAULT_RECORDS };
  }
}

export function saveRecordIfBetter(
  character: CharacterId,
  score: number,
  wave: number
): { records: RecordsMap; isNewBest: boolean } {
  const records = loadRecords();
  const prev = records[character];
  let isNewBest = false;

  if (score > prev.bestScore || wave > prev.bestWave) {
    isNewBest = score > prev.bestScore;
    records[character] = {
      bestScore: Math.max(prev.bestScore, score),
      bestWave: Math.max(prev.bestWave, wave),
    };
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(RECORDS_KEY, JSON.stringify(records));
      } catch {
        // ignore storage quota errors
      }
    }
  }

  return { records, isNewBest };
}

function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    Boolean(window.matchMedia?.('(pointer: coarse)').matches) ||
    navigator.maxTouchPoints > 0
  );
}

export function loadPreferences(): UserPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_PREFS };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) {
      return {
        muted: false,
        showTouchControls: detectTouchDevice(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      muted: Boolean(parsed.muted),
      showTouchControls:
        typeof parsed.showTouchControls === 'boolean'
          ? parsed.showTouchControls
          : detectTouchDevice(),
    };
  } catch {
    return {
      muted: false,
      showTouchControls: detectTouchDevice(),
    };
  }
}

export function savePreferences(prefs: UserPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}
