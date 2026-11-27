import { useState } from "react";

import { Excalidraw } from "@excalidraw/excalidraw";
import { API } from "@excalidraw/excalidraw/tests/helpers/api";
import {
  render,
  screen,
  fireEvent,
} from "@excalidraw/excalidraw/tests/test-utils";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { BoardSwitcher } from "../components/BoardSwitcher";
import {
  getActiveSceneStorageKeys,
  initializeBoardStorage,
} from "../data/boards";
import { LocalData } from "../data/LocalData";

const TestApp = () => {
  const [api, setAPI] = useState<ExcalidrawImperativeAPI | null>(null);
  return (
    <Excalidraw
      onExcalidrawAPI={setAPI}
      onChange={(elements, state, files) =>
        LocalData.save(elements, state, files, () => {})
      }
      renderTopLeftUI={() =>
        api && <BoardSwitcher excalidrawAPI={api} disabled={false} />
      }
    />
  );
};

describe("board switcher", () => {
  beforeEach(() => {
    LocalData.flushSave();
    localStorage.clear();
    initializeBoardStorage(localStorage);
  });

  it.each(["comments", "presentation"])(
    "closes a saved %s sidebar when switching to an older board",
    async (tab) => {
      const { container } = await render(<TestApp />);
      const storage = container.ownerDocument.defaultView!.localStorage;
      const { appState } = getActiveSceneStorageKeys();
      fireEvent.click(screen.getByRole("button", { name: "Boards" }));
      fireEvent.click(screen.getByRole("button", { name: "New board" }));
      fireEvent.change(
        screen.getByRole("textbox", { name: "New board name" }),
        {
          target: { value: "Ideas" },
        },
      );
      fireEvent.click(screen.getByRole("button", { name: "Create" }));
      storage.setItem(
        appState,
        JSON.stringify({ openSidebar: { name: "default", tab } }),
      );
      fireEvent.click(screen.getByRole("button", { name: "Boards" }));
      fireEvent.click(screen.getByRole("button", { name: "My board" }));
      expect(window.h.state.openSidebar).toBeNull();
    },
  );

  it("creates and switches boards without losing drawings or sharing undo history", async () => {
    await render(<TestApp />);
    const rectangle = API.createElement({ type: "rectangle" });
    API.setElements([rectangle]);
    fireEvent.click(screen.getByRole("button", { name: "Boards" }));
    fireEvent.click(screen.getByRole("button", { name: "New board" }));
    fireEvent.change(screen.getByRole("textbox", { name: "New board name" }), {
      target: { value: "Ideas" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create" }));
    expect(window.h.elements).toEqual([]);
    expect(API.getUndoStack()).toHaveLength(0);
    const ellipse = API.createElement({ type: "ellipse" });
    API.setElements([ellipse]);
    fireEvent.click(screen.getByRole("button", { name: "Boards" }));
    fireEvent.click(screen.getByRole("button", { name: "My board" }));
    expect(window.h.elements.map((element) => element.id)).toEqual([
      rectangle.id,
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Boards" }));
    fireEvent.click(screen.getByRole("button", { name: "Ideas" }));
    expect(window.h.elements.map((element) => element.id)).toEqual([
      ellipse.id,
    ]);
  });

  it("renames a board and requires confirmation before deleting it", async () => {
    await render(<TestApp />);
    API.setElements([API.createElement({ type: "rectangle" })]);
    fireEvent.click(screen.getByRole("button", { name: "Boards" }));
    fireEvent.click(screen.getByRole("button", { name: "Rename My board" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Board name" }), {
      target: { value: "Project" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("button", { name: "Project" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete Project" }));
    expect(window.h.elements).toHaveLength(1);
    expect(screen.getByRole("dialog")).toHaveTextContent("Project");
    expect(
      screen.getByRole("heading", { name: "Delete board?" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("button", { name: "Delete board" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Boards" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete Project" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete board" }));
    expect(window.h.elements).toEqual([]);
    expect(screen.getByRole("button", { name: "Boards" })).toHaveTextContent(
      "My board",
    );
  });
});
