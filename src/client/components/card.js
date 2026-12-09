"use strict";

import React, { useEffect, useRef, useState } from "react";
import styled from "styled-components";
import * as m from "motion/react-m";
import { colors, backColors, fonts } from "../theme.js";

export const suitPaths = {
  hearts:
    "M12 21.6 10.6 20.3C5.4 15.6 2 12.5 2 8.6 2 5.5 4.4 3 7.5 3c1.7 0 3.4.8 4.5 2.1C13.1 3.8 14.8 3 16.5 3 19.6 3 22 5.5 22 8.6c0 3.9-3.4 7-8.6 11.7z",
  diamonds: "M12 2 20.5 12 12 22 3.5 12z",
  spades:
    "M12 2C9 6 3 9.5 3 14a4.5 4.5 0 0 0 7.6 3.2C10.3 19.3 9.5 20.8 8 22h8c-1.5-1.2-2.3-2.7-2.6-4.8A4.5 4.5 0 0 0 21 14c0-4.5-6-8-9-12z",
  clubs:
    "M12 2a4.5 4.5 0 0 0-4.3 5.8A4.5 4.5 0 1 0 10.6 16c-.3 2.4-1.1 4.2-2.6 6h8c-1.5-1.8-2.3-3.6-2.6-6a4.5 4.5 0 1 0 2.9-8.2A4.5 4.5 0 0 0 12 2z",
};

const rankLabels = { ace: "A", jack: "J", queen: "Q", king: "K" };

export const SuitIcon = ({ suit, ...props }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
    <path d={suitPaths[suit]} fill="currentColor" />
  </svg>
);

const CardBase = styled(m.div)`
  position: absolute;
  width: 100%;
  aspect-ratio: 5 / 7;
  perspective: 600px;
  container-type: inline-size;
  cursor: pointer;
`;

// Follows the pointer while the card is held; everything else moves the card itself
const Lift = styled(m.div)`
  position: absolute;
  inset: 0;
`;

const CardInner = styled(m.div)`
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
`;

const Face = styled.div`
  position: absolute;
  inset: 0;
  border-radius: 8cqw;
  backface-visibility: hidden;
  overflow: hidden;
  box-shadow:
    0 0 0 0.6px rgba(0, 0, 0, 0.35),
    0 1px 2px rgba(0, 0, 0, 0.35),
    0 6px 14px -6px rgba(0, 0, 0, 0.55);
  transition: box-shadow 0.25s;
`;

const Front = styled(Face)`
  background:
    linear-gradient(
      170deg,
      rgba(255, 255, 255, 0.9),
      rgba(255, 255, 255, 0) 45%
    ),
    linear-gradient(180deg, ${colors.cardFace}, #ecebe6);
  color: ${(props) => (props.$red ? colors.cardRed : colors.cardBlack)};
  font-family: ${fonts.body};
`;

const Corner = styled.div`
  position: absolute;
  top: 7cqw;
  left: 9cqw;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2cqw;
  font-weight: 600;
  font-size: 21cqw;
  line-height: 0.9;
  letter-spacing: -0.05em;
  & > svg {
    width: 14cqw;
    height: 14cqw;
  }
`;

const Pip = styled(SuitIcon)`
  position: absolute;
  right: 9cqw;
  bottom: 9cqw;
  width: 44cqw;
  height: 44cqw;
`;

const Back = styled(Face)`
  transform: rotateY(180deg);
  background:
    linear-gradient(
      170deg,
      rgba(255, 255, 255, 0.16),
      rgba(255, 255, 255, 0) 50%
    ),
    ${(props) => props.$tint};
  display: flex;
  align-items: center;
  justify-content: center;
  &::before {
    content: "";
    position: absolute;
    inset: 6cqw;
    border-radius: 4cqw;
    box-shadow: inset 0 0 0 0.8cqw rgba(255, 255, 255, 0.28);
    background:
      repeating-linear-gradient(
        45deg,
        rgba(255, 255, 255, 0.07) 0 0.6cqw,
        transparent 0.6cqw 5cqw
      ),
      repeating-linear-gradient(
        -45deg,
        rgba(255, 255, 255, 0.07) 0 0.6cqw,
        transparent 0.6cqw 5cqw
      );
  }
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    background: radial-gradient(
      circle at 50% 50%,
      rgba(0, 0, 0, 0) 30%,
      rgba(0, 0, 0, 0.28) 100%
    );
  }
  & > svg {
    position: relative;
    z-index: 1;
    width: 34cqw;
    height: 34cqw;
    padding: 5cqw;
    border-radius: 50%;
    background: ${(props) => props.$tint};
    box-shadow: 0 0 0 0.8cqw rgba(255, 255, 255, 0.28);
  }
`;

