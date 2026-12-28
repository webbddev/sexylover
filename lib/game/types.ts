export type CharacterId = 'nico' | 'fyodor' | 'aleftina';

export type GamePhase =
  | 'TITLE_MENU'
  | 'PLAYING'
  | 'PAUSED'
  | 'WAVE_CLEAR'
  | 'GAME_OVER';

export type ProtectorLoadout = 'torch' | 'bow' | 'horse';

export type CrowdGender = 'female' | 'male';

export type CrowdMood =
  | 'chase'
  | 'flee'
  | 'panic'
  | 'frozen'
  | 'lured'
  | 'gasping'
  | 'dancing'
  | 'parted'
  | 'tagged';

export interface Vec2 {
  x: number;
  y: number;
}

export interface CrowdAgent {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gender: CrowdGender;
  mood: CrowdMood;
  moodTimer: number;
  animPhase: number;
  speedMult: number;
  scale: number;
  knockVx: number;
  knockVy: number;
  lureEligible: boolean;
  hitFlash: number;
  fallenTimer: number;
  slowTimer: number;
}

export interface ArrowProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  pierceLeft: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  kind:
    | 'heart'
    | 'ember'
    | 'dust'
    | 'spark'
    | 'ring'
    | 'note'
    | 'music'
    | 'cough'
    | 'pepper'
    | 'pop';
  size: number;
  color: string;
  text?: string;
}

export interface ArenaPickup {
  id: number;
  x: number;
  y: number;
  kind: 'heart' | 'coffee';
  life: number;
  maxLife: number;
}

export interface SpeechBubble {
  id: number;
  text: string;
  x: number;
  y: number;
  targetType: 'player' | 'aleftina' | 'crowd';
  targetId?: number;
  life: number;
  maxLife: number;
  accent?: 'red' | 'yellow' | 'orange' | 'ink';
}

export interface TerminatorEvent {
  active: boolean;
  elapsed: number;
  duration: number;
  sphereX: number;
  sphereY: number;
  bolts: Array<Array<Vec2>>;
}

export interface AbilityUiState {
  id: string;
  label: string;
  keyHint: string;
  cooldown: number;
  maxCooldown: number;
  active: boolean;
  activeRemaining: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  character: CharacterId;
  wave: number;
  score: number;
  waveTimer: number;
  waveDuration: number;
  health: number;
  maxHealth: number;
  quotaCurrent: number;
  quotaTarget: number;
  crowdCount: number;
  protectorLoadout: ProtectorLoadout;
  nicoArrived: boolean;
  horseMounted: boolean;
  terminatorActive: boolean;
  statusBanner: string | null;
  abilities: AbilityUiState[];
  isNewBest: boolean;
}

export interface HighScoreRecord {
  bestScore: number;
  bestWave: number;
}

export type RecordsMap = Record<CharacterId, HighScoreRecord>;

export interface UserPreferences {
  muted: boolean;
  showTouchControls: boolean;
}
