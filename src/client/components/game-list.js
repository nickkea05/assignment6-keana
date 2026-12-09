/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React from "react";
import { NavLink } from "react-router";
import styled from "styled-components";
import { Panel, Table, primaryButton } from "./shared.js";
import { colors, radius } from "../theme.js";

const Status = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 24px;
  padding: 0 10px;
  border-radius: ${radius.pill};
  font-size: 12px;
  font-weight: 500;
  color: ${(props) => (props.$active ? colors.text : colors.muted)};
  background: rgba(255, 255, 255, 0.045);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.04);
  &::before {
    content: "";
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${(props) => (props.$active ? colors.live : colors.faint)};
  }
`;

const Game = ({ game }) => {
  const date = new Date(game.start);
  const url = `/${game.active ? "game" : "results"}/${game.id}`;
  return (
    <tr>
      <td>
        <NavLink to={url}>
          <Status $active={game.active}>
            {game.active ? "Active" : "Complete"}
          </Status>
        </NavLink>
      </td>
      <td>{date.toLocaleString()}</td>
      <td className="mono">{game.moves}</td>
      <td className="mono">{game.score}</td>
      <td style={{ textTransform: "capitalize" }}>{game.game}</td>
      <td>
        <NavLink className="resultsLink" to={`/results/${game.id}`}>
          Results
        </NavLink>
      </td>
    </tr>
  );
};

const GameHeaderBase = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 12px;
  & > h4 {
    margin: 0;
    flex-grow: 1;
    font-size: 16px;
  }
  & > h4 > span {
    margin-left: 6px;
    color: ${colors.faint};
    font-weight: 500;
  }
  & > a {
    ${primaryButton};
    height: 36px;
  }
`;

const GameHeader = ({ count, toCreateGame }) => {
  return (
    <GameHeaderBase>
      <h4>
        Games<span>{count}</span>
      </h4>
      {toCreateGame ? (
        <NavLink id="startLink" to="/start">
          Start new game
        </NavLink>
      ) : null}
    </GameHeaderBase>
  );
};

const GameTable = styled(Table)`
  @media (max-width: 499px) {
    & > tbody > tr > td:nth-of-type(2),
    & > thead > tr > th:nth-of-type(2) {
      display: none;
    }
  }
`;

export const GameList = ({ games, toCreateGame }) => {
  // Build array of games
  let gameList = games.map((game, index) => <Game key={index} game={game} />);
  return (
    <Panel>
      <GameHeader count={games.length} toCreateGame={toCreateGame} />
      <GameTable>
        <thead>
          <tr>
            <th>Status</th>
            <th>Start Date</th>
            <th>Moves</th>
            <th>Score</th>
            <th>Game Type</th>
            <th />
          </tr>
        </thead>
        <tbody>{gameList}</tbody>
      </GameTable>
    </Panel>
  );
};
