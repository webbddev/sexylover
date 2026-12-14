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
        {/* Curly Comic Hair */}
        <path
          d="M46.5 29 C41 26 41.5 18 47 18 C45 12 52 8.5 56 12.5 C57 7.5 64 7.5 65 12.5 C69 8.5 76 12 73.5 18 C79 18 79.5 26 73.5 29 C71.5 24 68 21.5 65 23.5 C62 19.5 58 19.5 55 23.5 C52 21.5 48.5 24 46.5 29 Z"
          fill="#141414"
          stroke="#141414"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M47 22.5 C46 19.5 50.2 19 50 21.6 C49.8 23.3 47.6 23.2 48.3 21.8 M53.2 16.8 C52.2 13.5 56.8 13 56.5 15.8 C56.2 17.6 54 17.5 54.6 16 M59.8 15.2 C59.2 11.8 63.8 11.8 63.2 14.8 C62.8 16.8 60.2 16.6 61 15 M65.8 17.2 C65.8 14 70 14.5 69.2 17.2 C68.6 19 66.2 18.8 67 17.3 M70.5 22.8 C71 19.6 74.5 20.6 73.2 23 C72.2 24.4 70.6 23.9 71.2 22.5"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.65"
          strokeLinecap="round"
        />
        <path
          d="M45 16.5 Q41 12.5 45.5 10.5 Q48.5 9.5 48 12.5 M75 16.5 Q79 12.5 74.5 10.5 Q71.5 9.5 72 12.5"
          fill="none"
          stroke="#141414"
          strokeWidth="1.9"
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
        {/* Curly comic chest hair */}
        <path
          d="M53.6 50.5 C54.4 53.8 57.6 53.6 57.2 50.4 C56.9 48.4 55 49.4 56.5 51.8 C57.8 54 61.8 54 62.8 51.1 C63.5 48.9 61.1 48.9 61.6 51.5 C62 53.8 65.6 53.8 66.4 50.5 M55 55.8 C55.8 58.7 59 58.5 59.5 55.6 C59.8 54 58 54.5 58.8 56.8 C59.6 59 63.4 59 64.8 55.8 M57.4 60.6 C58.4 63.2 61.8 63.2 62.6 60.6 M59.4 63.4 C61.4 64.4 61.4 66.3 59.4 66.8 C58.2 67.2 59.5 68.5 60.8 68"
          fill="none"
          stroke="#141414"
          strokeWidth="1.85"
          strokeLinecap="round"
          strokeLinejoin="round"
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
