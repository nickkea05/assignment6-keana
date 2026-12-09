"use strict";

export const cardValues = [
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

export const tableauPiles = [
  "pile1",
  "pile2",
  "pile3",
  "pile4",
  "pile5",
  "pile6",
  "pile7",
];

export const foundationPiles = ["stack1", "stack2", "stack3", "stack4"];

export const rank = (card) => cardValues.indexOf(String(card.value)) + 1;

export const isRed = (card) =>
  card.suit === "hearts" || card.suit === "diamonds";

// Can card go onto a foundation whose top card is top (undefined if empty)
export const fitsFoundation = (card, top) =>
  top
    ? card.suit === top.suit && rank(card) === rank(top) + 1
    : rank(card) === 1;

// Can card go onto a tableau pile whose top card is top (undefined if empty)
export const fitsTableau = (card, top) =>
  top
    ? top.up && isRed(card) !== isRed(top) && rank(card) === rank(top) - 1
    : rank(card) === 13;

/**
 * Find a move of a top discard or tableau card onto a foundation
 *
 * @param {state} Piles of the game
 * @return {{ cards, src, dst } for the first such move, or null if there is none}
 */
export const nextFoundationMove = (state) => {
  for (const src of ["discard", ...tableauPiles]) {
    const card = state[src][state[src].length - 1];
    if (!card || !card.up) continue;
    const dst = foundationPiles.find((pile) =>
      fitsFoundation(card, state[pile][state[pile].length - 1]),
    );
    if (dst)
      return { cards: [{ suit: card.suit, value: card.value }], src, dst };
  }
  return null;
};

/**
 * Would the server accept this move of tableau, discard or foundation cards?
 * Moves to and from the talon are left to the server.
 *
 * @param {state} Piles of the game
 * @param {move} { cards, src, dst }
 * @return {true if the move is legal}
 */
export const isLegalMove = (state, { cards, src, dst }) => {
  if (src === "draw" || dst === "draw") return true;
  if (src === dst || !cards.length) return false;
  const card = cards[0];
  const onto = state[dst][state[dst].length - 1];
  if (foundationPiles.includes(dst))
    return cards.length === 1 && fitsFoundation(card, onto);
  if (tableauPiles.includes(dst)) return fitsTableau(card, onto);
  return false;
};

export const foundationCount = (state) =>
  foundationPiles.reduce((sum, pile) => sum + state[pile].length, 0);

export const isWon = (state) => foundationCount(state) === 52;

const top = (pile) => pile[pile.length - 1];

const fitsAnyFoundation = (state, card) =>
  foundationPiles.some((pile) => fitsFoundation(card, top(state[pile])));

const fitsAnyTableau = (state, card, except) =>
  tableauPiles.some(
    (pile) => pile !== except && fitsTableau(card, top(state[pile])),
  );

/**
 * Is there any move left that makes progress? Moves that only shuffle a run
 * between piles without revealing or freeing anything do not count, so a
 * stuck board is reported as stuck.
 *
 * @param {state} Piles of the game
 * @return {true if a productive move exists}
 */
export const hasProductiveMove = (state) => {
  if (nextFoundationMove(state)) return true;

  for (const src of tableauPiles) {
    const pile = state[src];
    const first = pile.findIndex((card) => card.up);
    if (first === -1) continue;
    // Moving the whole face-up run reveals a card or empties the pile
    const base = pile[first];
    const isKingToEmpty = first === 0 && rank(base) === 13;
    if (!isKingToEmpty && fitsAnyTableau(state, base, src)) return true;
    // Moving part of the run frees a card that can then go up
    for (let i = first + 1; i < pile.length; i++) {
      if (
        fitsAnyTableau(state, pile[i], src) &&
        fitsAnyFoundation(state, pile[i - 1])
      )
        return true;
    }
  }

  // Every stock card comes around again, so any playable one counts
  return [...state.draw, ...state.discard].some(
    (card) =>
      fitsAnyFoundation(state, card) || fitsAnyTableau(state, card, null),
  );
};

const runMove = (cards, src, dst) => ({
  cards: cards.map(({ suit, value }) => ({ suit, value })),
  src,
  dst,
});

/**
 * Find a move onto the tableau that makes progress: the discard card onto a
 * pile, or a run that reveals a card, empties a pile, or frees a card that
 * can then go up. Never undoes itself, so repeated calls cannot loop.
 *
 * @param {state} Piles of the game
 * @return {{ cards, src, dst } for the first such move, or null if there is none}
 */
export const nextTableauMove = (state) => {
  const card = top(state.discard);
  const onto = (c, except) =>
    tableauPiles.find((p) => p !== except && fitsTableau(c, top(state[p])));
  if (card && onto(card)) return runMove([card], "discard", onto(card));

  for (const src of tableauPiles) {
    const pile = state[src];
    const first = pile.findIndex((c) => c.up);
    if (first === -1) continue;
    const isKingToEmpty = first === 0 && rank(pile[first]) === 13;
    if (!isKingToEmpty && onto(pile[first], src))
      return runMove(pile.slice(first), src, onto(pile[first], src));
    for (let i = first + 1; i < pile.length; i++) {
      if (fitsAnyFoundation(state, pile[i - 1]) && onto(pile[i], src))
        return runMove(pile.slice(i), src, onto(pile[i], src));
    }
  }
  return null;
};
