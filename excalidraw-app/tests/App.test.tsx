import { API } from "@excalidraw/excalidraw/tests/helpers/api";
import {
  render,
  screen,
  fireEvent,
  within,
  toggleMenu,
  mockBoundingClientRect,
  restoreOriginalGetBoundingClientRect,
} from "@excalidraw/excalidraw/tests/test-utils";

import ExcalidrawApp from "../App";

describe("editor UI", () => {
  beforeAll(() => {
    mockBoundingClientRect({ width: 1440, height: 900 });
  });

  afterAll(restoreOriginalGetBoundingClientRect);

  it("shows drawing actions and exports without promotional links", async () => {
    const { container } = await render(<ExcalidrawApp />);
    const promotionalText = /excalidraw\+|sign up|sign in/i;

    expect(container.querySelector(".welcome-screen-center")).toBeVisible();
    expect(screen.queryByText(promotionalText)).toBeNull();

    const moreTools = screen.getByTitle("More tools");
    fireEvent.click(moreTools);
    expect(screen.getByTestId("toolbar-mermaid")).toBeVisible();
    expect(screen.queryByText(/text to diagram|wireframe to code/i)).toBeNull();
    fireEvent.click(moreTools);

    toggleMenu(container);
    const menu = screen.getByTestId("dropdown-menu");
    expect(within(menu).getByTestId("json-export-button")).toBeVisible();
    expect(within(menu).queryByText(promotionalText)).toBeNull();
    expect(
      within(menu).queryByRole("menuitem", { name: /github|discord|^x$/i }),
    ).toBeNull();
    toggleMenu(container);

    API.updateScene({ appState: { openDialog: { name: "commandPalette" } } });
    expect(
      screen.getByPlaceholderText(/search menus, commands/i),
    ).toBeVisible();
    expect(
      screen.queryByText(
        /excalidraw\+|sign up|github|discord|youtube|text to diagram|wireframe to code/i,
      ),
    ).toBeNull();

    API.updateScene({ appState: { openDialog: { name: "jsonExport" } } });
    expect(screen.getByRole("button", { name: "Save to file" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Export to Link" }),
    ).toBeVisible();
    expect(screen.queryByText(promotionalText)).toBeNull();
  });
});
