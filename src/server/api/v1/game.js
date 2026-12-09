/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import Joi from "joi";
import {
  initialState,
  shuffleCards,
  filterGameForProfile,
  filterMoveForResults,
  scoreMove,
  validateMove,
} from "../../solitare.js";
import mongoose from "mongoose";
import { isWon } from "../../../shared/klondike.js";

// Schema for new game validation
const newGameSchema = Joi.object({
  game: Joi.string().lowercase().required(),
  color: Joi.string().lowercase().required(),
  draw: Joi.any(),
});

const pileNames = [
  "pile1",
  "pile2",
  "pile3",
  "pile4",
  "pile5",
  "pile6",
  "pile7",
  "stack1",
  "stack2",
  "stack3",
  "stack4",
  "draw",
  "discard",
];

// Schema for move validation
const moveSchema = Joi.object({
  cards: Joi.array()
    .items(
      Joi.object({
        suit: Joi.string()
          .valid("hearts", "spades", "diamonds", "clubs")
          .required(),
        value: Joi.alternatives()
          .try(
            Joi.number().integer().min(2).max(10),
            Joi.string().valid(
              "ace",
              "jack",
              "queen",
              "king",
              "2",
              "3",
              "4",
              "5",
              "6",
              "7",
              "8",
              "9",
              "10",
            ),
          )
          .required(),
      }),
    )
    .min(1)
    .required(),
  src: Joi.string()
    .valid(...pileNames)
    .required(),
  dst: Joi.string()
    .valid(...pileNames)
    .required(),
});

