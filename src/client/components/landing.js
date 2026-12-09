/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useEffect, useState } from "react";
import styled, { css } from "styled-components";
import * as m from "motion/react-m";
import { useMotionValue, useSpring, useTransform } from "motion/react";
import { NavLink, useLocation, useNavigate } from "react-router";
import { Card, suitPaths } from "./card.js";
import { gameCards } from "./game-icon.js";
import { CheckList, CheckRow, SectionHead, secondaryButton } from "./shared.js";
import { colors, ease, gameHues, lift, radius } from "../theme.js";

const LobbyBase = styled.div`
  display: flex;
  flex-direction: column;
  gap: 48px;
`;

/* ---------- the stage: one big table, two side cards stacked beside it ---------- */

const Stagerow = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  @media (min-width: 1100px) {
    grid-template-columns: 1.85fr 1fr;
    grid-template-rows: 1fr 1fr;
    & > :first-child {
      grid-row: 1 / 3;
    }
  }
`;

// A colored panel with a big suit pressed into it like a watermark
const Banner = styled.section`
  position: relative;
  overflow: hidden;
  color: #fff;
  border-radius: ${radius.panel};
  background:
    radial-gradient(
      80% 90% at 100% 0%,
      rgba(255, 255, 255, 0.24),
      transparent 60%
    ),
    radial-gradient(70% 70% at 0% 100%, rgba(0, 0, 0, 0.3), transparent 70%),
    linear-gradient(135deg, ${(p) => p.$hue[0]}, ${(p) => p.$hue[1]});
  box-shadow:
    inset 0 -3px 0 rgba(0, 0, 0, 0.18),
    ${lift.panel};
  & > svg.mark {
    position: absolute;
    pointer-events: none;
    color: rgba(255, 255, 255, 0.09);
  }
`;

const Watermark = ({ suit, style }) => (
  <svg className="mark" viewBox="0 0 24 24" aria-hidden="true" style={style}>
    <path d={suitPaths[suit]} fill="currentColor" />
  </svg>
);

const Hero = styled(Banner)`
  display: flex;
  align-items: center;
  min-height: 340px;
  padding: 40px;
  @media (max-width: 640px) {
    padding: 28px 24px;
  }
`;

const HeroCopy = styled.div`
  position: relative;
  z-index: 1;
  max-width: min(380px, 50%);
  @media (max-width: 640px) {
    max-width: none;
  }
  & > h1 {
    font-size: clamp(32px, 3.4vw, 48px);
    font-weight: 800;
    letter-spacing: -0.05em;
    line-height: 1;
  }
  & > p {
    margin-top: 14px;
    color: rgba(255, 255, 255, 0.85);
    font-size: 15px;
    line-height: 1.55;
  }
`;

const Pill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 26px;
  padding: 0 11px;
  margin-bottom: 16px;
  background: rgba(0, 0, 0, 0.22);
  border-radius: ${radius.pill};
  font-size: 12px;
  font-weight: 600;
  & > i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${colors.live};
    box-shadow: 0 0 0 3px rgba(47, 214, 138, 0.25);
  }
`;

const Actions = styled.div`
  display: flex;
  gap: 8px;
  margin-top: 26px;
`;

const onColor = `
  display: inline-flex;
  align-items: center;
  height: 44px;
  padding: 0 20px;
  border-radius: ${radius.control};
  font-size: 14px;
  font-weight: 600;
  transition: background 0.18s, transform 0.12s;
  &:hover {
    text-decoration: none;
  }
  &:active {
    transform: translateY(1px);
  }
`;

const WhiteLink = styled(NavLink)`
  ${onColor};
  color: #0b1a3a;
  background: #fff;
  box-shadow:
    inset 0 -2px 0 rgba(0, 0, 0, 0.14),
    0 8px 20px -8px rgba(0, 0, 0, 0.45);
  &:hover {
    background: #eaf2ff;
  }
`;

const DarkLink = styled(NavLink)`
  ${onColor};
  color: #fff;
  background: rgba(0, 0, 0, 0.22);
  &:hover {
    background: rgba(0, 0, 0, 0.32);
  }
`;

const Stage = styled.div`
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 50%;
  perspective: 900px;
  @media (max-width: 640px) {
    display: none;
  }
`;

