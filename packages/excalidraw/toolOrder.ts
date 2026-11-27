/** The primary toolbar tools, in their default order. */
export const DEFAULT_TOOL_ORDER = [
  "hand",
  "selection",
  "freedraw",
  "text",
  "arrow",
  "line",
  "ellipse",
  "stickynote",
  "eraser",
] as const;

export const DEFAULT_HIDDEN_TOOLS = [
  "rectangle",
  "diamond",
  "image",
  "frame",
  "embeddable",
  "autoshape",
  "laser",
  "bucketfill",
  "lasso",
] as const;

export const ALL_TOOLBAR_TOOLS = [
  ...DEFAULT_TOOL_ORDER,
  ...DEFAULT_HIDDEN_TOOLS,
];
export type ToolbarTool = typeof ALL_TOOLBAR_TOOLS[number];

export const restoreHiddenTools = (value: unknown): ToolbarTool[] =>
  Array.isArray(value)
    ? Array.from(
        new Set(
          value.filter((tool): tool is ToolbarTool =>
            ALL_TOOLBAR_TOOLS.includes(tool as ToolbarTool),
          ),
        ),
      )
    : [...DEFAULT_HIDDEN_TOOLS];

/** Discard unknown/duplicate tools and append any missing tools. */
export const restoreToolOrder = (value: unknown): ToolbarTool[] => {
  const tools = Array.isArray(value)
    ? value.filter((tool): tool is ToolbarTool =>
        ALL_TOOLBAR_TOOLS.includes(tool as ToolbarTool),
      )
    : [];
  // Older saved orders predate the Hand slot. Place it first on migration.
  if (!tools.includes("hand")) {
    tools.unshift("hand");
  }
  return Array.from(new Set([...tools, ...ALL_TOOLBAR_TOOLS]));
};

export const getToolbarTools = (
  toolOrder: readonly ToolbarTool[],
  hiddenTools: readonly ToolbarTool[],
  imageEnabled = true,
) =>
  toolOrder.filter(
    (type) => !hiddenTools.includes(type) && (imageEnabled || type !== "image"),
  );

export const getExtraTools = (
  toolOrder: readonly ToolbarTool[],
  hiddenTools: readonly ToolbarTool[],
  imageEnabled = true,
) =>
  toolOrder.filter(
    (type) => hiddenTools.includes(type) && (imageEnabled || type !== "image"),
  );