const BackMark = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <g fill="rgba(255,255,255,0.85)">
      <rect
        x="3"
        y="9"
        width="11"
        height="17"
        rx="2.5"
        opacity="0.55"
        transform="rotate(-16 8.5 26)"
      />
      <rect
        x="18"
        y="9"
        width="11"
        height="17"
        rx="2.5"
        opacity="0.55"
        transform="rotate(16 23.5 26)"
      />
      <rect x="10.5" y="4" width="11" height="22" rx="2.5" />
    </g>
  </svg>
);

/**
 * A playing card that flips between its face and back
 *
 * @param {card} { suit, value, up }
 * @param {top, left} Offset within its pile, in percent
 * @param {selected} Whether the card is part of the current selection
 * @param {back} Card back color name
 * @param {deal} Delay in seconds for the deal-in animation, or undefined to skip it
 * @param {decorative} True for cards that are not part of the game (no layout tracking)
 * @param {drag} Pointer offset motion values while the card is carried or landing
 * @param {held} True while the pointer still holds the card, false once it is landing
 */
export const Card = ({
  card,
  top,
  left,
  selected,
  back,
  deal,
  decorative,
  drag,
  held,
}) => {
  const red = card.suit === "hearts" || card.suit === "diamonds";
  const lifted = drag && held;
  const id = `${card.suit}:${card.value}`;
  const [flying, setFlying] = useState(false);
  // An interrupted layout animation never reports completion, so the raised
  // layer times out on its own
  const landTimer = useRef(null);
  const fly = () => {
    setFlying(true);
    clearTimeout(landTimer.current);
    landTimer.current = setTimeout(() => setFlying(false), 700);
  };
  useEffect(() => () => clearTimeout(landTimer.current), []);
  return (
    <CardBase
      layoutId={decorative ? undefined : id}
      data-card={id}
      onLayoutAnimationStart={fly}
      style={{
        top: `${top}%`,
        left: `${left}%`,
        zIndex: drag ? 300 : flying ? 100 : selected ? 50 : 1,
        pointerEvents: drag ? "none" : undefined,
        touchAction: card.up && !decorative ? "none" : undefined,
        cursor: lifted
          ? "grabbing"
          : card.up && !decorative
            ? "grab"
            : undefined,
      }}
      initial={deal === undefined ? false : { opacity: 0, y: -40, scale: 0.9 }}
      animate={{ opacity: 1, y: selected ? -6 : 0, scale: 1 }}
      transition={{
        layout: { type: "spring", visualDuration: 0.35, bounce: 0.15 },
        default: { duration: 0.3, delay: deal || 0 },
      }}
    >
      <Lift
        style={
          drag
            ? { x: drag.x, y: drag.y, rotate: drag.tilt }
            : { x: 0, y: 0, rotate: 0 }
        }
        animate={{ scale: lifted ? 1.06 : 1 }}
        transition={{ type: "spring", stiffness: 400, damping: 28 }}
      >
        <CardInner
          initial={false}
          animate={{ rotateY: card.up ? 0 : 180 }}
          transition={{ duration: 0.35, ease: "easeInOut" }}
        >
          <Front
            $red={red}
            style={
              lifted
                ? {
                    boxShadow: `0 0 0 0.6px rgba(0,0,0,0.35), 0 26px 40px -14px rgba(0,0,0,0.75), 0 10px 16px -8px rgba(0,0,0,0.5)`,
                  }
                : selected
                  ? {
                      boxShadow: `0 0 0 2px ${colors.accent}, 0 0 24px 2px ${colors.accentGlow}, 0 14px 24px -10px rgba(0,0,0,0.7)`,
                    }
                  : undefined
            }
          >
            <Corner>
              {rankLabels[card.value] || card.value}
              <SuitIcon suit={card.suit} />
            </Corner>
            <Pip suit={card.suit} />
          </Front>
          <Back $tint={backColors[back] || backColors.blue}>
            <BackMark />
          </Back>
        </CardInner>
      </Lift>
    </CardBase>
  );
};
