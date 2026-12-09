"use strict";

import React from "react";
import { suitPaths } from "./card.js";
import { gameHues } from "../theme.js";

// Each table is a card of its own: a rank and suit on a face, fanned over a back in its color
export const gameCards = {
  klondike: ["K", "spades"],
  pyramid: ["7", "diamonds"],
  canfield: ["Q", "hearts"],
  golf: ["9", "clubs"],
  yukon: ["J", "spades"],
  hearts: ["A", "hearts"],
};

export const GameIcon = ({ game, size = 22, dim = false }) => {
  const [light, deep] = gameHues[game];
  const [rank, suit] = gameCards[game];
  const grad = `gi-${game}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      style={{ flexShrink: 0, opacity: dim ? 0.5 : 1, overflow: "visible" }}
    >
      <defs>
        <linearGradient id={grad} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
      </defs>
      <rect
        x="3"
        y="4"
        width="12.5"
        height="17"
        rx="2.2"
        fill={`url(#${grad})`}
        transform="rotate(-14 9 20)"
      />
      <rect x="8" y="2.5" width="13" height="18" rx="2.4" fill="#f6f5f1" />
      <text
        x="10.2"
        y="9.3"
        fill={deep}
        fontSize="6.4"
        fontWeight="700"
        fontFamily="Geist, system-ui, sans-serif"
      >
        {rank}
      </text>
      <path
        d={suitPaths[suit]}
        fill={deep}
        transform="translate(13.2 11.6) scale(0.27)"
      />
    </svg>
  );
};
