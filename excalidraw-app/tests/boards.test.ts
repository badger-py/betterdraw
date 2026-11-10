import { getDefaultAppState } from "@excalidraw/excalidraw/appState";
import { API } from "@excalidraw/excalidraw/tests/helpers/api";
import { createStore, get, set } from "idb-keyval";

import { STORAGE_KEYS } from "../app_constants";
import { BoardStorage, initializeBoardStorage } from "../data/boards";
import { LocalData } from "../data/LocalData";
import { importFromLocalStorage } from "../data/localStorage";

const createAppState = () => ({
  ...getDefaultAppState(),
  width: 800,
  height: 600,
  offsetTop: 0,
  offsetLeft: 0,
});

describe("local boards", () => {
  beforeEach(() => {
    LocalData.flushSave();
    localStorage.clear();
    initializeBoardStorage(localStorage);
  });

  it("keeps the existing drawing as the first board without copying it", () => {
    const rectangle = API.createElement({ type: "rectangle" });
    localStorage.setItem(
      STORAGE_KEYS.LOCAL_STORAGE_ELEMENTS,
      JSON.stringify([rectangle]),
    );
    const store = new BoardStorage(localStorage);
    expect(store.list()).toEqual([{ id: "default", name: "My board" }]);
    expect(importFromLocalStorage().elements).toEqual([rectangle]);
    store.create("Second board");
    expect(
      JSON.parse(localStorage.getItem(STORAGE_KEYS.LOCAL_STORAGE_ELEMENTS)!),
    ).toEqual([rectangle]);
  });

  it("stores independent scenes and restores the selected board on reload", () => {
    const store = initializeBoardStorage(localStorage);
    const rectangle = API.createElement({ type: "rectangle" });
    LocalData.saveBeforeSwitch([rectangle], createAppState(), {});
    const second = store.create("Second board");
    store.select(second.id);
    expect(importFromLocalStorage().elements).toEqual([]);
    const ellipse = API.createElement({ type: "ellipse" });
    LocalData.saveBeforeSwitch([ellipse], createAppState(), {});
    expect(new BoardStorage(localStorage).activeId).toBe(second.id);
    store.select("default");
    expect(importFromLocalStorage().elements).toEqual([rectangle]);
    store.select(second.id);
    expect(importFromLocalStorage().elements).toEqual([ellipse]);
  });

  it("keeps a debounced save attached to its original board", () => {
    const store = initializeBoardStorage(localStorage);
    const rectangle = API.createElement({ type: "rectangle" });
    LocalData.save([rectangle], createAppState(), {}, () => {});
    const second = store.create("Second board");
    store.select(second.id);
    LocalData.flushSave();
    expect(importFromLocalStorage().elements).toEqual([]);
    store.select("default");
    expect(importFromLocalStorage().elements).toEqual([rectangle]);
  });

  it("renames, deletes scenes, and leaves an empty board after deleting the last one", () => {
    const store = initializeBoardStorage(localStorage);
    LocalData.saveBeforeSwitch(
      [API.createElement({ type: "rectangle" })],
      createAppState(),
      {},
    );
    store.rename("default", "  Plans  ");
    expect(store.list()[0].name).toBe("Plans");
    expect(() => store.rename("default", "  ")).toThrow("Enter a board name");
    store.delete("default");
    expect(
      localStorage.getItem(STORAGE_KEYS.LOCAL_STORAGE_ELEMENTS),
    ).toBeNull();
    expect(store.list()).toHaveLength(1);
    expect(store.activeId).not.toBe("default");
    expect(importFromLocalStorage().elements).toEqual([]);
  });

  it("keeps references to images on inactive boards", () => {
    const store = initializeBoardStorage(localStorage);
    const image = API.createElement({ type: "image", fileId: "saved-image" });
    LocalData.saveBeforeSwitch([image], createAppState(), {});
    store.select(store.create("Empty board").id);
    expect(store.getReferencedFileIds()).toEqual(new Set(["saved-image"]));
  });

  it("keeps selections independent between tabs", () => {
    const firstTab = new BoardStorage(localStorage);
    const secondTab = new BoardStorage(localStorage);
    firstTab.select("default");
    const second = secondTab.create("Second board");
    secondTab.select(second.id);
    expect(firstTab.activeId).toBe("default");
    expect(secondTab.activeId).toBe(second.id);
  });

  it("cleans up orphaned images while preserving an inactive board's images", async () => {
    const store = initializeBoardStorage(localStorage);
    const image = API.createElement({
      type: "image",
      fileId: "inactive-board-image",
    });
    LocalData.saveBeforeSwitch([image], createAppState(), {});
    store.select(store.create("Empty board").id);
    const files = createStore("files-db", "files-store");
    const oldFile = { lastRetrieved: Date.now() - 2 * 24 * 3600 * 1000 };
    await set("inactive-board-image", oldFile, files);
    await set("orphaned-image", oldFile, files);
    await LocalData.fileStorage.clearObsoleteFiles({ currentFileIds: [] });
    expect(await get("inactive-board-image", files)).toEqual(oldFile);
    expect(await get("orphaned-image", files)).toBeUndefined();
  });

  it("does not change the board list when storage is full", () => {
    const store = new BoardStorage(localStorage);
    const setItem = vi.spyOn(localStorage, "setItem").mockImplementation(() => {
      throw new DOMException("Storage full", "QuotaExceededError");
    });
    expect(() => store.create("Unsaved board")).toThrow("Storage full");
    expect(store.list()).toEqual([{ id: "default", name: "My board" }]);
    setItem.mockRestore();
  });
});
