'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'motion/react';
import minimalLoveLogo from '@/src/assets/images/minimal_love_logo_1797284062127.jpg';
import {
  Crosshair,
  Flame,
  Gamepad2,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CrowdGameEngine } from '@/lib/game/engine';
import { soundEngine } from '@/lib/game/sound';
import {
  loadPreferences,
  loadRecords,
  savePreferences,
} from '@/lib/game/storage';
import type {
  CharacterId,
  HudSnapshot,
  ProtectorLoadout,
  RecordsMap,
} from '@/lib/game/types';
import { CharacterSketch } from './CharacterSketch';
import { TouchPad } from './TouchPad';

interface CharacterCardMeta {
  id: CharacterId;
  name: string;
  role: string;
  crowdRule: string;
  summary: string;
  abilities: string[];
  accentBorder: string;
}

const CHARACTERS: CharacterCardMeta[] = [
  {
    id: 'nico',
    name: 'Niko',
    role: 'Escape the Chase',
    crowdRule: 'Female crowd hunts Niko',
    summary:
      'Muscular runner dodging a relentless pursuing crowd. Vault over heads, shove space clear, howl as a wolf, or shout to freeze and split the mob.',
    abilities: [
      'Vault Jump over heads (Space)',
      'Muscular Shove (J) & Kick Ladies (F)',
      'Wolf Howl (K) & Kettlebell Swing (G)',
      'Mad Shout (U) & Coughing Fit (H)',
    ],
    accentBorder: 'hover:border-[#F97316]',
  },
  {
    id: 'fyodor',
    name: 'Fyodor',
    role: 'Chase the Crowd',
    crowdRule: 'Female crowd flees screaming',
    summary:
      'Skinny hopeless romantic chasing nearby ladies. Talk about love on the move, play a guitar serenade, or drop your shorts so they edge closer.',
    abilities: [
      'Sprint Lunge to tag (Space)',
      'Talk About Love lure (J)',
      'Drop Shorts (K) & Throw Notes (M)',
      'Love Serenade (L) & Club Fever (N)',
    ],
    accentBorder: 'hover:border-[#E11D48]',
  },
  {
    id: 'aleftina',
    name: 'Aleftina & Niko',
    role: 'Protector Survival',
    crowdRule: 'Male crowd hunts Aleftina',
    summary:
      'Aleftina flees with pepper spray and handbag swings until lightning summons Niko. Steer Niko to defend her with fire, bow, kick, or horse.',
    abilities: [
      'Constant Fire Stick, Bow, or Horse',
      'Back off shout (J) & Kick Away (F)',
      'Pepper Spray (C) & Handbag Swing (B)',
      'Switch gear mid-battle (K / 1-3)',
    ],
    accentBorder: 'hover:border-[#CA8A04]',
  },
];

const INITIAL_HUD: HudSnapshot = {
  phase: 'TITLE_MENU',
  character: 'nico',
  wave: 1,
  score: 0,
  waveTimer: 25,
  waveDuration: 25,
  health: 5,
  maxHealth: 5,
  quotaCurrent: 0,
  quotaTarget: 12,
  crowdCount: 0,
  protectorLoadout: 'torch',
  nicoArrived: true,
  horseMounted: false,
  terminatorActive: false,
  statusBanner: null,
  abilities: [],
  isNewBest: false,
};

