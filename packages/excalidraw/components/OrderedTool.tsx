import {
  ArrowToolButton,
  HandToolButton,
  RectangleToolButton,
  DiamondToolButton,
  ImageToolButton,
  FrameToolButton,
  EmbeddableToolButton,
  AutoshapeToolButton,
  LaserToolButton,
  BucketFillToolButton,
  EllipseToolButton,
  EraserToolButton,
  FreedrawToolButton,
  FreedrawToolPopover,
  LassoToolButton,
  LineToolButton,
  SelectionToolButton,
  SelectionToolPopover,
  StickyNoteToolButton,
  TextToolButton,
} from "./Tools";

import type { ToolbarTool } from "../toolOrder";
import type { AppClassProperties, AppState, UIAppState } from "../types";

const BUTTONS = {
  hand: HandToolButton,
  rectangle: RectangleToolButton,
  diamond: DiamondToolButton,
  image: ImageToolButton,
  frame: FrameToolButton,
  embeddable: EmbeddableToolButton,
  autoshape: AutoshapeToolButton,
  laser: LaserToolButton,
  bucketfill: BucketFillToolButton,
  lasso: LassoToolButton,
  selection: SelectionToolButton,
  freedraw: FreedrawToolButton,
  text: TextToolButton,
  arrow: ArrowToolButton,
  line: LineToolButton,
  ellipse: EllipseToolButton,
  stickynote: StickyNoteToolButton,
  eraser: EraserToolButton,
};

export const OrderedTool = ({
  type,
  app,
  activeTool,
  setAppState,
  compact,
  hideShortcut,
}: {
  type: ToolbarTool;
  app: AppClassProperties;
  activeTool: UIAppState["activeTool"];
  setAppState: React.Component<any, AppState>["setState"];
  compact: boolean;
  hideShortcut?: boolean;
}) => {
  const props = { app, activeTool, hideShortcut };
  if (type === "selection") {
    if (compact && app.state.toolbarHiddenTools.includes("lasso")) {
      return <SelectionToolPopover {...props} setAppState={setAppState} />;
    }
    if (
      app.state.preferredSelectionTool.type === "lasso" &&
      app.state.toolbarHiddenTools.includes("lasso")
    ) {
      return <LassoToolButton {...props} />;
    }
  }
  if (type === "freedraw" && compact) {
    return <FreedrawToolPopover {...props} />;
  }
  const Button = BUTTONS[type];
  return <Button {...props} />;
};
