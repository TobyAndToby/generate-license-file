import styled from "@emotion/styled";
import React, { FC, useSyncExternalStore } from "react";
import Toggle from "react-toggle";
import "react-toggle/style.css";

export const useTypeScriptSnippets = () => {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
};

const TypeScriptToggle: FC = () => {
  const showTypeScript = useTypeScriptSnippets();

  return (
    <form>
      <Label htmlFor="show-typescript">
        <LabelText>Language:</LabelText>
        <Toggle
          id="show-typescript"
          icons={{
            checked: <Language color="white">TS</Language>,
            unchecked: <Language color="black">JS</Language>,
          }}
          checked={showTypeScript}
          onChange={e => setShowTypeScript(e.target.checked)}
        />
      </Label>
    </form>
  );
};
export default TypeScriptToggle;

const storageKey = "showTypeScript";

const listeners = new Set<() => void>();

/** Holds the choice for this page only, when the browser refuses to store it. */
let unsavedValue: boolean | undefined;

const setShowTypeScript = (value: boolean) => {
  try {
    localStorage.setItem(storageKey, String(value));
    unsavedValue = undefined;
  } catch {
    unsavedValue = value;
  }

  for (const listener of listeners) {
    listener();
  }
};

// The "storage" event only fires for changes made in other tabs, so this tab's listeners are also tracked here.
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

const getSnapshot = () => {
  if (unsavedValue !== undefined) {
    return unsavedValue;
  }

  try {
    return localStorage.getItem(storageKey) !== "false";
  } catch {
    return true;
  }
};

const getServerSnapshot = () => true;

const Label = styled.label`
  display: flex;
  align-items: center;

  .react-toggle-track {
    background-color: #fcd93c !important;
  }

  .react-toggle-thumb {
    border-color: #fcd93c;
  }

  .react-toggle--checked .react-toggle-track {
    background-color: #337bc2 !important;
  }

  .react-toggle--checked .react-toggle-thumb {
    border-color: #337bc2;
  }

  .react-toggle-track-check,
  .react-toggle-track-x {
    margin: 0;
    height: 100%;
    display: grid;
    align-content: center;
  }

  .react-toggle--focus .react-toggle-thumb {
    box-shadow: 0px 0px 2px 3px #c7ab2f;
  }

  .react-toggle--checked.react-toggle--focus .react-toggle-thumb {
    box-shadow: 0px 0px 2px 3px #214e7a;
  }

  .react-toggle-thumb {
    background-color: var(--ifm-hero-background-color);
  }
`;

const LabelText = styled.span`
  margin-right: 0.5em;
  font-weight: bold;
  font-size: 1.3em;
`;

interface LanguageProps {
  color: "white" | "black";
}

const Language = styled.span<LanguageProps>`
  color: ${({ color }) => color};
  display: inline-block;
  font-weight: 600;
  font-family: "Arial";
  font-size: 14px;
  padding-top: 2px;
`;
