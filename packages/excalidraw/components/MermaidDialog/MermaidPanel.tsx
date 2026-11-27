import clsx from "clsx";

import type { ReactNode } from "react";

export const MermaidPanel = ({
  children,
  footer,
}: {
  children: ReactNode;
  footer?: ReactNode;
}) => (
  <div className="mermaid-dialog-panel">
    {children}
    <div
      className={clsx("mermaid-dialog-panel-button-container", {
        invisible: !footer,
      })}
    >
      {footer}
    </div>
  </div>
);
