/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useCallback, useState } from "react";
import styled from "styled-components";
import * as m from "motion/react-m";
import { AnimatePresence } from "motion/react";
import { CheckList, CheckRow, SectionHead, secondaryButton } from "./shared.js";
import { colors, fonts } from "../theme.js";

// What a Derby Day tester should try, ticked off as it happens in play
export const checks = [
  {
    key: "start",
    title: "Start a game",
    text: "The deck shuffles, then deals onto the board.",
  },
  {
    key: "select",
    title: "Select a card",
    text: "Click a face-up card and it lifts with the run on top of it. Esc or a face-down card clears it.",
  },
  {
    key: "click",
    title: "Move by clicking",
    text: "Select a card, then click the pile it should go to.",
  },
  {
    key: "drag",
    title: "Move by dragging",
    text: "Drag a card, or a run of cards, onto another pile.",
  },
  {
    key: "illegal",
    title: "Try an illegal move",
    text: "Drop a card where it can't go. It springs back.",
  },
  {
    key: "draw",
    title: "Draw from the stock",
    text: "Click the deck at the top right to turn cards over. Click the empty spot to turn the discards back.",
  },
  {
    key: "auto",
    title: "Use Autocomplete",
    text: "Press it when an ace or the next card of a suit is showing. Every card that can go up does, one move at a time.",
  },
  {
    key: "undo",
    title: "Undo and redo",
    text: "Undo takes moves back, all the way to the deal if you like, and Redo plays them again. Ctrl+Z and Ctrl+Y work too. A new move clears what was waiting to be redone.",
  },
  {
    key: "end",
    title: "Reach the end",
    text: "Win to see your moves and time, or run out of useful moves and get asked whether to end the game. Play it out makes real moves for you, quickly, until one happens.",
  },
];

const storageKey = "kings-row-checks";

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
  } catch {
    return {};
  }
};

/**
 * Checklist progress, kept across games for the whole testing session
 *
 * @return {[done, tick, reset]} done maps check keys to true
 */
export const useChecklist = () => {
  const [done, setDone] = useState(load);
  const tick = useCallback((key) => {
    setDone((prev) => {
      if (prev[key]) return prev;
      const next = { ...prev, [key]: true };
      localStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  }, []);
  const reset = useCallback(() => {
    localStorage.removeItem(storageKey);
    setDone({});
  }, []);
  return [done, tick, reset];
};

const countDone = (done) => checks.filter((c) => done[c.key]).length;

const Count = styled.b`
  min-width: 34px;
  height: 22px;
  padding: 0 7px;
  border-radius: 11px;
  background: ${(p) => (p.$complete ? colors.live : colors.well)};
  color: ${(p) => (p.$complete ? "#04150d" : colors.muted)};
  font-family: ${fonts.mono};
  font-size: 12px;
  font-weight: 500;
  line-height: 22px;
  text-align: center;
  transition:
    background 0.25s,
    color 0.25s;
`;

const Toggle = styled.a`
  ${secondaryButton};
`;

export const ChecklistButton = ({ done }) => {
  const count = countDone(done);
  return (
    <Toggle
      id="checklistBtn"
      href="#checklist"
      onClick={(ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        document
          .getElementById("checklist")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
    >
      Checklist
      <Count $complete={count === checks.length}>
        {count}/{checks.length}
      </Count>
    </Toggle>
  );
};

const Section = styled.section`
  margin-top: 40px;
  scroll-margin-top: 24px;
`;

const Reset = styled.button`
  padding: 0;
  border: none;
  background: none;
  color: ${colors.faint};
  font-size: 13px;
  cursor: pointer;
  &:hover {
    color: ${colors.text};
  }
`;

const Mark = styled.span`
  position: relative;
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  box-shadow: inset 0 0 0 1.5px ${colors.line};
  color: ${colors.faint};
  font-family: ${fonts.mono};
  font-size: 10.5px;
  line-height: 20px;
  text-align: center;
`;

const Fill = styled(m.span)`
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: ${colors.live};
`;

const Status = styled.span`
  color: ${(p) => (p.$done ? colors.live : colors.faint)};
  font-size: 13px;
  font-weight: 500;
`;

const Right = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 14px;
  @media (max-width: 700px) {
    justify-content: flex-start;
  }
`;

const Shortcut = styled.button`
  ${secondaryButton};
  height: 32px;
  padding: 0 12px;
  font-size: 13px;
`;

const Tick = () => (
  <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true">
    <path
      d="M2.5 6.2l2.3 2.3 4.7-5"
      fill="none"
      stroke="#04150d"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ChecklistSection = ({ done, onReset, onPlayOut, canPlayOut }) => {
  const count = countDone(done);
  return (
    <Section id="checklist" onClick={(ev) => ev.stopPropagation()}>
      <SectionHead>
        <div>
          <h2>What to test</h2>
          <p>
            Each step ticks itself off when you do it. Progress carries across
            games.
          </p>
        </div>
        {count ? <Reset onClick={onReset}>Reset checklist</Reset> : null}
      </SectionHead>
      <CheckList>
        {checks.map((c, i) => (
          <CheckRow key={c.key}>
            <h3>
              <Mark>
                {i + 1}
                <AnimatePresence>
                  {done[c.key] ? (
                    <Fill
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 26,
                      }}
                    >
                      <Tick />
                    </Fill>
                  ) : null}
                </AnimatePresence>
              </Mark>
              {c.title}
            </h3>
            <p>{c.text}</p>
            <Right>
              {c.key === "end" && onPlayOut ? (
                <Shortcut
                  id="playOutBtn"
                  disabled={!canPlayOut}
                  onClick={onPlayOut}
                >
                  Play it out
                </Shortcut>
              ) : null}
              <Status $done={done[c.key]}>
                {done[c.key] ? "Done" : "To do"}
              </Status>
            </Right>
          </CheckRow>
        ))}
      </CheckList>
    </Section>
  );
};
