/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React, { useState, useEffect } from "react";
import { NavLink, useParams } from "react-router";
import styled from "styled-components";
import { GravHash } from "./header.js";
import { GameList } from "./game-list.js";
import {
  ErrorMessage,
  InfoBlock,
  InfoData,
  InfoLabels,
  Panel,
  ShortP,
  secondaryButton,
} from "./shared.js";
import { colors, fonts, litText } from "../theme.js";

const ProfileBlockBase = styled(Panel)`
  display: grid;
  grid-template-columns: auto;
  grid-template-areas: "pic" "profile";
  gap: 1.5em;
  align-items: center;

  @media (min-width: 600px) {
    grid-template-columns: auto 1fr auto;
    grid-template-areas: "pic profile edit";
  }
`;

const ProfileImage = styled.img`
  grid-area: pic;
  width: 104px;
  height: 104px;
  border-radius: 50%;
  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.1),
    0 0 0 6px rgba(255, 255, 255, 0.03),
    0 12px 28px -10px rgba(0, 0, 0, 0.8);
`;

const ProfileName = styled.div`
  & > h2 {
    font-size: 26px;
    ${litText};
  }
  & > p {
    margin: 4px 0 12px;
    color: ${colors.muted};
    font-family: ${fonts.mono};
    font-size: 13px;
  }
`;

const ProfileBlock = (props) => {
  return (
    <ProfileBlockBase>
      <ProfileImage src={GravHash(props.primary_email, 208)} />
      <div style={{ gridArea: "profile", minWidth: 0 }}>
        <ProfileName>
          <h2>
            {props.first_name} {props.last_name}
          </h2>
          <p>@{props.username}</p>
        </ProfileName>
        <InfoBlock>
          <InfoLabels>
            <p>City</p>
            <p>Email</p>
          </InfoLabels>
          <InfoData>
            <ShortP>{props.city || "—"}</ShortP>
            <ShortP>{props.primary_email}</ShortP>
          </InfoData>
        </InfoBlock>
      </div>
      <EditLink show={props.isUser} />
    </ProfileBlockBase>
  );
};

const EditLinkBase = styled(NavLink)`
  ${secondaryButton};
  grid-area: edit;
  align-self: start;
  height: 36px;
`;

const EditLink = ({ show }) =>
  show ? (
    <EditLinkBase id="editLink" to="/edit">
      Edit profile
    </EditLinkBase>
  ) : null;

const ProfileBase = styled.div`
  grid-area: main;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 8px 24px 40px;
`;

export const Profile = (props) => {
  const { username } = useParams();
  let [state, setState] = useState({
    username: "",
    first_name: "",
    last_name: "",
    primary_email: "",
    city: "",
    games: [],
    error: "",
  });

  const fetchUser = (username) => {
    fetch(`/v1/user/${username}`)
      .then((res) => res.json())
      .then((data) => {
        setState(data);
      })
      .catch((err) => console.log(err));
  };

  useEffect(() => {
    fetchUser(username);
  }, [username]);

  // Is the logged-in user viewing their own profile
  const isUser = state.username === props.currentUser;
  return (
    <ProfileBase>
      <ErrorMessage msg={state.error} hide={true} />
      <ProfileBlock {...state} isUser={isUser} />
      <GameList toCreateGame={isUser} games={state.games} />
    </ProfileBase>
  );
};