export default (app) => {
  const Game = mongoose.model("Game");
  const Move = mongoose.model("Move");
  const User = mongoose.model("User");

  // The latest move still in play, and the next one waiting to be redone
  const lastPlayed = (game) =>
    Move.findOne({ game, undone: { $ne: true } }).sort({ _id: -1 });
  const nextUndone = (game) =>
    Move.findOne({ game, undone: true }).sort({ _id: 1 });

  /**
   * Whether the game can step back or forward. Moves made before undo
   * existed have no saved board, so they cannot be undone.
   *
   * @param {game} Id of the game
   * @return {{ canUndo, canRedo }}
   */
  const history = async (game) => {
    const [last, next] = await Promise.all([
      lastPlayed(game),
      nextUndone(game),
    ]);
    return { canUndo: !!last?.before, canRedo: !!next };
  };

  /**
   * Step a game back one move, or forward through moves it undid
   *
   * @param {direction} "undo" or "redo"
   * @return {Express handler sending 200 with the new state, score, move count and history}
   */
  const step = (direction) => async (req, res) => {
    if (!req.session.user)
      return res.status(401).send({ error: "unauthorized" });
    try {
      const game = await Game.findById(req.params.id);
      if (!game)
        return res
          .status(404)
          .send({ error: `unknown game: ${req.params.id}` });
      if (String(game.owner) !== String(req.session.user._id))
        return res.status(403).send({ error: "forbidden" });
      if (!game.active)
        return res.status(400).send({ error: "game is no longer active" });

      const undo = direction === "undo";
      const move = undo
        ? await lastPlayed(game._id)
        : await nextUndone(game._id);
      if (!move || !move.before)
        return res.status(400).send({ error: `nothing to ${direction}` });

      game.state = undo ? move.before : move.after;
      game.score = undo ? move.scoreBefore : move.scoreAfter;
      game.moves += undo ? -1 : 1;
      move.undone = undo;
      await Promise.all([game.save(), move.save()]);
      res.status(200).send({
        ...game.state.toJSON(),
        score: game.score,
        moves: game.moves,
        ...(await history(game._id)),
      });
    } catch (err) {
      if (err.name === "CastError")
        return res
          .status(404)
          .send({ error: `unknown game: ${req.params.id}` });
      console.log(`Game.${direction} failure: ${err}`);
      res.status(500).send({ error: `failure trying to ${direction}` });
    }
  };

  /**
   * The board on either side of one move, for replaying it on the results page
   *
   * @param {req.params.id} Id of the game
   * @param {req.params.move} Id of the move
   * @return {200 with { before, after, score }, or 404}
   */
  app.get("/v1/game/:id/move/:move", async (req, res) => {
    try {
      const move = await Move.findOne({
        _id: req.params.move,
        game: req.params.id,
      });
      if (!move?.after)
        return res
          .status(404)
          .send({ error: `no saved board for move: ${req.params.move}` });
      res.status(200).send({
        before: move.before,
        after: move.after,
        score: move.scoreAfter,
      });
    } catch (err) {
      res.status(404).send({ error: `unknown move: ${req.params.move}` });
    }
  });

  /**
   * Undo the latest move, or redo the next undone one
   *
   * @param {req.params.id} Id of the game
   * @return {200 with the new state, or 400 if there is nothing to step to}
   */
  app.put("/v1/game/:id/undo", step("undo"));
  app.put("/v1/game/:id/redo", step("redo"));

  /**
   * Create a new game
   *
   * @param {req.body.game} Type of game to be played
   * @param {req.body.color} Color of cards
   * @param {req.body.draw} Number of cards to draw
   * @return {201 with { id: ID of new game }}
   */
  app.post("/v1/game", async (req, res) => {
    if (!req.session.user)
      return res.status(401).send({ error: "unauthorized" });

    // Validate user input
    try {
      const data = await newGameSchema.validateAsync(req.body, {
        stripUnknown: true,
      });
      // Set up the new game
      let newGame = {
        owner: req.session.user._id,
        active: true,
        cards_remaining: 52,
        color: data.color,
        game: data.game,
        score: 0,
        start: Date.now(),
        winner: "",
        state: [],
      };
      switch (data.draw) {
        case "Draw 1":
          newGame.drawCount = 1;
          break;
        case "Draw 3":
          newGame.drawCount = 3;
          break;
        default:
          newGame.drawCount = 1;
      }
      console.log(newGame);
      // Generate a new initial game state
      newGame.state = initialState();
      let game = new Game(newGame);
      try {
        await game.save();
        const query = { $push: { games: game._id } };
        // Save game to user's document too
        await User.findByIdAndUpdate(req.session.user._id, query);
        res.status(201).send({ id: game._id });
      } catch (err) {
        console.log(`Game.create save failure: ${err}`);
        res.status(400).send({ error: "failure creating game" });
        // TODO: Much more error management needs to happen here
      }
    } catch (err) {
      console.log(err);
      const message = err.details[0].message;
      console.log(`Game.create validation failure: ${message}`);
      res.status(400).send({ error: message });
    }
  });

  /**
   * Fetch game information
   *
   * @param {req.params.id} Id of game to fetch
   * @return {200} Game information
   */
  app.get("/v1/game/:id", async (req, res) => {
    try {
      let game = await Game.findById(req.params.id);
      if (!game) {
        res.status(404).send({ error: `unknown game: ${req.params.id}` });
      } else {
        const state = game.state.toJSON();
        let results = filterGameForProfile(game);
        results.start = Date.parse(results.start);
        results.end = game.end ? game.end.valueOf() : null;
        results.drawCount = game.drawCount;
        results.color = game.color;
        results.cards_remaining =
          52 -
          (state.stack1.length +
            state.stack2.length +
            state.stack3.length +
            state.stack4.length);
        Object.assign(results, await history(game._id));
        // Do we need to grab the moves
        if (req.query.moves === "") {
          const query = { game: req.params.id, undone: { $ne: true } };
          const [moves, replayable] = await Promise.all([
            Move.find(query)
              .select("-before -after")
              .sort({ _id: 1 })
              .populate("user", "username"),
            Move.find({ ...query, after: { $exists: true } }).distinct("_id"),
          ]);
          const saved = new Set(replayable.map(String));
          state.moves = moves.map((move) =>
            filterMoveForResults(move, saved.has(String(move._id))),
          );
        }
        res.status(200).send(Object.assign({}, results, state));
      }
    } catch (err) {
      console.log(`Game.get failure: ${err}`);
      res.status(404).send({ error: `unknown game: ${req.params.id}` });
    }
  });

  /**
   * Make a move in a game
   *
   * @param {req.params.id} Id of game to make the move in
   * @param {req.body.cards} Cards being moved
   * @param {req.body.src} Pile the cards are moved from
   * @param {req.body.dst} Pile the cards are moved to
   * @return {200 with the new game state}
   */
  app.put("/v1/game/:id", async (req, res) => {
    if (!req.session.user)
      return res.status(401).send({ error: "unauthorized" });

    // Validate user input
    let move;
    try {
      move = await moveSchema.validateAsync(req.body, { stripUnknown: true });
    } catch (err) {
      const message = err.details[0].message;
      console.log(`Game.move validation failure: ${message}`);
      return res.status(400).send({ error: message });
    }

    try {
      const game = await Game.findById(req.params.id);
      if (!game)
        return res
          .status(404)
          .send({ error: `unknown game: ${req.params.id}` });
      // Only the owner of the game may make moves in it
      if (String(game.owner) !== String(req.session.user._id))
        return res.status(403).send({ error: "forbidden" });
      if (!game.active)
        return res.status(400).send({ error: "game is no longer active" });

      const result = validateMove(game.state, move, game.drawCount);
      if (result.error) {
        console.log(`Game.move invalid move: ${result.error}`);
        return res.status(400).send({ error: result.error });
      }

      const before = game.state.toJSON();
      const scoreBefore = game.score;
      game.score = Math.max(
        0,
        game.score + scoreMove(before, move, result.state, game.drawCount),
      );
      game.state = result.state;
      game.moves += 1;
      if (isWon(result.state)) {
        game.active = false;
        game.won = true;
        game.end = Date.now();
      }
      await game.save();
      // A new move replaces anything that was waiting to be redone
      await Move.deleteMany({ game: game._id, undone: true });
      await new Move({
        user: req.session.user._id,
        game: game._id,
        cards: move.cards.map((card) => ({ ...card, up: true })),
        src: move.src,
        dst: move.dst,
        before,
        after: result.state,
        scoreBefore,
        scoreAfter: game.score,
      }).save();
      res.status(200).send({
        ...result.state,
        score: game.score,
        moves: game.moves,
        canUndo: true,
        canRedo: false,
      });
    } catch (err) {
      if (err.name === "CastError")
        return res
          .status(404)
          .send({ error: `unknown game: ${req.params.id}` });
      console.log(`Game.move failure: ${err}`);
      res.status(500).send({ error: "failure making move" });
    }
  });

  /**
   * End a game the player has given up on
   *
   * @param {req.params.id} Id of the game to end
   * @return {200 with { active, end }}
   */
  app.put("/v1/game/:id/end", async (req, res) => {
    if (!req.session.user)
      return res.status(401).send({ error: "unauthorized" });
    try {
      const game = await Game.findById(req.params.id);
      if (!game)
        return res
          .status(404)
          .send({ error: `unknown game: ${req.params.id}` });
      if (String(game.owner) !== String(req.session.user._id))
        return res.status(403).send({ error: "forbidden" });
      if (game.active) {
        game.active = false;
        game.end = Date.now();
        await game.save();
      }
      res.status(200).send({
        active: game.active,
        end: game.end ? game.end.valueOf() : null,
      });
    } catch (err) {
      if (err.name === "CastError")
        return res
          .status(404)
          .send({ error: `unknown game: ${req.params.id}` });
      console.log(`Game.end failure: ${err}`);
      res.status(500).send({ error: "failure ending game" });
    }
  });

  // Provide end-point to request shuffled deck of cards and initial state - for testing
  app.get("/v1/cards/shuffle", (req, res) => {
    res.send(shuffleCards(false));
  });
  app.get("/v1/cards/initial", (req, res) => {
    res.send(initialState());
  });
};
