<template>
  <svg class="tome" viewBox="0 0 320 250" aria-hidden="true">
    <defs>
      <linearGradient id="cover" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#33435c" />
        <stop offset="0.5" stop-color="#172133" />
        <stop offset="1" stop-color="#080d17" />
      </linearGradient>
      <linearGradient id="metal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#c3d3e6" />
        <stop offset="0.4" stop-color="#66799a" />
        <stop offset="1" stop-color="#243049" />
      </linearGradient>
      <radialGradient id="glow">
        <stop offset="0" stop-color="#ffffff" />
        <stop offset="0.25" stop-color="#7fe3ff" />
        <stop offset="1" stop-color="#1d6bff" stop-opacity="0" />
      </radialGradient>
      <!-- Ragged edges for the relief and the tendrils. Static, so it is rendered once. -->
      <filter id="ragged" x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="3" seed="7" />
        <feDisplacementMap in="SourceGraphic" scale="9" />
      </filter>
      <g id="skull">
        <path d="M0-30C20-30 30-17 29-2C28 8 22 11 18 14L16 27C10 31 6 26 4 29C0 33-4 26-7 29C-11 31-15 29-16 24L-19 13C-25 9-30 3-29-6C-28-21-18-30 0-30Z" fill="url(#cover)" stroke="#6f86ab" stroke-width="1.5" />
        <path d="M-20-4Q-13-12-3-3Q-6 8-14 7Q-21 4-20-4ZM20-4Q13-12 3-3Q6 8 14 7Q21 4 20-4ZM0 8L-4 16H4Z" fill="#02050b" />
        <path d="M-10 20V27M-3 21V29M4 21V28M11 19V26" stroke="#02050b" stroke-width="2.5" />
      </g>
      <g id="eyes">
        <circle cx="-11" cy="0" r="9" fill="url(#glow)" />
        <circle cx="11" cy="0" r="9" fill="url(#glow)" />
      </g>
    </defs>

    <g filter="url(#ragged)" fill="none" stroke="#050912" stroke-linecap="round">
      <path d="M92 190C40 210 10 170 34 140S30 84 8 70" stroke-width="12" />
      <path d="M230 80C276 60 262 22 300 12" stroke-width="10" />
      <path d="M226 180C270 186 268 130 312 140" stroke-width="9" />
      <path d="M100 56C66 40 80 14 46 6" stroke-width="7" />
    </g>

    <g transform="rotate(-9 160 125)">
      <path d="M102 30H244V214L232 232H90V48Z" fill="#04070e" />
      <path d="M94 216H234L244 204M94 223H234L244 211" fill="none" stroke="#5b6f92" stroke-width="2" />
      <path d="M82 22H230V210H82Z" fill="url(#cover)" stroke="url(#metal)" stroke-width="4" />
      <path d="M92 32H220V200H92Z" fill="none" stroke="#3a4c6b" />
      <path d="M82 22H118L106 34L94 36V50L82 58ZM230 22V58L218 48L216 36L202 32L194 22ZM82 210V174L94 184L96 196L108 198L118 210ZM230 210H194L206 198L218 196V182L230 174Z" fill="url(#metal)" />

      <g filter="url(#ragged)">
        <use href="#skull" transform="translate(156 72)" />
        <use href="#skull" transform="translate(126 142) rotate(-14) scale(.92)" />
        <use href="#skull" transform="translate(190 140) rotate(13) scale(1.08)" />
        <path d="M84 96Q120 108 150 100T232 116M84 176Q130 164 160 184T232 166" fill="none" stroke="#080e1b" stroke-width="6" />
      </g>
      <g class="eyes">
        <use href="#eyes" transform="translate(156 71)" />
        <use href="#eyes" transform="translate(126 141) rotate(-14) scale(.92)" />
        <use href="#eyes" transform="translate(190 139) rotate(13) scale(1.08)" />
      </g>
    </g>

    <g class="sparks" fill="#8fe6ff">
      <circle cx="52" cy="104" r="1.6" /><circle cx="272" cy="96" r="2" /><circle cx="256" cy="212" r="1.4" />
      <circle cx="70" cy="44" r="1.2" /><circle cx="286" cy="52" r="1.2" /><circle cx="44" cy="214" r="2" />
    </g>
  </svg>
</template>
