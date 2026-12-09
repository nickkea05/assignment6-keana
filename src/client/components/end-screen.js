"use strict";

import React from "react";
import styled from "styled-components";
import * as m from "motion/react-m";
import { NavLink } from "react-router";
import { Card } from "./card.js";
import { primaryButton, secondaryButton } from "./shared.js";
import { colors, fonts, lift, radius } from "../theme.js";

const Overlay = styled(m.div)`
  position: absolute;
  inset: 0;
  z-index: 400;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(10, 14, 20, 0.6);
  backdrop-filter: blur(4px);
  border-radius: inherit;
`;

const Box = styled(m.div)`
  width: 100%;
  max-width: 400px;
  padding: 32px 28px 28px;
  text-align: center;
  background: ${colors.surface};
  border-radius: ${radius.panel};
  box-shadow:
    ${lift.panel},
    0 30px 60px -20px rgba(0, 0, 0, 0.7);
  & > h2 {
    margin-top: 18px;
    font-size: 28px;
    letter-spacing: -0.04em;
  }
  & > p {
    margin-top: 8px;
    color: ${colors.muted};
    font-size: 14px;
    line-height: 1.5;
  }
`;

const Aces = styled.div`
  position: relative;
  width: 56px;
  height: 78px;
  margin: 0 auto;
  & > div {
    position: absolute;
    inset: 0;
  }
`;

const Stats = styled.dl`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  margin: 24px 0 0;
  padding: 16px 0;
  border-top: 1px solid ${colors.line};
  border-bottom: 1px solid ${colors.line};
  & > div + div {
    border-left: 1px solid ${colors.line};
  }
  & dt {
    color: ${colors.faint};
    font-size: 12px;
  }
  & dd {
    margin: 4px 0 0;
    font-family: ${fonts.mono};
    font-size: 20px;
    font-weight: 500;
  }
`;

const Actions = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 24px;
`;

const Primary = styled(NavLink)`
  ${primaryButton};
  height: 44px;
`;

const ResultsLink = styled(NavLink)`
  display: inline-block;
  margin-top: 14px;
  color: ${colors.muted};
  font-size: 13px;
`;

const Secondary = styled(NavLink)`
  ${secondaryButton};
  height: 44px;
`;

const clock = (ms) => {
  const secs = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(secs / 3600);
  const mm = Math.floor((secs % 3600) / 60);
  const ss = String(secs % 60).padStart(2, "0");
  return h ? `${h}:${String(mm).padStart(2, "0")}:${ss}` : `${mm}:${ss}`;
};

const suits = ["spades", "hearts", "clubs", "diamonds"];

const copy = {
  won: ["Solved.", "Every card is home. Nicely played."],
  stuck: [
    "No moves left",
    "Nothing on the board or in the stock can make progress. End this game?",
  ],
  confirm: [
    "End this game?",
    "It will be recorded as over and can't be played again.",
  ],
  ended: ["Game over", "This game has ended. Deal another whenever you like."],
};

const asks = { stuck: "Keep playing", confirm: "Cancel" };

const ActionButton = styled.button`
  ${(p) => (p.$primary ? primaryButton : secondaryButton)};
  height: 44px;
`;

/**
 * Shown over the board when the game is won, stuck, or ended
 *
 * @param {kind} "won", "stuck" or "confirm" (both ask whether to end the game), or "ended"
 * @param {moves} Moves made
 * @param {elapsed} Time played, in ms
 * @param {up} Cards on the foundations
 * @param {onKeep} Stuck or confirm: close the prompt and keep playing
 * @param {onEnd} Stuck or confirm: end the game on the server
 */
export const EndScreen = ({
  kind,
  moves,
  elapsed,
  up,
  onKeep,
  onEnd,
  results,
}) => {
  const won = kind === "won";
  const [title, text] = copy[kind];
  return (
    <Overlay initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Box
        role="dialog"
        aria-labelledby="end-title"
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: "spring", bounce: 0.25, delay: 0.1 }}
      >
        <Aces>
          {suits.map((suit, i) => (
            <m.div
              key={suit}
              initial={{ rotate: 0, x: 0 }}
              animate={{ rotate: (i - 1.5) * 9, x: (i - 1.5) * 12 }}
              transition={{
                type: "spring",
                bounce: 0.3,
                delay: 0.25 + i * 0.05,
              }}
              style={{ transformOrigin: "50% 120%" }}
            >
              <Card
                card={{ suit, value: won ? "king" : "ace", up: true }}
                top={0}
                left={0}
                decorative
              />
            </m.div>
          ))}
        </Aces>
        <h2 id="end-title">{title}</h2>
        <p>{text}</p>
        <Stats>
          <div>
            <dt>Moves</dt>
            <dd>{moves}</dd>
          </div>
          <div>
            <dt>Time</dt>
            <dd>{clock(elapsed)}</dd>
          </div>
          <div>
            <dt>Cards home</dt>
            <dd>{up}/52</dd>
          </div>
        </Stats>
        {asks[kind] ? (
          <Actions>
            <ActionButton onClick={onKeep}>{asks[kind]}</ActionButton>
            <ActionButton $primary onClick={onEnd}>
              End game
            </ActionButton>
          </Actions>
        ) : (
          <>
            <Actions>
              <Secondary to="/">Back to lobby</Secondary>
              <Primary to="/start">New game</Primary>
            </Actions>
            {results ? (
              <ResultsLink id="resultsLink" to={results}>
                See every move
              </ResultsLink>
            ) : null}
          </>
        )}
      </Box>
    </Overlay>
  );
};
