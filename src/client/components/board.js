/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React from "react";
import styled from "styled-components";
import { Pile } from "./pile.js";
import { colors, lift, radius } from "../theme.js";

export const Board = styled.div`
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

const CardRowGap = styled.div`
  flex-grow: 2;
`;

export const emptyPiles = {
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
};

// Just the piles out of a game or move response
export const pilesFrom = (data) =>
  Object.fromEntries(Object.keys(emptyPiles).map((p) => [p, data[p] || []]));

/**
 * The Klondike table: foundations and talon on top, tableau below
 *
 * @param {pileProps} Function from a pile name to the props for its Pile
 * @param {drawLabel} What an empty stock shows, if anything
 */
export const BoardLayout = ({ pileProps, drawLabel }) => (
  <>
    <CardRow>
      <Pile {...pileProps("stack1")} spacing={0} label="A" />
      <Pile {...pileProps("stack2")} spacing={0} label="A" />
      <Pile {...pileProps("stack3")} spacing={0} label="A" />
      <Pile {...pileProps("stack4")} spacing={0} label="A" />
      <CardRowGap />
      <Pile {...pileProps("draw")} spacing={0} label={drawLabel} />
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
  </>
);
