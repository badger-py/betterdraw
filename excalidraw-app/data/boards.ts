import { randomId } from "@excalidraw/common";

import type { ExcalidrawElement } from "@excalidraw/element/types";

import { STORAGE_KEYS } from "../app_constants";

export type Board = { id: string; name: string };

const FIRST_BOARD: Board = { id: "default", name: "My board" };

/** Each tab keeps its own selection; the last selection is restored on reload. */
export class BoardStorage {
  private selectedId: string | null = null;

  constructor(private storage: Storage) {}

  list(): Board[] {
    const json = this.storage.getItem(STORAGE_KEYS.LOCAL_STORAGE_BOARDS);
    if (!json) {
      return [FIRST_BOARD];
    }
    const boards: Board[] = JSON.parse(json);
    if (
      !Array.isArray(boards) ||
      !boards.length ||
      boards.some(
        (board) =>
          !board ||
          typeof board.id !== "string" ||
          !board.id ||
          typeof board.name !== "string" ||
          !board.name.trim(),
      ) ||
      new Set(boards.map((board) => board.id)).size !== boards.length
    ) {
      throw new Error("The saved board list could not be read.");
    }
    return boards;
  }

  get activeId() {
    const boards = this.list();
    const preferred =
      this.selectedId ??
      this.storage.getItem(STORAGE_KEYS.LOCAL_STORAGE_ACTIVE_BOARD);
    this.selectedId = boards.some((board) => board.id === preferred)
      ? preferred
      : boards[0].id;
    return this.selectedId!;
  }

  select(id: string) {
    if (!this.list().some((board) => board.id === id)) {
      throw new Error("This board no longer exists.");
    }
    this.storage.setItem(STORAGE_KEYS.LOCAL_STORAGE_ACTIVE_BOARD, id);
    this.selectedId = id;
  }

  create(name: string) {
    const board = { id: randomId(), name: this.validateName(name) };
    this.write([...this.list(), board]);
    return board;
  }

  rename(id: string, name: string) {
    const trimmedName = this.validateName(name);
    this.write(
      this.list().map((board) =>
        board.id === id ? { ...board, name: trimmedName } : board,
      ),
    );
  }

  delete(id: string) {
    const remaining = this.list().filter((board) => board.id !== id);
    // Always leave a board available, even when deleting the final board.
    this.write(
      remaining.length ? remaining : [{ id: randomId(), name: "My board" }],
    );
    const keys = this.sceneKeys(id);
    this.storage.removeItem(keys.elements);
    this.storage.removeItem(keys.appState);
  }

  sceneKeys(id = this.activeId) {
    // The original drawing is the first board. No copying or destructive migration.
    const suffix = id === FIRST_BOARD.id ? "" : `-board-${id}`;
    return {
      elements: `${STORAGE_KEYS.LOCAL_STORAGE_ELEMENTS}${suffix}`,
      appState: `${STORAGE_KEYS.LOCAL_STORAGE_APP_STATE}${suffix}`,
    };
  }

  getReferencedFileIds() {
    const ids = new Set<string>();
    for (const board of this.list()) {
      const elements: ExcalidrawElement[] = JSON.parse(
        this.storage.getItem(this.sceneKeys(board.id).elements) || "[]",
      );
      for (const element of elements) {
        if (element.type === "image" && element.fileId && !element.isDeleted) {
          ids.add(element.fileId);
        }
      }
    }
    return ids;
  }

  private validateName(name: string) {
    if (!name.trim()) {
      throw new Error("Enter a board name.");
    }
    return name.trim();
  }

  private write(boards: Board[]) {
    this.storage.setItem(
      STORAGE_KEYS.LOCAL_STORAGE_BOARDS,
      JSON.stringify(boards),
    );
  }
}

const stores = new WeakMap<Storage, BoardStorage>();
let currentStore: BoardStorage | null = null;

export const initializeBoardStorage = (storage: Storage) => {
  let store = stores.get(storage);
  if (!store) {
    store = new BoardStorage(storage);
    stores.set(storage, store);
  }
  currentStore = store;
  return store;
};

export const getBoardStorage = () => currentStore;

export const getActiveSceneStorageKeys = () =>
  currentStore?.sceneKeys() ?? {
    elements: STORAGE_KEYS.LOCAL_STORAGE_ELEMENTS,
    appState: STORAGE_KEYS.LOCAL_STORAGE_APP_STATE,
  };
