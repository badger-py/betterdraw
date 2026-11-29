import { API } from "@excalidraw/excalidraw/tests/helpers/api";
import {
  render,
  screen,
  fireEvent,
  within,
  toggleMenu,
  mockBoundingClientRect,
  restoreOriginalGetBoundingClientRect,
} from "@excalidraw/excalidraw/tests/test-utils";
import { vi } from "vitest";

import ExcalidrawApp from "../App";
import { appJotaiStore } from "../app-jotai";
import { collabAPIAtom } from "../collab/Collab";

describe("editor UI", () => {
  beforeAll(() => {
    mockBoundingClientRect({ width: 1440, height: 900 });
  });

  afterAll(restoreOriginalGetBoundingClientRect);
  beforeEach(() => appJotaiStore.set(collabAPIAtom, null));
  afterEach(() => vi.unstubAllEnvs());

  it("disables board sharing and keeps local export available by default", async () => {
    vi.stubEnv("VITE_APP_DISABLE_BOARD_SHARING", undefined);
    const { container } = await render(<ExcalidrawApp />);

    expect(appJotaiStore.get(collabAPIAtom)).toBeNull();
    expect(container.querySelector(".collab-button")).toBeNull();
    expect(screen.queryByText("Live collaboration...")).toBeNull();

    toggleMenu(container);
    expect(screen.queryByTestId("collab-button")).toBeNull();
    toggleMenu(container);

    API.updateScene({ appState: { openDialog: { name: "commandPalette" } } });
    const search = screen.getByPlaceholderText(/search menus, commands/i);
    fireEvent.change(search, { target: { value: "share" } });
    expect(screen.queryByText(/^share$/i)).toBeNull();
    expect(screen.queryByText("Live collaboration...")).toBeNull();

    API.updateScene({ appState: { openDialog: { name: "jsonExport" } } });
    expect(screen.getByRole("button", { name: "Save to file" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Export to Link" })).toBeNull();
  });

  it("keeps the current board when following a sharing link with sharing disabled", async () => {
    vi.stubEnv("VITE_APP_DISABLE_BOARD_SHARING", "true");
    const { container } = await render(<ExcalidrawApp />);
    const ownerWindow = container.ownerDocument.defaultView!;
    const { history, location, HashChangeEvent, h } = ownerWindow;
    const originalURL = location.href;
    const rectangle = API.createElement({ type: "rectangle" });
    API.updateScene({ elements: [rectangle] });

    try {
      for (const hash of [
        "#room=room,abcdefghijklmnopqrstuv",
        "#json=board,key",
      ]) {
        const oldURL = location.href;
        history.replaceState(null, "", hash);
        fireEvent(
          ownerWindow,
          new HashChangeEvent("hashchange", { oldURL, newURL: location.href }),
        );

        expect(h.state.isLoading).toBe(false);
        expect(h.elements).toEqual([
          expect.objectContaining({ id: rectangle.id }),
        ]);
      }
    } finally {
      history.replaceState(null, "", originalURL);
    }
  });

  it("shows drawing actions and exports without promotional links", async () => {
    vi.stubEnv("VITE_APP_DISABLE_BOARD_SHARING", "false");
    const { container } = await render(<ExcalidrawApp />);
    const promotionalText = /excalidraw\+|sign up|sign in/i;

    expect(container.querySelector(".collab-button")).toBeVisible();
    expect(container.querySelector(".welcome-screen-center")).toBeVisible();
    expect(screen.queryByText(promotionalText)).toBeNull();

    const moreTools = screen.getByTitle("More tools");
    fireEvent.click(moreTools);
    expect(screen.getByTestId("toolbar-mermaid")).toBeVisible();
    expect(screen.queryByText(/text to diagram|wireframe to code/i)).toBeNull();
    fireEvent.click(moreTools);

    toggleMenu(container);
    const menu = screen.getByTestId("dropdown-menu");
    expect(within(menu).getByTestId("json-export-button")).toBeVisible();
    expect(within(menu).queryByText(promotionalText)).toBeNull();
    expect(
      within(menu).queryByRole("menuitem", { name: /github|discord|^x$/i }),
    ).toBeNull();
    toggleMenu(container);

    API.updateScene({ appState: { openDialog: { name: "commandPalette" } } });
    expect(
      screen.getByPlaceholderText(/search menus, commands/i),
    ).toBeVisible();
    expect(
      screen.queryByText(
        /excalidraw\+|sign up|github|discord|youtube|text to diagram|wireframe to code/i,
      ),
    ).toBeNull();

    API.updateScene({ appState: { openDialog: { name: "jsonExport" } } });
    expect(screen.getByRole("button", { name: "Save to file" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Export to Link" }),
    ).toBeVisible();
    expect(screen.queryByText(promotionalText)).toBeNull();
  });
});
