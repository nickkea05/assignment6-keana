/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router";
import {
  ErrorMessage,
  GitHubLogin,
  FormBase,
  FormLabel,
  FormInput,
  FormButton,
  FormPage,
  Muted,
  PageTitle,
  Panel,
} from "./shared.js";

const githubErrors = {
  failed: "GitHub login didn't go through. Try again.",
  unavailable: "GitHub login isn't set up on this server.",
};

export const Login = (props) => {
  let navigate = useNavigate();
  let [username, setUser] = useState("");
  let [password, setPass] = useState("");
  const [params] = useSearchParams();
  let [error, setError] = useState(githubErrors[params.get("github")] || "");

  const onSubmit = async (ev) => {
    ev.preventDefault();
    let res = await fetch("/v1/session", {
      body: JSON.stringify({
        username,
        password,
      }),
      method: "POST",
      credentials: "include",
      headers: {
        "content-type": "application/json",
      },
    });
    const data = await res.json();
    if (res.ok) {
      props.logIn(data.username);
      navigate(`/profile/${data.username}`);
    } else {
      setError(`Error: ${data.error}`);
    }
  };

  useEffect(() => {
    document.getElementById("username").focus();
  }, []);

  return (
    <FormPage>
      <Panel>
        <PageTitle>Welcome back</PageTitle>
        <Muted>Log in to pick up where you left off.</Muted>
        <ErrorMessage msg={error} hide={error === ""} />
        <GitHubLogin />
        <FormBase>
          <FormLabel htmlFor="username">Username</FormLabel>
          <FormInput
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            placeholder="Username"
            value={username}
            onChange={(ev) => setUser(ev.target.value.toLowerCase())}
          />

          <FormLabel htmlFor="password">Password</FormLabel>
          <FormInput
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="Password"
            value={password}
            onChange={(ev) => setPass(ev.target.value)}
          />
          <FormButton id="submitBtn" onClick={onSubmit}>
            Log in
          </FormButton>
        </FormBase>
      </Panel>
    </FormPage>
  );
};
