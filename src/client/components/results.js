/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useEffect, useRef, useState } from "react";
import { NavLink, useParams } from "react-router";
import styled from "styled-components";
import { Board, BoardLayout, emptyPiles, pilesFrom } from "./board.js";
import { Chip, PageTitle, Panel, primaryButton } from "./shared.js";
import { colors, fonts, radius } from "../theme.js";

const rankLabels = { ace: "A", jack: "J", queen: "Q", king: "K" };
const suitGlyphs = { hearts: "♥", diamonds: "♦", spades: "♠", clubs: "♣" };

const CardName = styled.b`
  color: ${(p) => (p.$red ? "#ff6b7d" : colors.text)};
  font-weight: 600;
  white-space: nowrap;
`;

const cardName = (card) => (
  <CardName $red={card.suit === "hearts" || card.suit === "diamonds"}>
    {rankLabels[card.value] || card.value}
    {suitGlyphs[card.suit]}
  </CardName>
);

const pileName = (pile) =>
  pile.startsWith("pile")
    ? `pile ${pile.slice(4)}`
    : pile.startsWith("stack")
      ? "a foundation"
      : pile === "discard"
        ? "the discard pile"
        : "the stock";

/**
 * Describe a move in words
 *
 * @param {move} { cards, src, dst }
 * @return {A short sentence, with the moved card named}
 */
const describe = ({ cards, src, dst }) => {
  const first = cards[0];
  if (src === "draw")
    return cards.length === 1 ? (
      <>Drew {cardName(first)}</>
    ) : (
      <>Drew {cards.length} cards</>
    );
  if (dst === "draw") return <>Turned the discards back over</>;
  const more = cards.length > 1 ? ` and ${cards.length - 1} more` : "";
  if (dst.startsWith("stack")) return <>{cardName(first)} up to a foundation</>;
  return (
    <>
      {cardName(first)}
      {more} from {pileName(src)} to {pileName(dst)}
    </>
  );
};

const clock = (ms) => {
  const secs = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(secs / 3600);
  const mm = Math.floor((secs % 3600) / 60);
  const ss = String(secs % 60).padStart(2, "0");
  return h ? `${h}:${String(mm).padStart(2, "0")}:${ss}` : `${mm}:${ss}`;
};

const ResultsBase = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const Top = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  & > h2 {
    margin: 0 8px 0 0;
  }
  & > a {
    ${primaryButton};
    height: 36px;
    margin-left: auto;
  }
`;

const Stats = styled(Panel)`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  padding: 18px 8px;
  & > div {
    padding: 0 16px;
    border-left: 1px solid ${colors.line};
  }
  & > div:first-child {
    border-left: none;
  }
  & dt {
    color: ${colors.faint};
    font-size: 12px;
  }
  & dd {
    margin: 4px 0 0;
    font-family: ${fonts.mono};
    font-size: 20px;
  }
  @media (max-width: 600px) {
    grid-template-columns: repeat(2, 1fr);
    row-gap: 14px;
  }
`;

const Split = styled.div`
  display: grid;
  grid-template-columns: minmax(280px, 380px) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const MovesPanel = styled(Panel)`
  padding: 16px 8px 8px;
  & > header {
    padding: 0 10px 10px;
  }
  & > header > h3 {
    margin: 0;
    font-size: 15px;
  }
  & > header > p {
    margin: 2px 0 0;
    color: ${colors.faint};
    font-size: 12.5px;
  }
`;

const MoveList = styled.ol`
  max-height: 70vh;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  &:focus-visible {
    outline: 2px solid ${colors.accent};
    outline-offset: 2px;
    border-radius: ${radius.control};
  }
`;

const MoveRow = styled.button`
  display: grid;
  grid-template-columns: 34px 1fr auto;
  gap: 2px 10px;
  width: 100%;
  padding: 9px 10px;
  border: none;
  border-radius: ${radius.control};
  background: ${(p) => (p.$selected ? colors.raised : "transparent")};
  box-shadow: ${(p) =>
    p.$selected ? `inset 3px 0 0 ${colors.accent}` : "none"};
  color: ${colors.muted};
  font-size: 13.5px;
  text-align: left;
  cursor: pointer;
  &:hover:not(:disabled) {
    background: ${colors.raised};
  }
  &:disabled {
    cursor: default;
    opacity: 0.55;
  }
  & > i {
    color: ${colors.faint};
    font-family: ${fonts.mono};
    font-size: 12px;
    font-style: normal;
  }
  & > small {
    grid-column: 2 / -1;
    color: ${colors.faint};
    font-size: 12px;
  }
  & > time {
    color: ${colors.faint};
    font-family: ${fonts.mono};
    font-size: 12px;
  }
`;

