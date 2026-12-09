/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React from "react";
import styled, { css } from "styled-components";
import { Link, NavLink } from "react-router";
import { GameIcon } from "./game-icon.js";
import { Logo } from "./header.js";
import { colors, fonts, gameHues, radius } from "../theme.js";

const Icon = ({ d }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={d} />
  </svg>
);

const icons = {
  lobby: "M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z",
  deal: "M12 8v8M8 12h8M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
  test: "M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9",
};

const SidebarBase = styled.aside`
  grid-area: sb;
  position: sticky;
  top: 0;
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: ${colors.shell};
  box-shadow: 1px 0 0 rgba(255, 255, 255, 0.03);
  overflow-y: auto;
  @media (max-width: 900px) {
    display: none;
  }
`;

const Brand = styled.div`
  display: flex;
  align-items: center;
  height: 64px;
  padding: 0 22px;
  flex-shrink: 0;
`;

const Nav = styled.nav`
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 12px 12px 20px;
`;

const GroupLabel = styled.h4`
  margin: 20px 12px 8px;
  color: ${colors.faint};
  font-size: 12px;
  font-weight: 500;
  letter-spacing: 0;
`;

const item = css`
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  height: 38px;
  padding: 0 12px;
  color: ${colors.muted};
  border-radius: ${radius.control};
  font-size: 14px;
  font-weight: 500;
  transition:
    background 0.15s,
    color 0.15s;
  & > svg {
    flex-shrink: 0;
  }
  &:hover {
    text-decoration: none;
    color: ${colors.text};
    background: ${colors.surface};
  }
`;

// The current page is marked by a short light-blue rule at the left edge
const Item = styled(NavLink)`
  ${item};
  &.active {
    color: ${colors.text};
    background: ${colors.surface};
  }
  &.active::before {
    content: "";
    position: absolute;
    left: -12px;
    top: 9px;
    bottom: 9px;
    width: 3px;
    border-radius: 0 3px 3px 0;
    background: ${colors.accent};
  }
  &.active > svg {
    color: ${colors.accent};
  }
`;

const PlainItem = styled(Link)`
  ${item};
`;

const SoonItem = styled.span`
  ${item};
  cursor: default;
  &:hover {
    color: ${colors.muted};
    background: none;
  }
`;

const Tag = styled.small`
  margin-left: auto;
  color: ${(p) => (p.$live ? colors.live : colors.faint)};
  font-size: 11px;
  font-weight: 500;
`;

const Foot = styled.div`
  margin-top: auto;
  padding: 16px 24px 20px;
  color: ${colors.faint};
  font-family: ${fonts.body};
  font-size: 12px;
  line-height: 1.5;
`;

export const Sidebar = ({ user = "" }) => (
  <SidebarBase>
    <Brand>
      <Logo />
    </Brand>
    <Nav>
      <Item to="/" end>
        <Icon d={icons.lobby} />
        Lobby
      </Item>
      <Item to="/start">
        <Icon d={icons.deal} />
        New game
      </Item>
      {user ? (
        <Item to={`/profile/${user}`}>
          <Icon d={icons.profile} />
          Profile
        </Item>
      ) : null}

      <GroupLabel>Tables</GroupLabel>
      {Object.keys(gameHues).map((name) =>
        name === "klondike" ? (
          <PlainItem key={name} to="/start">
            <GameIcon game={name} />
            Klondike
            <Tag $live>Open</Tag>
          </PlainItem>
        ) : (
          <SoonItem key={name}>
            <GameIcon game={name} dim />
            {name[0].toUpperCase() + name.slice(1)}
            <Tag>Soon</Tag>
          </SoonItem>
        ),
      )}

      <GroupLabel>Derby Day</GroupLabel>
      <PlainItem to="/#test">
        <Icon d={icons.test} />
        What to test
      </PlainItem>
    </Nav>
    <Foot>Built by Nicholas Kea for CS 4288</Foot>
  </SidebarBase>
);
