/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import mongoose from "mongoose";
const Schema = mongoose.Schema;
import CardState from "./card_state.js";
import { KlondykeGameState } from "./game.js";

/* Schema for an individual move of Klondike */
const Move = new Schema({
  user: { type: Schema.ObjectId, ref: "User", required: true, index: true },
  game: { type: Schema.ObjectId, ref: "Game", required: true, index: true },
  cards: { type: [CardState] },
  src: { type: String, required: true },
  dst: { type: String, required: true },
  date: { type: Date },
  // Board and score on either side of the move, for undo, redo and replay
  before: { type: KlondykeGameState },
  after: { type: KlondykeGameState },
  scoreBefore: { type: Number, default: 0 },
  scoreAfter: { type: Number, default: 0 },
  // Undone moves wait to be redone, until a new move clears them
  undone: { type: Boolean, default: false },
});

Move.pre("validate", async function () {
  if (!this.date) this.date = Date.now();
});

export default mongoose.model("Move", Move);
