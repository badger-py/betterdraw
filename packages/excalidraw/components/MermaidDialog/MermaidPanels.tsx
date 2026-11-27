import type { ReactNode } from "react";

export const MermaidPanels = ({ children }: { children: ReactNode }) => {
  return <div className="mermaid-dialog-panels">{children}</div>;
};
