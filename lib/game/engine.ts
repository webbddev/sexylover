import { renderArena, type RenderState } from './renderer';
import { soundEngine } from './sound';
import { saveRecordIfBetter } from './storage';
import type {
  AbilityUiState,
  ArenaPickup,
  ArrowProjectile,
  CharacterId,
  CrowdAgent,
  GamePhase,
  HudSnapshot,
  Particle,
  ProtectorLoadout,
  SpeechBubble,
  TerminatorEvent,
} from './types';

const ARENA_PADDING = 28;
const CELL_SIZE = 44;

export class CrowdGameEngine {
  private width = 960;
  private height = 600;
  private phase: GamePhase = 'TITLE_MENU';
  private character: CharacterId = 'nico';
  private wave = 1;
  private score = 0;
  private waveTimer = 25;
  private waveDuration = 25;
  private health = 5;
  private maxHealth = 5;
  private quotaCurrent = 0;
  private quotaTarget = 12;
  private isNewBest = false;
  private statusBanner: string | null = null;
  private statusBannerTimer = 0;
  private time = 0;

  // Player state
  private px = 480;
  private py = 300;
  private pvx = 0;
  private pvy = 0;
  private facingX = 1;
  private facingY = 0;
  private pAnimPhase = 0;
  private jumpZ = 0;
  private jumpTimer = 0;
  private shoveFlash = 0;
  private wolfTimer = 0;
  private loveTimer = 0;
  private shortsOffTimer = 0;
  private throwNotesTimer = 0;
  private dashTimer = 0;
  private torchSwingTimer = 0;
  private kickTimer = 0;
  private kettlebellTimer = 0;
  private kettlebellSfxTimer = 0;
  private coughTimer = 0;
  private coughPuffTimer = 0;
  private serenadeTimer = 0;
  private serenadeStrumTimer = 0;
  private clubTimer = 0;
  private pepperSprayTimer = 0;
  private pepperAngle = 0;
  private handbagTimer = 0;
  private speedBoostTimer = 0;
  private shoutTimer = 0;
  private invulnTimer = 0;
  private horseMounted = false;
  private protectorLoadout: ProtectorLoadout = 'torch';

  // Cooldowns & combos
  private cd1 = 0;
  private cd2 = 0;
  private cd3 = 0;
  private cd4 = 0;
  private cd5 = 0;
  private cd6 = 0;
  private cd7 = 0;
  private bowShootCd = 0;
  private fyodorLureGrace = 0;
  private holdPrimaryAttack = false;
  private comboCount = 0;
  private comboTimer = 0;

  // Aleftina AI companion state
  private ax = 480;
  private ay = 300;
  private avx = 0;
  private avy = 0;
  private aAnimPhase = 0;
  private aInvuln = 0;
  private aPanicTargetX = 480;
  private aPanicTargetY = 300;
  private aPanicSwitchTimer = 0;

  // Aleftina 3s intro + Terminator entrance
  private nicoArrived = true;
  private openingSoloTimer = 0;
  private terminator: TerminatorEvent = {
    active: false,
    elapsed: 0,
    duration: 1.85,
    sphereX: 480,
    sphereY: 300,
    bolts: [],
  };

  // Ambient timers
  private periodicShoutTimer = 4.2;
  private femaleShoutTimer = 3.0;
  private shriekCooldown = 0;
  private shakeTimer = 0;
  private shakeMag = 0;

  // Entities
  private crowd: CrowdAgent[] = [];
  private arrows: ArrowProjectile[] = [];
  private particles: Particle[] = [];
  private pickups: ArenaPickup[] = [];
  private pickupSpawnTimer = 7.0;
  private bubbles: SpeechBubble[] = [];
  private nextId = 1;

  // Input state
  private keys = new Set<string>();
  private virtualMove = { x: 0, y: 0 };
  private pointerAim: { x: number; y: number; active: boolean } = {
    x: 0,
    y: 0,
    active: false,
  };

  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private hudSyncTimer = 0;

  constructor(onHudUpdate: (snapshot: HudSnapshot) => void) {
    this.onHudUpdate = onHudUpdate;
  }

  public setArenaSize(width: number, height: number) {
    this.width = Math.max(280, width);
    this.height = Math.max(260, height);
    this.px = Math.min(this.width - ARENA_PADDING, Math.max(ARENA_PADDING, this.px));
    this.py = Math.min(this.height - ARENA_PADDING, Math.max(ARENA_PADDING, this.py));
    this.ax = Math.min(this.width - ARENA_PADDING, Math.max(ARENA_PADDING, this.ax));
    this.ay = Math.min(this.height - ARENA_PADDING, Math.max(ARENA_PADDING, this.ay));
  }

  public getPhase(): GamePhase {
    return this.phase;
  }

  public startNewGame(
    character: CharacterId,
    startingLoadout: ProtectorLoadout = 'torch'
  ) {
    this.character = character;
    this.protectorLoadout = startingLoadout;
    this.horseMounted = startingLoadout === 'horse' && character === 'aleftina';
    this.wave = 1;
    this.score = 0;
    this.isNewBest = false;
    this.phase = 'PLAYING';
    if (character === 'nico') {
      soundEngine.preloadWolfHowl();
    } else if (character === 'fyodor') {
      soundEngine.preloadSerenadeMusic();
      soundEngine.preloadLoveTalkAudio();
      soundEngine.preloadClubMusic();
      soundEngine.preloadShortsGong();
    }
    this.setupWave(1);
    this.emitHud();
  }

  public nextWave() {
    if (this.phase !== 'WAVE_CLEAR') return;
    this.wave += 1;
    this.phase = 'PLAYING';
    this.setupWave(this.wave);
    this.emitHud();
  }

  public togglePause() {
    if (this.phase === 'PLAYING') {
      this.phase = 'PAUSED';
      soundEngine.pauseSerenadeMusic();
      soundEngine.pauseLoveTalkAudio();
      soundEngine.pauseClubMusic();
      soundEngine.pauseShortsGong();
      soundEngine.pauseWolfHowl();
      this.emitHud();
    } else if (this.phase === 'PAUSED') {
      this.phase = 'PLAYING';
      soundEngine.resumeSerenadeMusic();
      soundEngine.resumeLoveTalkAudio();
      soundEngine.resumeClubMusic();
      soundEngine.resumeShortsGong();
      soundEngine.resumeWolfHowl();
      this.emitHud();
    }
  }

  public returnToMenu() {
    this.phase = 'TITLE_MENU';
    this.keys.clear();
    this.virtualMove = { x: 0, y: 0 };
    this.holdPrimaryAttack = false;
    soundEngine.stopSerenadeMusic();
    soundEngine.stopLoveTalkAudio();
    soundEngine.stopClubMusic();
    soundEngine.stopShortsGong();
    soundEngine.stopWolfHowl();
    this.emitHud();
  }

  public setKey(code: string, down: boolean) {
    if (down) {
      if (!this.keys.has(code)) {
        this.keys.add(code);
        this.handleKeyPress(code);
      }
    } else {
      this.keys.delete(code);
    }
  }

  public setVirtualMove(x: number, y: number) {
    this.virtualMove.x = x;
    this.virtualMove.y = y;
  }

  public setPointerAim(x: number, y: number, active: boolean) {
    this.pointerAim = { x, y, active };
  }

  public setHoldPrimaryAttack(held: boolean) {
    this.holdPrimaryAttack = held;
  }

  public selectProtectorLoadout(loadout: ProtectorLoadout) {
    if (this.character !== 'aleftina' || !this.nicoArrived) return;
    this.protectorLoadout = loadout;
    if (loadout === 'horse') {
      if (!this.horseMounted) {
        this.horseMounted = true;
        soundEngine.playHorseGallop();
        this.spawnBubble('Yeehaw! Hop on!', this.px, this.py - 56, 'player', undefined, 'orange');
        this.spawnBubble(
          'Niko, honey! I love you and your money!',
          this.ax,
          this.ay - 48,
          'player',
          undefined,
          'yellow'
        );
      }
    } else {
      if (this.horseMounted) {
        this.horseMounted = false;
        this.ax = Math.min(this.width - 40, this.px + 28);
        this.ay = this.py + 8;
      }
      if (loadout === 'torch') {
        this.spawnBubble('Fire stick ready!', this.px, this.py - 54, 'player', undefined, 'orange');
      } else {
        this.pointerAim.active = false;
        this.spawnBubble('Bow drawn!', this.px, this.py - 54, 'player', undefined, 'ink');
      }
    }
    this.emitHud();
  }

