/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import crypto from "node:crypto";
import mongoose from "mongoose";

const authorizeUrl = "https://github.com/login/oauth/authorize";
const tokenUrl = "https://github.com/login/oauth/access_token";
const apiUrl = "https://api.github.com";

// Where GitHub sends the user back to, which must match the OAuth app's setting
const callbackUrl = (req) =>
  process.env.GITHUB_CALLBACK_URL ||
  `${req.protocol}://${req.get("host")}/v1/auth/github/callback`;

const githubApi = async (path, token) => {
  const response = await fetch(`${apiUrl}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "kings-row",
    },
  });
  if (!response.ok) throw new Error(`GitHub ${path}: ${response.status}`);
  return response.json();
};

/**
 * Turn a GitHub login into a free username that fits our rules
 * (4-16 letters and digits)
 *
 * @param {User} User model
 * @param {login} GitHub login, which may contain dashes and run to 39 characters
 * @return {An unused username}
 */
const freeUsername = async (User, login) => {
  let base = login.replace(/[^a-z0-9]/gi, "").toLowerCase();
  if (base.length < 4) base = `gh${base}`.padEnd(4, "0");
  base = base.slice(0, 16);
  if (!(await User.exists({ username: base }))) return base;
  for (let n = 2; ; n++) {
    const name = `${base.slice(0, 16 - String(n).length)}${n}`;
    if (!(await User.exists({ username: name }))) return name;
  }
};

/**
 * Find the account for a GitHub user, linking or creating it as needed.
 * Everything comes from GitHub; the user is never asked for anything.
 *
 * @param {User} User model
 * @param {profile} GitHub /user response
 * @param {emails} GitHub /user/emails response
 * @return {The User document}
 */
const accountFor = async (User, profile, emails) => {
  const known = await User.findOne({ github_id: profile.id });
  if (known) return known;

  const primary = emails.find((e) => e.primary && e.verified);
  // A verified email that already has an account is the same person
  if (primary) {
    const native = await User.findOne({
      primary_email: primary.email.toLowerCase(),
    });
    if (native) {
      native.github_id = profile.id;
      return native.save();
    }
  }

  const [first = "", ...rest] = (profile.name || "").trim().split(/\s+/);
  return new User({
    username: await freeUsername(User, profile.login),
    primary_email:
      primary?.email ||
      `${profile.id}+${profile.login}@users.noreply.github.com`,
    first_name: first,
    last_name: rest.join(" "),
    city: profile.location || "",
    github_id: profile.id,
  }).save();
};

export default (app) => {
  const User = mongoose.model("User");

  /**
   * Start a GitHub login: send the browser to GitHub to approve the app
   *
   * @return {302 to GitHub}
   */
  app.get("/v1/auth/github", (req, res) => {
    if (!process.env.GITHUB_CLIENT_ID)
      return res.redirect("/login?github=unavailable");
    // Ties the callback to this browser, so a forged callback is refused
    req.session.oauthState = crypto.randomBytes(16).toString("hex");
    const params = new URLSearchParams({
      client_id: process.env.GITHUB_CLIENT_ID,
      redirect_uri: callbackUrl(req),
      scope: "read:user user:email",
      state: req.session.oauthState,
    });
    req.session.save(() => res.redirect(`${authorizeUrl}?${params}`));
  });

  /**
   * GitHub sends the user back here with a one-time code, which is traded
   * for a token to read their profile. Then they are logged in.
   *
   * @param {req.query.code} One-time code from GitHub
   * @param {req.query.state} Must match the state this session started with
   * @return {302 to the user's profile, or to /login on failure}
   */
  app.get("/v1/auth/github/callback", async (req, res) => {
    const { code, state } = req.query;
    const expected = req.session.oauthState;
    delete req.session.oauthState;
    if (!code || !state || state !== expected)
      return res.redirect("/login?github=failed");

    try {
      const response = await fetch(tokenUrl, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          client_id: process.env.GITHUB_CLIENT_ID,
          client_secret: process.env.GITHUB_CLIENT_SECRET,
          code,
          redirect_uri: callbackUrl(req),
        }),
      });
      const { access_token: token } = await response.json();
      if (!token) throw new Error("no access token");

      const [profile, emails] = await Promise.all([
        githubApi("/user", token),
        githubApi("/user/emails", token),
      ]);
      const user = await accountFor(User, profile, emails);

      req.session.regenerate(() => {
        req.session.user = {
          _id: user._id,
          username: user.username,
          primary_email: user.primary_email,
        };
        console.log(`Session.github success: ${user.username}`);
        req.session.save(() => res.redirect(`/profile/${user.username}`));
      });
    } catch (err) {
      console.log(`Session.github failure: ${err}`);
      res.redirect("/login?github=failed");
    }
  });
};
