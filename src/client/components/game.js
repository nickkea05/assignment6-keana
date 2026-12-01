/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useState, useEffect } from "react";
import { useParams } from "react-router";
import styled from "styled-components";
import { Pile } from "./pile.js";

const CardRow = styled.div`
  position: relative;
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  justify-content: center;
  align-items: flex-start;
  margin-bottom: 2em;
`;

const CardRowGap = styled.div`
  flex-grow: 2;
`;

const GameBase = styled.div`
  grid-row: 2;
  grid-column: sb / main;
`;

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
  // First click of a move: { src: pile name, index: position of the clicked card }
  let [selection, setSelection] = useState(null);

  useEffect(() => {
    const getGameState = async () => {
      const response = await fetch(`/v1/game/${id}`);
      const data = await response.json();
      setState(pilesFrom(data));
      setDrawCount(data.drawCount || 1);
    };
    getGameState().then();
  }, [id]);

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
   */
  const sendMove = async (move) => {
    console.log(move);
    try {
      const response = await fetch(`/v1/game/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(move),
      });
      const data = await response.json();
      if (response.ok) setState(pilesFrom(data));
      // On error the prior state is still what is rendered
      else console.log(`Move rejected: ${data.error}`);
    } catch (err) {
      console.log(`Move failed: ${err}`);
    }
  };

  // Position of the card an event happened on within its pile (-1 if no card)
  const cardIndex = (ev, pile) =>
    state[pile].findIndex(
      (card) => `${card.suit}:${card.value}` === ev.target.id,
    );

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
    return true;
  };

  /**
   * Move the selected cards onto a destination pile
   *
   * @param {pile} Name of the destination pile
   */
  const moveTo = (pile) => {
    setSelection(null);
    if (!selection || pile === selection.src) return;
    sendMove({
      cards: state[selection.src].slice(selection.index).map(toMoveCard),
      src: selection.src,
      dst: pile,
    });
  };

  /**
   * Handle a click on a pile: draw from the talon, select cards, or pick a destination
   *
   * @param {ev} Click event, whose target id is the clicked card (empty if no card)
   * @param {pile} Name of the clicked pile
   */
  const onClick = (ev, pile) => {
    ev.stopPropagation();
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
        });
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

  // Dragging a card selects it, dropping it on a pile moves it there
  const onDragStart = (ev, pile) => {
    if (!select(pile, cardIndex(ev, pile))) ev.preventDefault();
  };

  const onDrop = (ev, pile) => {
    ev.preventDefault();
    moveTo(pile);
  };

  const pileProps = (pile) => ({
    cards: state[pile],
    selected: selection?.src === pile ? selection.index : undefined,
    onClick: (ev) => onClick(ev, pile),
    onDragStart: (ev) => onDragStart(ev, pile),
    onDragOver: (ev) => ev.preventDefault(),
    onDrop: (ev) => onDrop(ev, pile),
    onDragEnd: () => setSelection(null),
  });

  return (
    <GameBase onClick={() => setSelection(null)}>
      <CardRow>
        <Pile {...pileProps("stack1")} spacing={0} />
        <Pile {...pileProps("stack2")} spacing={0} />
        <Pile {...pileProps("stack3")} spacing={0} />
        <Pile {...pileProps("stack4")} spacing={0} />
        <CardRowGap />
        <Pile {...pileProps("draw")} spacing={0} />
        <Pile {...pileProps("discard")} spacing={0} />
      </CardRow>
      <CardRow>
        <Pile {...pileProps("pile1")} />
        <Pile {...pileProps("pile2")} />
        <Pile {...pileProps("pile3")} />
        <Pile {...pileProps("pile4")} />
        <Pile {...pileProps("pile5")} />
        <Pile {...pileProps("pile6")} />
        <Pile {...pileProps("pile7")} />
      </CardRow>
    </GameBase>
  );
};