  public triggerAbility(slot: 1 | 2 | 3 | 4 | 5 | 6 | 7) {
    if (this.phase !== 'PLAYING') return;
    if (this.character === 'aleftina') {
      if (this.terminator.active) return;
      if (!this.nicoArrived && slot <= 4) return;
    }

    if (this.character === 'nico') {
      if (slot === 1 && this.jumpTimer <= 0) {
        // Constant Vault Jump over heads (no cooldown!)
        this.jumpTimer = 0.56;
        this.cd1 = 0;
        soundEngine.playJump();
        this.spawnDust(this.px, this.py, 7);
      } else if (slot === 2 && this.cd2 <= 0) {
        // Muscular Shove
        this.cd2 = 3.2;
        this.shoveFlash = 0.35;
        this.triggerShake(0.2, 6);
        soundEngine.playShove();
        this.pushCrowdRadial(this.px, this.py, 145, 420);
        this.spawnBubble(
          'Back off, you bitches!',
          this.px,
          this.py - 58,
          'player',
          undefined,
          'orange'
        );
      } else if (slot === 3 && this.cd3 <= 0) {
        // Wolf Transform & Howl (6 seconds with attached wolf roar sound)
        this.cd3 = 8.5;
        this.wolfTimer = 6.0;
        this.triggerShake(0.35, 7);
        soundEngine.playWolfRoar();
        this.particles.push({
          x: this.px,
          y: this.py - 18,
          vx: 0,
          vy: 0,
          life: 0.55,
          maxLife: 0.55,
          kind: 'ring',
          size: 26,
          color: '#F97316',
        });
        this.spawnBubble('AWOOOOO!!', this.px, this.py - 54, 'player', undefined, 'orange');
        // Scatter female crowd away in terror for the duration of the wolf effect
        let shrieked = 0;
        for (const agent of this.crowd) {
          agent.mood = 'panic';
          agent.moodTimer = 6.0;
          if (shrieked < 4 && Math.random() < 0.08) {
            shrieked++;
            this.spawnBubble(
              Math.random() < 0.5 ? 'EEP! A WOLF!' : 'RUN!',
              agent.x,
              agent.y - 44,
              'crowd',
              agent.id,
              'red'
            );
          }
        }
        soundEngine.playShriek();
      } else if (slot === 4 && this.cd4 <= 0) {
        // U-key Superpower: Mad shout that freezes half the crowd and scatters the rest!
        this.cd4 = 7.0;
        this.triggerShake(0.3, 7);
        soundEngine.playShout();
        this.particles.push({
          x: this.px,
          y: this.py - 20,
          vx: 0,
          vy: 0,
          life: 0.5,
          maxLife: 0.5,
          kind: 'ring',
          size: 28,
          color: '#0369A1',
        });
        this.spawnBubble(
          'Back off, you bitches! I have Aleftina!',
          this.px,
          this.py - 60,
          'player',
          undefined,
          'orange'
        );
        let frozenCount = 0;
        let panicCount = 0;
        for (const agent of this.crowd) {
          if (Math.random() < 0.5) {
            agent.mood = 'frozen';
            agent.moodTimer = 2.8;
            agent.vx = 0;
            agent.vy = 0;
            if (frozenCount < 2 && Math.random() < 0.14) {
              frozenCount++;
              this.spawnBubble(
                'WAIT... ALEFTINA?!',
                agent.x,
                agent.y - 44,
                'crowd',
                agent.id,
                'ink'
              );
            }
          } else {
            agent.mood = 'panic';
            agent.moodTimer = 2.8;
            if (panicCount < 2 && Math.random() < 0.14) {
              panicCount++;
              this.spawnBubble(
                'EEP! RUN AWAY!',
                agent.x,
                agent.y - 44,
                'crowd',
                agent.id,
                'red'
              );
            }
          }
        }
        soundEngine.playShriek();
      } else if (slot === 5 && this.cd5 <= 0) {
        // F-key Kick: kick female ladies away from Niko
        this.cd5 = 1.6;
        this.kickTimer = 0.28;
        this.triggerShake(0.18, 5);
        soundEngine.playShove();
        this.pushCrowdRadial(this.px, this.py, 138, 490);
        this.spawnDust(this.px, this.py, 6);
        this.spawnBubble('HYAH!', this.px, this.py - 56, 'player', undefined, 'orange');
      } else if (slot === 6 && this.cd6 <= 0) {
        // G-key Superpower: 3-second Kettlebell Swing throwing nearby female characters away!
        this.cd6 = 8.0;
        this.kettlebellTimer = 3.0;
        this.kettlebellSfxTimer = 0.35;
        this.triggerShake(0.22, 6);
        soundEngine.playKettlebellSwing();
        this.spawnDust(this.px, this.py, 8);
      } else if (slot === 7 && this.cd7 <= 0) {
        // H-key Superpower: Coughing Fit! Ladies panic & flee screaming!
        this.cd7 = 8.5;
        this.coughTimer = 2.8;
        this.coughPuffTimer = 0.42;
        this.triggerShake(0.2, 5);
        soundEngine.playCoughingFit();
        soundEngine.playShriek();
        this.spawnBubble('*COUGH! COUGH!*', this.px, this.py - 58, 'player', undefined, 'orange');
        this.spawnCoughPuffs(this.px, this.py - 34, 8);

        let scared = 0;
        let shouted = 0;
        const phrases = ["EW! HE'S SICK!", "RUN! HE'S COUGHING!", 'AAAH!'];
        for (const agent of this.crowd) {
          const dx = agent.x - this.px;
          const dy = agent.y - this.py;
          const d = Math.hypot(dx, dy);
          if (d < 270) {
            const nx = d > 1 ? dx / d : Math.cos(Math.random() * Math.PI * 2);
            const ny = d > 1 ? dy / d : Math.sin(Math.random() * Math.PI * 2);
            agent.mood = 'panic';
            agent.moodTimer = 3.2;
            agent.knockVx += nx * 240;
            agent.knockVy += ny * 240;
            scared++;
            if (shouted < 3 && Math.random() < 0.18) {
              this.spawnBubble(
                phrases[shouted % phrases.length],
                agent.x,
                agent.y - 44,
                'crowd',
                agent.id,
                'red'
              );
              shouted++;
            }
          }
        }
        if (scared > 0) {
          this.registerComboHit(this.px, this.py - 46, scared * 18, scared, 'COUGH PANIC!');
        }
      }
    } else if (this.character === 'fyodor') {
      if (slot === 1 && this.cd1 <= 0) {
        // Romantic Dash
        this.cd1 = 2.0;
        this.dashTimer = 0.48;
        soundEngine.playDash();
        this.spawnDust(this.px, this.py, 8);
      } else if (slot === 2 && this.cd2 <= 0) {
        // Talk About Love (6 seconds with attached gibberish audio, persists while moving)
        this.cd2 = 6.5;
        this.loveTimer = 6.0;
        this.fyodorLureGrace = 0.65;
        soundEngine.startLoveTalkAudio();
        const loveLines = [
          'Bloo-ba-shmoo-la-amore!',
          'My heart aches for love...',
          'I need sex!',
        ];
        this.spawnBubble(
          loveLines[Math.floor(Math.random() * loveLines.length)],
          this.px,
          this.py - 56,
          'player',
          undefined,
          'red'
        );
        // Lure a moderate subset of ladies closer into a reachable ring (not touching!)
        for (const agent of this.crowd) {
          if (agent.mood === 'tagged') continue;
          const d = Math.hypot(agent.x - this.px, agent.y - this.py);
          if (d < 370 && Math.random() < 0.48) {
            agent.mood = 'lured';
            agent.moodTimer = 5.5;
          }
        }
      } else if (slot === 3 && this.cd3 <= 0) {
        // Take Off Shorts!
        this.cd3 = 6.8;
        this.shortsOffTimer = 3.5;
        this.fyodorLureGrace = 0.65;
        this.cancelLoveTalk();
        soundEngine.playShortsSnap();
        soundEngine.playShortsGong();
        this.spawnBubble(
          'Behold! No shorts!',
          this.px,
          this.py - 56,
          'player',
          undefined,
          'red'
        );
        const gaspingLadies: CrowdAgent[] = [];
        for (const agent of this.crowd) {
          if (agent.mood === 'tagged') continue;
          const d = Math.hypot(agent.x - this.px, agent.y - this.py);
          if (d < 390 && Math.random() < 0.52) {
            agent.mood = 'gasping';
            agent.moodTimer = 3.2;
            gaspingLadies.push(agent);
          }
        }
        if (gaspingLadies.length > 0) {
          gaspingLadies.sort(
            (a, b) =>
              Math.hypot(a.x - this.px, a.y - this.py) -
              Math.hypot(b.x - this.px, b.y - this.py)
          );
          const phrases = [
            'Mamma miaaa, que cazzo!',
            'Возьми меня первой!',
            'Вот это аппарат!',
            'Колбаса из Rogob отдыхает!',
          ];
          const count = Math.min(phrases.length, gaspingLadies.length);
          for (let i = 0; i < count; i++) {
            const speaker = gaspingLadies[i];
            this.spawnBubble(
              phrases[i],
              speaker.x,
              speaker.y - 46,
              'crowd',
              speaker.id,
              'red'
            );
          }
        }
      } else if (slot === 4 && this.cd4 <= 0) {
        // M-key Superpower: Throw notes into the air so female characters get closer!
        this.cd4 = 6.5;
        this.throwNotesTimer = 3.0;
        this.fyodorLureGrace = 0.72;
        this.cancelLoveTalk();
        soundEngine.playThrowNotes();
        this.spawnBubble(
          'Catch these notes!',
          this.px,
          this.py - 56,
          'player',
          undefined,
          'yellow'
        );
        // Burst of fluttering notes into the air
        for (let i = 0; i < 16; i++) {
          this.particles.push({
            x: this.px + (Math.random() - 0.5) * 28,
            y: this.py - 34,
            vx: (Math.random() - 0.5) * 140,
            vy: -120 - Math.random() * 90,
            life: 1.4,
            maxLife: 1.4,
            kind: 'note',
            size: 7 + Math.random() * 2,
            color: '#DCFCE7',
          });
        }
        let reacted = 0;
        for (const agent of this.crowd) {
          if (agent.mood === 'tagged') continue;
          const d = Math.hypot(agent.x - this.px, agent.y - this.py);
          if (d < 400 && Math.random() < 0.55) {
            agent.mood = 'lured';
            agent.moodTimer = 3.2;
            if (reacted < 3 && Math.random() < 0.14) {
              reacted++;
              this.spawnBubble(
                Math.random() < 0.5 ? 'Ooh, notes!' : 'For me?!',
                agent.x,
                agent.y - 44,
                'crowd',
                agent.id,
                'yellow'
              );
            }
          }
        }
      } else if (slot === 5 && this.cd5 <= 0) {
        // L-key Superpower: Love Serenade — Fyodor pulls out and plays the guitar for 7s with music!
        this.cd5 = 7.5;
        this.serenadeTimer = 7.0;
        this.serenadeStrumTimer = 0;
        this.fyodorLureGrace = 0.78;
        this.cancelLoveTalk();
        soundEngine.startSerenadeMusic();
        this.spawnBubble(
          '♪ Serenade for my love! ♪',
          this.px,
          this.py - 58,
          'player',
          undefined,
          'red'
        );
        for (let i = 0; i < 8; i++) {
          this.particles.push({
            x: this.px + (Math.random() - 0.5) * 28,
            y: this.py - 32,
            vx: (Math.random() - 0.5) * 85,
            vy: -55 - Math.random() * 55,
            life: 1.2,
            maxLife: 1.2,
            kind: 'music',
            size: 11,
            color: i % 2 === 0 ? '#E11D48' : '#141414',
          });
        }
        let charmed = 0;
        for (const agent of this.crowd) {
          if (agent.mood === 'tagged') continue;
          const d = Math.hypot(agent.x - this.px, agent.y - this.py);
          if (d < 440 && Math.random() < 0.62) {
            agent.mood = 'lured';
            agent.moodTimer = 6.5;
            if (charmed < 3 && Math.random() < 0.16) {
              charmed++;
              this.spawnBubble(
                Math.random() < 0.5 ? 'Play it again! ♪' : 'Ooh, guitar!',
                agent.x,
                agent.y - 44,
                'crowd',
                agent.id,
                'red'
              );
            }
          }
        }
      } else if (slot === 6 && this.cd6 <= 0) {
        // N-key Superpower: Club Fever — Dance floor, mirror ball, club beat, all ladies dance!
        this.cd6 = 8.5;
        this.clubTimer = 6.0;
        this.fyodorLureGrace = 1.1;
        this.cancelLoveTalk();
        this.serenadeTimer = 0;
        soundEngine.stopSerenadeMusic();
        soundEngine.startClubMusic();
        this.triggerShake(0.22, 4.5);
        this.spawnBubble(
          '♪ Welcome to the club! ♪',
          this.px,
          this.py - 58,
          'player',
          undefined,
          'yellow'
        );
        const confettiColors = ['#F43F5E', '#22D3EE', '#FACC15', '#A855F7', '#4ADE80'];
        for (let i = 0; i < 18; i++) {
          const ang = (Math.PI * 2 * i) / 18 + Math.random() * 0.25;
          const spd = 75 + Math.random() * 145;
          this.particles.push({
            x: this.px,
            y: this.py - 28,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 45,
            life: 1.15 + Math.random() * 0.4,
            maxLife: 1.55,
            kind: i % 3 === 0 ? 'music' : 'spark',
            size: i % 3 === 0 ? 11 : 5 + Math.random() * 3,
            color: confettiColors[i % confettiColors.length],
          });
        }
        const clubLines = [
          "Бля, это I'm losing it - Fisher!",
          'WAIT... MY JAM! ♪',
          'DISCO TIME!',
          'SHAKE IT!',
        ];
        const dancingLadies: CrowdAgent[] = [];
        for (const agent of this.crowd) {
          if (agent.mood === 'tagged') continue;
          agent.mood = 'dancing';
          agent.moodTimer = 6.0;
          dancingLadies.push(agent);
        }
        if (dancingLadies.length > 0) {
          dancingLadies.sort(
            (a, b) =>
              Math.hypot(a.x - this.px, a.y - this.py) -
              Math.hypot(b.x - this.px, b.y - this.py)
          );
          const count = Math.min(clubLines.length, dancingLadies.length);
          for (let i = 0; i < count; i++) {
            const speaker = dancingLadies[i];
            this.spawnBubble(
              clubLines[i],
              speaker.x,
              speaker.y - 46,
              'crowd',
              speaker.id,
              i % 2 === 0 ? 'yellow' : 'red'
            );
          }
        }
      }
    } else if (this.character === 'aleftina') {
      if (slot === 1) {
        // Primary attack depends on active loadout (Torch / Bow / Horse+Bow)
        if (this.protectorLoadout === 'torch' && this.torchSwingTimer <= 0) {
          // Constant fire stick swinging (zero cooldown!)
          this.cd1 = 0;
          this.torchSwingTimer = 0.28;
          this.triggerShake(0.14, 4.5);
          soundEngine.playTorchWhoosh();
          this.pushCrowdRadial(this.px, this.py, 165, 480, true);
          for (let i = 0; i < 12; i++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 85 + Math.random() * 145;
            this.particles.push({
              x: this.px + Math.cos(ang) * 18,
              y: this.py - 20 + Math.sin(ang) * 18,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 20,
              life: 0.42,
              maxLife: 0.42,
              kind: 'ember',
              size: 4 + Math.random() * 3,
              color: Math.random() < 0.5 ? '#F97316' : '#FACC15',
            });
          }
        } else if (
          (this.protectorLoadout === 'bow' || this.horseMounted) &&
          this.bowShootCd <= 0
        ) {
          this.fireArrowVolley();
        }
      } else if (slot === 2 && this.cd2 <= 0) {
        // Shout: "Back off bitches, I have Aleftina" -> crowd parts for 2 seconds!
        this.cd2 = 6.5;
        this.shoutTimer = 2.0;
        this.triggerShake(0.22, 6);
        soundEngine.playShout();
        this.spawnBubble(
          'Back off bitches, I have Aleftina!',
          this.px,
          this.py - 62,
          'player',
          undefined,
          'orange'
        );
        for (const agent of this.crowd) {
          agent.mood = 'parted';
          agent.moodTimer = 2.0;
        }
      } else if (slot === 3) {
        // Cycle Torch -> Bow -> Horse
        const order: ProtectorLoadout[] = ['torch', 'bow', 'horse'];
        const nextIdx = (order.indexOf(this.protectorLoadout) + 1) % order.length;
        this.selectProtectorLoadout(order[nextIdx]);
      } else if (slot === 4 && this.cd4 <= 0) {
        // Kick pursuing crowd away from Niko & Aleftina
        this.cd4 = 1.5;
        this.kickTimer = 0.28;
        this.triggerShake(0.2, 6);
        soundEngine.playShove();
        this.pushCrowdRadial(this.px, this.py, 150, 520);
        if (!this.horseMounted) {
          this.pushCrowdRadial(this.ax, this.ay, 95, 360);
        }
        this.spawnDust(this.px, this.py, 6);
        this.spawnBubble('KICK BACK!', this.px, this.py - 56, 'player', undefined, 'orange');
      } else if (slot === 5 && this.cd5 <= 0) {
        // C-key Superpower: Aleftina's Pepper Spray slows nearby male chasers!
        this.cd5 = 6.5;
        this.pepperSprayTimer = 0.55;
        const originX = this.horseMounted ? this.px : this.ax;
        const originY = this.horseMounted ? this.py : this.ay;

        // Aim spray toward nearest chasing male threatening Aleftina
        let nearest: CrowdAgent | null = null;
        let minDist = Infinity;
        for (const agent of this.crowd) {
          if (agent.mood !== 'chase') continue;
          const d = Math.hypot(agent.x - originX, agent.y - originY);
          if (d < minDist) {
            minDist = d;
            nearest = agent;
          }
        }
        this.pepperAngle = nearest
          ? Math.atan2(nearest.y - originY, nearest.x - originX)
          : this.avx >= 0
            ? 0
            : Math.PI;

        soundEngine.playPepperSpray();
        this.spawnBubble(
          'PSSSH! Back off!',
          originX,
          originY - 52,
          'aleftina',
          undefined,
          'orange'
        );

        // Emit pepper-spray mist particles in a directional cone
        for (let i = 0; i < 22; i++) {
          const ang = this.pepperAngle + (Math.random() - 0.5) * 0.85;
          const spd = 160 + Math.random() * 190;
          this.particles.push({
            x: originX + Math.cos(ang) * 14,
            y: originY - 22 + Math.sin(ang) * 14,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.55,
            maxLife: 0.55,
            kind: 'pepper',
            size: 5 + Math.random() * 4,
            color: Math.random() < 0.5 ? '#F97316' : '#EF4444',
          });
        }

        let sprayed = 0;
        let reacted = 0;
        for (const agent of this.crowd) {
          const dx = agent.x - originX;
          const dy = agent.y - originY;
          const d = Math.hypot(dx, dy);
          if (d > 235) continue;
          const angDiff = Math.abs(
            Math.atan2(
              Math.sin(Math.atan2(dy, dx) - this.pepperAngle),
              Math.cos(Math.atan2(dy, dx) - this.pepperAngle)
            )
          );
          if (d < 78 || angDiff < 1.05) {
            agent.slowTimer = 3.8;
            agent.hitFlash = 0.22;
            const nx = d > 1 ? dx / d : Math.cos(this.pepperAngle);
            const ny = d > 1 ? dy / d : Math.sin(this.pepperAngle);
            agent.knockVx += nx * 180;
            agent.knockVy += ny * 180;
            sprayed++;
            if (reacted < 2 && Math.random() < 0.28) {
              reacted++;
              this.spawnBubble(
                reacted === 1 ? 'MY EYES!' : 'IT BURNS!',
                agent.x,
                agent.y - 44,
                'crowd',
                agent.id,
                'orange'
              );
            }
          }
        }
        if (sprayed > 0) {
          this.registerComboHit(originX, originY - 46, sprayed * 20, sprayed, 'SPRAYED!');
        }
      } else if (slot === 6 && this.cd6 <= 0) {
        // B-key Superpower: Aleftina's Handbag Swing whacks & knocks nearby chasers away!
        this.cd6 = 4.0;
        this.handbagTimer = 0.38;
        const originX = this.horseMounted ? this.px : this.ax;
        const originY = this.horseMounted ? this.py : this.ay;
        this.triggerShake(0.22, 6);
        soundEngine.playHandbagWhack();
        this.spawnBubble('BONK!', originX, originY - 52, 'aleftina', undefined, 'yellow');

        let whacked = 0;
        for (const agent of this.crowd) {
          const dx = agent.x - originX;
          const dy = agent.y - originY;
          const d = Math.hypot(dx, dy);
          if (d < 138) {
            const nx = d > 1 ? dx / d : Math.cos(Math.random() * Math.PI * 2);
            const ny = d > 1 ? dy / d : Math.sin(Math.random() * Math.PI * 2);
            agent.knockVx += nx * 540;
            agent.knockVy += ny * 540;
            agent.hitFlash = 0.26;
            agent.mood = 'panic';
            agent.moodTimer = 1.4;
            whacked++;
            this.particles.push({
              x: agent.x,
              y: agent.y - 20,
              vx: nx * 90,
              vy: ny * 90 - 20,
              life: 0.32,
              maxLife: 0.32,
              kind: 'spark',
              size: 4.5,
              color: '#FACC15',
            });
          }
        }
        if (whacked > 0) {
          this.registerComboHit(originX, originY - 46, whacked * 28, whacked, 'HANDBAG BONK!');
        }
      }
    }

    this.emitHud();
  }

