/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

export const shuffleCards = (includeJokers = false) => {
  /* Return an array of 52 cards (if jokers is false, 54 otherwise). Carefully follow the instructions in the README */
  let cards = [];
  ["spades", "clubs", "hearts", "diamonds"].forEach((suit) => {
    ["ace", 2, 3, 4, 5, 6, 7, 8, 9, 10, "jack", "queen", "king"].forEach(
      (value) => {
        cards.push({ suit: suit, value: value });
      },
    );
  });
  // Add in jokers here
  if (includeJokers) {
    /*...*/
  }
  // Now shuffle
  let deck = [];
  while (cards.length > 0) {
    // Find a random number between 0 and cards.length - 1
    const index = Math.floor(Math.random() * cards.length);
    deck.push(cards[index]);
    cards.splice(index, 1);
  }
  return deck;
};

export const initialState = () => {
  /* Use the above function.  Generate and return an initial state for a game */
  let state = {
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

  // Get the shuffled deck and distribute it to the players
  const deck = shuffleCards(false);
  // Setup the piles
  for (let i = 1; i <= 7; ++i) {
    let card = deck.splice(0, 1)[0];
    card.up = true;
    state[`pile${i}`].push(card);
    for (let j = i + 1; j <= 7; ++j) {
      card = deck.splice(0, 1)[0];
      card.up = false;
      state[`pile${j}`].push(card);
    }
  }
  // Finally, get the draw right
  state.draw = deck.map((card) => {
    card.up = false;
    return card;
  });
  return state;
};

const cardValues = [
  "ace",
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "jack",
  "queen",
  "king",
];

const rank = (card) => cardValues.indexOf(String(card.value)) + 1;

const isRed = (card) => card.suit === "hearts" || card.suit === "diamonds";

const sameCards = (requested, actual) =>
  requested.length === actual.length &&
  requested.every(
    (card, i) =>
      card.suit === actual[i].suit &&
      String(card.value) === String(actual[i].value),
  );

/**
 * Validate a requested move against the current state and the rules of Klondike
 *
 * @param {currentState} Piles of the game before the move
 * @param {requestedMove} { cards: [{ suit, value }], src, dst }
 * @param {drawCount} Number of cards drawn from the talon at a time (1 or 3)
 * @return {{ state } with the new piles, or { error } describing why the move is invalid}
 */
export const validateMove = (currentState, requestedMove, drawCount = 1) => {
  const state = JSON.parse(JSON.stringify(currentState));
  const { cards, src, dst } = requestedMove;
  const source = state[src];
  const target = state[dst];
  if (!source || !target) return { error: "unknown pile" };
  if (src === dst) return { error: "source and destination must differ" };

  // Draw from the talon onto the waste pile
  if (src === "draw") {
    if (dst !== "discard")
      return { error: "drawn cards must go to the discard pile" };
    const count = Math.min(drawCount, source.length);
    if (count === 0) return { error: "draw pile is empty" };
    const drawn = source.slice(-count).reverse();
    if (!sameCards(cards, drawn))
      return { error: "requested cards are not on top of the draw pile" };
    source.splice(-count);
    drawn.forEach((card) => {
      card.up = true;
      target.push(card);
    });
    return { state };
  }

  // Turn the waste pile back over into an empty talon
  if (dst === "draw") {
    if (src !== "discard")
      return { error: "only the discard pile can return to the draw pile" };
    if (target.length > 0) return { error: "draw pile is not empty" };
    if (source.length === 0 || !sameCards(cards, source))
      return { error: "requested cards do not match the discard pile" };
    state.draw = source.reverse().map((card) => ({ ...card, up: false }));
    state.discard = [];
    return { state };
  }

  if (dst === "discard")
    return { error: "cards cannot be moved to the discard pile" };

  // Every other move takes face-up cards off the top of the source pile
  const start = source.length - cards.length;
  const moving = source.slice(Math.max(start, 0));
  if (cards.length === 0 || start < 0 || !sameCards(cards, moving))
    return { error: "requested cards are not on top of the source pile" };
  if (!moving.every((card) => card.up))
    return { error: "face-down cards cannot be moved" };
  if (moving.length > 1 && !src.startsWith("pile"))
    return { error: "only one card can be moved from that pile" };

  const first = moving[0];
  const top = target[target.length - 1];
  if (dst.startsWith("stack")) {
    if (moving.length > 1)
      return { error: "only one card can be moved to a foundation" };
    if (!top && rank(first) !== 1)
      return { error: "a foundation must start with an ace" };
    if (top && (first.suit !== top.suit || rank(first) !== rank(top) + 1))
      return { error: "foundations build up by one in the same suit" };
  } else {
    if (!top && rank(first) !== 13)
      return { error: "only a king can be moved to an empty pile" };
    if (
      top &&
      (!top.up || isRed(first) === isRed(top) || rank(first) !== rank(top) - 1)
    )
      return { error: "piles build down by one in alternating colors" };
  }

  source.splice(start);
  target.push(...moving);
  // Flip the newly exposed card of a tableau pile
  const exposed = source[source.length - 1];
  if (src.startsWith("pile") && exposed && !exposed.up) exposed.up = true;
  return { state };
};

export const filterGameForProfile = (game) => ({
  active: game.active,
  score: game.score,
  won: game.won,
  id: game._id,
  game: "klondyke",
  start: game.start,
  state: game.state,
  moves: game.moves,
  winner: game.winner,
});

export const filterMoveForResults = (move) => ({
  ...move,
});