const Fan = styled(m.div)`
  position: absolute;
  inset: 0;
  transform-style: preserve-3d;
`;

const FanSlot = styled(m.div)`
  position: absolute;
  left: 50%;
  bottom: 36px;
  width: 108px;
  margin-left: -54px;
  aspect-ratio: 5 / 7;
  transform-origin: 50% 150%;
  filter: drop-shadow(0 18px 22px rgba(4, 10, 50, 0.45));
`;

const fanCards = [
  { suit: "clubs", value: "jack", up: true },
  { suit: "diamonds", value: "queen", up: true },
  { suit: "spades", value: "king", up: true },
  { suit: "hearts", value: "king", up: true },
  { suit: "spades", value: "ace", up: true },
];

const CardFan = () => {
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const spring = { stiffness: 120, damping: 18 };
  const rotateY = useSpring(useTransform(px, [-0.5, 0.5], [-14, 14]), spring);
  const rotateX = useSpring(useTransform(py, [-0.5, 0.5], [10, -10]), spring);

  const onPointerMove = (ev) => {
    const box = ev.currentTarget.getBoundingClientRect();
    px.set((ev.clientX - box.left) / box.width - 0.5);
    py.set((ev.clientY - box.top) / box.height - 0.5);
  };
  const onPointerLeave = () => {
    px.set(0);
    py.set(0);
  };

  return (
    <Stage onPointerMove={onPointerMove} onPointerLeave={onPointerLeave}>
      <Fan style={{ rotateX, rotateY }}>
        {fanCards.map((card, i) => {
          const offset = i - 2;
          return (
            <FanSlot
              key={i}
              initial={{ rotate: 0, y: 60, opacity: 0 }}
              animate={{
                rotate: offset * 11,
                x: offset * 32,
                y: Math.abs(offset) * 10,
                opacity: 1,
              }}
              whileHover={{ y: Math.abs(offset) * 10 - 16 }}
              transition={{
                type: "spring",
                bounce: 0.25,
                delay: 0.1 + i * 0.06,
              }}
              style={{ zIndex: i }}
            >
              <Card card={card} top={0} left={0} decorative />
            </FanSlot>
          );
        })}
      </Fan>
    </Stage>
  );
};

/* side cards */

const Side = styled(Banner)`
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  min-height: 162px;
  padding: 22px 24px;
  & h2 {
    position: relative;
    z-index: 1;
    font-size: 20px;
    font-weight: 700;
    letter-spacing: -0.03em;
  }
  & p {
    position: relative;
    z-index: 1;
    max-width: 17em;
    margin-top: 6px;
    color: rgba(255, 255, 255, 0.85);
    font-size: 13px;
    line-height: 1.5;
  }
`;

const Run = styled.div`
  position: absolute;
  top: 20px;
  right: 26px;
  width: 58px;
  aspect-ratio: 5 / 7;
  & > div {
    position: absolute;
    inset: 0;
    filter: drop-shadow(0 8px 12px rgba(0, 0, 0, 0.3));
  }
`;

const MiniRun = ({ cards, spread }) => (
  <Run>
    {cards.map(([suit, value], i) => (
      <div key={i} style={{ transform: spread(i) }}>
        <Card card={{ suit, value, up: true }} top={0} left={0} decorative />
      </div>
    ))}
  </Run>
);

/* ---------- tables: each one a card back in its own color ---------- */

const Tabs = styled.div`
  display: flex;
  gap: 20px;
`;

const TabButton = styled.button`
  position: relative;
  height: 32px;
  padding: 0;
  color: ${(p) => (p.$active ? colors.text : colors.faint)};
  background: none;
  border: none;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: color 0.15s;
  &:hover {
    color: ${colors.text};
  }
  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 2px;
    border-radius: 2px;
    background: ${colors.accent};
    transform: scaleX(${(p) => (p.$active ? 1 : 0)});
    transition: transform 0.25s ${ease};
  }
`;

const Tiles = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 28px 18px;
  @media (min-width: 640px) {
    grid-template-columns: repeat(3, 1fr);
  }
  @media (min-width: 1100px) {
    grid-template-columns: repeat(6, 1fr);
  }
