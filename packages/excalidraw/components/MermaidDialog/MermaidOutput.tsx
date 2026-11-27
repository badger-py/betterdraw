import clsx from "clsx";

import { useApp } from "../App";
import { Button } from "../Button";
import Spinner from "../Spinner";
import { t } from "../../i18n";
import { alertTriangleIcon } from "../icons";

import {
  formatMermaidParseErrorMessage,
  getMermaidSyntaxErrorGuidance,
  isMermaidCaretLine,
  isModuleLoadError,
} from "./utils/mermaidError";

import type { MermaidToExcalidrawLibProps } from "./types";

interface MermaidOutputProps {
  error: Error | null;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  loadStatus: MermaidToExcalidrawLibProps["status"];
  loadErrorReloadRequired?: boolean;
  onRetryLoad?: () => void;
  sourceText?: string;
  autoFixAvailable?: boolean;
  onApplyAutoFix?: () => void;
}

export const MermaidOutput = ({
  error,
  canvasRef,
  loadStatus,
  loadErrorReloadRequired,
  onRetryLoad,
  sourceText,
  autoFixAvailable,
  onApplyAutoFix,
}: MermaidOutputProps) => {
  const app = useApp();
  const loadFailed = loadStatus === "error";
  // a chunk failing to load is shown as a load failure (see `loadStatus`),
  // not as a syntax error
  const parseError = isModuleLoadError(error) ? null : error;

  const errorMessage = parseError
    ? formatMermaidParseErrorMessage(parseError.message)
    : null;
  const syntaxGuidance = parseError
    ? getMermaidSyntaxErrorGuidance(parseError.message, sourceText)
    : null;
  const showAutoFixButton = !!autoFixAvailable && !!onApplyAutoFix;

  const errorMessageLines = errorMessage?.split(/\r?\n/) ?? [];

  return (
    <div
      className={`mermaid-dialog-output-wrapper ${
        parseError || loadFailed ? "mermaid-dialog-output-wrapper--error" : ""
      }`}
    >
      {parseError && !loadFailed && (
        <div
          key="error"
          data-testid="mermaid-dialog-output-error"
          className="mermaid-dialog-output-error"
        >
          <div className="mermaid-dialog-output-error-content">
            <div className="mermaid-dialog-output-error-icon">
              {alertTriangleIcon}
            </div>
            {syntaxGuidance && (
              <div className="mermaid-dialog-output-error-summary">
                <div className="mermaid-dialog-output-error-summary__headline">
                  {syntaxGuidance.summary}
                </div>
                <div className="mermaid-dialog-output-error-summary__label">
                  Likely causes:
                </div>
                <ul className="mermaid-dialog-output-error-summary__causes">
                  {syntaxGuidance.likelyCauses.map((cause) => (
                    <li key={cause}>{cause}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mermaid-dialog-output-error-message">
              {errorMessageLines.map((line, index) => (
                <span
                  key={`error-line-${index}`}
                  className={
                    isMermaidCaretLine(line)
                      ? "mermaid-dialog-output-error-message__caret"
                      : undefined
                  }
                >
                  {line}
                  {index < errorMessageLines.length - 1 ? "\n" : ""}
                </span>
              ))}
            </div>
            <div className="mermaid-dialog-output-error-autofix-slot">
              {showAutoFixButton && (
                <Button
                  className="mermaid-dialog-panel-button mermaid-dialog-output-error-autofix"
                  onSelect={onApplyAutoFix}
                >
                  {t("mermaid.autoFixAvailable")}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
      {loadFailed ? (
        <div
          key="load-error"
          data-testid="mermaid-dialog-output-load-error"
          className="mermaid-dialog-output-error"
        >
          <div className="mermaid-dialog-output-error-content">
            <div className="mermaid-dialog-output-error-icon">
              {alertTriangleIcon}
            </div>
            <div className="mermaid-dialog-output-error-title">
              {loadErrorReloadRequired
                ? t("mermaid.loadErrorReload")
                : t("mermaid.loadError")}
            </div>
            {loadErrorReloadRequired ? (
              <Button
                className="mermaid-dialog-panel-button"
                onSelect={() => app.ownerWindow.location.reload()}
              >
                {t("mermaid.reload")}
              </Button>
            ) : (
              onRetryLoad && (
                <Button
                  className="mermaid-dialog-panel-button"
                  onSelect={onRetryLoad}
                >
                  {t("mermaid.retry")}
                </Button>
              )
            )}
          </div>
        </div>
      ) : loadStatus === "loaded" ? (
        <div
          key="canvas"
          className={clsx("mermaid-dialog-output-canvas-container", {
            invisible: !!parseError,
          })}
        >
          <div
            ref={canvasRef}
            className="mermaid-dialog-output-canvas-content"
          />
        </div>
      ) : (
        <Spinner size="2rem" />
      )}
    </div>
  );
};