  private handleKeyPress(code: string) {
    if (code === 'Escape' || code === 'KeyP') {
      if (this.phase === 'PLAYING' || this.phase === 'PAUSED') {
        this.togglePause();
      }
      return;
    }
    if (this.phase !== 'PLAYING') return;

    if (code === 'Space') {
      this.triggerAbility(1);
    } else if (code === 'KeyJ' || code === 'KeyQ') {
      this.triggerAbility(2);
    } else if (code === 'KeyK' || code === 'KeyE') {
      this.triggerAbility(3);
    } else if (code === 'KeyU' && this.character === 'nico') {
      this.triggerAbility(4);
    } else if (code === 'KeyM' && this.character === 'fyodor') {
      this.triggerAbility(4);
    } else if (code === 'KeyL' && this.character === 'fyodor') {
      this.triggerAbility(5);
    } else if (code === 'KeyN' && this.character === 'fyodor') {
      this.triggerAbility(6);
    } else if (code === 'KeyF') {
      if (this.character === 'nico') this.triggerAbility(5);
      if (this.character === 'aleftina') this.triggerAbility(4);
    } else if (code === 'KeyG' && this.character === 'nico') {
      this.triggerAbility(6);
    } else if (code === 'KeyH' && this.character === 'nico') {
      this.triggerAbility(7);
    } else if (code === 'KeyC' && this.character === 'aleftina') {
      this.triggerAbility(5);
    } else if (code === 'KeyB' && this.character === 'aleftina') {
      this.triggerAbility(6);
    } else if (this.character === 'aleftina') {
      if (code === 'Digit1') this.selectProtectorLoadout('torch');
      if (code === 'Digit2') this.selectProtectorLoadout('bow');
      if (code === 'Digit3') this.selectProtectorLoadout('horse');
    }
  }

  private fireArrowVolley() {
    this.bowShootCd = 0.2;
    soundEngine.playBowTwang();

    // Quick close-range bow sweep so Niko isn't crowded while shooting
    this.pushCrowdRadial(this.px, this.py, 78, 280);

    let dirX = this.facingX;
    let dirY = this.facingY;

    // Locate the most urgent male pursuer threatening Aleftina (or Niko)
    const refX = this.horseMounted ? this.px : this.ax;
    const refY = this.horseMounted ? this.py : this.ay;
    let urgentAgent: CrowdAgent | null = null;
    let bestScore = Infinity;

    for (const agent of this.crowd) {
      const distToAleftina = Math.hypot(agent.x - refX, agent.y - refY);
      const distToNiko = Math.hypot(agent.x - this.px, agent.y - this.py);
      const nearest = Math.min(distToAleftina, distToNiko * 1.15);
      // Strongly prioritize chasing males over already-panicking ones
      const moodPenalty = agent.mood === 'chase' ? 0 : 260;
      const score = nearest + moodPenalty;
      if (nearest < 560 && score < bestScore) {
        bestScore = score;
        urgentAgent = agent;
      }
    }

    if (this.pointerAim.active) {
      const dx = this.pointerAim.x - this.px;
      const dy = this.pointerAim.y - (this.py - 20);
      const len = Math.hypot(dx, dy);
      if (len > 8) {
        dirX = dx / len;
        dirY = dy / len;
      }
    } else if (urgentAgent) {
      const dx = urgentAgent.x - this.px;
      const dy = urgentAgent.y - this.py;
      const l = Math.hypot(dx, dy) || 1;
      dirX = dx / l;
      dirY = dy / l;
    }

    this.facingX = dirX;
    this.facingY = dirY;

    const baseAngle = Math.atan2(dirY, dirX);
    const spread = [-0.34, -0.17, 0, 0.17, 0.34];
    for (const offset of spread) {
      const ang = baseAngle + offset;
      this.arrows.push({
        id: this.nextId++,
        x: this.px + Math.cos(ang) * 16,
        y: this.py - 22 + Math.sin(ang) * 16,
        vx: Math.cos(ang) * 720,
        vy: Math.sin(ang) * 720,
        life: 1.2,
        pierceLeft: 4,
      });
    }

    // Extra protective peeling arrows straight toward Aleftina's closest chaser
    if (urgentAgent && !this.horseMounted) {
      const distToA = Math.hypot(urgentAgent.x - this.ax, urgentAgent.y - this.ay);
      if (distToA < 220) {
        const protectAngle = Math.atan2(
          urgentAgent.y - this.py,
          urgentAgent.x - this.px
        );
        for (const offset of [-0.08, 0.08]) {
          const ang = protectAngle + offset;
          this.arrows.push({
            id: this.nextId++,
            x: this.px + Math.cos(ang) * 16,
            y: this.py - 22 + Math.sin(ang) * 16,
            vx: Math.cos(ang) * 760,
            vy: Math.sin(ang) * 760,
            life: 1.1,
            pierceLeft: 4,
          });
        }
      }
    }
  }

