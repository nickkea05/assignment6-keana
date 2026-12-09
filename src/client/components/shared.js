/* Copyright G. Hemingway, @2026 - All rights reserved */
"use strict";

import React from "react";
import styled, { css } from "styled-components";
import { colors, ease, fonts, lift, litText, radius } from "../theme.js";

// Buttons share one shape: a solid fill standing on a darker bottom edge
const buttonBase = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5em;
  height: 40px;
  padding: 0 18px;
  border: none;
  border-radius: ${radius.control};
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  text-decoration: none;
  transition:
    background 0.18s ${ease},
    box-shadow 0.25s ${ease},
    transform 0.12s ${ease},
    opacity 0.18s;
  &:hover {
    text-decoration: none;
  }
  &:active:not(:disabled) {
    transform: translateY(1px);
    box-shadow: none;
  }
  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

export const primaryButton = css`
  ${buttonBase};
  color: ${colors.accentText} !important;
  background: ${colors.accent};
  box-shadow: ${lift.accent};
  &:hover:not(:disabled) {
    background: ${colors.accentHi};
  }
`;

export const secondaryButton = css`
  ${buttonBase};
  color: ${colors.text} !important;
  background: ${colors.raised};
  box-shadow: ${lift.control};
  &:hover:not(:disabled) {
    background: ${colors.hover};
  }
`;

export const ghostButton = css`
  ${buttonBase};
  color: ${colors.muted} !important;
  background: transparent;
  &:hover:not(:disabled) {
    color: ${colors.text} !important;
    background: ${colors.raised};
  }
`;

const ErrorBase = styled.div`
  grid-column: 1 / -1;
  color: ${colors.danger};
  display: flex;
  justify-content: center;
  padding: 0.5em 1em;
  min-height: 1.2em;
  font-size: 13px;
`;

export const ErrorMessage = ({ msg = "", hide = false }) => {
  return (
    <ErrorBase style={{ display: hide ? "none" : "inherit" }}>{msg}</ErrorBase>
  );
};

const NotifyBase = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(4, 6, 9, 0.72);
  backdrop-filter: blur(6px);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
`;

export const Panel = styled.div`
  position: relative;
  padding: 28px;
  background: ${colors.surface};
  border-radius: ${radius.panel};
  box-shadow: ${lift.panel};
`;

const NotifyBox = styled(Panel)`
  max-width: 380px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  & > p {
    margin: 0 0 20px;
    line-height: 1.5;
  }
`;

export const ModalNotify = ({ msg = "", onAccept, ...props }) => {
  return (
    <NotifyBase {...props}>
      <NotifyBox>
        <p>{msg}</p>
        {onAccept ? <FormButton onClick={onAccept}>Ok</FormButton> : null}
      </NotifyBox>
    </NotifyBase>
  );
};

export const PageTitle = styled.h2`
  font-size: 24px;
  margin-bottom: 6px;
  ${litText};
`;

export const Muted = styled.p`
  color: ${colors.muted};
  margin: 0 0 24px;
  font-size: 14px;
  line-height: 1.5;
`;

export const FormPage = styled.div`
  grid-area: main;
  display: flex;
  justify-content: center;
  padding: 24px 0;
  & > ${Panel} {
    width: 100%;
    max-width: 420px;
  }
`;

export const FormBase = styled.form`
  display: grid;
  grid-template-columns: 1fr;
  grid-auto-rows: minmax(10px, auto);
`;

export const FormLabel = styled.label`
  margin-top: 16px;
  margin-bottom: 6px;
  color: ${colors.muted};
  font-size: 13px;
  font-weight: 500;
`;

export const FormInput = styled.input`
  width: 100%;
  height: 42px;
  padding: 0 14px;
  color: ${colors.text};
  background: ${colors.well};
  border: none;
  border-radius: ${radius.control};
  box-shadow: ${lift.well};
  outline: none;
  font-size: 14px;
  transition: box-shadow 0.2s ${ease};
  &:hover {
    box-shadow: inset 0 0 0 2px ${colors.hover};
  }
  &:focus {
    box-shadow:
      inset 0 0 0 2px ${colors.accent},
      0 0 0 4px ${colors.accentSoft};
  }
  &::placeholder {
    color: ${colors.faint};
  }
