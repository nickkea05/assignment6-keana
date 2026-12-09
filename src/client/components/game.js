/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router";
import styled from "styled-components";
import {
  AnimatePresence,
  animate,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { Pile } from "./pile.js";
import { Shuffle } from "./shuffle.js";
import { EndScreen } from "./end-screen.js";
import {
  ChecklistButton,
  ChecklistSection,
  useChecklist,
} from "./checklist.js";
import { Chip, SecondaryButton, ghostButton } from "./shared.js";
import {
  foundationCount,
  hasProductiveMove,
  isLegalMove,
  isWon,
  nextFoundationMove,
  nextTableauMove,
} from "../../shared/klondike.js";
import { colors, lift, radius } from "../theme.js";

const CardRow = styled.div`
  position: relative;
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  justify-content: center;
  align-items: flex-start;
  margin-bottom: 2em;
`;

// Room under the tableau for its tallest possible pile: 6 face-down and
// 12 face-up offsets below the first card, about a third of the row's width
const TableauRow = styled(CardRow)`
  margin-bottom: 0;
  padding-bottom: 34%;
`;

const QuitButton = styled.button`
  ${ghostButton};
`;

const CardRowGap = styled.div`
  flex-grow: 2;
`;

const GameControls = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5em;
  margin-bottom: 1em;
  & > span:last-of-type {
    margin-right: auto;
  }
`;

const Hint = styled.span`
  color: ${colors.muted};
  font-size: 13px;
`;

const GameBase = styled.div``;

const Board = styled.div`
  position: relative;
  padding: 28px 20px;
  background:
    radial-gradient(
      70% 45% at 50% 0%,
      rgba(86, 177, 255, 0.08),
      transparent 70%
    ),
    ${colors.surface};
  border-radius: ${radius.panel};
  box-shadow: ${lift.panel};
  user-select: none;
`;

// Order in which piles are dealt in, for staggering the deal animation
const dealOrder = {
  pile1: 0,
  pile2: 1,
  pile3: 2,
  pile4: 3,
  pile5: 4,
  pile6: 5,
  pile7: 6,
};

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const pilesFrom = (data) => ({
  pile1: data.pile1,
  pile2: data.pile2,
  pile3: data.pile3,
  pile4: data.pile4,
  pile5: data.pile5,
  pile6: data.pile6,
  pile7: data.pile7,
  stack1: data.stack1,
  stack2: data.stack2,
  stack3: data.stack3,
  stack4: data.stack4,
  draw: data.draw,
  discard: data.discard,
});

const toMoveCard = ({ suit, value }) => ({ suit, value });

export const Game = () => {
  const { id } = useParams();
  let [state, setState] = useState({
    pile1: [],
    pile2: [],
    pile3: [],
    pile4: [],
    pile5: [],
    pile6: [],
    pile7: [],
    stack1: [],
    stack2: [],
    stack3: [],
    stack4: [],
    draw: [],
    discard: [],
  });
  let [drawCount, setDrawCount] = useState(1);
  let [back, setBack] = useState("green");
  let [moves, setMoves] = useState(0);
  let [score, setScore] = useState(0);
  // loading -> (shuffling for a new game) -> dealing -> ready
  let [phase, setPhase] = useState("loading");
  // First click of a move: { src: pile name, index: position of the clicked card }
  let [selection, setSelection] = useState(null);
  let [autoplaying, setAutoplaying] = useState(false);
  let [hint, setHint] = useState("");
  let [active, setActive] = useState(true);
  // Move count at which the player chose to keep playing a stuck board
  let [keptPlayingAt, setKeptPlayingAt] = useState(null);
  // The player asked to end the game and is being asked to confirm
  let [confirming, setConfirming] = useState(false);
  // Cards being carried under the pointer: { src: pile name, index }
  let [dragged, setDragged] = useState(null);
  const suppressClick = useRef(false);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  // Cards lean into the direction they are being swung
  const dragTilt = useSpring(
    useTransform(useVelocity(dragX), [-1800, 1800], [-10, 10], { clamp: true }),
    { stiffness: 300, damping: 24 },
  );
  const dragMotion = useMemo(
    () => ({ x: dragX, y: dragY, tilt: dragTilt }),
    [dragX, dragY, dragTilt],
  );
  let [clock, setClock] = useState({ start: Date.now(), end: null });
  const [checked, tick, resetChecks] = useChecklist();

  useEffect(() => {
    if (!hint) return;
    const timer = setTimeout(() => setHint(""), 2400);
    return () => clearTimeout(timer);
  }, [hint]);

  useEffect(() => {
    const getGameState = async () => {
      const response = await fetch(`/v1/game/${id}`);
      const data = await response.json();
      setState(pilesFrom(data));
      setDrawCount(data.drawCount || 1);
      setBack(data.color);
      setMoves(data.moves);
      setScore(data.score || 0);
      setClock({ start: data.start || Date.now(), end: data.end || null });
      setActive(data.active !== false);
      setPhase(data.moves === 0 ? "shuffling" : "dealing");
    };
    getGameState().then();
  }, [id]);

  useEffect(() => {
    if (phase === "ready") tick("start");
    if (phase !== "dealing") return;
    const timer = setTimeout(() => setPhase("ready"), 1300);
    return () => clearTimeout(timer);
  }, [phase, tick]);

  useEffect(() => {
    const onKeyDown = (ev) => {
      if (ev.key === "Escape") setSelection(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  /**
   * Send a move to the server, then render the state it confirms
   *
   * @param {move} { cards: [{ suit, value }], src, dst }
   * @param {piles} Piles the move is made from, when newer than the render's state
   * @param {onApply} Called alongside the state update, so both render together
   * @return {The new piles, or null if the move was illegal or rejected}
   */
  const sendMove = async (move, piles = state, onApply) => {
    if (!isLegalMove(piles, move)) return null;
    try {
      const response = await fetch(`/v1/game/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(move),
      });
      const data = await response.json();
      if (response.ok) {
        const piles = pilesFrom(data);
        onApply?.();
        setState(piles);
        setMoves((count) => count + 1);
        setScore(data.score);
        return piles;
      }
      // On error the prior state is still what is rendered
      console.log(`Move rejected: ${data.error}`);
    } catch (err) {
      console.log(`Move failed: ${err}`);
    }
    return null;
  };

  // Play every available move onto the foundations, one validated move at a
  // time, picking each card up and letting it land like a player would
  const autocomplete = async () => {
    setSelection(null);
    let piles = state;
    let move = nextFoundationMove(piles);
    if (!move) {
      setHint("Nothing can go up to the foundations yet.");
      return;
    }
    setAutoplaying(true);
    while (move) {
      setSelection({ src: move.src, index: piles[move.src].length - 1 });
      await pause(160);
      setSelection(null);
      piles = await sendMove(move, piles);
      if (!piles) break;
      tick("auto");
      await pause(340);
      move = nextFoundationMove(piles);
    }
    setAutoplaying(false);
  };

  // Play the game out with real, server-checked moves until it is won or
  // nothing useful is left: foundation moves first, then tableau moves that
  // make progress, otherwise draw. A full trip through the stock with nothing
  // to play means the simple strategy has run out.
  const playOut = async () => {
    setSelection(null);
    setAutoplaying(true);
    let piles = state;
    let idle = 0;
    for (let step = 0; piles && step < 600; step++) {
      if (isWon(piles) || !hasProductiveMove(piles)) break;
      let move = nextFoundationMove(piles) || nextTableauMove(piles);
      if (move) idle = 0;
      else {
        const lap = Math.ceil(piles.draw.length / drawCount) + 1;
        if (++idle > lap + Math.ceil(piles.discard.length / drawCount)) break;
        move = piles.draw.length
          ? {
              cards: piles.draw.slice(-drawCount).reverse().map(toMoveCard),
              src: "draw",
              dst: "discard",
            }
          : piles.discard.length
            ? {
                cards: piles.discard.map(toMoveCard),
                src: "discard",
                dst: "draw",
              }
            : null;
        if (!move) break;
      }
      piles = await sendMove(move, piles);
      await pause(110);
    }
    setAutoplaying(false);
    if (piles && !isWon(piles) && hasProductiveMove(piles))
      setHint("That's as far as it gets on its own. Your move.");
  };

  // Position of the card an event happened on within its pile (-1 if no card)
  const cardIndex = (ev, pile) => {
    const id = ev.target.closest("[data-card]")?.dataset.card;
    return state[pile].findIndex((card) => `${card.suit}:${card.value}` === id);
  };

  /**
   * Select a face-up card and every card on top of it
   *
   * @param {pile} Name of the pile holding the card
   * @param {index} Position of the card within the pile
   * @return {true if the card could be selected}
   */
  const select = (pile, index) => {
    const cards = state[pile];
    if (pile === "draw" || index === -1 || !cards[index].up) return false;
    if (!pile.startsWith("pile") && index !== cards.length - 1) return false;
    setSelection({ src: pile, index });
    tick("select");
    return true;
  };

  /**
   * Move the selected cards onto a destination pile
   *
   * @param {pile} Name of the destination pile
   */
  const moveTo = async (pile) => {
    setSelection(null);
    if (!selection || pile === selection.src) return;
    const landed = await sendMove({
      cards: state[selection.src].slice(selection.index).map(toMoveCard),
      src: selection.src,
      dst: pile,
    });
    tick(landed ? "click" : "illegal");
  };

  /**
   * Handle a click on a pile: draw from the talon, select cards, or pick a destination
   *
   * @param {ev} Click event, whose target id is the clicked card (empty if no card)
   * @param {pile} Name of the clicked pile
   */
  const onClick = (ev, pile) => {
    ev.stopPropagation();
    if (!dealt || suppressClick.current || autoplaying || over) return;
    const index = cardIndex(ev, pile);

    // Talon: draw cards, or turn the discard pile back over when empty
    if (pile === "draw") {
      setSelection(null);
      if (state.draw.length > 0) {
        const count = Math.min(drawCount, state.draw.length);
        sendMove({
          cards: state.draw.slice(-count).reverse().map(toMoveCard),
          src: "draw",
          dst: "discard",
        }).then((landed) => landed && tick("draw"));
      } else if (state.discard.length > 0) {
        sendMove({
          cards: state.discard.map(toMoveCard),
          src: "discard",
          dst: "draw",
        });
      }
      return;
    }

    // First click selects; clicking a face-down card deselects
    if (!selection) select(pile, index);
    else if (index !== -1 && !state[pile][index].up) setSelection(null);
    else moveTo(pile);
  };

  /**
   * Pick up a face-up card (and the run on top of it) and carry it under the
   * pointer. Dropping it on a pile sends the move; a rejected or missed drop
   * springs the cards back to where they came from.
   *
   * @param {ev} Pointer event on the pile
   * @param {pile} Name of the pile the card is in
   */
  const onPointerDown = (ev, pile) => {
    if (ev.button !== 0 || phase !== "ready" || autoplaying || over) return;
    if (pile === "draw") return;
    const cards = state[pile];
    const index = cardIndex(ev, pile);
    if (index === -1 || !cards[index].up) return;
    if (!pile.startsWith("pile") && index !== cards.length - 1) return;

    const start = { x: ev.clientX, y: ev.clientY };
    let moved = false;

    const onMove = (e) => {
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      if (!moved) {
        // A short wobble is still a click
        if (Math.hypot(dx, dy) < 5) return;
        moved = true;
        setSelection(null);
        setDragged({ src: pile, index, held: true });
      }
      dragX.set(dx);
      dragY.set(dy);
    };

    const onUp = async (e) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      if (!moved) return;
      // The click that follows a drop is not a click
      suppressClick.current = true;
      setTimeout(() => (suppressClick.current = false), 0);

      const dst = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest("[data-pile]")?.dataset.pile;
      const landed =
        dst &&
        dst !== pile &&
        dst !== "draw" &&
        (await sendMove(
          { cards: cards.slice(index).map(toMoveCard), src: pile, dst },
          state,
          // The cards keep their pointer offset in the new pile and glide it
          // away in step with the layout animation, so they fly from the drop
          () => setDragged({ src: dst, index: state[dst].length, held: false }),
        ));
      if (landed) tick("drag");
      else if (dst && dst !== pile) tick("illegal");
      const settle = landed
        ? { type: "spring", visualDuration: 0.35, bounce: 0.15 }
        : { type: "spring", stiffness: 500, damping: 34 };
      await Promise.all([animate(dragX, 0, settle), animate(dragY, 0, settle)]);
      setDragged(null);
      dragX.jump(0);
      dragY.jump(0);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const dealt = phase === "dealing" || phase === "ready";
  const won = phase === "ready" && isWon(state);
  const stuck =
    phase === "ready" &&
    active &&
    !won &&
    !autoplaying &&
    !hasProductiveMove(state);
  // "Keep playing" hides the prompt until the board changes
  const prompting = stuck && keptPlayingAt !== moves;
  const ended = phase === "ready" && !active && !won;
  const endKind = won
    ? "won"
    : ended
      ? "ended"
      : confirming
        ? "confirm"
        : prompting
          ? "stuck"
          : null;
  const over = won || ended;

  useEffect(() => {
    if (endKind && endKind !== "confirm") tick("end");
  }, [endKind, tick]);

  useEffect(() => {
    if (over && !clock.end) setClock((c) => ({ ...c, end: Date.now() }));
  }, [over, clock.end]);

  const endGame = async () => {
    const response = await fetch(`/v1/game/${id}/end`, { method: "PUT" });
    if (!response.ok) return;
    const data = await response.json();
    setClock((c) => ({ ...c, end: data.end || Date.now() }));
    setActive(false);
    setConfirming(false);
  };

  const pileProps = (pile) => ({
    cards: dealt ? state[pile] : [],
    back,
    deal: phase === "dealing" ? (dealOrder[pile] || 0) * 0.07 : undefined,
    selected: selection?.src === pile ? selection.index : undefined,
    dragFrom: dragged?.src === pile ? dragged.index : undefined,
    drag: dragMotion,
    held: dragged?.held,
    name: pile,
    onClick: (ev) => onClick(ev, pile),
    onPointerDown: (ev) => onPointerDown(ev, pile),
  });

  return (
    <GameBase onClick={() => setSelection(null)}>
      <GameControls>
        <Chip>Klondike</Chip>
        <Chip>
          Draw <b>{drawCount}</b>
        </Chip>
        <Chip>
          <b>{moves}</b> moves
        </Chip>
        <Chip>
          <b>{score}</b> points
        </Chip>
        {hint ? <Hint role="status">{hint}</Hint> : null}
        <QuitButton
          id="endGameBtn"
          disabled={phase !== "ready" || autoplaying || over}
          onClick={(ev) => {
            ev.stopPropagation();
            setSelection(null);
            setConfirming(true);
          }}
        >
          End game
        </QuitButton>
        <SecondaryButton
          disabled={phase !== "ready" || autoplaying || over}
          onClick={(ev) => {
            ev.stopPropagation();
            autocomplete();
          }}
        >
          {autoplaying ? "Playing…" : "Autocomplete"}
        </SecondaryButton>
        <ChecklistButton done={checked} />
      </GameControls>
      <Board>
        <AnimatePresence>
          {phase === "shuffling" ? (
            <Shuffle back={back} onDone={() => setPhase("dealing")} />
          ) : null}
        </AnimatePresence>
        {endKind ? (
          <EndScreen
            kind={endKind}
            moves={moves}
            elapsed={(clock.end || Date.now()) - clock.start}
            up={foundationCount(state)}
            onKeep={() =>
              confirming ? setConfirming(false) : setKeptPlayingAt(moves)
            }
            onEnd={endGame}
          />
        ) : null}
        <CardRow>
          <Pile {...pileProps("stack1")} spacing={0} label="A" />
          <Pile {...pileProps("stack2")} spacing={0} label="A" />
          <Pile {...pileProps("stack3")} spacing={0} label="A" />
          <Pile {...pileProps("stack4")} spacing={0} label="A" />
          <CardRowGap />
          <Pile
            {...pileProps("draw")}
            spacing={0}
            label={dealt && state.discard.length ? "↻" : undefined}
          />
          <Pile {...pileProps("discard")} spacing={0} />
        </CardRow>
        <TableauRow>
          <Pile {...pileProps("pile1")} label="K" />
          <Pile {...pileProps("pile2")} label="K" />
          <Pile {...pileProps("pile3")} label="K" />
          <Pile {...pileProps("pile4")} label="K" />
          <Pile {...pileProps("pile5")} label="K" />
          <Pile {...pileProps("pile6")} label="K" />
          <Pile {...pileProps("pile7")} label="K" />
        </TableauRow>
      </Board>
      <ChecklistSection
        done={checked}
        onReset={resetChecks}
        onPlayOut={() => {
          window.scrollTo({ top: 0, behavior: "smooth" });
          playOut();
        }}
        canPlayOut={phase === "ready" && !autoplaying && !over}
      />
    </GameBase>
  );
};