  private setupWave(wave: number) {
    this.crowd = [];
    this.arrows = [];
    this.particles = [];
    this.pickups = [];
    this.pickupSpawnTimer = 6.5;
    this.bubbles = [];

    this.px = this.width * 0.5;
    this.py = this.height * 0.54;
    this.pvx = 0;
    this.pvy = 0;
    this.facingX = 1;
    this.facingY = 0;
    this.jumpZ = 0;
    this.jumpTimer = 0;
    this.shoveFlash = 0;
    this.wolfTimer = 0;
    soundEngine.stopWolfHowl();
    this.cancelLoveTalk();
    this.shortsOffTimer = 0;
    soundEngine.stopShortsGong();
    this.throwNotesTimer = 0;
    this.dashTimer = 0;
    this.torchSwingTimer = 0;
    this.kickTimer = 0;
    this.kettlebellTimer = 0;
    this.kettlebellSfxTimer = 0;
    this.coughTimer = 0;
    this.coughPuffTimer = 0;
    this.serenadeTimer = 0;
    this.serenadeStrumTimer = 0;
    soundEngine.stopSerenadeMusic();
    this.clubTimer = 0;
    soundEngine.stopClubMusic();
    this.pepperSprayTimer = 0;
    this.handbagTimer = 0;
    this.speedBoostTimer = 0;
    this.shoutTimer = 0;
    this.invulnTimer = 1.2;
    this.cd1 = 0;
    this.cd2 = 0;
    this.cd3 = 0;
    this.cd4 = 0;
    this.cd5 = 0;
    this.cd6 = 0;
    this.cd7 = 0;
    this.bowShootCd = 0;
    this.fyodorLureGrace = 0;
    this.holdPrimaryAttack = false;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.femaleShoutTimer = 2.8;

    this.maxHealth = this.character === 'nico' ? 8 : 5;
    this.health = this.maxHealth;
    this.quotaCurrent = 0;
    this.quotaTarget = 10 + wave * 4;
    this.waveDuration =
      this.character === 'fyodor'
        ? 32 + (wave - 1) * 4
        : this.character === 'nico'
          ? 30 + (wave - 1) * 5
          : 24 + (wave - 1) * 4;
    this.waveTimer = this.waveDuration;

    if (this.character === 'aleftina') {
      this.ax = this.width * 0.5;
      this.ay = this.height * 0.52;
      this.avx = 90;
      this.avy = 0;
      this.aInvuln = 1.2;
      this.aPanicTargetX = this.width * 0.3;
      this.aPanicTargetY = this.height * 0.35;
      this.aPanicSwitchTimer = 0.8;

      if (wave === 1) {
        // First 3 seconds: Aleftina runs alone while male crowd chases!
        this.nicoArrived = false;
        this.openingSoloTimer = 0;
        this.horseMounted = false;
        this.terminator.active = false;
        this.statusBanner = 'Run, Aleftina! Hold out for backup!';
        this.statusBannerTimer = 2.8;
        this.spawnBubble('HELP! Someone save me!', this.ax, this.ay - 48, 'aleftina', undefined, 'yellow');
      } else {
        this.nicoArrived = true;
        this.horseMounted = this.protectorLoadout === 'horse';
        this.px = this.ax - 44;
        this.py = this.ay + 12;
        this.statusBanner = `Wave ${wave} — Protect Aleftina!`;
        this.statusBannerTimer = 2.2;
      }
    } else {
      this.nicoArrived = true;
      this.horseMounted = false;
      this.statusBanner =
        this.character === 'nico'
          ? `Wave ${wave} — Escape the Crowd!`
          : `Wave ${wave} — Catch ${this.quotaTarget} Ladies!`;
      this.statusBannerTimer = 2.2;
    }

    // Spawn dense perimeter crowd leaving a clean center pocket like the reference illustrations
    const count =
      this.character === 'fyodor'
        ? Math.min(115, 40 + wave * 10)
        : this.character === 'nico'
          ? Math.min(130, 38 + wave * 12)
          : Math.min(155, 52 + wave * 16);
    const gender = this.character === 'aleftina' ? 'male' : 'female';

    for (let i = 0; i < count; i++) {
      let sx = 0;
      let sy = 0;
      // Place in outer ring around center (keep Fyodor's ladies closer so they don't hide in far corners)
      for (let attempt = 0; attempt < 10; attempt++) {
        if (this.character === 'fyodor') {
          const ang = Math.random() * Math.PI * 2;
          const r = 115 + Math.random() * 165;
          sx = Math.min(
            this.width - ARENA_PADDING,
            Math.max(ARENA_PADDING, this.width * 0.5 + Math.cos(ang) * r)
          );
          sy = Math.min(
            this.height - ARENA_PADDING,
            Math.max(ARENA_PADDING + 26, this.height * 0.52 + Math.sin(ang) * r * 0.78)
          );
          break;
        }
        sx = ARENA_PADDING + Math.random() * (this.width - ARENA_PADDING * 2);
        sy = ARENA_PADDING + 24 + Math.random() * (this.height - ARENA_PADDING * 2 - 24);
        const dist = Math.hypot(sx - this.width * 0.5, sy - this.height * 0.52);
        if (dist > 155) break;
      }

      this.crowd.push({
        id: this.nextId++,
        x: sx,
        y: sy,
        vx: 0,
        vy: 0,
        gender,
        mood: this.character === 'fyodor' ? 'flee' : 'chase',
        moodTimer: 0,
        animPhase: Math.random() * Math.PI * 2,
        speedMult: 0.88 + Math.random() * 0.26,
        scale: 0.94 + Math.random() * 0.14,
        knockVx: 0,
        knockVy: 0,
        lureEligible: Math.random() < 0.6,
        hitFlash: 0,
        fallenTimer: 0,
        slowTimer: 0,
      });
    }
  }

  public step(dt: number, ctx: CanvasRenderingContext2D | null) {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    this.time += clampedDt;

    if (this.phase === 'PLAYING') {
      this.updatePlaying(clampedDt);
    }

    if (ctx) {
      const shakeX =
        this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;
      const shakeY =
        this.shakeTimer > 0 ? (Math.random() - 0.5) * 2 * this.shakeMag : 0;
      const state: RenderState = {
        width: this.width,
        height: this.height,
        character: this.character,
        time: this.time,
        discoTimer: this.character === 'fyodor' ? this.clubTimer : 0,
        shakeX,
        shakeY,
        player: {
          x: this.px,
          y: this.py,
          vx: this.pvx,
          vy: this.pvy,
          facingX: this.facingX,
          facingY: this.facingY,
          animPhase: this.pAnimPhase,
          jumpZ: this.jumpZ,
          shoveFlash: this.shoveFlash,
          wolfTimer: this.wolfTimer,
          loveTimer: this.loveTimer,
          shortsOffTimer: this.shortsOffTimer,
          torchSwingTimer: this.torchSwingTimer,
          kickTimer: this.kickTimer,
          kettlebellTimer: this.kettlebellTimer,
          coughTimer: this.coughTimer,
          serenadeTimer: this.serenadeTimer,
          speedBoostTimer: this.speedBoostTimer,
          shoutTimer: this.shoutTimer,
          invulnTimer: this.invulnTimer,
          horseMounted: this.horseMounted,
          protectorLoadout: this.protectorLoadout,
        },
        aleftina: {
          active: this.character === 'aleftina',
          x: this.ax,
          y: this.ay,
          vx: this.avx,
          vy: this.avy,
          animPhase: this.aAnimPhase,
          invulnTimer: this.aInvuln,
          mounted: this.horseMounted,
          pepperSprayTimer: this.pepperSprayTimer,
          pepperAngle: this.pepperAngle,
          handbagTimer: this.handbagTimer,
        },
        nicoArrived: this.nicoArrived,
        terminator: this.terminator,
        crowd: this.crowd,
        arrows: this.arrows,
        particles: this.particles,
        pickups: this.pickups,
        bubbles: this.bubbles,
      };
      renderArena(ctx, state);
    }
  }

  private updatePlaying(dt: number) {
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.statusBannerTimer > 0) {
      this.statusBannerTimer -= dt;
      if (this.statusBannerTimer <= 0) this.statusBanner = null;
    }

    // Handle Terminator Arrival sequence in Aleftina Mode
    if (this.character === 'aleftina' && !this.nicoArrived) {
      if (this.terminator.active) {
        this.updateTerminatorSequence(dt);
        this.updateParticles(dt);
        this.updateBubbles(dt);
        this.syncHudPeriodic(dt);
        return; // Game world pauses while lightning + sphere spawn Nico!
      }

      this.openingSoloTimer += dt;
      if (this.openingSoloTimer >= 3.0) {
        // Trigger Terminator sphere + lightning pause with a clean unobstructed pocket!
        this.terminator.active = true;
        this.terminator.elapsed = 0;
        const offsetX = this.ax > this.width * 0.5 ? -72 : 72;
        this.terminator.sphereX = Math.min(
          this.width - 110,
          Math.max(110, this.ax + offsetX)
        );
        this.terminator.sphereY = Math.min(
          this.height - 90,
          Math.max(145, this.ay)
        );
        this.px = this.terminator.sphereX;
        this.py = this.terminator.sphereY;
        this.clearCircleAroundPoint(this.px, this.py, 175);
        this.bubbles = [];
        this.statusBanner = null;
        this.statusBannerTimer = 0;
        this.regenerateLightningBolts();
        this.triggerShake(1.3, 7);
        soundEngine.playLightningEntrance();
        this.emitHud();
        return;
      }
    }

