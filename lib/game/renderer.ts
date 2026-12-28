import type {
  ArenaPickup,
  ArrowProjectile,
  CharacterId,
  CrowdAgent,
  Particle,
  ProtectorLoadout,
  SpeechBubble,
  TerminatorEvent,
} from './types';

export interface RenderState {
  width: number;
  height: number;
  character: CharacterId;
  time: number;
  discoTimer: number;
  shakeX: number;
  shakeY: number;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facingX: number;
    facingY: number;
    animPhase: number;
    jumpZ: number;
    shoveFlash: number;
    wolfTimer: number;
    loveTimer: number;
    shortsOffTimer: number;
    torchSwingTimer: number;
    kickTimer: number;
    kettlebellTimer: number;
    coughTimer: number;
    serenadeTimer: number;
    speedBoostTimer: number;
    shoutTimer: number;
    invulnTimer: number;
    horseMounted: boolean;
    protectorLoadout: ProtectorLoadout;
  };
  aleftina: {
    active: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    animPhase: number;
    invulnTimer: number;
    mounted: boolean;
    pepperSprayTimer: number;
    pepperAngle: number;
    handbagTimer: number;
  };
  nicoArrived: boolean;
  terminator: TerminatorEvent;
  crowd: CrowdAgent[];
  arrows: ArrowProjectile[];
  particles: Particle[];
  pickups: ArenaPickup[];
  bubbles: SpeechBubble[];
}

const INK = '#141414';
const PAPER = '#FAF8F3';
const WHITE = '#FFFFFF';
const YELLOW = '#FACC15';
const RED = '#E11D48';
const ORANGE = '#F97316';

export function renderArena(
  ctx: CanvasRenderingContext2D,
  state: RenderState
): void {
  const { width, height } = state;

  ctx.save();
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, width, height);

  // Apply subtle camera micro-shake
  ctx.translate(state.shakeX, state.shakeY);

  // Subtle hand-drawn arena boundary & faint paper sketch marks
  drawArenaBackdrop(ctx, width, height, state.terminator);

  // Club Fever nightclub dance floor transform behind characters
  const discoAlpha =
    state.discoTimer > 0
      ? Math.min(1, state.discoTimer / 0.65, (6.0 - state.discoTimer + 0.08) / 0.35)
      : 0;
  if (discoAlpha > 0.01) {
    drawDiscoFloor(ctx, width, height, state.time, discoAlpha);
  }

  // Ground scorch mark after Terminator arrival
  if (state.nicoArrived && state.character === 'aleftina') {
    ctx.save();
    ctx.strokeStyle = 'rgba(20, 20, 20, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(
      state.terminator.sphereX,
      state.terminator.sphereY + 4,
      44,
      19,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.restore();
  }

  // Terminator back-aura & lightning bolts behind characters so Niko is 100% crisp and visible
  if (state.terminator.active) {
    drawTerminatorBackdropAndBolts(ctx, state.terminator);
  }

  // Collect all Y-sorted renderables so closer figures overlap naturally just like the reference crowd
  type DrawItem = { y: number; draw: () => void };
  const items: DrawItem[] = [];

  // Arena floor pickups
  for (const pk of state.pickups) {
    drawPickup(ctx, pk, state.time);
  }

  for (const agent of state.crowd) {
    items.push({
      y: agent.y,
      draw: () => drawCrowdAgent(ctx, agent, state.time),
    });
  }

  if (state.character === 'aleftina' && state.aleftina.active && !state.aleftina.mounted) {
    items.push({
      y: state.aleftina.y,
      draw: () =>
        drawAleftina(
          ctx,
          state.aleftina.x,
          state.aleftina.y,
          state.aleftina.vx,
          state.aleftina.animPhase,
          state.aleftina.invulnTimer,
          state.time,
          state.aleftina.pepperSprayTimer,
          state.aleftina.pepperAngle,
          state.aleftina.handbagTimer
        ),
    });
  }

  // Draw player (unless Aleftina mode before Nico arrives)
  if (state.character !== 'aleftina' || state.nicoArrived || state.terminator.active) {
    const p = state.player;
    items.push({
      y: p.y,
      draw: () => {
        if (state.character === 'nico') {
          if (p.wolfTimer > 0) {
            drawWolfNico(ctx, p.x, p.y, p.facingX, p.animPhase, p.jumpZ, state.time);
          } else {
            drawMuscularNico(
              ctx,
              p.x,
              p.y,
              p.facingX,
              p.facingY,
              p.animPhase,
              p.jumpZ,
              p.invulnTimer,
              p.shoveFlash,
              null,
              0,
              p.kickTimer,
              p.kettlebellTimer,
              p.coughTimer,
              state.time
            );
          }
        } else if (state.character === 'fyodor') {
          drawSkinnyFyodor(
            ctx,
            p.x,
            p.y,
            p.facingX,
            p.animPhase,
            p.loveTimer > 0,
            p.shortsOffTimer > 0,
            p.serenadeTimer > 0,
            state.discoTimer > 0,
            p.invulnTimer,
            state.time
          );
        } else if (state.character === 'aleftina') {
          if (p.horseMounted) {
            drawNicoAndAleftinaOnHorse(
              ctx,
              p.x,
              p.y,
              p.facingX,
              p.facingY,
              p.animPhase,
              p.protectorLoadout === 'bow',
              state.time,
              state.aleftina.pepperSprayTimer,
              state.aleftina.pepperAngle,
              state.aleftina.handbagTimer
            );
          } else {
            drawMuscularNico(
              ctx,
              p.x,
              p.y,
              p.facingX,
              p.facingY,
              p.animPhase,
              0,
              p.invulnTimer,
              p.shoveFlash,
              p.protectorLoadout,
              p.torchSwingTimer,
              p.kickTimer,
              0,
              0,
              state.time
            );
          }
        }
      },
    });
  }

  items.sort((a, b) => a.y - b.y);
  for (const item of items) {
    item.draw();
  }

  // Arrows
  for (const arrow of state.arrows) {
    drawArrow(ctx, arrow);
  }

  // Particles (hearts, embers, dust, shockwave rings, notes, cough, pepper, popups)
  for (const pt of state.particles) {
    drawParticle(ctx, pt);
  }

  // Terminator crisp outer sphere rim (transparent center so Niko is never washed out)
  if (state.terminator.active) {
    drawTerminatorRim(ctx, state.terminator);
  }

  // Overhead Club Fever mirror ball, sweeping light rays & speakers
  if (discoAlpha > 0.01) {
    drawDiscoCeilingAndLights(ctx, width, height, state.time, discoAlpha);
  }

  // Comic Speech Bubbles on top of everything
  for (const bubble of state.bubbles) {
    drawSpeechBubble(ctx, bubble, width);
  }

  ctx.restore();
}

