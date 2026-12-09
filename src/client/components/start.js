/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useState } from "react";
import styled from "styled-components";
import { useNavigate } from "react-router";

import {
  ErrorMessage,
  FormButton,
  FormPage,
  Muted,
  PageTitle,
  Panel,
} from "./shared.js";
import { Card } from "./card.js";
import { backColors, colors, lift, radius } from "../theme.js";

const gameNames = [
  "klondike",
  "pyramid",
  "canfield",
  "golf",
  "yukon",
  "hearts",
];

const Section = styled.div`
  margin-bottom: 24px;
  & > h4 {
    margin-bottom: 8px;
    color: ${colors.faint};
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0;
  }
`;

// A segmented control: the set sits in a well, the chosen option is raised out of it
const Options = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  padding: 3px;
  background: ${colors.well};
  border-radius: ${radius.control};
`;

const Option = styled.button`
  flex: 1 0 auto;
  height: 34px;
  padding: 0 12px;
  color: ${(props) => (props.$active ? colors.text : colors.muted)};
  background: ${(props) => (props.$active ? colors.hover : "transparent")};
  box-shadow: ${(props) => (props.$active ? lift.control : "none")};
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  text-transform: capitalize;
  cursor: pointer;
  transition:
    background 0.18s,
    color 0.18s;
  &:hover:not(:disabled) {
    color: ${colors.text};
  }
  &:disabled {
    opacity: 0.35;
    cursor: not-allowed;
  }
`;

const Soon = styled.span`
  margin-left: 6px;
  color: ${colors.faint};
  font-size: 11px;
  text-transform: none;
`;

const Swatch = styled(Option)`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  & > i {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: ${(props) => props.$swatch};
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.3);
  }
`;

const Preview = styled.div`
  position: relative;
  width: 88px;
  aspect-ratio: 5 / 7;
  margin: 20px auto 0;
`;

export const Start = () => {
  let navigate = useNavigate();
  let [state, setState] = useState({
    game: "klondike",
    draw: "Draw 1",
    color: "Blue",
  });
  let [error, setError] = useState("");

  const onSubmit = async (ev) => {
    ev.preventDefault();
    const response = await fetch("/v1/game", {
      body: JSON.stringify({
        game: state.game,
        draw: state.draw,
        color: state.color,
      }),
      method: "POST",
      credentials: "include",
      headers: {
        "content-type": "application/json",
      },
    });
    const data = await response.json();
    if (response.ok) {
      navigate(`/game/${data.id}`);
    } else {
      setError(`Error: ${data.error}`);
    }
  };

  const choose = (name, value) => (ev) => {
    ev.preventDefault();
    setState({ ...state, [name]: value });
  };

  return (
    <FormPage>
      <Panel>
        <PageTitle>New game</PageTitle>
        <Muted>Pick your rules and a deck, then deal.</Muted>
        <ErrorMessage msg={error} hide={error === ""} />
        <Section>
          <h4>Game</h4>
          <Options>
            {gameNames.map((game) => (
              <Option
                key={game}
                $active={state.game === game}
                disabled={game !== "klondike"}
                onClick={choose("game", game)}
              >
                {game}
                {game !== "klondike" ? <Soon>soon</Soon> : null}
              </Option>
            ))}
          </Options>
        </Section>
        <Section>
          <h4>Draw</h4>
          <Options>
            {["Draw 1", "Draw 3"].map((draw) => (
              <Option
                key={draw}
                $active={state.draw === draw}
                onClick={choose("draw", draw)}
              >
                {draw}
              </Option>
            ))}
          </Options>
        </Section>
        <Section>
          <h4>Deck</h4>
          <Options>
            {["Blue", "Green", "Red", "Magical"].map((color) => (
              <Swatch
                key={color}
                $active={state.color === color}
                $swatch={backColors[color.toLowerCase()]}
                onClick={choose("color", color)}
              >
                <i />
                {color}
              </Swatch>
            ))}
          </Options>
          <Preview>
            <Card
              card={{ suit: "spades", value: "ace", up: false }}
              back={state.color.toLowerCase()}
              top={0}
              left={0}
              decorative
            />
          </Preview>
        </Section>
        <FormButton id="startBtn" onClick={onSubmit} style={{ width: "100%" }}>
          Deal
        </FormButton>
      </Panel>
    </FormPage>
  );
};

Start.propTypes = {};

export default Start;
