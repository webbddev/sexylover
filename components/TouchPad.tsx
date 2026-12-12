'use client';

import { useRef, useState } from 'react';

interface TouchPadProps {
  onMove: (x: number, y: number) => void;
}

export function TouchPad({ onMove }: TouchPadProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const activePointer = useRef<number | null>(null);

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 2 ? Math.sin(angle) * clamped : 0;
    setKnob({ x: kx, y: ky });
    onMove(kx / maxR, ky / maxR);
  };

  const reset = () => {
    activePointer.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  return (
    <div
      ref={padRef}
      role="application"
      aria-label="On-screen movement pad"
      onPointerDown={(e) => {
        e.preventDefault();
        e.stopPropagation();
        activePointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (activePointer.current !== e.pointerId) return;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (activePointer.current !== e.pointerId) return;
        reset();
      }}
      onPointerCancel={(e) => {
        if (activePointer.current !== e.pointerId) return;
        reset();
      }}
      className="relative h-28 w-28 sm:h-32 sm:w-32 touch-none select-none rounded-full border-2 border-[#141414] bg-white/85 shadow-[3px_3px_0_#141414] backdrop-blur-[1px]"
    >
      <div className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-[#141414]/25" />
      <span className="pointer-events-none absolute left-1/2 top-1.5 -translate-x-1/2 text-[9px] font-bold text-[#141414]/45">
        ▲
      </span>
      <span className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[9px] font-bold text-[#141414]/45">
        ▼
      </span>
      <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-[#141414]/45">
        ◀
      </span>
      <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[9px] font-bold text-[#141414]/45">
        ▶
      </span>
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-11 w-11 sm:h-12 sm:w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#141414] bg-[#FACC15] shadow-[1px_2px_0_#141414]"
        style={{
          transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
        }}
      />
    </div>
  );
}
