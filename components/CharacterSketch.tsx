'use client';

import type { CharacterId } from '@/lib/game/types';

export function CharacterSketch({ character }: { character: CharacterId }) {
  if (character === 'nico') {
    return (
      <svg
        viewBox="0 0 120 120"
        className="h-28 w-28"
        aria-label="Hand-drawn muscular Niko silhouette"
      >
        <ellipse cx="60" cy="105" rx="22" ry="7" fill="#141414" />
        {/* Legs */}
        <path
          d="M52 76 L46 102 L40 103 M68 76 L74 102 L80 103"
          fill="none"
          stroke="#141414"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Muscular V-torso */}
        <path
          d="M39 46 Q60 39 81 46 L73 76 Q60 79 47 76 Z"
          fill="#FFFFFF"
          stroke="#141414"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Chest line */}
        <path
          d="M50 56 Q60 59 70 56"
          fill="none"
          stroke="#141414"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Muscular arms */}
        <path
          d="M40 47 Q28 58 35 71 M80 47 Q92 58 85 71"
          fill="none"
          stroke="#141414"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Head */}
        <circle
          cx="60"
          cy="28"
          r="11.5"
          fill="#FFFFFF"
          stroke="#141414"
          strokeWidth="3.2"
        />
        {/* Curly Hair */}
        <path
          d="M47 26 C44 19 49 14 54 17 C55 11 63 11 65 16 C70 13 76 18 73 25 C71 21 67 21 65 23 C62 19 57 19 55 23 C52 20 49 22 47 26 Z"
          fill="#141414"
          stroke="#141414"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M50 18 Q53 14 57 17 M60 15 Q63 12 67 16"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (character === 'fyodor') {
    return (
      <svg
        viewBox="0 0 120 120"
        className="h-28 w-28"
        aria-label="Hand-drawn skinny Fyodor silhouette"
      >
        <ellipse cx="60" cy="105" rx="16" ry="6" fill="#141414" />
        {/* Skinny legs */}
        <path
          d="M55 77 L52 103 M65 77 L68 103"
          fill="none"
          stroke="#141414"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Shorts */}
        <rect
          x="51"
          y="69"
          width="18"
          height="10"
          rx="2"
          fill="#141414"
        />
        {/* Narrow skinny torso */}
        <path
          d="M52 46 L68 46 L67 70 L53 70 Z"
          fill="#FFFFFF"
          stroke="#141414"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Chest hair curls */}
        <path
          d="M56.5 52 Q58.5 55 60 52 Q61.5 55 63.5 52 M58 55.5 Q60 58 62 55.5"
          fill="none"
          stroke="#141414"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Arms */}
        <path
          d="M52 48 L41 62 M68 48 L79 59"
          fill="none"
          stroke="#141414"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Elongated head */}
        <ellipse
          cx="60"
          cy="31"
          rx="8.5"
          ry="10.5"
          fill="#FFFFFF"
          stroke="#141414"
          strokeWidth="3"
        />
        {/* Hair curl */}
        <path
          d="M57 20 Q63 13 67 21"
          fill="none"
          stroke="#141414"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Floating crimson heart */}
        <path
          d="M89 35 C89 30 96 30 96 35 C96 30 103 30 103 35 C103 42 96 47 96 47 C96 47 89 42 89 35 Z"
          fill="#E11D48"
          stroke="#141414"
          strokeWidth="2"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 120 120"
      className="h-28 w-28"
      aria-label="Hand-drawn Aleftina with bright yellow hair"
    >
      <ellipse cx="60" cy="105" rx="17" ry="6" fill="#141414" />
      {/* Legs */}
      <path
        d="M55 80 L52 103 M65 80 L68 103"
        fill="none"
        stroke="#141414"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Dress silhouette with bust & waist contour */}
      <path
        d="M50 49 L70 49 Q73 56 67 61 L74 80 Q60 83 46 80 L53 61 Q47 56 50 49 Z"
        fill="#FFFFFF"
        stroke="#141414"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Chest / bust contour */}
      <path
        d="M52.5 56 Q56.2 60.5 60 56 Q63.8 60.5 67.5 56"
        fill="none"
        stroke="#141414"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Waving arms */}
      <path
        d="M51 52 L39 42 M69 52 L81 42"
        fill="none"
        stroke="#141414"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Head */}
      <circle
        cx="60"
        cy="34"
        r="10"
        fill="#FFFFFF"
        stroke="#141414"
        strokeWidth="3"
      />
      {/* Signature brush of bright yellow hair */}
      <path
        d="M50 32 Q38 22 49 17 Q60 11 71 20 Q78 28 70 34 Q63 26 57 30 Q41 42 46 51 Q51 43 50 32 Z"
        fill="#FACC15"
        stroke="#141414"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
