import clsx from "clsx";
import { useState } from "react";

import { t } from "../i18n";
import { getToolbarTools, getExtraTools } from "../toolOrder";

import { useEditorInterface, useStylesPanelMode } from "./App";
import { HintViewer } from "./HintViewer";
import { Island } from "./Island";
import { LockButton } from "./LockButton";
import { PenModeButton } from "./PenModeButton";
import Stack from "./Stack";
import DropdownMenu from "./dropdownMenu/DropdownMenu";
import { mermaidLogoIcon, DotsIcon } from "./icons";
import { getToolShortcut, isToolButtonDisabled, TOOLS } from "./Tools";
import { OrderedTool } from "./OrderedTool";

import type {
  AppClassProperties,
  AppProps,
  AppState,
  UIAppState,
} from "../types";

const ExtraToolsDropdown = ({
  app,
  activeTool,
  setAppState,
  UIOptions,
}: {
  app: AppClassProperties;
  activeTool: UIAppState["activeTool"];
  setAppState: React.Component<any, AppState>["setState"];
  UIOptions: AppProps["UIOptions"];
}) => {
  const [isExtraToolsMenuOpen, setIsExtraToolsMenuOpen] = useState(false);
  const extraTools = getExtraTools(
    app.state.toolOrder,
    app.state.toolbarHiddenTools,
    UIOptions.tools?.image !== false,
  );
  const extraToolSelected =
    extraTools.some((type) => type === activeTool.type) &&
    !(activeTool.type === "laser" && app.props.isCollaborating);

  return (
    <DropdownMenu open={isExtraToolsMenuOpen}>
      <DropdownMenu.Trigger
        className={clsx("App-toolbar__extra-tools-trigger", {
          "App-toolbar__extra-tools-trigger--selected": extraToolSelected,
        })}
        onToggle={() => {
          setIsExtraToolsMenuOpen(!isExtraToolsMenuOpen);
          setAppState({ openMenu: null, openPopup: null });
        }}
        title={t("toolBar.extraTools")}
      >
        {extraToolSelected && activeTool.type in TOOLS
          ? TOOLS[activeTool.type as keyof typeof TOOLS].icon
          : DotsIcon}
      </DropdownMenu.Trigger>
      <DropdownMenu.Content
        onClickOutside={() => setIsExtraToolsMenuOpen(false)}
        onSelect={() => setIsExtraToolsMenuOpen(false)}
        className="App-toolbar__extra-tools-dropdown"
      >
        {extraTools.map((type) => (
          <DropdownMenu.Item
            key={type}
            onSelect={() => app.setActiveTool({ type })}
            icon={<>{TOOLS[type].icon}</>}
            shortcut={getToolShortcut(type, app)}
            data-testid={`toolbar-${type}`}
            selected={activeTool.type === type}
            disabled={isToolButtonDisabled(app, type)}
          >
            {t(`toolBar.${type}`)}
          </DropdownMenu.Item>
        ))}
        <DropdownMenu.Item
          onSelect={() => app.setOpenDialog({ name: "mermaid" })}
          icon={mermaidLogoIcon}
          data-testid="toolbar-mermaid"
        >
          {t("toolBar.mermaidToExcalidraw")}
        </DropdownMenu.Item>
      </DropdownMenu.Content>
    </DropdownMenu>
  );
};

/** the main (desktop/tablet) toolbar island */
export const Toolbar = ({
  app,
  appState,
  setAppState,
  UIOptions,
  onPenModeToggle,
  onLockToggle,
  heading,
}: {
  app: AppClassProperties;
  appState: UIAppState;
  setAppState: React.Component<any, AppState>["setState"];
  UIOptions: AppProps["UIOptions"];
  onPenModeToggle: AppClassProperties["togglePenMode"];
  onLockToggle: () => void;
  heading: React.ReactNode;
}) => {
  const editorInterface = useEditorInterface();
  const isCompactStylesPanel = useStylesPanelMode() === "compact";

  const activeTool = appState.activeTool;

  return (
    <Island
      padding={1}
      className={clsx("App-toolbar", {
        "zen-mode": appState.zenModeEnabled,
        "App-toolbar--compact": isCompactStylesPanel,
      })}
      data-viewport-ui="top"
    >
      <HintViewer
        appState={appState}
        isMobile={editorInterface.formFactor === "phone"}
        editorInterface={editorInterface}
        app={app}
      />
      {heading}
      <Stack.Row gap={isCompactStylesPanel ? 0.5 : 1}>
        {/* in compact UI the pen mode button is rendered as a separate
            floating button below the compact actions menu */}
        {!isCompactStylesPanel && (
          <PenModeButton
            checked={appState.penMode}
            onChange={() => onPenModeToggle(null)}
            title={t("toolBar.penMode")}
            penDetected={appState.penDetected}
          />
        )}
        {app.props.activeTool == null && (
          <>
            <LockButton
              checked={appState.activeTool.locked}
              onChange={onLockToggle}
              title={t("toolBar.lock")}
              // the active tool — including its lock state — is host-controlled
              disabled={app.props.activeTool != null}
            />

            <div
              className="App-toolbar__divider"
              style={{ marginRight: "0.25rem" }}
            />
          </>
        )}

        {getToolbarTools(
          appState.toolOrder,
          appState.toolbarHiddenTools,
          UIOptions.tools?.image !== false,
        ).map((type) => (
          <OrderedTool
            key={type}
            type={type}
            app={app}
            activeTool={activeTool}
            setAppState={setAppState}
            compact={isCompactStylesPanel}
          />
        ))}

        <div
          className="App-toolbar__divider"
          style={{ marginLeft: "0.25rem" }}
        />

        <ExtraToolsDropdown
          app={app}
          activeTool={activeTool}
          setAppState={setAppState}
          UIOptions={UIOptions}
        />
      </Stack.Row>
    </Island>
  );
};
