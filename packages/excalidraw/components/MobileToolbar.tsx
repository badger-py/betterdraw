import { useState } from "react";
import clsx from "clsx";

import { t } from "../i18n";
import { getToolbarTools, getExtraTools } from "../toolOrder";

import DropdownMenu from "./dropdownMenu/DropdownMenu";
import { OrderedTool } from "./OrderedTool";
import { getToolShortcut, isToolButtonDisabled, TOOLS } from "./Tools";
import { DotsIcon, mermaidLogoIcon } from "./icons";

import "./ToolIcon.scss";
import "./MobileToolbar.scss";

import type { AppClassProperties, UIAppState } from "../types";

type MobileToolbarProps = {
  app: AppClassProperties;
  setAppState: React.Component<any, UIAppState>["setState"];
};

export const MobileToolbar = ({ app, setAppState }: MobileToolbarProps) => {
  const activeTool = app.state.activeTool;
  const [isOtherShapesMenuOpen, setIsOtherShapesMenuOpen] = useState(false);
  const [toolbarWidth, setToolbarWidth] = useState(0);
  // Reserve a slot for More tools; put the remaining tools in its menu.
  const visibleCount = Math.max(1, Math.floor((toolbarWidth + 4) / 40) - 1);
  const imageEnabled = app.props.UIOptions.tools?.image !== false;
  const toolbarTools = getToolbarTools(
    app.state.toolOrder,
    app.state.toolbarHiddenTools,
    imageEnabled,
  );
  const visibleTools = toolbarTools.slice(0, visibleCount);
  const extraTools = [
    ...toolbarTools.slice(visibleCount),
    ...getExtraTools(
      app.state.toolOrder,
      app.state.toolbarHiddenTools,
      imageEnabled,
    ),
  ];
  const extraToolSelected = extraTools.some((type) => type === activeTool.type);
  const extraIcon =
    extraToolSelected && activeTool.type in TOOLS
      ? TOOLS[activeTool.type as keyof typeof TOOLS].icon
      : DotsIcon;

  return (
    <div
      className="mobile-toolbar"
      ref={(div) => {
        if (div) {
          setToolbarWidth(div.getBoundingClientRect().width);
        }
      }}
    >
      {visibleTools.map((type) => (
        <OrderedTool
          key={type}
          type={type}
          app={app}
          activeTool={activeTool}
          setAppState={setAppState}
          compact
          hideShortcut
        />
      ))}
      <DropdownMenu open={isOtherShapesMenuOpen}>
        <DropdownMenu.Trigger
          className={clsx(
            "App-toolbar__extra-tools-trigger App-toolbar__extra-tools-trigger--mobile",
            {
              "App-toolbar__extra-tools-trigger--selected":
                extraToolSelected || isOtherShapesMenuOpen,
            },
          )}
          onToggle={() => {
            setIsOtherShapesMenuOpen(!isOtherShapesMenuOpen);
            setAppState({ openMenu: null, openPopup: null });
          }}
          title={t("toolBar.extraTools")}
          style={{
            width: 36,
            height: 36,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {extraIcon}
        </DropdownMenu.Trigger>
        <DropdownMenu.Content
          onClickOutside={() => setIsOtherShapesMenuOpen(false)}
          onSelect={() => setIsOtherShapesMenuOpen(false)}
          className="App-toolbar__extra-tools-dropdown"
          align="start"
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
    </div>
  );
};
