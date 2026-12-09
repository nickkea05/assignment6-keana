/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { Fragment } from "react";
import styled from "styled-components";
import { NavLink, useLocation } from "react-router";
import md5 from "md5";
import { colors, lift, radius, siteKind, siteName } from "../theme.js";
import { ghostButton, primaryButton, secondaryButton } from "./shared.js";

/**
 * @return {string}
 */
export function GravHash(email, size) {
  let hash = email && email.replace(/^\s+/, "").replace(/\s+$/, "");
  hash = hash && hash.toLowerCase();
  hash = hash && md5(hash);
  return `https://www.gravatar.com/avatar/${hash}?size=${size}&d=identicon`;
}

// Three fanned cards that read as a crown
export const Mark = ({ size = 26 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    aria-hidden="true"
    style={{
      overflow: "visible",
      filter: "drop-shadow(0 4px 10px rgba(0,0,0,0.5))",
    }}
  >
    <defs>
      <linearGradient id="kr-face" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" />
        <stop offset="1" stopColor="#c9d0dc" />
      </linearGradient>
      <linearGradient id="kr-side" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#7d8798" />
        <stop offset="1" stopColor="#3b4352" />
      </linearGradient>
    </defs>
    <rect
      x="3"
      y="9"
      width="11"
      height="17"
      rx="2.5"
      fill="url(#kr-side)"
      transform="rotate(-16 8.5 26)"
    />
    <rect
      x="18"
      y="9"
      width="11"
      height="17"
      rx="2.5"
      fill="url(#kr-side)"
      transform="rotate(16 23.5 26)"
    />
    <rect x="10.5" y="4" width="11" height="22" rx="2.5" fill="url(#kr-face)" />
    <path d="M16 11.5 18.6 15 16 18.5 13.4 15z" fill={colors.accent} />
  </svg>
);

const LogoBase = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: 10px;
  color: ${colors.text};
  font-size: 17px;
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.1;
  &:hover {
    text-decoration: none;
  }
  & small {
    display: block;
    margin-top: 2px;
    color: ${colors.faint};
    font-size: 10.5px;
    font-weight: 600;
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
`;

export const Logo = ({ to = "/" }) => (
  <LogoBase to={to} aria-label={`${siteName} ${siteKind}`}>
    <Mark />
    <div>
      {siteName}
      <small>{siteKind}</small>
    </div>
  </LogoBase>
);

const HeaderRightBase = styled.nav`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const Primary = styled(NavLink)`
  ${primaryButton};
  height: 38px;
`;

const Secondary = styled(NavLink)`
  ${secondaryButton};
  height: 38px;
`;

const Ghost = styled(NavLink)`
  ${ghostButton};
  height: 38px;
`;

const UserLink = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  padding: 0 14px 0 5px;
  color: ${colors.text};
  background: ${colors.raised};
  border-radius: ${radius.control};
  box-shadow: ${lift.control};
  font-size: 14px;
  font-weight: 500;
  transition: background 0.18s;
  &:hover {
    text-decoration: none;
    background: ${colors.hover};
  }
  & > img {
    width: 28px;
    height: 28px;
    border-radius: 6px;
  }
`;

const HeaderRight = ({ user, email, name }) => {
  const isLoggedIn = user !== "";
  return (
    <HeaderRightBase>
      {isLoggedIn ? (
        <Fragment>
          <Ghost to="/logout">Log out</Ghost>
          <UserLink to={`/profile/${user}`}>
            <img alt="go to profile" src={GravHash(email, 64)} />
            {name || user}
          </UserLink>
        </Fragment>
      ) : (
        <Fragment>
          <Secondary id="loginLink" to="/login">
            Log in
          </Secondary>
          <Primary id="regLink" to="/register">
            Register
          </Primary>
        </Fragment>
      )}
    </HeaderRightBase>
  );
};

const HeaderBase = styled.header`
  grid-area: hd;
  position: sticky;
  top: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: 64px;
  padding: 0 32px;
  background: ${colors.shell};
  box-shadow: 0 8px 24px -12px rgba(0, 0, 0, 0.6);
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
  & > ${LogoBase} {
    display: none;
  }
  @media (max-width: 900px) {
    & > ${LogoBase} {
      display: flex;
    }
  }
`;

const Where = styled.h1`
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
`;

const pageName = (path) => {
  if (path === "/") return "Lobby";
  if (path.startsWith("/start")) return "New game";
  if (path.startsWith("/game")) return "Klondike";
  if (path.startsWith("/results")) return "Results";
  if (path.startsWith("/profile")) return "Profile";
  if (path.startsWith("/edit")) return "Edit profile";
  if (path.startsWith("/login")) return "Log in";
  if (path.startsWith("/register")) return "Register";
  return "";
};

export const Header = ({ user = "", email = "", name = "" }) => {
  const { pathname } = useLocation();
  return (
    <HeaderBase>
      <HeaderLeft>
        <Logo />
        <Where>{pageName(pathname)}</Where>
      </HeaderLeft>
      <HeaderRight user={user} email={email} name={name} />
    </HeaderBase>
  );
};