const Replay = styled.div`
  position: sticky;
  top: 16px;
  & > p {
    min-height: 20px;
    margin: 0 0 10px;
    color: ${colors.muted};
    font-size: 14px;
  }
`;

/**
 * A finished or in-progress game: its numbers, every move made, and the board
 * after whichever move is clicked
 *
 * @param {user} Logged-in user, who can return to their own active game
 */
export const Results = ({ user }) => {
  const { id } = useParams();
  let [game, setGame] = useState(null);
  // Index into rows of the move being shown
  let [picked, setPicked] = useState(-1);
  let [board, setBoard] = useState(emptyPiles);
  const boards = useRef({});

  useEffect(() => {
    fetch(`/v1/game/${id}?moves`)
      .then((res) => res.json())
      .then((data) => {
        setGame(data);
        const last = data.moves.findLastIndex((m) => m.replayable);
        if (last !== -1) setPicked(last + 1);
      })
      .catch((err) => console.log(err));
  }, [id]);

  // Row 0 is the deal (the board before the first move), then every move
  const rows = game
    ? [
        {
          deal: true,
          ...game.moves[0],
          replayable: !!game.moves[0]?.replayable,
        },
        ...game.moves,
      ]
    : [];

  useEffect(() => {
    const row = rows[picked];
    if (!row?.replayable) return;
    const show = (saved) =>
      setBoard(pilesFrom(row.deal ? saved.before : saved.after));
    if (boards.current[row.id]) return show(boards.current[row.id]);
    fetch(`/v1/game/${id}/move/${row.id}`)
      .then((res) => res.json())
      .then((saved) => {
        boards.current[row.id] = saved;
        show(saved);
      })
      .catch((err) => console.log(err));
  }, [picked, game]);

  if (!game) return null;

  const start = game.start;
  const elapsed = (game.end || Date.now()) - start;
  const status = game.won ? "Won" : game.active ? "In progress" : "Ended";
  const own = game.active && user?.games?.some?.((g) => g.id === id);
  const shown = rows[picked];

  const onKeyDown = (ev) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[ev.key];
    if (!step) return;
    ev.preventDefault();
    let next = picked + step;
    while (rows[next] && !rows[next].replayable) next += step;
    if (rows[next]) setPicked(next);
  };

  return (
    <ResultsBase>
      <Top>
        <PageTitle as="h2">Game results</PageTitle>
        <Chip>Klondike</Chip>
        <Chip>
          Draw <b>{game.drawCount}</b>
        </Chip>
        <Chip>{status}</Chip>
        {own ? <NavLink to={`/game/${id}`}>Back to game</NavLink> : null}
      </Top>
      <Stats as="dl">
        <div>
          <dt>Time</dt>
          <dd>{clock(elapsed)}</dd>
        </div>
        <div>
          <dt>Moves</dt>
          <dd>{game.moves.length}</dd>
        </div>
        <div>
          <dt>Points</dt>
          <dd>{game.score}</dd>
        </div>
        <div>
          <dt>Cards home</dt>
          <dd>{52 - game.cards_remaining}/52</dd>
        </div>
      </Stats>
      <Split>
        <MovesPanel>
          <header>
            <h3>Moves</h3>
            <p>
              {game.moves.length
                ? "Click a move to see the board after it. Arrow keys step through."
                : "No moves yet."}
            </p>
          </header>
          {game.moves.length ? (
            <MoveList id="moveList" tabIndex={0} onKeyDown={onKeyDown}>
              {rows.map((row, i) => (
                <li key={row.deal ? "deal" : row.id}>
                  <MoveRow
                    id={row.deal ? "deal" : `move${i}`}
                    $selected={i === picked}
                    disabled={!row.replayable}
                    title={
                      row.replayable
                        ? undefined
                        : "Played before boards were saved"
                    }
                    onClick={() => setPicked(i)}
                  >
                    <i>{row.deal ? "—" : i}</i>
                    <span>{row.deal ? "The deal" : describe(row)}</span>
                    <time>
                      {row.deal ? "0:00" : clock(Date.parse(row.date) - start)}
                    </time>
                    {row.deal ? null : <small>by {row.player}</small>}
                  </MoveRow>
                </li>
              ))}
            </MoveList>
          ) : null}
        </MovesPanel>
        <Replay>
          <p id="replayCaption">
            {shown ? (
              shown.deal ? (
                "The board as it was dealt"
              ) : (
                <>
                  After move {picked}: {describe(shown)}
                </>
              )
            ) : null}
          </p>
          <Board>
            <BoardLayout
              pileProps={(pile) => ({
                name: pile,
                cards: board[pile],
                back: game.color,
              })}
            />
          </Board>
        </Replay>
      </Split>
    </ResultsBase>
  );
};

export default Results;