`;

const Tile = styled(m.div)`
  position: relative;
  & > a {
    position: absolute;
    inset: 0;
    z-index: 3;
    border-radius: ${radius.tile};
  }
`;

const Back = styled.div`
  position: relative;
  aspect-ratio: 3 / 4;
  overflow: hidden;
  border-radius: ${radius.tile};
  background:
    radial-gradient(
      100% 70% at 50% 0%,
      rgba(255, 255, 255, 0.26),
      transparent 65%
    ),
    linear-gradient(160deg, ${(p) => p.$hue[0]}, ${(p) => p.$hue[1]});
  box-shadow:
    inset 0 -3px 0 rgba(0, 0, 0, 0.2),
    0 12px 26px -14px rgba(0, 0, 0, 0.8);
  transition:
    transform 0.3s ${ease},
    box-shadow 0.3s ${ease};
  /* the engraved frame of a card back */
  &::before {
    content: "";
    position: absolute;
    inset: 8px;
    border-radius: 6px;
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.28);
    background:
      repeating-linear-gradient(
        45deg,
        rgba(255, 255, 255, 0.05) 0 1px,
        transparent 1px 9px
      ),
      repeating-linear-gradient(
        -45deg,
        rgba(255, 255, 255, 0.05) 0 1px,
        transparent 1px 9px
      );
  }
  ${Tile}:hover & {
    transform: ${(p) => (p.$live ? "translateY(-5px)" : "none")};
    box-shadow:
      inset 0 -3px 0 rgba(0, 0, 0, 0.2),
      0 22px 34px -16px rgba(0, 0, 0, 0.85);
  }
  & > h3 {
    position: absolute;
    left: 16px;
    right: 16px;
    bottom: 16px;
    z-index: 1;
    color: #fff;
    font-size: clamp(17px, 1.5vw, 21px);
    font-weight: 800;
    letter-spacing: -0.04em;
    line-height: 1;
    text-transform: capitalize;
    text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
  }
`;

const Hand = styled.div`
  position: absolute;
  top: 42%;
  left: 50%;
  width: 40%;
  aspect-ratio: 5 / 7;
  transform: translate(-50%, -50%);
  & > div {
    position: absolute;
    inset: 0;
    transform-origin: 50% 120%;
    filter: drop-shadow(0 10px 14px rgba(0, 0, 0, 0.3));
    transition: transform 0.35s ${ease};
  }
`;

const Badge = styled.span`
  position: absolute;
  top: 14px;
  right: 14px;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 22px;
  padding: 0 9px;
  color: #fff;
  background: rgba(0, 0, 0, 0.28);
  border-radius: ${radius.pill};
  font-size: 11px;
  font-weight: 600;
  & > i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: ${colors.live};
  }
`;

const Rule = styled.p`
  margin-top: 10px;
  padding: 0 2px;
  color: ${colors.faint};
  font-size: 13px;
`;

const cardValue = { K: "king", Q: "queen", J: "jack", A: "ace" };
const neighbors = {
  klondike: [
    ["hearts", "queen"],
    ["clubs", "jack"],
  ],
  pyramid: [
    ["clubs", "6"],
    ["hearts", "ace"],
  ],
  canfield: [
    ["spades", "4"],
    ["diamonds", "3"],
  ],
  golf: [
    ["diamonds", "10"],
    ["spades", "8"],
  ],
  yukon: [
    ["diamonds", "10"],
    ["clubs", "9"],
  ],
  hearts: [
    ["hearts", "king"],
    ["hearts", "queen"],
  ],
};

const tables = [
  { name: "klondike", rule: "Draw 1 or 3" },
  { name: "pyramid", rule: "Pair cards to 13" },
  { name: "canfield", rule: "A 13-card reserve" },
  { name: "golf", rule: "One up or one down" },
  { name: "yukon", rule: "No stock, all face up" },
  { name: "hearts", rule: "Four players" },
];

const GameTile = ({ table, index }) => {
  const live = table.name === "klondike";
  const [rank, suit] = gameCards[table.name];
  const [before, after] = neighbors[table.name];
  const hand = [before, [suit, cardValue[rank] || rank], after];
  return (
    <Tile
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.4,
        delay: index * 0.04,
        ease: [0.2, 0.7, 0.2, 1],
      }}
    >
      <Back $hue={gameHues[table.name]} $live={live}>
        <Badge>
          {live ? <i /> : null}
          {live ? "Open" : "Soon"}
        </Badge>
        <Hand>
          {hand.map(([s, v], i) => (
            <div
              key={i}
              style={{
                transform: `rotate(${(i - 1) * 12}deg) translateX(${(i - 1) * 16}%)`,
                zIndex: i === 1 ? 2 : i,
              }}
            >
              <Card
                card={{ suit: s, value: v, up: true }}
                top={0}
                left={0}
                decorative
              />
            </div>
          ))}
        </Hand>
        <h3>{table.name}</h3>
      </Back>
      <Rule>{table.rule}</Rule>
      {live ? <NavLink to="/start" aria-label="Play Klondike" /> : null}
    </Tile>
  );
};

/* ---------- what to test: a plain checklist ---------- */

const Tick = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
    <path
      d="m8 12.5 2.6 2.5L16 9.5"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const Shortcuts = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  @media (max-width: 700px) {
    justify-content: flex-start;
    margin-top: 8px;
  }
`;