export function CrowdshiftGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const arenaWrapRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<CrowdGameEngine | null>(null);
  const aimPointerIdRef = useRef<number | null>(null);
  const aimTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const primaryBtnPointerIdRef = useRef<number | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [selectedChar, setSelectedChar] = useState<CharacterId>('nico');
  const [startingLoadout, setStartingLoadout] =
    useState<ProtectorLoadout>('torch');
  const [records, setRecords] = useState<RecordsMap>({
    nico: { bestScore: 0, bestWave: 0 },
    fyodor: { bestScore: 0, bestWave: 0 },
    aleftina: { bestScore: 0, bestWave: 0 },
  });
  const [muted, setMuted] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(false);

  // Initialize records & preferences on mount
  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setRecords(loadRecords());
      const prefs = loadPreferences();
      setMuted(prefs.muted);
      soundEngine.setMuted(prefs.muted);
      setShowTouchPad(prefs.showTouchControls);
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  // Create simulation engine & animation loop
  useEffect(() => {
    const engine = new CrowdGameEngine((snapshot) => {
      setHud(snapshot);
      if (
        snapshot.phase === 'WAVE_CLEAR' ||
        snapshot.phase === 'GAME_OVER'
      ) {
        setRecords(loadRecords());
      }
    });
    engineRef.current = engine;

    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const canvas = canvasRef.current;
      const ctx = canvas ? canvas.getContext('2d') : null;
      engine.step(dt, ctx);
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      soundEngine.stopSerenadeMusic();
      soundEngine.stopLoveTalkAudio();
      soundEngine.stopClubMusic();
      soundEngine.stopShortsGong();
      soundEngine.stopWolfHowl();
      engineRef.current = null;
    };
  }, []);

  // Resize canvas cleanly to fit arena container with DPR support
  useEffect(() => {
    const updateSize = () => {
      const wrap = arenaWrapRef.current;
      const canvas = canvasRef.current;
      const engine = engineRef.current;
      if (!wrap || !canvas || !engine) return;

      const rect = wrap.getBoundingClientRect();
      const w = Math.max(280, Math.floor(rect.width));
      const h = Math.max(260, Math.floor(rect.height));
      const dpr = Math.min(2, window.devicePixelRatio || 1);

      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      engine.setArenaSize(w, h);
    };

    updateSize();
    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateSize())
        : null;
    if (observer && arenaWrapRef.current) {
      observer.observe(arenaWrapRef.current);
    }
    window.addEventListener('resize', updateSize);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [hud.phase, showTouchPad]);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        [
          'Space',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
        ].includes(e.code)
      ) {
        if (engineRef.current?.getPhase() === 'PLAYING') {
          e.preventDefault();
        }
      }
      engineRef.current?.setKey(e.code, true);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      engineRef.current?.setKey(e.code, false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
    savePreferences({ muted: next, showTouchControls: showTouchPad });
  };

  const toggleTouchControls = () => {
    const next = !showTouchPad;
    setShowTouchPad(next);
    savePreferences({ muted, showTouchControls: next });
  };

  const handleStart = (char: CharacterId = selectedChar) => {
    setSelectedChar(char);
    engineRef.current?.startNewGame(char, startingLoadout);
  };

  const isPlayingView = hud.phase !== 'TITLE_MENU';

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F3] text-[#141414]">
      {/* Top Bar Contract: 3 clean zones */}
      <header className="border-b border-[#DCD6C8] bg-[#FAF8F3]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-3 sm:gap-8 sm:px-6 sm:py-3.5">
          <button
            type="button"
            onClick={() => engineRef.current?.returnToMenu()}
            aria-label="Return to character selection"
            className="group relative flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Image
              src={minimalLoveLogo}
              alt="Fight for Love Emblem"
              width={44}
              height={44}
              referrerPolicy="no-referrer"
              className="h-full w-full scale-[1.55] object-contain mix-blend-multiply"
              priority
            />
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57534E]">
            <span className="whitespace-nowrap shrink-0">WASD or Arrows to Move</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap shrink-0">Space / J / K / U / M / F / G / H / L / N / C / B for Abilities</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap shrink-0">1 / 2 / 3 to Swap Protector Gear</span>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTouchControls}
              className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-lg border px-2.5 py-1.5 sm:px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showTouchPad
                  ? 'border-[#141414] bg-[#141414] text-white'
                  : 'border-[#DCD6C8] bg-white text-[#141414] hover:border-[#141414]'
              }`}
              title="Toggle on-screen movement pad"
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              <span className="sm:hidden">Pad</span>
              <span className="hidden sm:inline">On-Screen Pad</span>
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD6C8] bg-white px-2.5 py-1.5 sm:px-3 text-xs font-semibold text-[#141414] transition-colors hover:border-[#141414] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" />
              )}
              <span className="sm:hidden">{muted ? 'Muted' : 'Sound'}</span>
              <span className="hidden sm:inline">{muted ? 'Muted' : 'Sound On'}</span>
            </button>
          </div>
        </div>
      </header>

      {!isPlayingView ? (
        /* TITLE & CHARACTER SELECTION */
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-6 py-8">
          <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <h1
                className="font-[family-name:var(--font-bricolage)] text-4xl font-extrabold tracking-tight text-[#141414] sm:text-5xl"
                style={{ textWrap: 'balance' }}
              >
                Pick your character. Flip the crowd.
              </h1>
              <p className="mt-2.5 text-base leading-relaxed text-[#57534E]">
                Every silhouette in the swarm reacts to who enters the arena—either hunting you down, fleeing in terror, or chasing Aleftina until Niko arrives in a flash of lightning.
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleStart(selectedChar)}
              className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#141414] bg-[#141414] px-7 py-3.5 text-sm font-bold text-white shadow-[4px_4px_0_#FACC15] transition-transform active:translate-y-0.5 hover:-translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Start Game as {CHARACTERS.find((c) => c.id === selectedChar)?.name}</span>
            </button>
          </div>

          {/* 3 Character Cards */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {CHARACTERS.map((char) => {
              const isSelected = selectedChar === char.id;
              const rec = records[char.id];

              return (
                <div
                  key={char.id}
                  onClick={() => setSelectedChar(char.id)}
                  onDoubleClick={() => handleStart(char.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedChar(char.id);
                    }
                  }}
                  className={`flex flex-col justify-between rounded-2xl border-2 bg-white p-6 text-left select-none transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#141414] shadow-[6px_6px_0_#141414]'
                      : `border-[#DCD6C8] ${char.accentBorder}`
                  }`}
                >
                  <div>
                    {/* Quiet unboxed metadata line */}
                    <div className="flex items-center justify-between text-xs font-medium text-[#57534E]">
                      <span>{char.role}</span>
                      <span className="tabular-nums">
                        Best {rec.bestScore} · Wave {rec.bestWave}
                      </span>
                    </div>

                    <div className="my-4 flex items-center justify-between gap-4 border-b border-[#DCD6C8]/70 pb-4">
                      <div>
                        <h2 className="font-[family-name:var(--font-bricolage)] text-2xl font-extrabold text-[#141414]">
                          {char.name}
                        </h2>
                        <p className="mt-1 text-xs font-semibold text-[#57534E]">
                          {char.crowdRule}
                        </p>
                      </div>
                      <div className="shrink-0">
                        <CharacterSketch character={char.id} />
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed text-[#57534E]">
                      {char.summary}
                    </p>

                    <ul className="mt-4 space-y-1.5 text-sm font-medium text-[#141414]">
                      {char.abilities.map((ab) => (
                        <li key={ab} className="flex items-center gap-2">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#141414] shrink-0" />
                          <span>{ab}</span>
                        </li>
                      ))}
                    </ul>

                    {/* Starting Gear choice for Aleftina Protector Mode */}
                    {char.id === 'aleftina' && (
                      <div
                        className="mt-4 border-t border-[#DCD6C8]/70 pt-3.5"
                        onClick={(e) => e.stopPropagation()}
                        onDoubleClick={(e) => e.stopPropagation()}
                      >
                        <div className="mb-2 text-xs font-semibold text-[#57534E]">
                          Niko&apos;s Starting Protection
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              { id: 'torch', label: 'Fire Stick' },
                              { id: 'bow', label: 'Bow' },
                              { id: 'horse', label: 'Horse' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                setSelectedChar('aleftina');
                                setStartingLoadout(opt.id);
                              }}
                              className={`rounded-lg border px-2 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                                startingLoadout === opt.id
                                  ? 'border-[#141414] bg-[#FACC15] text-[#141414]'
                                  : 'border-[#DCD6C8] bg-[#FAF8F3] text-[#57534E] hover:border-[#141414]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-6 pt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStart(char.id);
                      }}
                      className={`w-full rounded-xl border-2 px-4 py-2.5 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        isSelected
                          ? 'border-[#141414] bg-[#141414] text-white'
                          : 'border-[#141414] bg-white text-[#141414] hover:bg-[#141414] hover:text-white'
                      }`}
                    >
                      Play {char.name}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      ) : (
        /* ACTIVE GAME ARENA */
        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-3 px-4 py-3 sm:px-6">
          {/* Unobtrusive Top Arena HUD */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DCD6C8] bg-white px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-4 text-sm font-semibold">
              <span className="font-[family-name:var(--font-bricolage)] text-base font-extrabold text-[#141414]">
                {hud.character === 'nico'
                  ? 'Niko'
                  : hud.character === 'fyodor'
                    ? 'Fyodor'
                    : hud.nicoArrived
                      ? 'Niko & Aleftina'
                      : 'Aleftina (Solo)'}
              </span>
              <span aria-hidden="true" className="text-[#DCD6C8]">
                /
              </span>
              <span className="font-mono tabular-nums text-[#141414]">
                Wave {hud.wave}
              </span>
              <span aria-hidden="true" className="text-[#DCD6C8]">
                ·
              </span>
              <span className="font-mono tabular-nums text-[#141414]">
                {Math.ceil(hud.waveTimer)}s
              </span>
              <span aria-hidden="true" className="text-[#DCD6C8]">
                ·
              </span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#141414]">
                <Trophy className="h-3.5 w-3.5 text-[#CA8A04]" />
                {hud.score}
              </span>
              <span aria-hidden="true" className="text-[#DCD6C8]">
                ·
              </span>
              <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#57534E]">
                <Users className="h-3.5 w-3.5" />
                {hud.crowdCount}
              </span>
            </div>

            <div className="flex items-center gap-4">
              {hud.character === 'fyodor' ? (
                <div className="flex items-center gap-2 text-sm font-bold text-[#E11D48]">
                  <Heart className="h-4 w-4 fill-current" />
                  <span className="font-mono tabular-nums">
                    Caught {hud.quotaCurrent}/{hud.quotaTarget}
                  </span>
                </div>
              ) : (
                <div
                  className="flex items-center gap-1"
                  aria-label={`Health ${hud.health} of ${hud.maxHealth}`}
                >
                  {Array.from({ length: hud.maxHealth }).map((_, idx) => (
                    <Heart
                      key={idx}
                      className={`h-4 w-4 ${
                        idx < hud.health
                          ? 'fill-[#E11D48] text-[#E11D48]'
                          : 'text-[#DCD6C8]'
                      }`}
                    />
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCD6C8] bg-[#FAF8F3] px-3 py-1.5 text-xs font-bold text-[#141414] hover:border-[#141414] whitespace-nowrap cursor-pointer"
                >
                  {hud.phase === 'PAUSED' ? (
                    <Play className="h-3.5 w-3.5" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" />
                  )}
                  <span>{hud.phase === 'PAUSED' ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.returnToMenu()}
                  className="rounded-lg border border-[#DCD6C8] bg-[#FAF8F3] px-3 py-1.5 text-xs font-bold text-[#141414] hover:border-[#141414] whitespace-nowrap cursor-pointer"
                >
                  Characters
                </button>
              </div>
            </div>
          </div>

          {/* Canvas Arena Viewport */}
          <div
            ref={arenaWrapRef}
            className="relative min-h-[440px] sm:min-h-[460px] flex-1 overflow-hidden rounded-2xl bg-[#FAF8F3]"
          >
            <canvas
              ref={canvasRef}
              onPointerMove={(e) => {
                if (
                  e.pointerType === 'mouse' &&
                  (aimPointerIdRef.current === e.pointerId || e.buttons > 0)
                ) {
                  const rect = e.currentTarget.getBoundingClientRect();
                  engineRef.current?.setPointerAim(
                    e.clientX - rect.left,
                    e.clientY - rect.top,
                    true
                  );
                }
              }}
              onPointerDown={(e) => {
                aimPointerIdRef.current = e.pointerId;
                const rect = e.currentTarget.getBoundingClientRect();
                if (e.pointerType === 'mouse') {
                  engineRef.current?.setPointerAim(
                    e.clientX - rect.left,
                    e.clientY - rect.top,
                    true
                  );
                  engineRef.current?.setHoldPrimaryAttack(true);
                  if (hud.phase === 'PLAYING') {
                    engineRef.current?.triggerAbility(1);
                  }
                } else {
                  aimTouchStartRef.current = { x: e.clientX, y: e.clientY };
                }
              }}
              onPointerUp={(e) => {
                if (aimPointerIdRef.current === e.pointerId) {
                  aimPointerIdRef.current = null;
                  if (e.pointerType === 'mouse') {
                    engineRef.current?.setHoldPrimaryAttack(false);
                    engineRef.current?.setPointerAim(0, 0, false);
                  } else {
                    const start = aimTouchStartRef.current;
                    aimTouchStartRef.current = null;
                    if (
                      start &&
                      Math.hypot(e.clientX - start.x, e.clientY - start.y) < 12 &&
                      hud.phase === 'PLAYING'
                    ) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      engineRef.current?.setPointerAim(
                        e.clientX - rect.left,
                        e.clientY - rect.top,
                        true
                      );
                      engineRef.current?.triggerAbility(1);
                      engineRef.current?.setPointerAim(0, 0, false);
                    }
                  }
                }
              }}
              onPointerLeave={(e) => {
                if (aimPointerIdRef.current === e.pointerId) {
                  aimPointerIdRef.current = null;
                  aimTouchStartRef.current = null;
                  engineRef.current?.setHoldPrimaryAttack(false);
                  engineRef.current?.setPointerAim(0, 0, false);
                }
              }}
              onPointerCancel={(e) => {
                if (aimPointerIdRef.current === e.pointerId) {
                  aimPointerIdRef.current = null;
                  aimTouchStartRef.current = null;
                  engineRef.current?.setHoldPrimaryAttack(false);
                  engineRef.current?.setPointerAim(0, 0, false);
                }
              }}
              className="block h-full w-full touch-auto select-none cursor-crosshair"
            />

            {/* Top-center transient wave/event banner */}
            <AnimatePresence>
              {hud.statusBanner && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  className="pointer-events-none absolute left-1/2 top-4 sm:top-5 -translate-x-1/2 rounded-xl border-2 border-[#141414] bg-white px-3.5 py-1.5 font-[family-name:var(--font-bricolage)] text-xs sm:text-sm font-extrabold text-[#141414] shadow-[3px_3px_0_#141414] whitespace-nowrap"
                >
                  {hud.statusBanner}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Pause / Wave Clear / Game Over Modals */}
            <AnimatePresence>
              {(hud.phase === 'PAUSED' ||
                hud.phase === 'WAVE_CLEAR' ||
                hud.phase === 'GAME_OVER') && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="absolute inset-0 z-20 flex items-center justify-center bg-[#141414]/40 p-4 backdrop-blur-[2px]"
                >
                  <motion.div
                    initial={{ scale: 0.94, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.96, opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="w-full max-w-md rounded-2xl border-2 border-[#141414] bg-white p-6 text-center shadow-[8px_8px_0_#141414]"
                  >
                    {hud.phase === 'PAUSED' && (
                      <>
                        <h2 className="font-[family-name:var(--font-bricolage)] text-2xl font-extrabold">
                          Game Paused
                        </h2>
                        <p className="mt-2 text-sm text-[#57534E]">
                          Wave {hud.wave} · Score {hud.score}
                        </p>
                        <div className="mt-6 flex flex-wrap justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => engineRef.current?.togglePause()}
                            className="rounded-xl border-2 border-[#141414] bg-[#141414] px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
                          >
                            Resume
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStart(hud.character)}
                            className="rounded-xl border-2 border-[#141414] bg-white px-5 py-2.5 text-sm font-bold text-[#141414] cursor-pointer"
                          >
                            Restart
                          </button>
                          <button
                            type="button"
                            onClick={() => engineRef.current?.returnToMenu()}
                            className="rounded-xl border border-[#DCD6C8] bg-[#FAF8F3] px-5 py-2.5 text-sm font-semibold text-[#57534E] cursor-pointer"
                          >
                            Characters
                          </button>
                        </div>
                      </>
                    )}

                    {hud.phase === 'WAVE_CLEAR' && (
                      <>
                        <h2 className="font-[family-name:var(--font-bricolage)] text-3xl font-extrabold text-[#141414]">
                          Wave {hud.wave} Complete!
                        </h2>
                        <p className="mt-2 text-sm text-[#57534E]">
                          Total Score:{' '}
                          <span className="font-mono font-bold text-[#141414] tabular-nums">
                            {hud.score}
                          </span>
                          {hud.isNewBest ? ' · New Personal Best!' : ''}
                        </p>
                        <div className="mt-6 flex justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => engineRef.current?.nextWave()}
                            className="inline-flex items-center gap-2 rounded-xl border-2 border-[#141414] bg-[#FACC15] px-6 py-3 text-sm font-extrabold text-[#141414] shadow-[3px_3px_0_#141414] cursor-pointer"
                          >
                            <Play className="h-4 w-4 fill-current" />
                            <span>Start Wave {hud.wave + 1}</span>
                          </button>
                        </div>
                      </>
                    )}

                    {hud.phase === 'GAME_OVER' && (
                      <>
                        <h2 className="font-[family-name:var(--font-bricolage)] text-3xl font-extrabold text-[#E11D48]">
                          {hud.character === 'fyodor'
                            ? 'Time Expired!'
                            : 'Overwhelmed by the Crowd!'}
                        </h2>
                        <div className="mt-3 space-y-1 text-sm text-[#57534E]">
                          <div>
                            Wave Reached:{' '}
                            <span className="font-mono font-bold text-[#141414] tabular-nums">
                              {hud.wave}
                            </span>{' '}
                            · Final Score:{' '}
                            <span className="font-mono font-bold text-[#141414] tabular-nums">
                              {hud.score}
                            </span>
                          </div>
                          {hud.isNewBest && (
                            <div className="font-bold text-[#CA8A04]">
                              New Personal Best!
                            </div>
                          )}
                        </div>
                        <div className="mt-6 flex flex-wrap justify-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleStart(hud.character)}
                            className="inline-flex items-center gap-2 rounded-xl border-2 border-[#141414] bg-[#141414] px-6 py-2.5 text-sm font-bold text-white cursor-pointer"
                          >
                            <RotateCcw className="h-4 w-4" />
                            <span>Play Again</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => engineRef.current?.returnToMenu()}
                            className="rounded-xl border-2 border-[#141414] bg-white px-5 py-2.5 text-sm font-bold text-[#141414] cursor-pointer"
                          >
                            Switch Character
                          </button>
                        </div>
                      </>
                    )}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Dedicated Touch Control Dock BELOW Playing Field (zero arena obstruction) */}
          {showTouchPad && hud.phase === 'PLAYING' && (
            <div className="flex touch-pan-y items-center justify-between gap-4 rounded-xl border border-[#DCD6C8] bg-white px-4 py-2.5 sm:px-6 sm:py-3">
              <div className="flex items-center gap-3">
                <TouchPad
                  onMove={(x, y) => engineRef.current?.setVirtualMove(x, y)}
                />
                <span className="hidden sm:inline text-xs font-semibold text-[#57534E]">
                  Move
                </span>
              </div>

              {hud.abilities[0] &&
                !(hud.character === 'aleftina' && !hud.nicoArrived) && (
                  <button
                    type="button"
                    aria-label={hud.abilities[0].label}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      primaryBtnPointerIdRef.current = e.pointerId;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      engineRef.current?.setHoldPrimaryAttack(true);
                      engineRef.current?.triggerAbility(1);
                    }}
                    onPointerUp={(e) => {
                      if (primaryBtnPointerIdRef.current !== e.pointerId) return;
                      primaryBtnPointerIdRef.current = null;
                      engineRef.current?.setHoldPrimaryAttack(false);
                    }}
                    onPointerCancel={(e) => {
                      if (primaryBtnPointerIdRef.current !== e.pointerId) return;
                      primaryBtnPointerIdRef.current = null;
                      engineRef.current?.setHoldPrimaryAttack(false);
                    }}
                    className={`flex h-20 w-20 sm:h-24 sm:w-24 touch-none select-none flex-col items-center justify-center rounded-full border-2 border-[#141414] px-2 text-center text-[11px] sm:text-xs font-extrabold leading-tight shadow-[3px_3px_0_#141414] transition-transform active:scale-95 cursor-pointer ${
                      hud.abilities[0].active
                        ? 'bg-[#FACC15] text-[#141414]'
                        : hud.abilities[0].cooldown > 0.05
                          ? 'bg-[#FAF8F3] text-[#57534E]'
                          : 'bg-[#141414] text-white'
                    }`}
                  >
                    <span>{hud.abilities[0].label}</span>
                    {hud.abilities[0].cooldown > 0.05 && (
                      <span className="mt-0.5 font-mono text-[10px] tabular-nums text-[#E11D48]">
                        {hud.abilities[0].cooldown.toFixed(1)}s
                      </span>
                    )}
                  </button>
                )}
            </div>
          )}

          {/* Bottom Ability & Protector Gear Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 rounded-xl border border-[#DCD6C8] bg-white px-3 py-2.5 sm:px-4">
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              {hud.abilities.map((ab, idx) => {
                const slot = (idx + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
                const onCooldown = ab.cooldown > 0.05;
                const disabled =
                  hud.phase !== 'PLAYING' ||
                  hud.terminatorActive ||
                  (hud.character === 'aleftina' && !hud.nicoArrived && slot <= 4);

                return (
                  <button
                    key={ab.id}
                    type="button"
                    disabled={disabled || onCooldown}
                    onPointerDown={() => {
                      if (slot === 1 && !disabled && !onCooldown) {
                        engineRef.current?.setHoldPrimaryAttack(true);
                      }
                    }}
                    onPointerUp={() => {
                      if (slot === 1) {
                        engineRef.current?.setHoldPrimaryAttack(false);
                      }
                    }}
                    onPointerLeave={() => {
                      if (slot === 1) {
                        engineRef.current?.setHoldPrimaryAttack(false);
                      }
                    }}
                    onPointerCancel={() => {
                      if (slot === 1) {
                        engineRef.current?.setHoldPrimaryAttack(false);
                      }
                    }}
                    onClick={() => engineRef.current?.triggerAbility(slot)}
                    className={`relative flex min-h-[44px] touch-manipulation select-none items-center gap-2 overflow-hidden rounded-xl border-2 px-3 py-2 sm:px-4 text-xs font-bold transition-transform active:scale-95 whitespace-nowrap cursor-pointer disabled:cursor-not-allowed ${
                      ab.active
                        ? 'border-[#141414] bg-[#FACC15] text-[#141414]'
                        : onCooldown || disabled
                          ? 'border-[#DCD6C8] bg-[#FAF8F3] text-[#57534E]'
                          : 'border-[#141414] bg-white text-[#141414] hover:bg-[#FAF8F3]'
                    }`}
                  >
                    <span className="hidden sm:inline rounded border border-[#141414]/30 bg-[#FAF8F3] px-1.5 py-0.5 font-mono text-[11px] text-[#141414]">
                      {ab.keyHint}
                    </span>
                    <span>{ab.label}</span>
                    {onCooldown && (
                      <span className="font-mono tabular-nums text-[#E11D48]">
                        {ab.cooldown.toFixed(1)}s
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Protector Weapon & Horse Selector in Aleftina Mode */}
            {hud.character === 'aleftina' && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#57534E] whitespace-nowrap">
                  Gear:
                </span>
                <button
                  type="button"
                  disabled={!hud.nicoArrived}
                  onClick={() =>
                    engineRef.current?.selectProtectorLoadout('torch')
                  }
                  className={`inline-flex min-h-[44px] touch-manipulation select-none items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                    hud.protectorLoadout === 'torch'
                      ? 'border-[#141414] bg-[#F97316] text-white'
                      : 'border-[#DCD6C8] bg-[#FAF8F3] text-[#141414]'
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span>1. Fire Stick</span>
                </button>
                <button
                  type="button"
                  disabled={!hud.nicoArrived}
                  onClick={() =>
                    engineRef.current?.selectProtectorLoadout('bow')
                  }
                  className={`inline-flex min-h-[44px] touch-manipulation select-none items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                    hud.protectorLoadout === 'bow'
                      ? 'border-[#141414] bg-[#141414] text-white'
                      : 'border-[#DCD6C8] bg-[#FAF8F3] text-[#141414]'
                  }`}
                >
                  <Crosshair className="h-3.5 w-3.5" />
                  <span>2. Bow</span>
                </button>
                <button
                  type="button"
                  disabled={!hud.nicoArrived}
                  onClick={() =>
                    engineRef.current?.selectProtectorLoadout('horse')
                  }
                  className={`inline-flex min-h-[44px] touch-manipulation select-none items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                    hud.protectorLoadout === 'horse'
                      ? 'border-[#141414] bg-[#FACC15] text-[#141414]'
                      : 'border-[#DCD6C8] bg-[#FAF8F3] text-[#141414]'
                  }`}
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span>3. Horse</span>
                </button>
              </div>
            )}
          </div>
        </main>
      )}
    </div>
  );
}