function drawDiscoFloor(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  alpha: number
) {
  ctx.save();
  // Clip cleanly inside the comic panel frame
  ctx.beginPath();
  ctx.rect(12, 12, width - 24, height - 24);
  ctx.clip();

  // Deep club dusk tint so neon tiles and white-filled comic characters pop crisply
  ctx.fillStyle = `rgba(17, 10, 38, ${0.74 * alpha})`;
  ctx.fillRect(12, 12, width - 24, height - 24);

  // Beat pulse synced to ~128 BPM house track
  const beatPos = time * 2.13;
  const beatIndex = Math.floor(beatPos);
  const beatPulse = Math.pow(Math.max(0, Math.cos((beatPos % 1) * Math.PI * 0.5)), 2.2);

  // Checkered illuminated LED dance floor grid
  const tile = Math.max(44, Math.min(64, Math.floor(width / 14)));
  const cols = Math.ceil((width - 24) / tile);
  const rows = Math.ceil((height - 24) / tile);
  const palette = [
    [236, 72, 153], // hot pink
    [34, 211, 238], // electric cyan
    [168, 85, 247], // ultraviolet
    [250, 204, 21], // disco gold
    [74, 222, 128], // neon lime
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tx = 12 + c * tile;
      const ty = 12 + r * tile;
      const colorIdx = (r * 3 + c * 2 + beatIndex) % palette.length;
      const [cr, cg, cb] = palette[colorIdx];
      const checkerBoost = (r + c + beatIndex) % 2 === 0 ? 0.34 : 0.14;
      const tileAlpha = (checkerBoost + beatPulse * 0.16) * alpha;
      ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${tileAlpha.toFixed(3)})`;
      ctx.fillRect(tx + 2, ty + 2, tile - 4, tile - 4);
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.12 * alpha})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(tx + 2, ty + 2, tile - 4, tile - 4);
    }
  }

  // Drifting elliptical mirror-ball light spots across the floor
  for (let i = 0; i < 16; i++) {
    const orbit = time * (0.45 + (i % 3) * 0.2) + i * 1.17;
    const rx = width * (0.14 + ((i * 37) % 72) / 100);
    const ry = height * (0.24 + ((i * 53) % 62) / 100);
    const sx = rx + Math.cos(orbit) * 38;
    const sy = ry + Math.sin(orbit * 0.85) * 24;
    const [cr, cg, cb] = palette[i % palette.length];
    ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${(0.22 + beatPulse * 0.18) * alpha})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy, 14 + beatPulse * 5, 7 + beatPulse * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pulsing club equalizer bars along the bottom inner frame
  const barCount = Math.max(12, Math.floor((width - 80) / 22));
  const barW = (width - 80) / barCount;
  for (let i = 0; i < barCount; i++) {
    const wave =
      Math.abs(Math.sin(time * 7.5 + i * 0.65)) * 0.65 +
      Math.abs(Math.cos(time * 4.2 - i * 0.4)) * 0.35;
    const bh = 8 + wave * (22 + beatPulse * 14);
    const [cr, cg, cb] = palette[i % palette.length];
    ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${0.52 * alpha})`;
    ctx.fillRect(40 + i * barW + 2, height - 14 - bh, Math.max(4, barW - 5), bh);
  }

  // Subtle glowing panel border
  ctx.strokeStyle = `rgba(250, 204, 21, ${0.65 * alpha})`;
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, width - 24, height - 24);
  ctx.restore();
}