const shortcut = css`
  ${secondaryButton};
  height: 32px;
  padding: 0 12px;
  font-size: 13px;
`;

const ShortcutLink = styled(NavLink)`
  ${shortcut};
`;

const ShortcutButton = styled.button`
  ${shortcut};
`;

const checks = [
  {
    title: "Start a game",
    text: "Open New game, pick Draw 1 or Draw 3 and a deck color, then press Deal. Deal now skips the setup and starts a Draw 1 game.",
    shortcuts: [{ label: "New game", to: "/start" }, { label: "Deal now" }],
  },
  {
    title: "Shuffle and deal",
    text: "Start any game. The deck shuffles, then deals onto the board card by card.",
    shortcuts: [{ label: "Deal now" }],
  },
  {
    title: "Move cards",
    text: "Click a card and then a pile, or drag it there. A card dropped where it can't go springs back.",
    shortcuts: [{ label: "Deal now" }],
  },
  {
    title: "Selection",
    text: "Click a face-up card and it lifts with the run on top of it. Press Esc or click a face-down card to clear it.",
    shortcuts: [{ label: "Deal now" }],
  },
  {
    title: "Autocomplete",
    text: "Whenever a card can go up to a foundation (an ace, or the next card of a suit), press Autocomplete. It plays every such card, sending each move to the server.",
    shortcuts: [{ label: "Deal now" }],
  },
  {
    title: "Undo and redo",
    text: "Undo takes moves back, all the way to the deal, and Redo plays them again (Ctrl+Z and Ctrl+Y work too). Each step is saved on the server. A new move clears what was waiting to be redone.",
    shortcuts: [{ label: "Deal now" }],
  },
  {
    title: "End of game",
    text: "Get all 52 cards to the foundations (Autocomplete finishes the last ones) to see your moves and time. If no useful move is left, the game asks whether to end it. Play it out, on the game's checklist, makes real moves quickly until one happens.",
    shortcuts: [{ label: "Deal now" }],
  },
  {
    title: "Results and replay",
    text: "Open Results on any game in your profile. Every move is listed, and clicking one shows the board right after it.",
    shortcuts: [{ label: "Your games", to: "profile" }],
  },
  {
    title: "GitHub login",
    text: "Log out, then use Continue with GitHub. A first visit makes an account from your GitHub profile without asking you anything.",
    shortcuts: [{ label: "Log in", to: "/login" }],
  },
  {
    title: "Edit profile",
    text: "Change your name or city. Your profile page and the header show it as soon as you save, and so does your profile for anyone else.",
    shortcuts: [{ label: "Edit profile", to: "/edit" }],
  },
];

const filters = {
  all: () => true,
  open: (t) => t.name === "klondike",
  soon: (t) => t.name !== "klondike",
};

