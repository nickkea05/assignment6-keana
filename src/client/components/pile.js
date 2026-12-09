/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React from "react";
import styled from "styled-components";
import { Card } from "./card.js";
import { colors, lift } from "../theme.js";

const PileBase = styled.div`
  margin: 5px;
  position: relative;
  display: inline-block;
  width: 12%;
  border-radius: 8%/5.7%;
  background: ${colors.well};
  box-shadow: ${lift.well};
`;

const PileFrame = styled.div`
  margin-top: 140%;
`;

const PileLabel = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.09);
  font-size: 1.5em;
  font-weight: 600;
  pointer-events: none;
`;

// Vertical offset (percent of pile height) of face-down and face-up cards
const downOffset = 5;
const upOffset = 14;

export const Pile = ({
  name,
  cards = [],
  spacing = 8,
  label,
  back,
  deal,
  selected,
  dragFrom,
  drag,
  held,
  onClick,
  onPointerDown,
}) => {
  let top = 0;
  const children = cards.map((card, i) => {
    const cardTop = top;
    if (spacing) top += card.up ? upOffset : downOffset;
    return (
      <Card
        key={`${card.suit}:${card.value}`}
        card={card}
        top={cardTop}
        left={0}
        back={back}
        deal={deal === undefined ? undefined : deal + i * 0.035}
        selected={selected !== undefined && i >= selected}
        drag={dragFrom !== undefined && i >= dragFrom ? drag : undefined}
        held={held}
      />
    );
  });
  return (
    <PileBase data-pile={name} onClick={onClick} onPointerDown={onPointerDown}>
      <PileFrame />
      {cards.length === 0 && label ? <PileLabel>{label}</PileLabel> : null}
      {children}
    </PileBase>
  );
};
