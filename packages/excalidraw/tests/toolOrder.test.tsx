import {
  clearAppStateForLocalStorage,
  cleanAppStateForExport,
} from "../appState";
import { restoreAppState } from "../data/restore";
import { Excalidraw } from "../index";
import {
  DEFAULT_TOOL_ORDER,
  ALL_TOOLBAR_TOOLS,
  DEFAULT_HIDDEN_TOOLS,
  getToolbarTools,
} from "../toolOrder";

import { findShapeByKey, getToolNumericKey } from "../components/Tools";

import { API } from "./helpers/api";
import { Keyboard } from "./helpers/ui";

import { fireEvent, render, waitFor } from "./test-utils";

const toolbarOrder = (container: HTMLElement) =>
  Array.from(
    container.querySelectorAll(".App-toolbar [data-testid^='toolbar-']"),
  )
    .map((node) => node.getAttribute("data-testid")!.replace("toolbar-", ""))
    .filter((type) => type !== "lock");

describe("tool order", () => {
  it("persists the preference locally without exporting it into drawings", () => {
    const toolOrder = [...ALL_TOOLBAR_TOOLS].reverse();
    const toolbarHiddenTools = [
      ...DEFAULT_HIDDEN_TOOLS.filter((type) => type !== "laser"),
      "text" as const,
    ];
    const stored = clearAppStateForLocalStorage({
      toolOrder,
      toolbarHiddenTools,
    });
    expect(restoreAppState(stored, null).toolOrder).toEqual(toolOrder);
    expect(restoreAppState(stored, null).toolbarHiddenTools).toEqual(
      toolbarHiddenTools,
    );
    const exported = cleanAppStateForExport({ toolOrder, toolbarHiddenTools });
    expect(exported).not.toHaveProperty("toolOrder");
    expect(exported).not.toHaveProperty("toolbarHiddenTools");
  });

  it("restores malformed and incomplete orders without losing tools", () => {
    expect(
      restoreAppState(
        { toolOrder: ["text", "text", "invalid", null] } as any,
        null,
      ).toolOrder,
    ).toEqual([
      "hand",
      "text",
      ...ALL_TOOLBAR_TOOLS.filter((type) => type !== "text" && type !== "hand"),
    ]);
    expect(restoreAppState({ toolOrder: null } as any, null).toolOrder).toEqual(
      ALL_TOOLBAR_TOOLS,
    );
  });

  it("reorders the toolbar from Preferences and resets to the default", async () => {
    const { container, getByText, getByRole } = await render(<Excalidraw />);
    expect(toolbarOrder(container)).toEqual(DEFAULT_TOOL_ORDER);
    fireEvent.click(container.querySelector(".main-menu-trigger")!);
    fireEvent.keyDown(getByText("Preferences"), { key: "ArrowRight" });
    await waitFor(() => expect(getByText("Tool order")).toBeInTheDocument());
    fireEvent.keyDown(getByText("Tool order"), { key: "ArrowRight" });
    await waitFor(() =>
      expect(
        getByRole("menuitem", { name: "Move Draw up" }),
      ).toBeInTheDocument(),
    );
    expect(
      getByRole("menuitem", { name: "Move Hand (panning tool) up" }),
    ).toBeDisabled();
    fireEvent.click(getByRole("menuitem", { name: "Move Draw up" }));
    expect(toolbarOrder(container)).toEqual([
      "hand",
      "freedraw",
      "selection",
      ...DEFAULT_TOOL_ORDER.slice(3),
    ]);
    expect(window.h.state.toolOrder[1]).toBe("freedraw");
    fireEvent.click(getByRole("menuitem", { name: "Reset tool order" }));
    expect(toolbarOrder(container)).toEqual(DEFAULT_TOOL_ORDER);
  });

  it("migrates old orders with Hand at the beginning", () => {
    const restored = restoreAppState(
      { toolOrder: DEFAULT_TOOL_ORDER.slice(1) },
      null,
    );
    expect(
      getToolbarTools(restored.toolOrder, restored.toolbarHiddenTools),
    ).toEqual(DEFAULT_TOOL_ORDER);
  });

  it("moves tools in and out of More tools and resets their placement", async () => {
    const { container, getByText, getByRole, getByTestId } = await render(
      <Excalidraw />,
    );
    fireEvent.click(container.querySelector(".main-menu-trigger")!);
    fireEvent.keyDown(getByText("Preferences"), { key: "ArrowRight" });
    await waitFor(() => expect(getByText("Tool order")).toBeInTheDocument());
    fireEvent.keyDown(getByText("Tool order"), { key: "ArrowRight" });
    await waitFor(() =>
      expect(
        getByRole("menuitem", { name: "Add Laser pointer to toolbar" }),
      ).toBeInTheDocument(),
    );
    fireEvent.click(
      getByRole("menuitem", { name: "Add Laser pointer to toolbar" }),
    );
    expect(toolbarOrder(container)).toEqual([...DEFAULT_TOOL_ORDER, "laser"]);
    fireEvent.click(getByRole("menuitem", { name: "Move Text to More tools" }));
    expect(toolbarOrder(container)).not.toContain("text");
    fireEvent.click(
      getByRole("menuitem", { name: "Add Lasso selection to toolbar" }),
    );
    expect(toolbarOrder(container)).toContain("lasso");

    // Close the nested menus and activate the newly promoted tool.
    fireEvent.keyDown(getByRole("menuitem", { name: "Reset tool order" }), {
      key: "Escape",
    });
    fireEvent.click(getByTestId("toolbar-laser"));
    expect(window.h.state.activeTool.type).toBe("laser");
    fireEvent.click(
      container.querySelector(".App-toolbar__extra-tools-trigger")!,
    );
    expect(getByTestId("toolbar-text")).toBeInTheDocument();
    expect(
      container.querySelectorAll('[data-testid="toolbar-laser"]'),
    ).toHaveLength(1);
    fireEvent.click(getByTestId("toolbar-text"));
    expect(window.h.state.activeTool.type).toBe("text");

    fireEvent.click(container.querySelector(".main-menu-trigger")!);
    fireEvent.keyDown(getByText("Preferences"), { key: "ArrowRight" });
    await waitFor(() => expect(getByText("Tool order")).toBeInTheDocument());
    fireEvent.keyDown(getByText("Tool order"), { key: "ArrowRight" });
    await waitFor(() =>
      expect(
        getByRole("menuitem", { name: "Reset tool order" }),
      ).toBeInTheDocument(),
    );
    fireEvent.click(getByRole("menuitem", { name: "Reset tool order" }));
    expect(toolbarOrder(container)).toEqual(DEFAULT_TOOL_ORDER);
    expect(window.h.state.toolbarHiddenTools).toEqual(DEFAULT_HIDDEN_TOOLS);
  });

  it("uses the saved order on mobile and keeps overflow tools accessible", async () => {
    const toolOrder = [
      "laser" as const,
      ...DEFAULT_TOOL_ORDER.slice().reverse(),
    ];
    const toolbarHiddenTools = DEFAULT_HIDDEN_TOOLS.filter(
      (type) => type !== "laser",
    );
    const { container } = await render(
      <Excalidraw
        UIOptions={{ getFormFactor: () => "phone" }}
        initialData={{ appState: { toolOrder, toolbarHiddenTools } }}
      />,
    );
    fireEvent.resize(container.ownerDocument.defaultView!);
    await waitFor(() =>
      expect(container.querySelector(".mobile-toolbar")).not.toBeNull(),
    );
    const toolbar = container.querySelector(".mobile-toolbar")!;
    expect(toolbar).not.toBeNull();
    const visibleTools = Array.from(
      toolbar.querySelectorAll("[data-testid^='toolbar-']"),
    ).map((node) => node.getAttribute("data-testid")!.replace("toolbar-", ""));
    expect(visibleTools.length).toBeGreaterThan(0);
    expect(visibleTools).toEqual(toolOrder.slice(0, visibleTools.length));
    fireEvent.click(
      toolbar.querySelector(".App-toolbar__extra-tools-trigger")!,
    );
    for (const type of toolOrder.slice(visibleTools.length)) {
      expect(
        container.querySelector(`[data-testid="toolbar-${type}"]`),
      ).not.toBeNull();
    }
  });

  it("matches numeric shortcuts and badges to the default toolbar positions", async () => {
    const { getByTestId } = await render(<Excalidraw handleKeyboardGlobally />);
    for (const [index, type] of DEFAULT_TOOL_ORDER.entries()) {
      const key = String(index + 1);
      const button = getByTestId(`toolbar-${type}`);
      expect(button.querySelector(".ToolIcon__keybinding")?.textContent).toBe(
        key,
      );
      expect(button.getAttribute("aria-keyshortcuts")).toContain(key);
      expect(button.title).toContain(key);
      Keyboard.keyPress(key);
      expect(window.h.state.activeTool.type).toBe(type);
    }
    expect(findShapeByKey("0", window.h.app)).toBeNull();
    // Hidden tools retain their letter shortcuts without stealing number keys.
    expect(getToolNumericKey("rectangle", window.h.app)).toBeUndefined();
    Keyboard.keyPress("r");
    expect(window.h.state.activeTool.type).toBe("rectangle");
  });

  it("updates number keys after reordering and changing toolbar membership", async () => {
    const { getByTestId } = await render(<Excalidraw handleKeyboardGlobally />);
    const toolOrder = [
      "laser" as const,
      ...ALL_TOOLBAR_TOOLS.filter((type) => type !== "laser"),
    ];
    API.setAppState({
      toolOrder,
      toolbarHiddenTools: DEFAULT_HIDDEN_TOOLS.filter(
        (type) => type !== "laser",
      ),
    });
    expect(getByTestId("toolbar-laser").getAttribute("aria-keyshortcuts")).toBe(
      "K or 1",
    );
    Keyboard.keyPress("1");
    expect(window.h.state.activeTool.type).toBe("laser");
    Keyboard.keyPress("0");
    expect(window.h.state.activeTool.type).toBe("eraser");

    API.setAppState({ toolbarHiddenTools: [...DEFAULT_HIDDEN_TOOLS, "hand"] });
    expect(
      getByTestId("toolbar-selection").getAttribute("aria-keyshortcuts"),
    ).toBe("V or 1");
    Keyboard.keyPress("1");
    expect(window.h.state.activeTool.type).toBe("selection");
    expect(findShapeByKey("0", window.h.app)).toBeNull();
  });

  it("numbers separate selection tools and skips disabled image tools", async () => {
    await render(
      <Excalidraw
        handleKeyboardGlobally
        UIOptions={{ tools: { image: false } }}
        initialData={{
          appState: {
            toolOrder: [
              "image",
              "selection",
              "lasso",
              ...ALL_TOOLBAR_TOOLS.filter(
                (type) =>
                  type !== "image" && type !== "selection" && type !== "lasso",
              ),
            ],
            toolbarHiddenTools: [],
            preferredSelectionTool: { type: "lasso", initialized: true },
          },
        }}
      />,
    );
    Keyboard.keyPress("1");
    expect(window.h.state.activeTool.type).toBe("selection");
    Keyboard.keyPress("2");
    expect(window.h.state.activeTool.type).toBe("lasso");
    expect(getToolNumericKey("image", window.h.app)).toBeUndefined();
    expect(getToolNumericKey("bucketfill", window.h.app)).toBeUndefined();
  });

  it("shows the current number shortcuts in the help dialog", async () => {
    const { container } = await render(<Excalidraw />);
    API.setAppState({ openDialog: { name: "help" } });
    await waitFor(() =>
      expect(
        container.ownerDocument.querySelector(".HelpDialog"),
      ).not.toBeNull(),
    );
    const rows = Array.from(
      container.ownerDocument.querySelectorAll(".HelpDialog__shortcut"),
    );
    const keysFor = (label: string) =>
      Array.from(
        rows
          .find((row) => row.firstElementChild?.textContent === label)!
          .querySelectorAll("kbd"),
      ).map((key) => key.textContent);
    expect(keysFor("Selection")).toEqual(["V", "2"]);
    expect(keysFor("Rectangle")).toEqual(["R"]);
    expect(keysFor("Text")).toEqual(["T", "4"]);
  });

  it("keeps disabled image tools out of both placements", async () => {
    const { container } = await render(
      <Excalidraw
        UIOptions={{ tools: { image: false } }}
        initialData={{
          appState: {
            toolbarHiddenTools: DEFAULT_HIDDEN_TOOLS.filter(
              (type) => type !== "image",
            ),
          },
        }}
      />,
    );
    expect(toolbarOrder(container)).not.toContain("image");
    fireEvent.click(
      container.querySelector(".App-toolbar__extra-tools-trigger")!,
    );
    expect(container.querySelector('[data-testid="toolbar-image"]')).toBeNull();
  });

  it("keeps secondary tools available in More tools", async () => {
    const { container, getByTestId } = await render(<Excalidraw />);
    fireEvent.click(
      container.querySelector(".App-toolbar__extra-tools-trigger")!,
    );
    fireEvent.click(getByTestId("toolbar-rectangle"));
    expect(window.h.state.activeTool.type).toBe("rectangle");
  });
});