export const Landing = ({ user = "" }) => {
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState(false);
  const { hash } = useLocation();
  const navigate = useNavigate();

  // Deal straight into a Draw 1 game, skipping the setup page
  const play = async () => {
    if (!user) return navigate("/login");
    setBusy(true);
    const response = await fetch("/v1/game", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        game: "klondike",
        draw: "Draw 1",
        color: "Blue",
      }),
    });
    const data = await response.json();
    setBusy(false);
    if (response.ok) navigate(`/game/${data.id}`);
    else if (response.status === 401) navigate("/login");
  };

  useEffect(() => {
    if (hash)
      document
        .getElementById(hash.slice(1))
        ?.scrollIntoView({ behavior: "smooth" });
  }, [hash]);

  const shown = tables.filter(filters[filter]);

  return (
    <LobbyBase>
      <Stagerow>
        <Hero $hue={gameHues.klondike}>
          <Watermark
            suit="spades"
            style={{ width: 360, height: 360, left: -70, bottom: -120 }}
          />
          <HeroCopy>
            <Pill>
              <i />
              Klondike is open
            </Pill>
            <h1>Klondike, dealt clean.</h1>
            <p>
              Draw one or three, pick a deck, and play it out. Every move is
              checked by the server.
            </p>
            <Actions>
              {user ? (
                <>
                  <WhiteLink to="/start">Deal a hand</WhiteLink>
                  <DarkLink to={`/profile/${user}`}>Profile</DarkLink>
                </>
              ) : (
                <>
                  <WhiteLink to="/register">Register to play</WhiteLink>
                  <DarkLink to="/login">Log in</DarkLink>
                </>
              )}
            </Actions>
          </HeroCopy>
          <CardFan />
        </Hero>

        <Side $hue={["#25c48f", "#0b5f60"]}>
          <Watermark
            suit="clubs"
            style={{ width: 200, height: 200, right: -40, bottom: -70 }}
          />
          <MiniRun
            cards={[
              ["clubs", "ace"],
              ["diamonds", "ace"],
              ["hearts", "ace"],
              ["spades", "ace"],
            ]}
            spread={(i) =>
              `translate(${-i * 13}px, ${i * 5}px) rotate(${-i * 5}deg)`
            }
          />
          <h2>Autocomplete</h2>
          <p>One click plays every card it can up to the foundations.</p>
        </Side>

        <Side $hue={["#a874ff", "#3f1f99"]}>
          <Watermark
            suit="hearts"
            style={{ width: 200, height: 200, right: -40, bottom: -70 }}
          />
          <MiniRun
            cards={[
              ["spades", "9"],
              ["hearts", "8"],
              ["clubs", "7"],
            ]}
            spread={(i) => `translateY(${i * 16}px)`}
          />
          <h2>Drag or click</h2>
          <p>Pick up a whole run and drop it where it goes.</p>
        </Side>
      </Stagerow>

      <section>
        <SectionHead>
          <div>
            <h2>Tables</h2>
            <p>Klondike is open. The others are on the way.</p>
          </div>
          <Tabs role="tablist">
            {[
              ["all", "All"],
              ["open", "Open"],
              ["soon", "Coming soon"],
            ].map(([key, label]) => (
              <TabButton
                key={key}
                role="tab"
                aria-selected={filter === key}
                $active={filter === key}
                onClick={() => setFilter(key)}
              >
                {label}
              </TabButton>
            ))}
          </Tabs>
        </SectionHead>
        <Tiles>
          {shown.map((table, i) => (
            <GameTile key={table.name} table={table} index={i} />
          ))}
        </Tiles>
      </section>

      <section id="test" style={{ scrollMarginTop: 88 }}>
        <SectionHead>
          <div>
            <h2>What to test</h2>
            <p>Everything here works today. Try it in any order.</p>
          </div>
        </SectionHead>
        <CheckList>
          {checks.map((check) => (
            <CheckRow key={check.title}>
              <h3>
                <Tick />
                {check.title}
              </h3>
              <p>{check.text}</p>
              <Shortcuts>
                {check.shortcuts.map((s) =>
                  s.to ? (
                    <ShortcutLink
                      key={s.label}
                      to={
                        s.to !== "profile"
                          ? s.to
                          : user
                            ? `/profile/${user}`
                            : "/login"
                      }
                    >
                      {s.label}
                    </ShortcutLink>
                  ) : (
                    <ShortcutButton
                      key={s.label}
                      disabled={busy}
                      onClick={play}
                    >
                      {s.label}
                    </ShortcutButton>
                  ),
                )}
              </Shortcuts>
            </CheckRow>
          ))}
        </CheckList>
      </section>
    </LobbyBase>
  );
};
