"use strict";

import React, { useState } from "react";
import styled from "styled-components";
import { useNavigate } from "react-router";
import {
  ErrorMessage,
  FormBase,
  FormButton,
  FormInput,
  FormLabel,
  FormPage,
  Muted,
  PageTitle,
  Panel,
  SecondaryButton,
} from "./shared.js";

const Buttons = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 24px;
  & > button {
    height: 44px;
  }
`;

/**
 * Edit the logged-in user's name and city
 *
 * @param {user} The logged-in user, to prefill the form
 * @param {onSaved} Called after the server accepts the change, to refresh the app's copy
 */
export const Edit = ({ user, onSaved }) => {
  const navigate = useNavigate();
  const [state, setState] = useState({
    first_name: user.first_name || "",
    last_name: user.last_name || "",
    city: user.city || "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const onChange = (ev) => {
    setError("");
    setState({ ...state, [ev.target.name]: ev.target.value });
  };

  const onSubmit = async (ev) => {
    ev.preventDefault();
    setSaving(true);
    const res = await fetch("/v1/user", {
      method: "PUT",
      body: JSON.stringify(state),
      credentials: "include",
      headers: { "content-type": "application/json" },
    });
    if (res.ok) {
      await onSaved();
      navigate(`/profile/${user.username}`);
    } else {
      const data = await res.json().catch(() => ({}));
      setError(`Error: ${data.error || "could not save"}`);
      setSaving(false);
      if (res.status === 401) navigate("/login");
    }
  };

  return (
    <FormPage>
      <Panel>
        <PageTitle>Edit profile</PageTitle>
        <Muted>Your username and email stay the same.</Muted>
        <ErrorMessage msg={error} hide={error === ""} />
        <FormBase onSubmit={onSubmit}>
          <FormLabel htmlFor="first_name">First name</FormLabel>
          <FormInput
            id="first_name"
            name="first_name"
            value={state.first_name}
            onChange={onChange}
            autoFocus
          />
          <FormLabel htmlFor="last_name">Last name</FormLabel>
          <FormInput
            id="last_name"
            name="last_name"
            value={state.last_name}
            onChange={onChange}
          />
          <FormLabel htmlFor="city">City</FormLabel>
          <FormInput
            id="city"
            name="city"
            value={state.city}
            onChange={onChange}
          />
          <Buttons>
            <SecondaryButton
              type="button"
              onClick={() => navigate(`/profile/${user.username}`)}
            >
              Cancel
            </SecondaryButton>
            <FormButton id="saveBtn" type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </FormButton>
          </Buttons>
        </FormBase>
      </Panel>
    </FormPage>
  );
};