function drawDiscoCeilingAndLights(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  alpha: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(12, 12, width - 24, height - 24);
  ctx.clip();

  const beatPos = time * 2.13;
  const beatPulse = Math.pow(Math.max(0, Math.cos((beatPos % 1) * Math.PI * 0.5)), 2.2);
  const cx = width * 0.5;
  const ballY = 48;
  const ballR = 22;

  // Sweeping spotlight cones from upper corners & ceiling
  const beams = [
    { ox: 36, oy: 18, angle: 0.72 + Math.sin(time * 1.9) * 0.36, color: '34, 211, 238' },
    { ox: width - 36, oy: 18, angle: Math.PI - 0.72 + Math.cos(time * 1.7) * 0.36, color: '236, 72, 153' },
    { ox: cx, oy: ballY, angle: Math.PI * 0.5 + Math.sin(time * 2.6) * 0.65, color: '250, 204, 21' },
    { ox: cx, oy: ballY, angle: Math.PI * 0.5 - Math.cos(time * 2.2) * 0.72, color: '168, 85, 247' },
  ];
  for (const beam of beams) {
    const spread = 0.14 + beatPulse * 0.04;
    const len = Math.max(width, height) * 0.95;
    const grad = ctx.createRadialGradient(beam.ox, beam.oy, 10, beam.ox, beam.oy, len * 0.85);
    grad.addColorStop(0, `rgba(${beam.color}, ${0.26 * alpha})`);
    grad.addColorStop(1, `rgba(${beam.color}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(beam.ox, beam.oy);
    ctx.lineTo(beam.ox + Math.cos(beam.angle - spread) * len, beam.oy + Math.sin(beam.angle - spread) * len);
    ctx.lineTo(beam.ox + Math.cos(beam.angle + spread) * len, beam.oy + Math.sin(beam.angle + spread) * len);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle vibrating corner speakers
  const speakerScale = 1 + beatPulse * 0.1;
  for (const sx of [38, width - 38]) {
    ctx.save();
    ctx.translate(sx, 48);
    ctx.scale(speakerScale, speakerScale);
    ctx.fillStyle = `rgba(20, 20, 20, ${0.92 * alpha})`;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.75 * alpha})`;
    ctx.lineWidth = 2;
    ctx.fillRect(-14, -22, 28, 44);
    ctx.strokeRect(-14, -22, 28, 44);
    ctx.fillStyle = `rgba(34, 211, 238, ${0.65 * alpha})`;
    ctx.beginPath();
    ctx.arc(0, -8, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = `rgba(236, 72, 153, ${0.7 * alpha})`;
    ctx.beginPath();
    ctx.arc(0, 9, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Hanging wire from ceiling
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, 10);
  ctx.lineTo(cx, ballY - ballR);
  ctx.stroke();

  // Outer halo glow around mirror ball
  const halo = ctx.createRadialGradient(cx, ballY, ballR * 0.4, cx, ballY, ballR * 2.5);
  halo.addColorStop(0, `rgba(255, 255, 255, ${0.55 * alpha})`);
  halo.addColorStop(0.5, `rgba(236, 72, 153, ${0.2 * alpha})`);
  halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, ballY, ballR * 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Spinning Mirror Ball sphere with clipped rotating facet tiles
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, ballY, ballR, 0, Math.PI * 2);
  ctx.fillStyle = '#E2E8F0';
  ctx.fill();
  ctx.clip();

  const facetColors = ['#FFFFFF', '#FDE047', '#67E8F9', '#F472B6', '#C084FC', '#CBD5E1'];
  const spinOffset = (time * 3.2) % 1;
  for (let row = -3; row <= 3; row++) {
    const ry = ballY + row * 6.5;
    for (let col = -4; col <= 4; col++) {
      const rx = cx + (col + spinOffset) * 7.2;
      const shimmer = Math.floor(Math.abs(row * 7 + col * 5 + Math.floor(time * 9)));
      ctx.fillStyle = facetColors[shimmer % facetColors.length];
      ctx.fillRect(rx - 3.2, ry - 3, 6.4, 5.8);
      ctx.strokeStyle = 'rgba(20, 20, 20, 0.35)';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(rx - 3.2, ry - 3, 6.4, 5.8);
    }
  }
  ctx.restore();

  // Crisp comic outline around the mirror ball
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, ballY, ballR, 0, Math.PI * 2);
  ctx.stroke();

  // Star sparkles twinkling off the mirror ball
  for (let i = 0; i < 4; i++) {
    const ang = time * 2.4 + i * (Math.PI * 0.5);
    const sx = cx + Math.cos(ang) * (ballR + 6 + (i % 2) * 8);
    const sy = ballY + Math.sin(ang) * (ballR + 2);
    const sr = 3.5 + Math.abs(Math.sin(time * 10 + i * 2.1)) * 4.5;
    ctx.strokeStyle = i % 2 === 0 ? '#FFFFFF' : '#FDE047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx - sr, sy);
    ctx.lineTo(sx + sr, sy);
    ctx.moveTo(sx, sy - sr);
    ctx.lineTo(sx, sy + sr);
    ctx.stroke();
  }

  // Retro floating banner pill under mirror ball
  ctx.fillStyle = '#141414';
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2;
  const bw = 118;
  const bh = 20;
  ctx.beginPath();
  ctx.roundRect(cx - bw / 2, ballY + ballR + 8, bw, bh, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FACC15';
  ctx.font = '800 10.5px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('♪ CLUB FEVER ♪', cx, ballY + ballR + 18.5);

  ctx.restore();
}

function drawArenaBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  terminator: TerminatorEvent
) {
  ctx.save();

  // Subtle hand-drawn floor ink marks so motion reads crisply
  ctx.strokeStyle = 'rgba(20, 20, 20, 0.05)';
  ctx.lineWidth = 1.2;
  const step = 96;
  for (let x = step; x < width; x += step) {
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(x - 6, y);
      ctx.lineTo(x + 6, y);
      ctx.stroke();
    }
  }

  // Outer comic panel frame
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  // Brief high-contrast comic flicker during Terminator lightning entrance
  if (terminator.active) {
    const pulse = Math.abs(Math.sin(terminator.elapsed * 22));
    ctx.fillStyle = `rgba(17, 24, 39, ${0.18 + pulse * 0.16})`;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}

function drawGroundShadow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx = 12,
  ry = 5
) {
  ctx.save();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(x, y + 2, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPickup(
  ctx: CanvasRenderingContext2D,
  pk: ArenaPickup,
  time: number
) {
  const bob = Math.sin(time * 4.5 + pk.id) * 3.5;
  const fade = pk.life < 2 ? Math.max(0.25, Math.abs(Math.sin(time * 12))) : 1;

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(pk.x, pk.y);

  // Dashed ink ring on floor
  ctx.strokeStyle = pk.kind === 'heart' ? RED : ORANGE;
  ctx.lineWidth = 1.8;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.ellipse(0, 4, 15, 6.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.translate(0, -10 + bob);

  if (pk.kind === 'heart') {
    ctx.fillStyle = RED;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-11, 0, -6, -9, 0, -2.5);
    ctx.bezierCurveTo(6, -9, 11, 0, 0, 8);
    ctx.fill();
    ctx.stroke();
  } else {
    // Comic coffee cup pickup
    ctx.fillStyle = WHITE;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-7, -6, 13, 12, 2.5);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(7.5, -0.5, 3.2, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    ctx.fillStyle = ORANGE;
    ctx.fillRect(-5.5, -5, 10, 3);

    ctx.strokeStyle = ORANGE;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-2.5, -9);
    ctx.quadraticCurveTo(-4, -12, -1.5, -14);
    ctx.moveTo(2, -9);
    ctx.quadraticCurveTo(0.5, -12, 3, -14);
    ctx.stroke();
  }

  ctx.restore();
}

function drawCrowdAgent(ctx: CanvasRenderingContext2D, agent: CrowdAgent, time: number) {
  const { x, y, gender, mood, animPhase, scale, hitFlash, fallenTimer, slowTimer } = agent;
  const isFallen = fallenTimer > 0;
  const isPanicked =
    mood === 'panic' || mood === 'flee' || mood === 'gasping';
  const isLured = mood === 'lured';
  const isFrozen = mood === 'frozen';
  const isDancing = mood === 'dancing';
  const isButtShaking = isDancing && gender === 'female' && agent.id % 10 < 3;
  const danceStyle = agent.id % 4;
  const danceBeat = time * 13.5 + agent.id * 1.4;
  const twerkPulse = Math.sin(danceBeat * 2.0);
  const hipSwing = isButtShaking ? Math.sin(danceBeat * 1.0) * 6.5 : 0;
  const stride =
    isFrozen || isFallen || isButtShaking
      ? 0
      : isDancing
        ? Math.sin(danceBeat) * 7.5
        : Math.sin(animPhase) * 6;
  const bob =
    isFrozen || isFallen
      ? 0
      : isButtShaking
        ? Math.abs(twerkPulse) * 4.5
        : isDancing
          ? Math.abs(Math.sin(danceBeat)) * 6.5
          : Math.abs(Math.cos(animPhase)) * 2.2;
  const dir = agent.vx >= -5 ? 1 : -1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (isFallen) {
    // Wide flat shadow and body knocked down flat on the earth
    drawGroundShadow(ctx, 0, 0, 15, 5);
    ctx.translate(0, -6);
    ctx.rotate(dir * 1.48);
  } else {
    if (isDancing) {
      // Glowing neon ring under each dancing lady
      const ringColors = ['#F472B6', '#22D3EE', '#FACC15', '#C084FC'];
      ctx.save();
      ctx.strokeStyle = isButtShaking ? '#F43F5E' : ringColors[danceStyle];
      ctx.lineWidth = isButtShaking ? 2.4 : 2;
      ctx.globalAlpha = 0.78;
      ctx.beginPath();
      ctx.ellipse(
        0,
        1,
        14 + Math.abs(Math.sin(danceBeat)) * (isButtShaking ? 6 : 4),
        6,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();
    }
    // Solid black oval shadow under feet (signature reference look)
    drawGroundShadow(ctx, 0, 0, 11, 4.5);
    ctx.translate(0, -bob);
    if (isButtShaking) {
      // Lean forward slightly while keeping rear popped back
      ctx.rotate(dir * 0.22 + twerkPulse * 0.08);
    } else if (isDancing) {
      // Funky hip sway & twist!
      ctx.rotate(Math.sin(danceBeat * 0.5) * 0.24);
    }
  }

  ctx.fillStyle = hitFlash > 0 ? '#FEE2E2' : isFrozen ? '#E0F2FE' : WHITE;
  ctx.strokeStyle = isFrozen ? '#0369A1' : INK;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (isButtShaking) {
    const kneeFlex = Math.abs(twerkPulse) * 3.5;
    // Wide bent-knee stance
    ctx.beginPath();
    ctx.moveTo(-4 + hipSwing * 0.35, -12 + kneeFlex * 0.4);
    ctx.lineTo(-8, -5.5 + kneeFlex * 0.3);
    ctx.lineTo(-5.5, -1);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4 + hipSwing * 0.35, -12 + kneeFlex * 0.4);
    ctx.lineTo(8, -5.5 + kneeFlex * 0.3);
    ctx.lineTo(5.5, -1);
    ctx.stroke();

    // Rounded comic hips/rear popping out to the back & shaking rapidly!
    const buttX = -dir * 9.5 + hipSwing * 0.7;
    const buttY = -12 + twerkPulse * 3.6;
    ctx.beginPath();
    ctx.ellipse(buttX, buttY, 6.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Playful comic wiggle lines behind shaking butt
    ctx.save();
    ctx.strokeStyle = twerkPulse >= 0 ? '#F472B6' : '#FACC15';
    ctx.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const off = (i + 1) * 4.5;
      const wx = buttX - dir * (6 + off);
      const wy = buttY + (i === 0 ? -1.5 : 2) - twerkPulse * 1.5;
      ctx.beginPath();
      ctx.arc(wx, wy, 4.2 + i * 1.5, dir > 0 ? Math.PI * 0.72 : -Math.PI * 0.28, dir > 0 ? Math.PI * 1.28 : Math.PI * 0.28);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    // Back leg
    ctx.beginPath();
    ctx.moveTo(-3, -12);
    ctx.lineTo(-4 - stride * 0.7, -2);
    ctx.lineTo(-1 - stride * 0.7, -1);
    ctx.stroke();

    // Front leg
    ctx.beginPath();
    ctx.moveTo(3, -12);
    ctx.lineTo(4 + stride * 0.7, -2);
    ctx.lineTo(7 + stride * 0.7, -1);
    ctx.stroke();
  }

  // Torso (minimal hand-drawn silhouette)
  ctx.beginPath();
  if (gender === 'female') {
    // Slightly tapered waist & flared tunic silhouette
    const waistShift = isButtShaking ? hipSwing * 0.5 : 0;
    ctx.moveTo(-6.5, -24);
    ctx.quadraticCurveTo(0, -26, 6.5, -24);
    ctx.lineTo(8.5 + waistShift, -10 + (isButtShaking ? twerkPulse * 2.2 : 0));
    ctx.quadraticCurveTo(waistShift, -8 + (isButtShaking ? twerkPulse * 2.2 : 0), -8.5 + waistShift, -10 + (isButtShaking ? twerkPulse * 2.2 : 0));
    ctx.closePath();
  } else {
    // Broader square male torso
    ctx.moveTo(-8.5, -25);
    ctx.quadraticCurveTo(0, -27, 8.5, -25);
    ctx.lineTo(7, -11);
    ctx.lineTo(-7, -11);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Arms
  ctx.beginPath();
  if (isButtShaking) {
    // Hands braced low near hips/knees while shaking it!
    const bounce = twerkPulse * 1.8;
    ctx.moveTo(-6, -23);
    ctx.lineTo(-10, -13 + bounce);
    ctx.moveTo(6, -23);
    ctx.lineTo(10, -13 - bounce);
  } else if (isDancing) {
    const flip = Math.sin(danceBeat * 0.5) >= 0 ? 1 : -1;
    if (danceStyle === 0) {
      // Saturday Night Fever diagonal disco point
      ctx.moveTo(-6, -23);
      ctx.lineTo(-13 * flip, -37);
      ctx.moveTo(6, -23);
      ctx.lineTo(11 * flip, -16);
    } else if (danceStyle === 1) {
      // Raise the roof!
      const pump = Math.sin(danceBeat) * 4;
      ctx.moveTo(-6, -23);
      ctx.lineTo(-11, -34 + pump);
      ctx.moveTo(6, -23);
      ctx.lineTo(11, -34 - pump);
    } else if (danceStyle === 2) {
      // Funky robot / twist right-angle arms
      ctx.moveTo(-6, -23);
      ctx.lineTo(-12, -23);
      ctx.lineTo(-12, -29 * (flip > 0 ? 1 : 0.6));
      ctx.moveTo(6, -23);
      ctx.lineTo(12, -23);
      ctx.lineTo(12, -16 * (flip > 0 ? 1 : 1.7));
    } else {
      // Side-wave shimmy
      const wave = Math.sin(danceBeat * 0.75) * 9;
      ctx.moveTo(-6, -23);
      ctx.lineTo(-12 + wave * 0.5, -28 + wave * 0.4);
      ctx.moveTo(6, -23);
      ctx.lineTo(12 + wave * 0.5, -28 - wave * 0.4);
    }
  } else if (isFrozen) {
    // Frozen stiff arms out in shock
    ctx.moveTo(-6, -23);
    ctx.lineTo(-13, -24);
    ctx.moveTo(6, -23);
    ctx.lineTo(13, -24);
  } else if (isPanicked) {
    // Arms thrown up screaming/running
    const wave = Math.sin(animPhase * 1.4) * 3;
    ctx.moveTo(-6, -23);
    ctx.quadraticCurveTo(-13, -29, -11, -35 + wave);
    ctx.moveTo(6, -23);
    ctx.quadraticCurveTo(13, -29, 11, -35 - wave);
  } else if (isLured) {
    // Curious leaned-in hands
    ctx.moveTo(-6, -22);
    ctx.lineTo(-9, -15);
    ctx.moveTo(6, -22);
    ctx.lineTo(10 * dir, -18);
  } else {
    // Running swing
    ctx.moveTo(-6, -23);
    ctx.lineTo(-10, -16 - stride * 0.5);
    ctx.moveTo(6, -23);
    ctx.lineTo(10, -16 + stride * 0.5);
  }
  ctx.stroke();

  // Head
  ctx.beginPath();
  ctx.arc(0, -32, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Subtle hair cue for female silhouettes (minimal ink bun/bob)
  if (gender === 'female') {
    ctx.beginPath();
    ctx.arc(-5 * dir, -34, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Impact dizzy lines when thrown down on the earth
  if (isFallen) {
    ctx.strokeStyle = ORANGE;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -41);
    ctx.lineTo(-1, -44);
    ctx.moveTo(4, -41);
    ctx.lineTo(1, -44);
    ctx.stroke();
  }

  // Pepper-spray dizzy spicy swirl above head when slowed
  if (slowTimer > 0 && !isFallen) {
    ctx.strokeStyle = ORANGE;
    ctx.lineWidth = 1.8;
    const sw = Math.sin(time * 12 + agent.id) * 2.5;
    ctx.beginPath();
    ctx.ellipse(sw, -42, 6, 2.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawMuscularNico(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facingX: number,
  facingY: number,
  animPhase: number,
  jumpZ: number,
  invulnTimer: number,
  shoveFlash: number,
  loadout: ProtectorLoadout | null,
  torchSwingTimer: number,
  kickTimer: number,
  kettlebellTimer: number,
  coughTimer: number,
  time: number
) {
  const dir = facingX >= 0 ? 1 : -1;
  const stride = Math.sin(animPhase) * 8;
  const bob = Math.abs(Math.cos(animPhase)) * 2.5;

  ctx.save();
  ctx.translate(x, y);

  // Shadow stays on ground; shrinks slightly while jumping over heads
  const shadowScale = Math.max(0.55, 1 - jumpZ / 110);
  drawGroundShadow(ctx, 0, 0, 15 * shadowScale, 6 * shadowScale);

  // Shove ring aura
  if (shoveFlash > 0) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.globalAlpha = Math.min(1, shoveFlash * 2.5);
    ctx.beginPath();
    ctx.arc(0, -18, 42 + (0.35 - shoveFlash) * 140, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Kick impact arc when kicking crowd away
  if (kickTimer > 0) {
    const kickProgress = 1 - kickTimer / 0.28;
    ctx.save();
    ctx.strokeStyle = ORANGE;
    ctx.lineWidth = 3.2;
    ctx.globalAlpha = Math.max(0.2, 1 - kickProgress);
    ctx.beginPath();
    ctx.arc(6 * dir, -18, 22 + kickProgress * 22, dir > 0 ? -0.9 : Math.PI - 0.9, dir > 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    ctx.restore();
  }

  const coughShake = coughTimer > 0 ? Math.sin(time * 42) * 1.8 : 0;
  ctx.translate(coughShake, -bob - jumpZ);
  if (invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  ctx.fillStyle = WHITE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Legs (thick sturdy stance, or dynamic high kick!)
  ctx.beginPath();
  if (kickTimer > 0) {
    // Planted back leg + extended high kick forward
    ctx.moveTo(-4 * dir, -14);
    ctx.lineTo(-8 * dir, -1);
    ctx.lineTo(-3 * dir, 0);
    ctx.moveTo(4 * dir, -14);
    ctx.lineTo(24 * dir, -23);
    ctx.lineTo(27 * dir, -26);
  } else {
    ctx.moveTo(-5, -14);
    ctx.lineTo(-7 - stride * 0.75, -1);
    ctx.lineTo(-2 - stride * 0.75, 0);
    ctx.moveTo(5, -14);
    ctx.lineTo(7 + stride * 0.75, -1);
    ctx.lineTo(12 + stride * 0.75, 0);
  }
  ctx.stroke();

  // Muscular V-taper torso + broad chest
  ctx.beginPath();
  ctx.moveTo(-13, -32);
  ctx.quadraticCurveTo(0, -36, 13, -32);
  ctx.lineTo(9, -13);
  ctx.quadraticCurveTo(0, -11, -9, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Chest definition ink line
  ctx.beginPath();
  ctx.moveTo(-5, -26);
  ctx.quadraticCurveTo(0, -24, 5, -26);
  ctx.stroke();

  // Left muscular arm
  ctx.beginPath();
  ctx.moveTo(-12, -31);
  ctx.quadraticCurveTo(-18, -24, -14, -17 - stride * 0.4);
  ctx.stroke();

  // Right arm (with optional Protector weapon)
  const aimAngle = Math.atan2(facingY, facingX);
  if (loadout === 'torch') {
    const swingProgress = torchSwingTimer > 0 ? 1 - torchSwingTimer / 0.28 : 0;
    const swingOffset =
      torchSwingTimer > 0 ? Math.sin(swingProgress * Math.PI * 2) * 1.65 : 0;
    const armAngle = aimAngle + swingOffset;
    const handX = 11 * dir + Math.cos(armAngle) * 10;
    const handY = -24 + Math.sin(armAngle) * 8;

    // Fiery comic slash trail during constant torch swings
    if (torchSwingTimer > 0) {
      ctx.save();
      ctx.strokeStyle = ORANGE;
      ctx.lineWidth = 4;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(handX, handY, 34, armAngle - 1.2, armAngle + 0.45);
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.moveTo(12, -31);
    ctx.lineTo(handX, handY);
    ctx.stroke();

    // Wooden stick + burning fire
    const tipX = handX + Math.cos(armAngle) * 26;
    const tipY = handY + Math.sin(armAngle) * 26 - 8;
    ctx.save();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(handX, handY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Comic Flame
    const flicker = Math.sin(Date.now() * 0.025) * 3;
    ctx.fillStyle = ORANGE;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tipX - 7, tipY + 2);
    ctx.quadraticCurveTo(tipX - 9, tipY - 11, tipX + flicker * 0.4, tipY - 18 - Math.abs(flicker));
    ctx.quadraticCurveTo(tipX + 9, tipY - 11, tipX + 7, tipY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = YELLOW;
    ctx.beginPath();
    ctx.arc(tipX, tipY - 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (loadout === 'bow') {
    const bx = Math.cos(aimAngle) * 16;
    const by = -24 + Math.sin(aimAngle) * 12;
    ctx.beginPath();
    ctx.moveTo(12, -30);
    ctx.lineTo(bx, by);
    ctx.stroke();

    // Hand-drawn curved bow
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(aimAngle);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-4, 0, 14, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    // Bowstring
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-4 + Math.cos(-Math.PI * 0.42) * 14, Math.sin(-Math.PI * 0.42) * 14);
    ctx.lineTo(-4 + Math.cos(Math.PI * 0.42) * 14, Math.sin(Math.PI * 0.42) * 14);
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.beginPath();
    ctx.moveTo(12, -31);
    ctx.quadraticCurveTo(18, -24, 14, -17 + stride * 0.4);
    ctx.stroke();
  }

  // Head
  ctx.beginPath();
  ctx.arc(0, -42, 8.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Curly comic hair curls crowning Niko's head
  const curls = [
    [-8.6, -44.2, 3.6],
    [-6.6, -48.5, 4.0],
    [-2.4, -51.4, 4.2],
    [2.4, -51.4, 4.2],
    [6.6, -48.5, 4.0],
    [8.6, -44.2, 3.6],
  ];
  ctx.fillStyle = INK;
  for (const [cx, cy, r] of curls) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // White comic curl coil highlights inside Niko's curly hair
  ctx.save();
  ctx.strokeStyle = WHITE;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(-6.0, -47.8, 2.0, 0.2, Math.PI * 1.45);
  ctx.moveTo(0, -51);
  ctx.arc(0, -50.6, 2.1, -0.2, Math.PI * 1.35);
  ctx.moveTo(6.5, -47.8);
  ctx.arc(6.0, -47.8, 2.0, 0.4, Math.PI * 1.6);
  ctx.stroke();
  ctx.restore();

  // Comic coughing fit lines & hand near mouth
  if (coughTimer > 0) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    const pulse = Math.abs(Math.sin(time * 24));
    ctx.beginPath();
    ctx.moveTo(10 * dir, -42);
    ctx.lineTo((17 + pulse * 5) * dir, -45);
    ctx.moveTo(11 * dir, -39);
    ctx.lineTo((19 + pulse * 5) * dir, -39);
    ctx.moveTo(10 * dir, -36);
    ctx.lineTo((16 + pulse * 4) * dir, -33);
    ctx.stroke();
    ctx.restore();
  }

  // Kettlebell Swing orbiting Niko during the 3-second superpower
  if (kettlebellTimer > 0) {
    const orbitAngle = (3.0 - kettlebellTimer) * 11.5;
    const kbX = Math.cos(orbitAngle) * 58;
    const kbY = -18 + Math.sin(orbitAngle) * 58;

    // Spin swoosh trail
    ctx.save();
    ctx.strokeStyle = ORANGE;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(0, -18, 58, orbitAngle - 1.75, orbitAngle);
    ctx.stroke();

    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, -18, 58, orbitAngle - 2.3, orbitAngle - 0.15);
    ctx.stroke();
    ctx.restore();

    // Taut arm / strap connecting Niko to the kettlebell
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(orbitAngle) * 12, -24 + Math.sin(orbitAngle) * 8);
    ctx.lineTo(kbX, kbY);
    ctx.stroke();

    // Iron Kettlebell handle + heavy spherical bell
    ctx.translate(kbX, kbY);
    ctx.rotate(orbitAngle + Math.PI * 0.5);

    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -7, 6, Math.PI, 0);
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, 2, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp comic specular highlight
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(-2.5, -0.5, 4.5, Math.PI * 1.1, Math.PI * 1.65);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawWolfNico(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facingX: number,
  animPhase: number,
  jumpZ: number,
  time: number
) {
  const dir = facingX >= 0 ? 1 : -1;
  const stride = Math.sin(animPhase * 1.3) * 8;

  ctx.save();
  ctx.translate(x, y);
  drawGroundShadow(ctx, 0, 0, 20, 7);

  // Expanding howl sonic rings
  const ringR = ((time * 90) % 60) + 20;
  ctx.save();
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 2.2;
  ctx.globalAlpha = Math.max(0, 1 - ringR / 80);
  ctx.beginPath();
  ctx.arc(0, -20, ringR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.translate(0, -jumpZ);
  ctx.scale(dir, 1);

  ctx.fillStyle = WHITE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Feral legs
  ctx.beginPath();
  ctx.moveTo(-12, -12);
  ctx.lineTo(-15 - stride * 0.6, 0);
  ctx.moveTo(-5, -12);
  ctx.lineTo(-6 + stride * 0.6, 0);
  ctx.moveTo(8, -12);
  ctx.lineTo(10 - stride * 0.6, 0);
  ctx.moveTo(14, -12);
  ctx.lineTo(17 + stride * 0.6, 0);
  ctx.stroke();

  // Jagged wolf body + bushy tail
  ctx.beginPath();
  ctx.moveTo(-17, -18);
  ctx.lineTo(-29, -24);
  ctx.lineTo(-23, -14);
  ctx.lineTo(-15, -11);
  ctx.lineTo(15, -11);
  ctx.lineTo(19, -22);
  ctx.lineTo(7, -26);
  ctx.lineTo(0, -23);
  ctx.lineTo(-8, -26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Wolf head tilted up howling
  ctx.beginPath();
  ctx.moveTo(12, -22);
  ctx.lineTo(16, -34);
  ctx.lineTo(20, -41); // ear
  ctx.lineTo(23, -34);
  ctx.lineTo(32, -36); // snout
  ctx.lineTo(26, -27);
  ctx.lineTo(22, -20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing fierce eye
  ctx.fillStyle = ORANGE;
  ctx.beginPath();
  ctx.arc(21, -31, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSkinnyFyodor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facingX: number,
  animPhase: number,
  isTalkingLove: boolean,
  isShortsOff: boolean,
  isSerenading: boolean,
  isClubbing: boolean,
  invulnTimer: number,
  time: number
) {
  const dir = facingX >= 0 ? 1 : -1;
  const stride = Math.sin(animPhase) * 7;
  const bob = Math.abs(Math.cos(animPhase)) * 2 + (isClubbing ? Math.abs(Math.sin(time * 13.5)) * 4 : 0);

  ctx.save();
  ctx.translate(x, y);
  drawGroundShadow(ctx, 0, 0, 10, 4.5);

  if (isClubbing) {
    // Spotlight ring under Fyodor on the dance floor
    ctx.save();
    ctx.strokeStyle = YELLOW;
    ctx.lineWidth = 2.6;
    ctx.globalAlpha = 0.78 + Math.sin(time * 14) * 0.2;
    ctx.beginPath();
    ctx.ellipse(0, 1, 20 + Math.abs(Math.sin(time * 13.5)) * 6, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  if (isTalkingLove || isSerenading) {
    ctx.save();
    ctx.strokeStyle = isSerenading ? '#141414' : RED;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.42 + Math.sin(time * 8) * 0.2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, -18, isSerenading ? 54 : 46, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.translate(0, -bob);
  if (invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  ctx.fillStyle = WHITE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Skinny legs
  ctx.beginPath();
  ctx.moveTo(-3, -13);
  ctx.lineTo(-4 - stride * 0.7, 0);
  ctx.moveTo(3, -13);
  ctx.lineTo(4 + stride * 0.7, 0);
  ctx.stroke();

  // Shorts or Heart Boxer Briefs!
  if (isShortsOff) {
    // Heart-patterned white boxer briefs
    ctx.fillStyle = WHITE;
    ctx.beginPath();
    ctx.roundRect(-5.5, -18, 11, 7, 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = RED;
    ctx.beginPath();
    ctx.arc(-2, -14.5, 1.5, 0, Math.PI * 2);
    ctx.arc(2.2, -14.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Dark comic shorts
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(-5.5, -18, 11, 7, 1.5);
    ctx.fill();
  }

  // Skinny narrow torso
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.moveTo(-5, -31);
  ctx.lineTo(5, -31);
  ctx.lineTo(4.5, -18);
  ctx.lineTo(-4.5, -18);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Hand-drawn comic curly chest hair on Fyodor's chest
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.moveTo(-3.9, -28.6);
  ctx.bezierCurveTo(-3.3, -25.8, -0.8, -26.0, -1.1, -28.5);
  ctx.bezierCurveTo(-1.3, -29.8, -2.5, -28.8, -1.2, -26.8);
  ctx.bezierCurveTo(-0.2, -25.4, 2.0, -25.6, 2.2, -28.4);
  ctx.bezierCurveTo(2.4, -29.6, 0.9, -29.2, 1.5, -27.2);
  ctx.bezierCurveTo(2.0, -25.6, 3.8, -26.0, 3.9, -28.6);
  ctx.moveTo(-2.6, -24.4);
  ctx.quadraticCurveTo(-1.2, -22.0, 0, -24.3);
  ctx.quadraticCurveTo(1.2, -22.0, 2.6, -24.4);
  ctx.moveTo(-1.1, -21.8);
  ctx.quadraticCurveTo(0, -19.8, 1.1, -21.8);
  ctx.stroke();
  ctx.restore();

  // Arms
  ctx.beginPath();
  if (isSerenading) {
    // Strumming guitar arms
    const strum = Math.sin(time * 22) * 3.5;
    ctx.moveTo(-5, -29);
    ctx.lineTo(-10 * dir, -21);
    ctx.moveTo(5, -29);
    ctx.lineTo(3 * dir, -22 + strum);
  } else if (isTalkingLove) {
    // Clasped romantic plea hands
    ctx.moveTo(-5, -29);
    ctx.lineTo(2 * dir, -24);
    ctx.moveTo(5, -29);
    ctx.lineTo(4 * dir, -24);
  } else if (isShortsOff) {
    // Holding & waving removed shorts high out to the side!
    ctx.moveTo(-5 * dir, -29);
    ctx.lineTo(-11 * dir, -22);
    ctx.moveTo(5 * dir, -29);
    ctx.lineTo(18 * dir, -40);
  } else if (isClubbing) {
    // Funky Saturday Night Fever arm point while clubbing!
    const flip = Math.sin(time * 6.8) >= 0 ? 1 : -1;
    ctx.moveTo(-5, -29);
    ctx.lineTo(-14 * flip, -42);
    ctx.moveTo(5, -29);
    ctx.lineTo(11 * flip, -19);
  } else {
    ctx.moveTo(-5, -29);
    ctx.lineTo(-9, -20 - stride * 0.4);
    ctx.moveTo(5, -29);
    ctx.lineTo(10, -20 + stride * 0.4);
  }
  ctx.stroke();

  // Acoustic Guitar held across Fyodor's chest during Love Serenade!
  if (isSerenading) {
    ctx.save();
    ctx.translate(1 * dir, -22);
    ctx.rotate(-0.42 * dir);

    // Guitar wooden body (figure-8)
    ctx.fillStyle = '#FDBA74';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-3 * dir, 1, 6.2, 5.0, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(3.2 * dir, 0, 4.6, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Soundhole
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0.5 * dir, 0.4, 2.0, 0, Math.PI * 2);
    ctx.fill();

    // Neck & tuning headstock
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(5 * dir, 0);
    ctx.lineTo(18 * dir, 0);
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.fillRect(17.5 * dir - 1.5, -2.2, 3.5, 4.4);
    ctx.restore();
  }

  // Clearly recognizable two-legged shorts held aloft in Fyodor's hand
  if (isShortsOff) {
    const handX = 18 * dir;
    const handY = -40;
    const sway = Math.sin(time * 10) * 0.22;

    // Gripping hand
    ctx.fillStyle = WHITE;
    ctx.beginPath();
    ctx.arc(handX, handY, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.translate(handX, handY + 1);
    ctx.rotate(0.2 * dir + sway);

    // Dangling two-legged shorts silhouette
    ctx.fillStyle = INK;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-7.5, 0);
    ctx.lineTo(7.5, 0);
    ctx.lineTo(9, 11.5);
    ctx.lineTo(2, 11.5);
    ctx.lineTo(0, 5.5);
    ctx.lineTo(-2, 11.5);
    ctx.lineTo(-9, 11.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Contrast waistband & fly stitch so it unmistakably reads as shorts
    ctx.fillStyle = WHITE;
    ctx.fillRect(-6.8, 0.8, 13.6, 2.2);
    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 3);
    ctx.lineTo(0, 5.5);
    ctx.stroke();

    ctx.restore();
  }

  // Skinny elongated head
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.ellipse(0, -39, 5.8, 7.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Wispy romantic hair curl
  ctx.beginPath();
  ctx.moveTo(-2, -46);
  ctx.quadraticCurveTo(2, -51, 5, -45);
  ctx.stroke();

  // Retro disco sunglasses during Club Fever
  if (isClubbing) {
    ctx.fillStyle = '#141414';
    ctx.fillRect(-5.2, -41.5, 4.6, 3.3);
    ctx.fillRect(0.6, -41.5, 4.6, 3.3);
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1;
    ctx.strokeRect(-5.2, -41.5, 4.6, 3.3);
    ctx.strokeRect(0.6, -41.5, 4.6, 3.3);
    ctx.beginPath();
    ctx.moveTo(-0.6, -40);
    ctx.lineTo(0.6, -40);
    ctx.stroke();
  }

  ctx.restore();
}

function drawAleftina(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  vx: number,
  animPhase: number,
  invulnTimer: number,
  time: number,
  pepperSprayTimer: number,
  pepperAngle: number,
  handbagTimer: number
) {
  const dir = vx >= -5 ? 1 : -1;
  const stride = Math.sin(animPhase) * 6.5;
  const bob = Math.abs(Math.cos(animPhase)) * 2.4;

  ctx.save();
  ctx.translate(x, y);
  drawGroundShadow(ctx, 0, 0, 11, 4.5);

  ctx.translate(0, -bob);
  if (invulnTimer > 0 && Math.floor(invulnTimer * 16) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  ctx.fillStyle = WHITE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Legs
  ctx.beginPath();
  ctx.moveTo(-3, -12);
  ctx.lineTo(-4 - stride * 0.7, 0);
  ctx.moveTo(3, -12);
  ctx.lineTo(4 + stride * 0.7, 0);
  ctx.stroke();

  // Dress/tunic silhouette with bust & waist contour
  ctx.beginPath();
  ctx.moveTo(-6.5, -26);
  ctx.lineTo(6.5, -26);
  ctx.quadraticCurveTo(8.5, -21, 5.5, -17.5);
  ctx.lineTo(9, -10);
  ctx.quadraticCurveTo(0, -8, -9, -10);
  ctx.lineTo(-5.5, -17.5);
  ctx.quadraticCurveTo(-8.5, -21, -6.5, -26);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Subtle hand-drawn chest/bust line
  ctx.save();
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-5, -21.5);
  ctx.quadraticCurveTo(-2.5, -18.5, 0, -21.5);
  ctx.quadraticCurveTo(2.5, -18.5, 5, -21.5);
  ctx.stroke();
  ctx.restore();

  // Waving panic arms (or spraying / swinging handbag!)
  const wave = Math.sin(time * 12) * 3;
  ctx.beginPath();
  ctx.moveTo(-6, -24);
  ctx.lineTo(-12, -29 + wave);
  ctx.moveTo(6, -24);
  if (pepperSprayTimer > 0) {
    ctx.lineTo(Math.cos(pepperAngle) * 14, -22 + Math.sin(pepperAngle) * 14);
  } else {
    ctx.lineTo(12, -29 - wave);
  }
  ctx.stroke();

  // Pepper spray canister + mist cone
  if (pepperSprayTimer > 0) {
    ctx.save();
    ctx.translate(Math.cos(pepperAngle) * 14, -22 + Math.sin(pepperAngle) * 14);
    ctx.rotate(pepperAngle);
    ctx.fillStyle = RED;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.fillRect(-2, -4, 5, 8);
    ctx.strokeRect(-2, -4, 5, 8);

    ctx.fillStyle = 'rgba(249, 115, 22, 0.25)';
    ctx.beginPath();
    ctx.moveTo(3, -1);
    ctx.lineTo(66, -24);
    ctx.lineTo(66, 22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Sweeping Handbag Swing arc & bright yellow handbag
  if (handbagTimer > 0) {
    const p = 1 - handbagTimer / 0.38;
    const bagAngle = -Math.PI * 0.9 + p * Math.PI * 2.1;
    const bx = Math.cos(bagAngle) * 28;
    const by = -20 + Math.sin(bagAngle) * 24;

    ctx.save();
    ctx.strokeStyle = YELLOW;
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(0, -20, 28, bagAngle - 1.4, bagAngle);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(6 * dir, -24);
    ctx.lineTo(bx, by);
    ctx.stroke();

    ctx.translate(bx, by);
    ctx.rotate(bagAngle + Math.PI * 0.5);
    ctx.fillStyle = YELLOW;
    ctx.beginPath();
    ctx.roundRect(-7, -5, 14, 10, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -5, 4, Math.PI, 0);
    ctx.stroke();
    ctx.restore();
  }

  // Head
  ctx.beginPath();
  ctx.arc(0, -34, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Signature Brush of Bright Yellow Hair!
  const hairSwish = Math.sin(animPhase * 1.2) * 2.5;
  ctx.fillStyle = YELLOW;
  ctx.beginPath();
  ctx.moveTo(-6, -36);
  ctx.quadraticCurveTo(-11 * dir - hairSwish, -42, -5 * dir, -44);
  ctx.quadraticCurveTo(0, -47, 6, -42);
  ctx.quadraticCurveTo(10, -37, 6, -34);
  ctx.quadraticCurveTo(2, -39, -2, -37);
  ctx.quadraticCurveTo(-12 * dir - hairSwish, -31, -9 * dir - hairSwish, -26);
  ctx.quadraticCurveTo(-6 * dir, -30, -6, -36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawNicoAndAleftinaOnHorse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facingX: number,
  facingY: number,
  animPhase: number,
  hasBow: boolean,
  time: number,
  pepperSprayTimer: number,
  pepperAngle: number,
  handbagTimer: number
) {
  const dir = facingX >= 0 ? 1 : -1;
  const gallop = Math.sin(animPhase * 1.5) * 7;
  const bounce = Math.abs(Math.cos(animPhase * 1.5)) * 3;

  ctx.save();
  ctx.translate(x, y);
  drawGroundShadow(ctx, 0, 0, 26, 8);

  ctx.translate(0, -bounce);
  ctx.save();
  ctx.scale(dir, 1);

  ctx.fillStyle = WHITE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Galloping Horse Legs
  ctx.beginPath();
  ctx.moveTo(-16, -15);
  ctx.lineTo(-22 - gallop, 0);
  ctx.moveTo(-10, -15);
  ctx.lineTo(-10 + gallop * 0.7, 0);
  ctx.moveTo(12, -15);
  ctx.lineTo(15 + gallop, 0);
  ctx.moveTo(18, -15);
  ctx.lineTo(22 - gallop * 0.6, 0);
  ctx.stroke();

  // Flowing tail
  ctx.beginPath();
  ctx.moveTo(-22, -24);
  ctx.quadraticCurveTo(-34, -22 + Math.sin(time * 14) * 3, -32, -12);
  ctx.stroke();

  // Horse Body + Neck + Head
  ctx.beginPath();
  ctx.moveTo(-21, -24);
  ctx.quadraticCurveTo(0, -28, 17, -25);
  ctx.lineTo(25, -40);
  ctx.lineTo(35, -35); // muzzle
  ctx.lineTo(32, -30);
  ctx.lineTo(24, -32);
  ctx.lineTo(20, -15);
  ctx.lineTo(-19, -15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horse ear
  ctx.beginPath();
  ctx.moveTo(23, -39);
  ctx.lineTo(26, -45);
  ctx.lineTo(28, -39);
  ctx.stroke();

  // Aleftina seated behind Nico on horseback with bust contour & yellow hair streaming!
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.moveTo(-13, -38);
  ctx.lineTo(-4, -38);
  ctx.quadraticCurveTo(-1, -33, -4, -30);
  ctx.lineTo(-3, -24);
  ctx.lineTo(-13, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-8, -44, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Yellow brush hair streaming back
  ctx.fillStyle = YELLOW;
  ctx.beginPath();
  ctx.moveTo(-11, -46);
  ctx.quadraticCurveTo(-24, -48 + Math.sin(time * 16) * 3, -20, -37);
  ctx.quadraticCurveTo(-13, -39, -9, -44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Muscular Nico riding in front
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.moveTo(-2, -41);
  ctx.lineTo(12, -41);
  ctx.lineTo(10, -25);
  ctx.lineTo(0, -25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(6, -49, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Curly hair for Niko on horseback
  ctx.fillStyle = INK;
  for (const [cx, cy, r] of [
    [0, -52, 2.8],
    [3, -55.5, 3.1],
    [7, -56, 3.1],
    [10.5, -53.5, 2.8],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Aimed bow from horseback
  if (hasBow) {
    const aimAngle = Math.atan2(facingY, facingX);
    const bx = Math.cos(aimAngle) * 18;
    const by = -35 + Math.sin(aimAngle) * 14;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(aimAngle);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-4, 0, 12, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.restore();
  }

  // Aleftina's Pepper Spray & Handbag Swing from horseback!
  if (pepperSprayTimer > 0) {
    ctx.save();
    ctx.translate(Math.cos(pepperAngle) * 16, -34 + Math.sin(pepperAngle) * 12);
    ctx.rotate(pepperAngle);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.25)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(68, -24);
    ctx.lineTo(68, 22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  if (handbagTimer > 0) {
    const p = 1 - handbagTimer / 0.38;
    const bagAngle = -Math.PI * 0.9 + p * Math.PI * 2.1;
    const bx = Math.cos(bagAngle) * 34;
    const by = -32 + Math.sin(bagAngle) * 28;
    ctx.save();
    ctx.strokeStyle = YELLOW;
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(0, -32, 34, bagAngle - 1.4, bagAngle);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = YELLOW;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.translate(bx, by);
    ctx.beginPath();
    ctx.roundRect(-7, -5, 14, 10, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function drawArrow(ctx: CanvasRenderingContext2D, arrow: ArrowProjectile) {
  const angle = Math.atan2(arrow.vy, arrow.vx);
  ctx.save();
  ctx.translate(arrow.x, arrow.y);
  ctx.rotate(angle);

  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(12, 0);
  ctx.stroke();

  // Arrowhead
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(15, 0);
  ctx.lineTo(7, -4.5);
  ctx.lineTo(7, 4.5);
  ctx.closePath();
  ctx.fill();

  // Fletching
  ctx.strokeStyle = ORANGE;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(-18, -3.5);
  ctx.moveTo(-14, 0);
  ctx.lineTo(-18, 3.5);
  ctx.stroke();

  ctx.restore();
}

function drawParticle(ctx: CanvasRenderingContext2D, pt: Particle) {
  const alpha = Math.max(0, pt.life / pt.maxLife);
  ctx.save();
  ctx.globalAlpha = alpha;

  if (pt.kind === 'heart') {
    ctx.translate(pt.x, pt.y);
    const s = pt.size;
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s, -s * 0.4, -s * 0.5, -s * 1.1, 0, -s * 0.45);
    ctx.bezierCurveTo(s * 0.5, -s * 1.1, s, -s * 0.4, 0, s * 0.35);
    ctx.fill();
    ctx.stroke();
  } else if (pt.kind === 'ring') {
    ctx.strokeStyle = pt.color;
    ctx.lineWidth = 3;
    const progress = 1 - alpha;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size + progress * 95, 0, Math.PI * 2);
    ctx.stroke();
  } else if (pt.kind === 'note') {
    ctx.translate(pt.x, pt.y);
    ctx.rotate(Math.sin(pt.life * 10 + pt.size) * 0.55);
    const w = pt.size * 1.9;
    const h = pt.size * 1.05;
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = '700 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 0.5);
  } else if (pt.kind === 'music') {
    ctx.translate(pt.x, pt.y);
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = pt.color;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(-2, 2, 3.2, 2.3, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0.8, 2);
    ctx.lineTo(0.8, -8);
    ctx.quadraticCurveTo(5, -7, 4.5, -3.5);
    ctx.stroke();
  } else if (pt.kind === 'cough') {
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = '#78716C';
    ctx.lineWidth = 1.4;
    const r = pt.size * (1.25 - alpha * 0.35);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (pt.kind === 'pepper') {
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * (0.6 + (1 - alpha) * 0.8), 0, Math.PI * 2);
    ctx.fill();
  } else if (pt.kind === 'pop' && pt.text) {
    ctx.font = `800 ${pt.size}px "Bricolage Grotesque", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = WHITE;
    ctx.strokeText(pt.text, pt.x, pt.y);
    ctx.fillStyle = pt.color;
    ctx.fillText(pt.text, pt.x, pt.y);
  } else if (pt.kind === 'ember' || pt.kind === 'spark') {
    ctx.fillStyle = pt.color;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * alpha + 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawTerminatorBackdropAndBolts(
  ctx: CanvasRenderingContext2D,
  term: TerminatorEvent
) {
  const progress = Math.min(1, term.elapsed / term.duration);
  const sphereRadius =
    progress < 0.72
      ? 24 + (progress / 0.72) * 58
      : 82 * (1 - (progress - 0.72) / 0.28);

  ctx.save();

  // Spotlight glow on ground behind Niko so he stands out immediately
  if (sphereRadius > 2) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
    ctx.beginPath();
    ctx.ellipse(term.sphereX, term.sphereY + 3, 42, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    const backGrad = ctx.createRadialGradient(
      term.sphereX,
      term.sphereY - 22,
      sphereRadius * 0.2,
      term.sphereX,
      term.sphereY - 22,
      sphereRadius
    );
    backGrad.addColorStop(0, 'rgba(224, 242, 254, 0.28)');
    backGrad.addColorStop(0.7, 'rgba(56, 189, 248, 0.16)');
    backGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = backGrad;
    ctx.beginPath();
    ctx.arc(term.sphereX, term.sphereY - 22, sphereRadius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Jagged lightning bolts striking around the arrival spot
  for (const bolt of term.bolts) {
    if (bolt.length < 2) continue;
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 6;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(bolt[0].x, bolt[0].y);
    for (let i = 1; i < bolt.length; i++) {
      ctx.lineTo(bolt[i].x, bolt[i].y);
    }
    ctx.stroke();

    ctx.strokeStyle = WHITE;
    ctx.lineWidth = 2.4;
    ctx.globalAlpha = 0.95;
    ctx.stroke();
  }

  ctx.restore();
}

function drawTerminatorRim(
  ctx: CanvasRenderingContext2D,
  term: TerminatorEvent
) {
  const progress = Math.min(1, term.elapsed / term.duration);
  const sphereRadius =
    progress < 0.72
      ? 24 + (progress / 0.72) * 58
      : 82 * (1 - (progress - 0.72) / 0.28);

  if (sphereRadius <= 2) return;

  ctx.save();
  // Transparent center with glowing outer edge only — Niko inside remains 100% clear!
  const rimGrad = ctx.createRadialGradient(
    term.sphereX,
    term.sphereY - 22,
    sphereRadius * 0.65,
    term.sphereX,
    term.sphereY - 22,
    sphereRadius
  );
  rimGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
  rimGrad.addColorStop(0.82, 'rgba(56, 189, 248, 0.24)');
  rimGrad.addColorStop(1, 'rgba(224, 242, 254, 0.58)');

  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(term.sphereX, term.sphereY - 22, sphereRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([8, 5]);
  ctx.stroke();

  ctx.restore();
}

function drawSpeechBubble(
  ctx: CanvasRenderingContext2D,
  bubble: SpeechBubble,
  canvasWidth: number
) {
  const alpha = Math.min(1, bubble.life / 0.25);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '700 13px "Bricolage Grotesque", "Plus Jakarta Sans", system-ui, sans-serif';

  const maxLineWidth = 210;
  const words = bubble.text.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxLineWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);

  const lineHeight = 16;
  const textWidth = Math.max(
    44,
    ...lines.map((line) => ctx.measureText(line).width)
  );
  const padX = 12;
  const padY = 8;
  const boxW = textWidth + padX * 2;
  const boxH = lines.length * lineHeight + padY * 2;

  const anchorX = Math.max(
    boxW / 2 + 16,
    Math.min(canvasWidth - boxW / 2 - 16, bubble.x)
  );
  const boxX = anchorX - boxW / 2;
  const boxY = Math.max(16, bubble.y - boxH - 12);

  // Bubble drop shadow
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(boxX + 2, boxY + 2, boxW, boxH, 10);
  ctx.fill();

  // Bubble body
  ctx.fillStyle = WHITE;
  ctx.strokeStyle =
    bubble.accent === 'red'
      ? RED
      : bubble.accent === 'orange'
      ? ORANGE
      : bubble.accent === 'yellow'
      ? '#CA8A04'
      : INK;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 10);
  ctx.fill();
  ctx.stroke();

  // Speech tail
  const tailX = Math.max(boxX + 12, Math.min(boxX + boxW - 12, bubble.x));
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.moveTo(tailX - 6, boxY + boxH - 1);
  ctx.lineTo(tailX, boxY + boxH + 10);
  ctx.lineTo(tailX + 6, boxY + boxH - 1);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(tailX - 6, boxY + boxH);
  ctx.lineTo(tailX, boxY + boxH + 10);
  ctx.lineTo(tailX + 6, boxY + boxH);
  ctx.stroke();

  // Comic text
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  lines.forEach((line, idx) => {
    ctx.fillText(line, anchorX, boxY + padY + idx * lineHeight);
  });

  ctx.restore();
}