`;

export const FormButton = styled.button`
  ${primaryButton};
  min-width: 140px;
  form > & {
    margin-top: 24px;
    height: 44px;
  }
`;

export const SecondaryButton = styled.button`
  ${secondaryButton};
`;

const GitHubLink = styled.a`
  ${secondaryButton};
  width: 100%;
  height: 44px;
  margin-top: 4px;
`;

const OrRule = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 20px 0 4px;
  color: ${colors.faint};
  font-size: 12px;
  &::before,
  &::after {
    content: "";
    flex: 1;
    height: 1px;
    background: ${colors.line};
  }
`;

const GitHubMark = () => (
  <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true">
    <path
      fill="currentColor"
      d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
    />
  </svg>
);

/**
 * Log in or register through GitHub, with a divider before the form
 */
export const GitHubLogin = ({ label = "Continue with GitHub" }) => (
  <>
    <GitHubLink id="githubBtn" href="/v1/auth/github">
      <GitHubMark />
      {label}
    </GitHubLink>
    <OrRule>or</OrRule>
  </>
);

export const FormSelect = styled.select`
  height: 42px;
  padding: 0 12px;
  color: ${colors.text};
  background: ${colors.well};
  border: none;
  border-radius: ${radius.control};
  box-shadow: ${lift.well};
`;

export const FormHeader = styled.h2`
  grid-column: 1 / -1;
`;

export const Chip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 12px;
  color: ${colors.muted};
  background: ${colors.raised};
  border-radius: ${radius.pill};
  font-size: 12px;
  font-weight: 500;
  & > b {
    color: ${colors.text};
    font-family: ${fonts.mono};
    font-weight: 500;
  }
`;

export const LiveDot = styled.i`
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: ${colors.live};
  box-shadow: 0 0 0 3px rgba(47, 214, 138, 0.18);
`;

export const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  & th {
    padding: 10px 12px;
    color: ${colors.faint};
    font-size: 12px;
    font-weight: 500;
    text-align: left;
    border-bottom: 1px solid ${colors.border};
  }
  & td {
    padding: 12px;
    border-bottom: 1px solid ${colors.border};
  }
  & tbody tr:last-child td {
    border-bottom: none;
  }
  & tbody tr {
    transition: background 0.15s;
  }
  & tbody tr:hover {
    background: rgba(255, 255, 255, 0.02);
  }
  & .mono {
    font-family: ${fonts.mono};
    font-size: 13px;
    color: ${colors.muted};
  }
`;

export const InfoBlock = styled.div`
  display: grid;
  grid-template-columns: auto 1fr;
  grid-template-rows: auto;
  grid-template-areas: "labels info";
  column-gap: 24px;
  font-size: 14px;
`;

export const InfoData = styled.div`
  display: flex;
  flex-direction: column;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  & > p {
    margin: 6px 0;
  }
`;

export const InfoLabels = styled(InfoData)`
  color: ${colors.faint};
`;

export const ShortP = styled.p`
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
`;

// Section heading and checklist rows shared by the lobby and the game screen
export const SectionHead = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 20px;
  & > div > h2 {
    font-size: 22px;
    letter-spacing: -0.03em;
  }
  & > div > p {
    margin-top: 4px;
    color: ${colors.muted};
    font-size: 14px;
  }
`;

export const CheckList = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid ${colors.line};
`;

export const CheckRow = styled.li`
  display: grid;
  grid-template-columns: 220px 1fr auto;
  align-items: center;
  gap: 4px 24px;
  padding: 16px 4px;
  border-bottom: 1px solid ${colors.line};
  @media (max-width: 700px) {
    grid-template-columns: 1fr;
  }
  & > h3 {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
    font-weight: 600;
    letter-spacing: -0.01em;
  }
  & > h3 > svg {
    flex-shrink: 0;
    color: ${colors.accent};
  }
  & > p {
    color: ${colors.muted};
    font-size: 14px;
    line-height: 1.55;
  }
`;
