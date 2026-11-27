import { getShortcutKey } from "../../shortcut";

export const MermaidSubmitShortcut = () => {
  return (
    <div className="mermaid-dialog-submit-shortcut">
      <div className="mermaid-dialog-submit-shortcut__key">
        {getShortcutKey("CtrlOrCmd")}
      </div>
      <div className="mermaid-dialog-submit-shortcut__key">
        {getShortcutKey("Enter")}
      </div>
    </div>
  );
};
