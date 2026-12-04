import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Popover } from "radix-ui";

import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import ConfirmDialog from "@excalidraw/excalidraw/components/ConfirmDialog";
import {
  DuplicateIcon,
  PlusIcon,
  TrashIcon,
  checkIcon,
  chevronDownIcon,
  pencilIcon,
} from "@excalidraw/excalidraw/components/icons";
import {
  restoreAppState,
  restoreElements,
} from "@excalidraw/excalidraw/data/restore";
import { isInitializedImageElement } from "@excalidraw/element";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

import { STORAGE_KEYS } from "../app_constants";
import { getBoardStorage } from "../data/boards";
import { LocalData } from "../data/LocalData";
import { importFromLocalStorage } from "../data/localStorage";
import { updateStaleImageStatuses } from "../data/FileManager";

import "./BoardSwitcher.scss";

import type { Board } from "../data/boards";

const BOARD_COUNT_WARNING_THRESHOLD = 10;

export const BoardSwitcher = ({
  excalidrawAPI: api,
  disabled,
  isLoading = false,
}: {
  excalidrawAPI: ExcalidrawImperativeAPI;
  disabled: boolean;
  isLoading?: boolean;
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const activeIdRef = useRef<string | null>(null);
  const [boards, setBoards] = useState<Board[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [name, setName] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const [error, setError] = useState("");

  const refresh = useCallback(() => {
    const store = getBoardStorage();
    if (!store) {
      throw new Error("Browser storage is unavailable.");
    }
    setBoards(store.list());
    const id = store.activeId;
    activeIdRef.current = id;
    setActiveId(id);
  }, []);

  const run = (action: () => void) => {
    try {
      action();
      setError("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save your boards.",
      );
    }
  };

  const loadBoard = useCallback(() => {
    const id = getBoardStorage()!.activeId;
    const scene = importFromLocalStorage();
    const elements = restoreElements(scene.elements, null, {
      repairBindings: true,
    });
    const theme = api.getAppState().theme;
    // Apply a complete scene in one render so no intermediate empty scene is saved.
    flushSync(() => {
      api.resetScene({ resetLoadingState: true });
      api.updateScene({
        elements,
        appState: { ...restoreAppState(scene.appState, null), theme },
        captureUpdate: CaptureUpdateAction.NEVER,
      });
    });
    api.history.clear();
    refresh();
    const fileIds = elements
      .filter(isInitializedImageElement)
      .map((element) => element.fileId);
    if (!fileIds.length) {
      return;
    }
    void LocalData.fileStorage
      .getFiles(fileIds)
      .then(({ loadedFiles, erroredFiles }) => {
        // A later selection may have happened while the images were loading.
        if (activeIdRef.current !== id || api.isDestroyed) {
          return;
        }
        api.addFiles(loadedFiles);
        updateStaleImageStatuses({
          excalidrawAPI: api,
          elements,
          erroredFiles,
        });
      });
  }, [api, refresh]);

  useEffect(() => {
    try {
      refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not read your boards.",
      );
    }
    const ownerWindow = rootRef.current?.ownerDocument.defaultView;
    const onStorage = (event: StorageEvent) => {
      if (
        event.key !== STORAGE_KEYS.LOCAL_STORAGE_BOARDS &&
        event.key !== null
      ) {
        return;
      }
      try {
        const store = getBoardStorage();
        if (!disabled && store && activeIdRef.current !== store.activeId) {
          // Another tab deleted this board. Do not save it back over the fallback.
          LocalData.flushSave();
          loadBoard();
        } else {
          refresh();
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Could not read your boards.",
        );
      }
    };
    ownerWindow?.addEventListener("storage", onStorage);
    return () => ownerWindow?.removeEventListener("storage", onStorage);
  }, [disabled, loadBoard, refresh]);

  const saveCurrent = () => {
    LocalData.saveBeforeSwitch(
      api.getSceneElementsIncludingDeleted(),
      api.getAppState(),
      api.getFiles(),
    );
  };

  const selectBoard = (id: string) =>
    run(() => {
      if (id !== activeId) {
        saveCurrent();
        getBoardStorage()!.select(id);
        loadBoard();
      }
      setOpen(false);
    });

  const submitName = () =>
    run(() => {
      const store = getBoardStorage()!;
      if (editing === "new") {
        saveCurrent();
        const board = store.create(name);
        store.select(board.id);
        loadBoard();
        setOpen(false);
      } else if (editing) {
        store.rename(editing, name);
        refresh();
      }
      setEditing(null);
    });

  const deleteBoard = (id: string) =>
    run(() => {
      LocalData.flushSave();
      getBoardStorage()!.delete(id);
      if (id === activeId) {
        loadBoard();
      } else {
        refresh();
      }
      setDeleting(null);
    });

  const deletingBoard = boards.find((board) => board.id === deleting);

  const nameForm = (
    <form
      className="board-switcher__form"
      onSubmit={(event) => {
        event.preventDefault();
        submitName();
      }}
    >
      <input
        aria-label={editing === "new" ? "New board name" : "Board name"}
        autoFocus
        maxLength={100}
        value={name}
        placeholder="Board name"
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.stopPropagation();
            setEditing(null);
          }
        }}
      />
      <button type="button" onClick={() => setEditing(null)}>
        Cancel
      </button>
      <button type="submit" disabled={!name.trim()}>
        {editing === "new" ? "Create" : "Save"}
      </button>
    </form>
  );

  return (
    <div ref={rootRef} className="board-switcher">
      <Popover.Root
        open={open && !disabled && !isLoading}
        onOpenChange={(nextOpen) => {
          setOpen(nextOpen);
          setEditing(null);
          setDeleting(null);
          if (nextOpen) {
            run(refresh);
          }
        }}
      >
        <Popover.Trigger asChild>
          <button
            type="button"
            className="board-switcher__trigger zen-mode-transition"
            aria-label="Boards"
            title={
              isLoading
                ? "Loading board…"
                : disabled
                ? "Boards are unavailable during live collaboration"
                : "Switch boards"
            }
            disabled={disabled || isLoading}
          >
            {DuplicateIcon}
            <span>
              {boards.find((board) => board.id === activeId)?.name || "Boards"}
            </span>
            {chevronDownIcon}
          </button>
        </Popover.Trigger>
        <Popover.Content
          className="board-switcher__panel"
          align="start"
          sideOffset={8}
          collisionPadding={12}
          aria-label="Boards"
          onKeyDown={(event) => event.stopPropagation()}
        >
          <div className="board-switcher__heading">Boards</div>
          <p className="board-switcher__hint">Saved in this browser</p>
          {boards.length >= BOARD_COUNT_WARNING_THRESHOLD && (
            <p className="board-switcher__warning" role="status">
              You have {boards.length} boards saved in this browser. Browser
              storage is limited, and large drawings can fill it up. Export
              important boards as backups and delete boards you no longer need.
            </p>
          )}
          <ul className="board-switcher__list">
            {boards.map((board) => (
              <li key={board.id}>
                {editing === board.id ? (
                  nameForm
                ) : (
                  <div
                    className={`board-switcher__row${
                      board.id === activeId ? " is-active" : ""
                    }`}
                  >
                    <button
                      type="button"
                      className="board-switcher__select"
                      aria-current={board.id === activeId ? "true" : undefined}
                      title={board.name}
                      onClick={() => selectBoard(board.id)}
                    >
                      <span className="board-switcher__check">
                        {board.id === activeId && checkIcon}
                      </span>
                      <span className="board-switcher__name">{board.name}</span>
                    </button>
                    <button
                      type="button"
                      className="board-switcher__icon"
                      aria-label={`Rename ${board.name}`}
                      title="Rename board"
                      onClick={() => {
                        setEditing(board.id);
                        setName(board.name);
                        setDeleting(null);
                      }}
                    >
                      {pencilIcon}
                    </button>
                    <button
                      type="button"
                      className="board-switcher__icon board-switcher__delete"
                      aria-label={`Delete ${board.name}`}
                      title="Delete board"
                      onClick={() => {
                        setDeleting(board.id);
                        setEditing(null);
                        setError("");
                        setOpen(false);
                      }}
                    >
                      {TrashIcon}
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
          {editing === "new" ? (
            nameForm
          ) : (
            <button
              type="button"
              className="board-switcher__new"
              onClick={() => {
                setEditing("new");
                setName("Untitled board");
                setDeleting(null);
              }}
            >
              {PlusIcon} New board
            </button>
          )}
          {error && (
            <p className="board-switcher__error" role="alert">
              {error}
            </p>
          )}
        </Popover.Content>
      </Popover.Root>
      {deletingBoard && (
        <ConfirmDialog
          className="board-delete-dialog"
          size={420}
          title={
            <>
              <span className="board-delete-dialog__icon" aria-hidden="true">
                {TrashIcon}
              </span>
              Delete board?
            </>
          }
          confirmText="Delete board"
          cancelText="Cancel"
          onConfirm={() => deleteBoard(deletingBoard.id)}
          onCancel={() => {
            setDeleting(null);
            setError("");
          }}
        >
          <div className="board-delete-dialog__board">
            {DuplicateIcon}
            <span>{deletingBoard.name}</span>
          </div>
          <p className="board-delete-dialog__description">
            This board and everything on it will be permanently deleted.
          </p>
          <p className="board-delete-dialog__hint">
            This action can’t be undone.
          </p>
          {error && (
            <p className="board-switcher__error" role="alert">
              {error}
            </p>
          )}
        </ConfirmDialog>
      )}
    </div>
  );
};
