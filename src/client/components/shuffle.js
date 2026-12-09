"use strict";

import React from "react";
import styled from "styled-components";
import * as m from "motion/react-m";
import { Card } from "./card.js";

const ShuffleBase = styled(m.div)`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  z-index: 100;
`;

const Deck = styled.div`
  position: relative;
  width: 12%;
  aspect-ratio: 5 / 7;
`;

const deckSize = 14;

/**
 * Riffle-shuffle a small deck of card backs, then call onDone
 *
 * @param {back} Card back color name
 * @param {onDone} Called once the shuffle finishes
 */
export const Shuffle = ({ back, onDone }) => {
  const cards = Array.from({ length: deckSize }, (_, i) => i);
  return (
    <ShuffleBase exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
      <Deck>
        {cards.map((i) => {
          // Split into halves, then riffle back together alternating sides
          const side = i % 2 === 0 ? -1 : 1;
          const lift = -i * 0.6;
          return (
            <m.div
              key={i}
              style={{ position: "absolute", inset: 0 }}
              initial={{ x: 0, y: lift, rotate: 0 }}
              animate={{
                x: [0, side * 75, side * 75, 0, 0, side * 75, 0],
                y: [lift, lift, lift - 10, lift, lift, lift - 10, lift],
                rotate: [0, side * 6, side * 6, 0, 0, side * 6, 0],
              }}
              transition={{
                duration: 1.6,
                times: [0, 0.18, 0.3, 0.5, 0.58, 0.78, 1],
                delay: (deckSize - i) * 0.012,
                ease: "easeInOut",
              }}
              onAnimationComplete={i === 0 ? onDone : undefined}
            >
              <Card
                card={{ suit: "spades", value: "ace", up: false }}
                back={back}
                top={0}
                left={0}
                decorative
              />
            </m.div>
          );
        })}
      </Deck>
    </ShuffleBase>
  );
};
