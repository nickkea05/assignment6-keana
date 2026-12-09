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
import { Board, BoardLayout, emptyPiles, pilesFrom } from "./board.js";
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
import { colors } from "../theme.js";

const QuitButton = styled.button`
  ${ghostButton};
  padding: 0 12px;
`;

// A curved arrow pointing back, mirrored for redo
const StepIcon = ({ $flip }) => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 16 16"
    aria-hidden="true"
    style={$flip ? { transform: "scaleX(-1)" } : undefined}
  >
    <path
      d="M6 3.5 2.5 7 6 10.5M3 7h6.5a4 4 0 0 1 0 8H8"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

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

const toMoveCard = ({ suit, value }) => ({ suit, value });

export const Game = () => {
  const { id } = useParams();
  let [state, setState] = useState(emptyPiles);
  let [drawCount, setDrawCount] = useState(1);
  let [back, setBack] = useState("green");
  let [moves, setMoves] = useState(0);
  let [score, setScore] = useState(0);
  let [history, setHistory] = useState({ canUndo: false, canRedo: false });
  const stepping = useRef(false);
  // Latest keyboard handler, so the window listener sees current state
  const onKey = useRef(() => {});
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
      setHistory({ canUndo: !!data.canUndo, canRedo: !!data.canRedo });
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
    const onKeyDown = (ev) => onKey.current(ev);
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
        setMoves(data.moves);
        setScore(data.score);
        setHistory({ canUndo: data.canUndo, canRedo: data.canRedo });
        return piles;
      }
      // On error the prior state is still what is rendered
      console.log(`Move rejected: ${data.error}`);
    } catch (err) {
      console.log(`Move failed: ${err}`);
    }
    return null;
  };

  /**
   * Step back one move, or forward through undone moves, as the server
   * records it
   *
   * @param {direction} "undo" or "redo"
   */
  const stepHistory = async (direction) => {
    if (stepping.current) return;
    stepping.current = true;
    setSelection(null);
    try {
      const response = await fetch(`/v1/game/${id}/${direction}`, {
        method: "PUT",
      });
      const data = await response.json();
      if (response.ok) {
        setState(pilesFrom(data));
        setMoves(data.moves);
        setScore(data.score);
        setHistory({ canUndo: data.canUndo, canRedo: data.canRedo });
        if (direction === "redo") tick("undo");
      } else console.log(`${direction} rejected: ${data.error}`);
    } catch (err) {
      console.log(`${direction} failed: ${err}`);
    }
    stepping.current = false;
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
  const canStep =
    phase === "ready" && !autoplaying && !over && !dragged && !confirming;

  onKey.current = (ev) => {
    if (ev.key === "Escape") return setSelection(null);
    if (!(ev.ctrlKey || ev.metaKey)) return;
    const key = ev.key.toLowerCase();
    const direction =
      key === "y" || (key === "z" && ev.shiftKey)
        ? "redo"
        : key === "z"
          ? "undo"
          : null;
    if (!direction) return;
    ev.preventDefault();
    if (canStep && history[direction === "undo" ? "canUndo" : "canRedo"])
      stepHistory(direction);
  };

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
          id="undoBtn"
          title="Undo (Ctrl+Z)"
          disabled={!canStep || !history.canUndo}
          onClick={(ev) => {
            ev.stopPropagation();
            stepHistory("undo");
          }}
        >
          <StepIcon /> Undo
        </QuitButton>
        <QuitButton
          id="redoBtn"
          title="Redo (Ctrl+Y)"
          disabled={!canStep || !history.canRedo}
          onClick={(ev) => {
            ev.stopPropagation();
            stepHistory("redo");
          }}
        >
          Redo <StepIcon $flip />
        </QuitButton>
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
            results={`/results/${id}`}
          />
        ) : null}
        <BoardLayout
          pileProps={pileProps}
          drawLabel={dealt && state.discard.length ? "?" : undefined}
        />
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
