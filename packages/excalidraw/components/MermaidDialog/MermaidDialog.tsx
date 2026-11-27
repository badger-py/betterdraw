import { useCallback, useEffect, useState } from "react";

import { addEventListener } from "@excalidraw/common";

import { t } from "../../i18n";
import { MERMAID_TO_EXCALIDRAW_CONFIG } from "../../mermaid";
import { useApp } from "../App";
import { Dialog } from "../Dialog";

import MermaidToExcalidraw from "./MermaidToExcalidraw";
import { isModuleLoadError } from "./utils/mermaidError";

import "./MermaidDialog.scss";

import type { MermaidToExcalidrawLibProps } from "./types";

const loadMermaidToExcalidrawLib = (
  onChunkLoadError: (api: MermaidToExcalidrawLibProps["api"]) => void,
): MermaidToExcalidrawLibProps["api"] => {
  const api: MermaidToExcalidrawLibProps["api"] = import(
    "@excalidraw/mermaid-to-excalidraw"
  ).then((lib) => ({
    // Pele lazy-loads a chunk per diagram type, which can fail to load
    // (e.g. offline) even though the lib itself loaded fine
    parseMermaidToExcalidraw: async (
      definition,
      config = MERMAID_TO_EXCALIDRAW_CONFIG,
    ) => {
      try {
        return await lib.parseMermaidToExcalidraw(definition, config);
      } catch (error) {
        if (isModuleLoadError(error)) {
          onChunkLoadError(api);
        }
        throw error;
      }
    },
  }));
  // called from state initializers/updaters, which React may invoke more than
  // once and discard the result -> don't let a discarded promise's rejection
  // go unhandled (consumers awaiting `api` still get the rejection)
  api.catch(() => {});
  return api;
};

export const MermaidDialog = () => {
  const app = useApp();

  const [mermaidToExcalidrawLib, setMermaidToExcalidrawLib] =
    useState<MermaidToExcalidrawLibProps>(() => ({
      status: "loading",
      api: loadMermaidToExcalidrawLib((api) => setLoadError(api)),
    }));

  // `api` (or one of the chunks it lazy-loads) failed to load
  const setLoadError = useCallback(
    (api: MermaidToExcalidrawLibProps["api"]) => {
      const reloadRequired = app.ownerWindow.navigator.onLine;
      setMermaidToExcalidrawLib((prev) =>
        prev.api === api
          ? {
              ...prev,
              status: "error",
              reloadRequired: prev.reloadRequired || reloadRequired,
            }
          : prev,
      );
    },
    [app],
  );

  const retryLoadingMermaidToExcalidrawLib = useCallback(() => {
    setMermaidToExcalidrawLib((prev) =>
      prev.status === "error"
        ? {
            ...prev,
            status: "loading",
            api: loadMermaidToExcalidrawLib(setLoadError),
          }
        : prev,
    );
  }, [setLoadError]);

  const { api: mermaidToExcalidrawLibApi } = mermaidToExcalidrawLib;
  useEffect(() => {
    const api = mermaidToExcalidrawLibApi;
    api.then(
      () => {
        setMermaidToExcalidrawLib((prev) =>
          prev.api === api
            ? { ...prev, status: "loaded", reloadRequired: false }
            : prev,
        );
      },
      (error: any) => {
        console.error("Failed to load mermaid-to-excalidraw", error);
        setLoadError(api);
      },
    );
  }, [mermaidToExcalidrawLibApi, setLoadError]);

  // the lib chunk isn't precached, so a failed load is most likely due to
  // being offline -> retry automatically once we're back online
  useEffect(() => {
    if (mermaidToExcalidrawLib.status !== "error") {
      return;
    }
    return addEventListener(
      app.ownerWindow,
      "online",
      retryLoadingMermaidToExcalidrawLib,
    );
  }, [app, mermaidToExcalidrawLib.status, retryLoadingMermaidToExcalidrawLib]);

  return (
    <Dialog
      className="mermaid-dialog"
      onCloseRequest={() => app.setOpenDialog(null)}
      size={1520}
      title={false}
      autofocus={false}
    >
      <div className="mermaid-dialog-layout">
        <p className="dialog-mermaid-title">{t("mermaid.title")}</p>
        <div className="mermaid-dialog-content">
          <MermaidToExcalidraw
            mermaidToExcalidrawLib={mermaidToExcalidrawLib}
            onRetryLoad={retryLoadingMermaidToExcalidrawLib}
          />
        </div>
      </div>
    </Dialog>
  );
};