    // Cooldowns & active timers
    this.cd1 = Math.max(0, this.cd1 - dt);
    this.cd2 = Math.max(0, this.cd2 - dt);
    this.cd3 = Math.max(0, this.cd3 - dt);
    this.cd4 = Math.max(0, this.cd4 - dt);
    this.cd5 = Math.max(0, this.cd5 - dt);
    this.cd6 = Math.max(0, this.cd6 - dt);
    this.cd7 = Math.max(0, this.cd7 - dt);
    this.bowShootCd = Math.max(0, this.bowShootCd - dt);
    this.shoveFlash = Math.max(0, this.shoveFlash - dt);
    this.wolfTimer = Math.max(0, this.wolfTimer - dt);
    this.torchSwingTimer = Math.max(0, this.torchSwingTimer - dt);
    this.kickTimer = Math.max(0, this.kickTimer - dt);
    this.pepperSprayTimer = Math.max(0, this.pepperSprayTimer - dt);
    this.handbagTimer = Math.max(0, this.handbagTimer - dt);
    this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
    this.shoutTimer = Math.max(0, this.shoutTimer - dt);
    this.dashTimer = Math.max(0, this.dashTimer - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.aInvuln = Math.max(0, this.aInvuln - dt);
    this.shriekCooldown = Math.max(0, this.shriekCooldown - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.comboCount = 0;
    }
    if (this.character === 'fyodor' && Math.hypot(this.pvx, this.pvy) > 35) {
      this.fyodorLureGrace = Math.max(0, this.fyodorLureGrace - dt);
    }

    // Active Niko Coughing Fit emits comic cough clouds and chases away approaching ladies
    if (this.character === 'nico' && this.coughTimer > 0) {
      this.coughTimer = Math.max(0, this.coughTimer - dt);
      this.coughPuffTimer -= dt;
      if (this.coughPuffTimer <= 0) {
        this.coughPuffTimer = 0.45;
        this.spawnCoughPuffs(this.px, this.py - 34, 3);
        for (const agent of this.crowd) {
          const dx = agent.x - this.px;
          const dy = agent.y - this.py;
          const d = Math.hypot(dx, dy);
          if (d < 145 && agent.mood !== 'panic') {
            agent.mood = 'panic';
            agent.moodTimer = 2.6;
            const nx = d > 1 ? dx / d : 1;
            const ny = d > 1 ? dy / d : 0;
            agent.knockVx += nx * 210;
            agent.knockVy += ny * 210;
          }
        }
      }
    }

    // Active Fyodor Guitar Serenade plays attached music for 7s, fades out cleanly, and emits notes
    if (this.character === 'fyodor' && this.serenadeTimer > 0) {
      this.serenadeTimer = Math.max(0, this.serenadeTimer - dt);
      if (this.serenadeTimer <= 0) {
        soundEngine.stopSerenadeMusic();
      } else if (this.serenadeTimer < 0.6) {
        soundEngine.setSerenadeVolumeScale(this.serenadeTimer / 0.6);
      }
      if (Math.random() < 0.22) {
        this.particles.push({
          x: this.px + (Math.random() - 0.5) * 38,
          y: this.py - 34,
          vx: (Math.random() - 0.5) * 34,
          vy: -42 - Math.random() * 28,
          life: 1.05,
          maxLife: 1.05,
          kind: Math.random() < 0.65 ? 'music' : 'heart',
          size: 9,
          color: Math.random() < 0.45 ? '#E11D48' : '#141414',
        });
      }
    }

    // Active Fyodor Club Fever plays nightclub music for strictly 6s, spawns confetti & music notes
    if (this.character === 'fyodor' && this.clubTimer > 0) {
      this.clubTimer = Math.max(0, this.clubTimer - dt);
      const audioElapsed = soundEngine.getClubPlaybackElapsed();
      if (audioElapsed > 0) {
        this.clubTimer = Math.min(this.clubTimer, Math.max(0, 6.0 - audioElapsed));
      }
      if (this.clubTimer <= 0) {
        soundEngine.stopClubMusic();
        for (const agent of this.crowd) {
          if (agent.mood === 'dancing') {
            agent.mood = 'flee';
            agent.moodTimer = 0;
          }
        }
      } else if (this.clubTimer < 0.6) {
        soundEngine.setClubVolumeScale(this.clubTimer / 0.6);
      }
      if (Math.random() < 0.42) {
        const colors = ['#F43F5E', '#22D3EE', '#FACC15', '#A855F7', '#4ADE80'];
        this.particles.push({
          x: 30 + Math.random() * Math.max(100, this.width - 60),
          y: 28 + Math.random() * 64,
          vx: (Math.random() - 0.5) * 48,
          vy: 28 + Math.random() * 44,
          life: 1.5,
          maxLife: 1.5,
          kind: Math.random() < 0.35 ? 'music' : 'spark',
          size: Math.random() < 0.35 ? 10 : 4 + Math.random() * 2.5,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    }

    // Active 3-second Kettlebell Swing hits surrounding female crowd and throws them away
    if (this.character === 'nico' && this.kettlebellTimer > 0) {
      this.kettlebellTimer = Math.max(0, this.kettlebellTimer - dt);
      this.kettlebellSfxTimer -= dt;
      if (this.kettlebellSfxTimer <= 0 && this.kettlebellTimer > 0.1) {
        this.kettlebellSfxTimer = 0.36;
        soundEngine.playKettlebellSwing();
      }
      const orbitAngle = (3.0 - this.kettlebellTimer) * 11.5;
      const kbX = this.px + Math.cos(orbitAngle) * 58;
      const kbY = this.py + Math.sin(orbitAngle) * 58;
      for (const agent of this.crowd) {
        if (agent.hitFlash > 0.08) continue;
        const dKb = Math.hypot(agent.x - kbX, agent.y - kbY);
        const dNiko = Math.hypot(agent.x - this.px, agent.y - this.py);
        if (dKb < 38 || dNiko < 50) {
          const dx = agent.x - this.px;
          const dy = agent.y - this.py;
          const d = Math.hypot(dx, dy) || 1;
          // Outward + slight tangential spin throw
          const tx = -dy / d;
          const ty = dx / d;
          agent.knockVx = (dx / d) * 560 + tx * 140;
          agent.knockVy = (dy / d) * 560 + ty * 140;
          agent.hitFlash = 0.28;
          agent.mood = 'panic';
          agent.moodTimer = 1.5;
          this.score += 30;
          this.spawnDust(agent.x, agent.y, 4);
        }
      }
    }

    // Continuous Fire Stick swing / Bow volley while Space or primary button is held in Aleftina mode
    if (
      this.character === 'aleftina' &&
      this.nicoArrived &&
      !this.terminator.active &&
      (this.keys.has('Space') || this.holdPrimaryAttack)
    ) {
      if (this.protectorLoadout === 'torch' && this.torchSwingTimer <= 0) {
        this.triggerAbility(1);
      } else if (
        (this.protectorLoadout === 'bow' || this.horseMounted) &&
        this.bowShootCd <= 0
      ) {
        this.triggerAbility(1);
      }
    }

    const wasJumping = this.jumpTimer > 0;
    if (this.jumpTimer > 0) {
      this.jumpTimer = Math.max(0, this.jumpTimer - dt);
      const t = 1 - this.jumpTimer / 0.56;
      this.jumpZ = Math.sin(t * Math.PI) * 52;
      if (this.character === 'nico' && this.jumpZ > 10) {
        this.throwDownClosestLadies(46, 440, 3);
      }
      if (this.character === 'nico' && wasJumping && this.jumpTimer <= 0) {
        this.throwDownClosestLadies(105, 460, 5);
        this.spawnDust(this.px, this.py, 7);
      }
    } else {
      this.jumpZ = 0;
      if (this.character === 'nico' && (this.keys.has('Space') || this.holdPrimaryAttack)) {
        this.triggerAbility(1);
      }
    }

    if (this.loveTimer > 0) {
      this.loveTimer = Math.max(0, this.loveTimer - dt);
      if (this.loveTimer <= 0) {
        soundEngine.stopLoveTalkAudio();
      } else if (this.loveTimer < 0.5) {
        soundEngine.setLoveTalkVolumeScale(this.loveTimer / 0.5);
      }
      if (Math.random() < 0.25) {
        this.particles.push({
          x: this.px + (Math.random() - 0.5) * 44,
          y: this.py - 32 - Math.random() * 14,
          vx: (Math.random() - 0.5) * 24,
          vy: -36 - Math.random() * 22,
          life: 0.9,
          maxLife: 0.9,
          kind: 'heart',
          size: 7 + Math.random() * 4,
          color: '#E11D48',
        });
      }
    }

    if (this.shortsOffTimer > 0) {
      this.shortsOffTimer = Math.max(0, this.shortsOffTimer - dt);
      const gongElapsed = soundEngine.getShortsGongPlaybackElapsed();
      if (gongElapsed > 0) {
        this.shortsOffTimer = Math.min(
          this.shortsOffTimer,
          Math.max(0, 3.5 - gongElapsed)
        );
      }
      if (this.shortsOffTimer <= 0) {
        soundEngine.stopShortsGong();
      } else if (this.shortsOffTimer < 1.0) {
        soundEngine.setShortsGongVolumeScale(
          Math.pow(this.shortsOffTimer / 1.0, 1.5)
        );
      }
    }

    if (this.throwNotesTimer > 0) {
      this.throwNotesTimer = Math.max(0, this.throwNotesTimer - dt);
      if (Math.random() < 0.35) {
        this.particles.push({
          x: this.px + (Math.random() - 0.5) * 30,
          y: this.py - 34,
          vx: (Math.random() - 0.5) * 110,
          vy: -85 - Math.random() * 65,
          life: 1.25,
          maxLife: 1.25,
          kind: 'note',
          size: 7 + Math.random() * 2,
          color: '#DCFCE7',
        });
      }
    }

    // Player movement
    if (this.nicoArrived) {
      this.updatePlayerMovement(dt);
    }

    // Autonomous Aleftina fleeing AI (when not riding horse with Nico)
    if (this.character === 'aleftina' && !this.horseMounted) {
      this.updateAleftinaAI(dt);
    } else if (this.character === 'aleftina' && this.horseMounted) {
      this.ax = this.px;
      this.ay = this.py;
    }

    // Crowd simulation with spatial hash separation
    this.updateCrowd(dt);

    // Arrows
    this.updateArrows(dt);

    // Periodic character comic shouts
    this.updatePeriodicShouts(dt);

    // Pickups, particles & bubbles
    this.updatePickups(dt);
    this.updateParticles(dt);
    this.updateBubbles(dt);

    // Wave timer & win/loss checks
    this.waveTimer = Math.max(0, this.waveTimer - dt);
    if (this.character === 'nico' || this.character === 'aleftina') {
      this.score += Math.round(dt * 12);
    }

    if (this.health <= 0) {
      this.finishGameOver();
      return;
    }

    if (this.character === 'fyodor') {
      if (this.quotaCurrent >= this.quotaTarget) {
        this.finishWaveClear();
        return;
      }
      if (this.waveTimer <= 0) {
        this.finishGameOver();
        return;
      }
    } else if (this.waveTimer <= 0) {
      this.finishWaveClear();
      return;
    }

    this.syncHudPeriodic(dt);
  }

  private updateTerminatorSequence(dt: number) {
    this.terminator.elapsed += dt;
    this.statusBanner = null;
    this.clearCircleAroundPoint(this.terminator.sphereX, this.terminator.sphereY, 175);
    if (Math.random() < 0.4) {
      this.regenerateLightningBolts();
    }
    if (this.terminator.elapsed >= this.terminator.duration) {
      this.terminator.active = false;
      this.nicoArrived = true;
      this.invulnTimer = 1.6;
      this.aInvuln = 1.6;
      this.pushCrowdRadial(this.px, this.py, 215, 520);
      this.statusBanner = null;
      this.statusBannerTimer = 0;
      this.periodicShoutTimer = 2.6;
      if (this.protectorLoadout === 'horse') {
        this.horseMounted = true;
      }
      this.emitHud();
    }
  }

  private regenerateLightningBolts() {
    const bolts: Array<Array<{ x: number; y: number }>> = [];
    for (let b = 0; b < 4; b++) {
      const startX = Math.random() * this.width;
      const startY = 0;
      const pts = [{ x: startX, y: startY }];
      const steps = 6;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        pts.push({
          x:
            startX +
            (this.terminator.sphereX - startX) * t +
            (i < steps ? (Math.random() - 0.5) * 90 : 0),
          y:
            startY +
            (this.terminator.sphereY - 22 - startY) * t +
            (i < steps ? (Math.random() - 0.5) * 40 : 0),
        });
      }
      bolts.push(pts);
    }
    this.terminator.bolts = bolts;
  }

  private updatePlayerMovement(dt: number) {
    let mx = this.virtualMove.x;
    let my = this.virtualMove.y;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) my -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) my += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) mx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) mx += 1;

    const len = Math.hypot(mx, my);
    if (len > 1) {
      mx /= len;
      my /= len;
    }

    let speed = 225;
    if (this.character === 'nico') {
      speed = this.wolfTimer > 0 ? 330 : this.jumpTimer > 0 ? 340 : 268;
    } else if (this.character === 'fyodor') {
      speed =
        this.dashTimer > 0
          ? 425
          : this.serenadeTimer > 0
            ? 188
            : 254;
    } else if (this.character === 'aleftina') {
      speed = this.horseMounted ? 315 : 240;
    }
    if (this.speedBoostTimer > 0) {
      speed *= 1.28;
    }

    this.pvx = mx * speed;
    this.pvy = my * speed;
    this.px += this.pvx * dt;
    this.py += this.pvy * dt;

    this.px = Math.min(this.width - ARENA_PADDING, Math.max(ARENA_PADDING, this.px));
    this.py = Math.min(this.height - ARENA_PADDING, Math.max(ARENA_PADDING + 26, this.py));

    if (Math.hypot(this.pvx, this.pvy) > 10) {
      this.facingX = this.pvx / Math.hypot(this.pvx, this.pvy);
      this.facingY = this.pvy / Math.hypot(this.pvx, this.pvy);
      this.pAnimPhase += dt * (this.horseMounted ? 14 : 11);
    }
  }

  private updateAleftinaAI(dt: number) {
    this.aPanicSwitchTimer -= dt;
    if (this.aPanicSwitchTimer <= 0) {
      this.aPanicSwitchTimer = 0.7 + Math.random() * 0.9;
      this.aPanicTargetX =
        ARENA_PADDING + 70 + Math.random() * (this.width - (ARENA_PADDING + 70) * 2);
      this.aPanicTargetY =
        ARENA_PADDING + 70 + Math.random() * (this.height - (ARENA_PADDING + 70) * 2);
    }

    // Repel from nearby male crowd agents + wander erratically
    let repX = 0;
    let repY = 0;
    for (const agent of this.crowd) {
      const dx = this.ax - agent.x;
      const dy = this.ay - agent.y;
      const d = Math.hypot(dx, dy);
      if (d < 170 && d > 1) {
        const w = (170 - d) / 170;
        repX += (dx / d) * w;
        repY += (dy / d) * w;
      }
    }

    // Center-seeking guard against corner trapping
    const cx = this.width * 0.5 - this.ax;
    const cy = this.height * 0.52 - this.ay;
    const centerBiasX = cx * 0.0025;
    const centerBiasY = cy * 0.0025;

    const toRandX = this.aPanicTargetX - this.ax;
    const toRandY = this.aPanicTargetY - this.ay;
    const randLen = Math.hypot(toRandX, toRandY) || 1;

    let dirX = repX * 2.1 + (toRandX / randLen) * 0.9 + centerBiasX;
    let dirY = repY * 2.1 + (toRandY / randLen) * 0.9 + centerBiasY;
    const dLen = Math.hypot(dirX, dirY) || 1;
    dirX /= dLen;
    dirY /= dLen;

    const speed = this.nicoArrived ? 172 : 196;
    this.avx = dirX * speed;
    this.avy = dirY * speed;
    this.ax += this.avx * dt;
    this.ay += this.avy * dt;

    this.ax = Math.min(this.width - ARENA_PADDING, Math.max(ARENA_PADDING, this.ax));
    this.ay = Math.min(this.height - ARENA_PADDING, Math.max(ARENA_PADDING + 26, this.ay));
    this.aAnimPhase += dt * 11;
  }

  private updateCrowd(dt: number) {
    // Build spatial hash for crisp separation
    const grid = new Map<string, CrowdAgent[]>();
    for (const agent of this.crowd) {
      const cx = Math.floor(agent.x / CELL_SIZE);
      const cy = Math.floor(agent.y / CELL_SIZE);
      const key = `${cx},${cy}`;
      const list = grid.get(key);
      if (list) list.push(agent);
      else grid.set(key, [agent]);
    }

    const waveSpeedBoost = 1 + (this.wave - 1) * 0.06;

    for (const agent of this.crowd) {
      agent.hitFlash = Math.max(0, agent.hitFlash - dt);
      agent.fallenTimer = Math.max(0, agent.fallenTimer - dt);
      agent.slowTimer = Math.max(0, agent.slowTimer - dt);

      if (agent.moodTimer > 0) {
        agent.moodTimer -= dt;
        if (agent.moodTimer <= 0) {
          agent.mood = this.character === 'fyodor' ? 'flee' : 'chase';
        }
      }

      // If Fyodor starts moving close after grace window expires while ladies are gasping/lured, they panic and run!
      if (this.character === 'fyodor') {
        const distToFyodor = Math.hypot(agent.x - this.px, agent.y - this.py);
        const fyodorSpeed = Math.hypot(this.pvx, this.pvy);
        if (
          (agent.mood === 'gasping' ||
            agent.mood === 'lured' ||
            agent.mood === 'dancing') &&
          this.fyodorLureGrace <= 0 &&
          fyodorSpeed > 45 &&
          distToFyodor < (agent.mood === 'dancing' ? 78 : 95)
        ) {
          const wasDancing = agent.mood === 'dancing';
          agent.mood = 'flee';
          agent.moodTimer = 0;
          if (this.shriekCooldown <= 0) {
            this.shriekCooldown = 0.7;
            soundEngine.playShriek();
            this.spawnBubble(
              wasDancing ? 'HEY! HE RUINED THE VIBE!' : 'AAAH! HE IS COMING!',
              agent.x,
              agent.y - 44,
              'crowd',
              agent.id,
              'red'
            );
          }
        }
      }

      // Compute steering vector based on mode & mood
      let targetVx = 0;
      let targetVy = 0;

      if (agent.fallenTimer > 0) {
        // Knocked down onto the earth — slides only from knockback
        targetVx = 0;
        targetVy = 0;
      } else if (this.character === 'nico') {
        const dx = this.px - agent.x;
        const dy = this.py - agent.y;
        const d = Math.hypot(dx, dy) || 1;
        if (agent.mood === 'frozen') {
          // Temporarily frozen in shock!
          targetVx = 0;
          targetVy = 0;
        } else if (agent.mood === 'panic') {
          targetVx = -(dx / d) * 195;
          targetVy = -(dy / d) * 195;
        } else {
          const nikoWaveBoost = 1 + (this.wave - 1) * 0.045;
          const base = 108 * nikoWaveBoost * agent.speedMult;
          targetVx = (dx / d) * base;
          targetVy = (dy / d) * base;
        }
      } else if (this.character === 'fyodor') {
        const dx = this.px - agent.x;
        const dy = this.py - agent.y;
        const d = Math.hypot(dx, dy) || 1;

        if (agent.mood === 'dancing') {
          // Ladies stop running away and boogie randomly in a funky groove on the dance floor!
          const grooveFreq = 3.2 + (agent.id % 4) * 0.7;
          const phase = this.time * grooveFreq + agent.id * 2.13;
          targetVx = Math.cos(phase) * 38;
          targetVy = Math.sin(phase * 1.35) * 28;
        } else if (agent.mood === 'lured' || agent.mood === 'gasping') {
          // Approach Fyodor closer into a reachable ring (92–146px), never walking into his hitbox!
          const safeRing =
            (agent.mood === 'gasping' ? 92 : 102) + (agent.id % 5) * 11;
          if (d > safeRing + 8) {
            const approachSpd = agent.mood === 'gasping' ? 92 : 86;
            targetVx = (dx / d) * approachSpd;
            targetVy = (dy / d) * approachSpd;
          } else if (d < safeRing - 10) {
            targetVx = -(dx / d) * 76;
            targetVy = -(dy / d) * 76;
          } else {
            const nx = -dy / d;
            const ny = dx / d;
            const swirl = (agent.id % 2 === 0 ? 1 : -1) * 24;
            targetVx = nx * swirl;
            targetVy = ny * swirl;
          }
        } else {
          // Balanced evasive flee while keeping crowd reachable around Fyodor
          if (d < 220) {
            const fyodorWaveBoost = 1 + (this.wave - 1) * 0.045;
            const fleeSpd = 142 * fyodorWaveBoost * agent.speedMult;
            const nx = -(dx / d);
            const ny = -(dy / d);
            const juke = Math.sin(this.time * 2.8 + agent.id * 1.7) * 26;
            targetVx = nx * fleeSpd + -ny * juke;
            targetVy = ny * fleeSpd + nx * juke;
          } else {
            // Drift back closer toward mid-range instead of camping corners
            targetVx = (dx / d) * 76;
            targetVy = (dy / d) * 76;
          }
        }
      } else if (this.character === 'aleftina') {
        const preyX = this.horseMounted ? this.px : this.ax;
        const preyY = this.horseMounted ? this.py : this.ay;
        const dx = preyX - agent.x;
        const dy = preyY - agent.y;
        const d = Math.hypot(dx, dy) || 1;

        if (agent.mood === 'parted') {
          // Back off from Nico for 2 seconds!
          const nx = agent.x - this.px;
          const ny = agent.y - this.py;
          const nl = Math.hypot(nx, ny) || 1;
          targetVx = (nx / nl) * 185;
          targetVy = (ny / nl) * 185;
        } else {
          const base = 136 * waveSpeedBoost * agent.speedMult;
          targetVx = (dx / d) * base;
          targetVy = (dy / d) * base;
        }
      }

      // Neighbor separation from spatial grid (keeps crowd readable like the reference drawing)
      const cx = Math.floor(agent.x / CELL_SIZE);
      const cy = Math.floor(agent.y / CELL_SIZE);
      let sepX = 0;
      let sepY = 0;
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        for (let gy = cy - 1; gy <= cy + 1; gy++) {
          const cell = grid.get(`${gx},${gy}`);
          if (!cell) continue;
          for (const other of cell) {
            if (other === agent) continue;
            const ox = agent.x - other.x;
            const oy = agent.y - other.y;
            const distSq = ox * ox + oy * oy;
            if (distSq > 0.01 && distSq < 784) {
              const dist = Math.sqrt(distSq);
              const push = (28 - dist) / 28;
              sepX += (ox / dist) * push * 180;
              sepY += (oy / dist) * push * 180;
            }
          }
        }
      }

      // Pepper-spray slowdown reduces steering velocity
      if (agent.slowTimer > 0) {
        targetVx *= 0.42;
        targetVy *= 0.42;
      }

      // Knockback decay
      agent.knockVx *= Math.pow(0.06, dt);
      agent.knockVy *= Math.pow(0.06, dt);

      agent.vx = targetVx + sepX + agent.knockVx;
      agent.vy = targetVy + sepY + agent.knockVy;

      agent.x += agent.vx * dt;
      agent.y += agent.vy * dt;

      // Soft bounce inside arena boundaries
      if (agent.x < ARENA_PADDING) {
        agent.x = ARENA_PADDING;
        agent.knockVx = Math.abs(agent.knockVx) + 30;
      } else if (agent.x > this.width - ARENA_PADDING) {
        agent.x = this.width - ARENA_PADDING;
        agent.knockVx = -Math.abs(agent.knockVx) - 30;
      }
      if (agent.y < ARENA_PADDING + 26) {
        agent.y = ARENA_PADDING + 26;
        agent.knockVy = Math.abs(agent.knockVy) + 30;
      } else if (agent.y > this.height - ARENA_PADDING) {
        agent.y = this.height - ARENA_PADDING;
        agent.knockVy = -Math.abs(agent.knockVy) - 30;
      }

      const spd = Math.hypot(agent.vx, agent.vy);
      if (agent.mood === 'dancing') {
        agent.animPhase += dt * 13.5;
      } else if (spd > 8) {
        agent.animPhase += dt * Math.min(14, spd * 0.065);
      }

      // Collision checks with protagonist / Aleftina
      if (this.character === 'nico') {
        if (
          this.jumpZ < 14 &&
          this.invulnTimer <= 0 &&
          this.wolfTimer <= 0 &&
          agent.fallenTimer <= 0 &&
          agent.mood === 'chase'
        ) {
          const d = Math.hypot(agent.x - this.px, agent.y - this.py);
          if (d < 20) {
            this.health = Math.max(0, this.health - 1);
            this.invulnTimer = 1.85;
            this.triggerShake(0.25, 7);
            soundEngine.playHit();
            this.pushCrowdRadial(this.px, this.py, 155, 420);
            this.spawnBubble('TOO CLOSE!', this.px, this.py - 56, 'player', undefined, 'red');
          }
        }
      } else if (this.character === 'fyodor') {
        const d = Math.hypot(agent.x - this.px, agent.y - this.py);
        const catchRadius =
          agent.mood === 'lured' || agent.mood === 'gasping' ? 33 : 30;
        if (d < catchRadius) {
          this.quotaCurrent += 1;
          this.score += 120;
          soundEngine.playSexyAhhh();
          this.spawnBubble('Ahhhh... ♥', agent.x, agent.y - 44, 'crowd', agent.id, 'red');
          for (let h = 0; h < 5; h++) {
            this.particles.push({
              x: agent.x,
              y: agent.y - 20,
              vx: (Math.random() - 0.5) * 90,
              vy: -60 - Math.random() * 50,
              life: 0.75,
              maxLife: 0.75,
              kind: 'heart',
              size: 6,
              color: '#E11D48',
            });
          }
          // Respawn tagged figure at mid-range so the crowd stays nearby
          const ang = Math.random() * Math.PI * 2;
          const r = 140 + Math.random() * 110;
          agent.x = Math.min(
            this.width - ARENA_PADDING - 12,
            Math.max(ARENA_PADDING + 12, this.px + Math.cos(ang) * r)
          );
          agent.y = Math.min(
            this.height - ARENA_PADDING - 12,
            Math.max(ARENA_PADDING + 34, this.py + Math.sin(ang) * r)
          );
          agent.mood = 'flee';
          agent.moodTimer = 0;
        }
      } else if (this.character === 'aleftina') {
        // Nico body-blocks nearby male pursuers!
        if (this.nicoArrived && !this.horseMounted) {
          const dn = Math.hypot(agent.x - this.px, agent.y - this.py);
          if (dn < 26 && agent.mood === 'chase') {
            const bx = agent.x - this.px;
            const by = agent.y - this.py;
            const bl = Math.hypot(bx, by) || 1;
            agent.knockVx = (bx / bl) * 260;
            agent.knockVy = (by / bl) * 260;
          }
        }

        // Check if male crowd catches Aleftina
        const targetX = this.horseMounted ? this.px : this.ax;
        const targetY = this.horseMounted ? this.py : this.ay;
        if (this.aInvuln <= 0 && agent.mood === 'chase') {
          const da = Math.hypot(agent.x - targetX, agent.y - targetY);
          if (da < (this.horseMounted ? 28 : 22)) {
            this.health = Math.max(0, this.health - 1);
            this.aInvuln = 1.4;
            this.triggerShake(0.28, 8);
            soundEngine.playHit();
            this.pushCrowdRadial(targetX, targetY, 120, 340);
            this.spawnBubble(
              'Niko, help!!',
              targetX,
              targetY - 52,
              'aleftina',
              undefined,
              'red'
            );
          }
        }
      }
    }
  }

  private updateArrows(dt: number) {
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const arrow = this.arrows[i];
      arrow.x += arrow.vx * dt;
      arrow.y += arrow.vy * dt;
      arrow.life -= dt;

      if (
        arrow.life <= 0 ||
        arrow.x < 0 ||
        arrow.x > this.width ||
        arrow.y < 0 ||
        arrow.y > this.height
      ) {
        this.arrows.splice(i, 1);
        continue;
      }

      for (const agent of this.crowd) {
        if (agent.hitFlash > 0.14) continue;
        const d = Math.hypot(agent.x - arrow.x, agent.y - 20 - arrow.y);
        if (d < 30) {
          const al = Math.hypot(arrow.vx, arrow.vy) || 1;
          agent.knockVx = (arrow.vx / al) * 490;
          agent.knockVy = (arrow.vy / al) * 490;
          agent.hitFlash = 0.22;
          agent.mood = 'panic';
          agent.moodTimer = 1.6;
          this.score += 35;
          arrow.pierceLeft -= 1;
          this.particles.push({
            x: arrow.x,
            y: arrow.y,
            vx: (Math.random() - 0.5) * 90,
            vy: (Math.random() - 0.5) * 90,
            life: 0.3,
            maxLife: 0.3,
            kind: 'spark',
            size: 3.5,
            color: '#FACC15',
          });
          if (arrow.pierceLeft <= 0) {
            this.arrows.splice(i, 1);
            break;
          }
        }
      }
    }
  }

  private updatePeriodicShouts(dt: number) {
    if (this.character === 'nico' || this.character === 'fyodor') {
      this.femaleShoutTimer -= dt;
      if (this.femaleShoutTimer <= 0 && this.crowd.length > 0) {
        this.femaleShoutTimer = 3.0 + Math.random() * 2.2;
        const pool =
          this.character === 'nico'
            ? this.crowd.filter((a) => a.mood === 'chase')
            : this.crowd.filter((a) => a.mood === 'lured' || a.mood === 'gasping');
        if (pool.length > 0) {
          const speaker = pool[Math.floor(Math.random() * pool.length)];
          let phrase = 'Дай ущипну тебя за попку!';
          if (this.character === 'nico') {
            phrase =
              Math.random() < 0.5
                ? 'Я тебя трахну, красавчик!'
                : 'Дай ущипну тебя за попку!';
          } else if (speaker.mood === 'gasping' || this.shortsOffTimer > 0) {
            const shortsPhrases = [
              'Вот это аппарат!',
              'Колбаса из Rogob отдыхает!',
              'Дай ущипну тебя за попку!',
            ];
            phrase =
              shortsPhrases[Math.floor(Math.random() * shortsPhrases.length)];
          }
          this.spawnBubble(
            phrase,
            speaker.x,
            speaker.y - 46,
            'crowd',
            speaker.id,
            'red'
          );
        }
      }
    }

    this.periodicShoutTimer -= dt;
    if (this.periodicShoutTimer > 0) return;
    this.periodicShoutTimer = 4.6 + Math.random() * 2.8;

    if (this.character === 'nico') {
      this.spawnBubble(
        'Back off, you bitches!',
        this.px,
        this.py - 58,
        'player',
        undefined,
        'ink'
      );
    } else if (this.character === 'fyodor') {
      this.spawnBubble(
        'I need sex!',
        this.px,
        this.py - 56,
        'player',
        undefined,
        'red'
      );
    } else if (this.character === 'aleftina' && this.nicoArrived) {
      this.spawnBubble(
        'Niko, honey! I love you and your money!',
        this.ax,
        this.ay - 48,
        'aleftina',
        undefined,
        'yellow'
      );
    }
  }

  private pushCrowdRadial(
    cx: number,
    cy: number,
    radius: number,
    force: number,
    fiery = false
  ) {
    let pushed = 0;
    for (const agent of this.crowd) {
      const dx = agent.x - cx;
      const dy = agent.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < radius) {
        const nx = d > 1 ? dx / d : Math.cos(Math.random() * Math.PI * 2);
        const ny = d > 1 ? dy / d : Math.sin(Math.random() * Math.PI * 2);
        const falloff = 0.65 + (1 - d / radius) * 0.6;
        agent.knockVx += nx * force * falloff;
        agent.knockVy += ny * force * falloff;
        agent.hitFlash = fiery ? 0.28 : 0.16;
        pushed++;
      }
    }
    if (pushed > 0) {
      this.registerComboHit(cx, cy - 42, pushed * 15, pushed);
    }
  }

  private clearCircleAroundPoint(cx: number, cy: number, radius: number) {
    for (const agent of this.crowd) {
      const dx = agent.x - cx;
      const dy = agent.y - cy;
      const d = Math.hypot(dx, dy);
      if (d < radius) {
        const ang = d > 1 ? Math.atan2(dy, dx) : Math.random() * Math.PI * 2;
        agent.x = Math.min(
          this.width - ARENA_PADDING,
          Math.max(ARENA_PADDING, cx + Math.cos(ang) * radius)
        );
        agent.y = Math.min(
          this.height - ARENA_PADDING,
          Math.max(ARENA_PADDING + 26, cy + Math.sin(ang) * radius)
        );
        agent.vx = 0;
        agent.vy = 0;
      }
    }
  }

  private throwDownClosestLadies(
    radius: number,
    force: number,
    maxFallen: number
  ) {
    const candidates: Array<{ agent: CrowdAgent; dist: number; dx: number; dy: number }> = [];
    for (const agent of this.crowd) {
      if (agent.fallenTimer > 0) continue;
      const dx = agent.x - this.px;
      const dy = agent.y - this.py;
      const dist = Math.hypot(dx, dy);
      if (dist < radius) {
        candidates.push({ agent, dist, dx, dy });
      }
    }
    if (candidates.length === 0) return;

    candidates.sort((a, b) => a.dist - b.dist);
    const limit = Math.min(maxFallen, candidates.length);
    for (let i = 0; i < limit; i++) {
      const { agent, dist, dx, dy } = candidates[i];
      const nx = dist > 1 ? dx / dist : Math.cos(Math.random() * Math.PI * 2);
      const ny = dist > 1 ? dy / dist : Math.sin(Math.random() * Math.PI * 2);
      agent.knockVx = nx * force;
      agent.knockVy = ny * force;
      agent.fallenTimer = 1.25 + Math.random() * 0.35;
      agent.mood = 'panic';
      agent.moodTimer = 1.65;
      agent.hitFlash = 0.22;
      this.score += 25;
      this.spawnDust(agent.x, agent.y, 4);
    }
  }

  private registerComboHit(
    x: number,
    y: number,
    basePoints: number,
    hitsInBurst: number,
    label?: string
  ) {
    this.comboCount += Math.max(1, hitsInBurst);
    this.comboTimer = 1.65;
    const multiplier = this.comboCount >= 8 ? 2 : this.comboCount >= 4 ? 1.5 : 1;
    const gained = Math.round(basePoints * multiplier);
    this.score += gained;

    if (hitsInBurst >= 2 || label) {
      const popText = label
        ? `${label} +${gained}`
        : `x${this.comboCount}! +${gained}`;
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 24,
        vy: -46,
        life: 0.9,
        maxLife: 0.9,
        kind: 'pop',
        size: 13,
        color: '#141414',
        text: popText,
      });
    }
  }

  private updatePickups(dt: number) {
    if (this.character === 'aleftina' && !this.nicoArrived) return;

    this.pickupSpawnTimer -= dt;
    if (this.pickupSpawnTimer <= 0 && this.pickups.length < 2) {
      this.pickupSpawnTimer = 8.5 + Math.random() * 4.5;
      const canHeal = this.character !== 'fyodor' && this.health < this.maxHealth;
      const kind: ArenaPickup['kind'] =
        canHeal && Math.random() < 0.55 ? 'heart' : 'coffee';
      const pad = ARENA_PADDING + 58;
      const x = pad + Math.random() * Math.max(40, this.width - pad * 2);
      const y = pad + 20 + Math.random() * Math.max(40, this.height - pad * 2 - 20);
      this.pickups.push({
        id: this.nextId++,
        x,
        y,
        kind,
        life: 11,
        maxLife: 11,
      });
    }

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      if (pk.life <= 0) {
        this.pickups.splice(i, 1);
        continue;
      }

      const dPlayer = Math.hypot(pk.x - this.px, pk.y - this.py);
      const dAleftina =
        this.character === 'aleftina' && !this.horseMounted
          ? Math.hypot(pk.x - this.ax, pk.y - this.ay)
          : Infinity;
      if (dPlayer < 32 || dAleftina < 30) {
        if (pk.kind === 'heart') {
          this.health = Math.min(this.maxHealth, this.health + 1);
          soundEngine.playLoveChime();
          this.particles.push({
            x: pk.x,
            y: pk.y - 18,
            vx: 0,
            vy: -44,
            life: 0.95,
            maxLife: 0.95,
            kind: 'pop',
            size: 13,
            color: '#E11D48',
            text: '+1 HP ♥',
          });
        } else {
          this.speedBoostTimer = 4.5;
          this.cd2 *= 0.5;
          this.cd3 *= 0.5;
          this.cd4 *= 0.5;
          this.cd5 *= 0.5;
          this.cd6 *= 0.5;
          this.cd7 *= 0.5;
          soundEngine.playTag();
          this.particles.push({
            x: pk.x,
            y: pk.y - 18,
            vx: 0,
            vy: -44,
            life: 0.95,
            maxLife: 0.95,
            kind: 'pop',
            size: 13,
            color: '#F97316',
            text: 'COFFEE BOOST!',
          });
        }
        this.score += 75;
        this.pickups.splice(i, 1);
      }
    }
  }

  private spawnCoughPuffs(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.random() - 0.5) * Math.PI * 1.4;
      const spd = 70 + Math.random() * 95;
      this.particles.push({
        x: x + Math.cos(ang) * 10,
        y: y + Math.sin(ang) * 8,
        vx: Math.cos(ang) * spd * (this.facingX >= 0 ? 1 : -1),
        vy: Math.sin(ang) * spd - 12,
        life: 0.75,
        maxLife: 0.75,
        kind: 'cough',
        size: 7 + Math.random() * 6,
        color: '#E7E5E4',
      });
    }
  }

  private spawnDust(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 20,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 80,
        vy: -15 - Math.random() * 35,
        life: 0.4,
        maxLife: 0.4,
        kind: 'dust',
        size: 3 + Math.random() * 4,
        color: '#D6D1C7',
      });
    }
  }

  private spawnBubble(
    text: string,
    x: number,
    y: number,
    targetType: SpeechBubble['targetType'],
    targetId?: number,
    accent: SpeechBubble['accent'] = 'ink'
  ) {
    // Prevent clutter: cap active bubbles to 4
    if (this.bubbles.length >= 4) {
      this.bubbles.shift();
    }
    this.bubbles.push({
      id: this.nextId++,
      text,
      x,
      y,
      targetType,
      targetId,
      life: 2.1,
      maxLife: 2.1,
      accent,
    });
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
      }
    }
  }

  private updateBubbles(dt: number) {
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.life -= dt;
      if (b.targetType === 'player') {
        b.x = this.px;
        b.y = this.py - 56;
      } else if (b.targetType === 'aleftina') {
        b.x = this.horseMounted ? this.px : this.ax;
        b.y = (this.horseMounted ? this.py : this.ay) - 52;
      }
      if (b.life <= 0) {
        this.bubbles.splice(i, 1);
      }
    }
  }

  private triggerShake(duration: number, mag: number) {
    this.shakeTimer = Math.max(this.shakeTimer, duration);
    this.shakeMag = Math.max(this.shakeMag, mag);
  }

  private cancelLoveTalk() {
    this.loveTimer = 0;
    soundEngine.stopLoveTalkAudio();
  }

  private finishWaveClear() {
    this.phase = 'WAVE_CLEAR';
    this.score += 300 * this.wave;
    soundEngine.stopSerenadeMusic();
    soundEngine.stopLoveTalkAudio();
    soundEngine.stopClubMusic();
    soundEngine.stopShortsGong();
    soundEngine.stopWolfHowl();
    soundEngine.playWaveClear();
    const res = saveRecordIfBetter(this.character, this.score, this.wave);
    this.isNewBest = this.isNewBest || res.isNewBest;
    this.emitHud();
  }

  private finishGameOver() {
    this.phase = 'GAME_OVER';
    soundEngine.stopSerenadeMusic();
    soundEngine.stopLoveTalkAudio();
    soundEngine.stopClubMusic();
    soundEngine.stopShortsGong();
    soundEngine.stopWolfHowl();
    soundEngine.playGameOver();
    const res = saveRecordIfBetter(this.character, this.score, this.wave);
    this.isNewBest = this.isNewBest || res.isNewBest;
    this.emitHud();
  }

  private syncHudPeriodic(dt: number) {
    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.08) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private buildAbilities(): AbilityUiState[] {
    if (this.character === 'nico') {
      return [
        {
          id: 'jump',
          label: 'Jump Over Heads',
          keyHint: 'Space',
          cooldown: 0,
          maxCooldown: 0,
          active: this.jumpTimer > 0,
          activeRemaining: this.jumpTimer,
        },
        {
          id: 'shove',
          label: 'Push Crowd',
          keyHint: 'J',
          cooldown: this.cd2,
          maxCooldown: 3.2,
          active: this.shoveFlash > 0,
          activeRemaining: this.shoveFlash,
        },
        {
          id: 'wolf',
          label: 'Wolf Howl',
          keyHint: 'K',
          cooldown: this.cd3,
          maxCooldown: 8.5,
          active: this.wolfTimer > 0,
          activeRemaining: this.wolfTimer,
        },
        {
          id: 'madshout',
          label: 'Mad Shout (Split)',
          keyHint: 'U',
          cooldown: this.cd4,
          maxCooldown: 7.0,
          active: false,
          activeRemaining: 0,
        },
        {
          id: 'kick',
          label: 'Kick Ladies',
          keyHint: 'F',
          cooldown: this.cd5,
          maxCooldown: 1.6,
          active: this.kickTimer > 0,
          activeRemaining: this.kickTimer,
        },
        {
          id: 'kettlebell',
          label: 'Kettlebell Swing',
          keyHint: 'G',
          cooldown: this.cd6,
          maxCooldown: 8.0,
          active: this.kettlebellTimer > 0,
          activeRemaining: this.kettlebellTimer,
        },
        {
          id: 'cough',
          label: 'Coughing Fit',
          keyHint: 'H',
          cooldown: this.cd7,
          maxCooldown: 8.5,
          active: this.coughTimer > 0,
          activeRemaining: this.coughTimer,
        },
      ];
    }

    if (this.character === 'fyodor') {
      return [
        {
          id: 'dash',
          label: 'Sprint Lunge',
          keyHint: 'Space',
          cooldown: this.cd1,
          maxCooldown: 2.2,
          active: this.dashTimer > 0,
          activeRemaining: this.dashTimer,
        },
        {
          id: 'love',
          label: 'Talk About Love',
          keyHint: 'J',
          cooldown: this.cd2,
          maxCooldown: 6.5,
          active: this.loveTimer > 0,
          activeRemaining: this.loveTimer,
        },
        {
          id: 'shorts',
          label: 'Drop Shorts',
          keyHint: 'K',
          cooldown: this.cd3,
          maxCooldown: 6.8,
          active: this.shortsOffTimer > 0,
          activeRemaining: this.shortsOffTimer,
        },
        {
          id: 'notes',
          label: 'Throw Notes',
          keyHint: 'M',
          cooldown: this.cd4,
          maxCooldown: 6.5,
          active: this.throwNotesTimer > 0,
          activeRemaining: this.throwNotesTimer,
        },
        {
          id: 'serenade',
          label: 'Love Serenade',
          keyHint: 'L',
          cooldown: this.cd5,
          maxCooldown: 7.5,
          active: this.serenadeTimer > 0,
          activeRemaining: this.serenadeTimer,
        },
        {
          id: 'club',
          label: 'Club Fever',
          keyHint: 'N',
          cooldown: this.cd6,
          maxCooldown: 8.5,
          active: this.clubTimer > 0,
          activeRemaining: this.clubTimer,
        },
      ];
    }

    const primaryLabel =
      this.protectorLoadout === 'torch'
        ? 'Swing Fire Stick'
        : 'Shoot Arrows';
    return [
      {
        id: 'attack',
        label: primaryLabel,
        keyHint: 'Space',
        cooldown: 0,
        maxCooldown: 0,
        active:
          this.protectorLoadout === 'torch'
            ? this.torchSwingTimer > 0
            : this.bowShootCd > 0.08,
        activeRemaining:
          this.protectorLoadout === 'torch'
            ? this.torchSwingTimer
            : this.bowShootCd,
      },
      {
        id: 'shout',
        label: 'Back Off Shout',
        keyHint: 'J',
        cooldown: this.cd2,
        maxCooldown: 6.5,
        active: this.shoutTimer > 0,
        activeRemaining: this.shoutTimer,
      },
      {
        id: 'cycle',
        label: this.horseMounted ? 'Mounted (Switch)' : 'Switch Gear',
        keyHint: 'K',
        cooldown: 0,
        maxCooldown: 1,
        active: this.horseMounted,
        activeRemaining: 0,
      },
      {
        id: 'kick',
        label: 'Kick Away',
        keyHint: 'F',
        cooldown: this.cd4,
        maxCooldown: 1.5,
        active: this.kickTimer > 0,
        activeRemaining: this.kickTimer,
      },
      {
        id: 'pepper',
        label: 'Pepper Spray',
        keyHint: 'C',
        cooldown: this.cd5,
        maxCooldown: 6.5,
        active: this.pepperSprayTimer > 0,
        activeRemaining: this.pepperSprayTimer,
      },
      {
        id: 'handbag',
        label: 'Handbag Swing',
        keyHint: 'B',
        cooldown: this.cd6,
        maxCooldown: 4.0,
        active: this.handbagTimer > 0,
        activeRemaining: this.handbagTimer,
      },
    ];
  }

  public emitHud() {
    this.onHudUpdate({
      phase: this.phase,
      character: this.character,
      wave: this.wave,
      score: this.score,
      waveTimer: this.waveTimer,
      waveDuration: this.waveDuration,
      health: this.health,
      maxHealth: this.maxHealth,
      quotaCurrent: this.quotaCurrent,
      quotaTarget: this.quotaTarget,
      crowdCount: this.crowd.length,
      protectorLoadout: this.protectorLoadout,
      nicoArrived: this.nicoArrived,
      horseMounted: this.horseMounted,
      terminatorActive: this.terminator.active,
      statusBanner: this.statusBanner,
      abilities: this.buildAbilities(),
      isNewBest: this.isNewBest,
    });
  }
}
