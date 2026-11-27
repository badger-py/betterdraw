import React from "react";

import { CANVAS_SEARCH_TAB, DEFAULT_SIDEBAR } from "@excalidraw/common";

import { DefaultSidebar, Excalidraw, MainMenu } from "../index";
import {
  fireEvent,
  render,
  toggleMenu,
  waitFor,
  withExcalidrawDimensions,
} from "../tests/test-utils";

import {
  assertExcalidrawWithSidebar,
  assertSidebarDockButton,
} from "./Sidebar/siderbar.test.helpers";

const { h } = window;

describe("DefaultSidebar", () => {
  it("opens both search and library from the left menu by default", async () => {
    const { container, getByTestId, queryByRole } = await render(
      <Excalidraw />,
    );
    expect(queryByRole("button", { name: "Library" })).toBeNull();
    toggleMenu(container);
    fireEvent.click(getByTestId("search-menu-button"));
    expect(h.state.openSidebar).toEqual({
      name: DEFAULT_SIDEBAR.name,
      tab: CANVAS_SEARCH_TAB,
    });
    toggleMenu(container);
    fireEvent.click(getByTestId("library-menu-button"));
    expect(h.state.openSidebar).toEqual({
      name: DEFAULT_SIDEBAR.name,
      tab: DEFAULT_SIDEBAR.defaultTab,
    });
    expect(queryByRole("button", { name: "Library" })).toBeNull();
  });

  it("moves Library to the right and back through the preference", async () => {
    const { container, getByRole, queryByRole, getByTestId, queryByTestId } =
      await render(
        <Excalidraw>
          <MainMenu>
            <MainMenu.DefaultItems.Library />
            <MainMenu.DefaultItems.Preferences.ToggleLibraryButtonOnRight />
          </MainMenu>
        </Excalidraw>,
      );
    toggleMenu(container);
    expect(getByTestId("library-menu-button")).toBeInTheDocument();
    fireEvent.click(
      getByRole("menuitem", { name: "Show Library button on right" }),
    );
    expect(h.state.showLibraryButtonOnRight).toBe(true);
    expect(queryByTestId("library-menu-button")).toBeNull();
    toggleMenu(container);
    fireEvent.click(getByRole("button", { name: "Library" }));
    expect(h.state.openSidebar?.tab).toBe(DEFAULT_SIDEBAR.defaultTab);
    toggleMenu(container);
    fireEvent.click(
      getByRole("menuitem", { name: "Show Library button on right" }),
    );
    expect(h.state.showLibraryButtonOnRight).toBe(false);
    expect(queryByRole("button", { name: "Library" })).toBeNull();
    expect(getByTestId("library-menu-button")).toBeInTheDocument();
  });

  it("when `docked={undefined}` & `onDock={undefined}`, should allow docking", async () => {
    await assertExcalidrawWithSidebar(
      <DefaultSidebar />,
      DEFAULT_SIDEBAR.name,
      async () => {
        expect(h.state.defaultSidebarDockedPreference).toBe(false);

        const { dockButton } = await assertSidebarDockButton(true);

        fireEvent.click(dockButton);
        await waitFor(() => {
          expect(h.state.defaultSidebarDockedPreference).toBe(true);
          expect(dockButton).toHaveClass("selected");
        });

        fireEvent.click(dockButton);
        await waitFor(() => {
          expect(h.state.defaultSidebarDockedPreference).toBe(false);
          expect(dockButton).not.toHaveClass("selected");
        });
      },
    );
  });

  it("when `docked={undefined}` & `onDock`, should allow docking", async () => {
    await assertExcalidrawWithSidebar(
      <DefaultSidebar onDock={() => {}} />,
      DEFAULT_SIDEBAR.name,
      async () => {
        expect(h.state.defaultSidebarDockedPreference).toBe(false);

        const { dockButton } = await assertSidebarDockButton(true);

        fireEvent.click(dockButton);
        await waitFor(() => {
          expect(h.state.defaultSidebarDockedPreference).toBe(true);
          expect(dockButton).toHaveClass("selected");
        });

        fireEvent.click(dockButton);
        await waitFor(() => {
          expect(h.state.defaultSidebarDockedPreference).toBe(false);
          expect(dockButton).not.toHaveClass("selected");
        });
      },
    );
  });

  it("when `docked={true}` & `onDock`, should allow docking", async () => {
    await assertExcalidrawWithSidebar(
      <DefaultSidebar onDock={() => {}} />,
      DEFAULT_SIDEBAR.name,
      async () => {
        expect(h.state.defaultSidebarDockedPreference).toBe(false);

        const { dockButton } = await assertSidebarDockButton(true);

        fireEvent.click(dockButton);
        await waitFor(() => {
          expect(h.state.defaultSidebarDockedPreference).toBe(true);
          expect(dockButton).toHaveClass("selected");
        });

        fireEvent.click(dockButton);
        await waitFor(() => {
          expect(h.state.defaultSidebarDockedPreference).toBe(false);
          expect(dockButton).not.toHaveClass("selected");
        });
      },
    );
  });

  it("when `onDock={false}`, should disable docking", async () => {
    await assertExcalidrawWithSidebar(
      <DefaultSidebar onDock={false} />,
      DEFAULT_SIDEBAR.name,
      async () => {
        await withExcalidrawDimensions(
          { width: 1920, height: 1080 },
          async () => {
            expect(h.state.defaultSidebarDockedPreference).toBe(false);

            await assertSidebarDockButton(false);
          },
        );
      },
    );
  });

  it("when `docked={true}` & `onDock={false}`, should force-dock sidebar", async () => {
    await assertExcalidrawWithSidebar(
      <DefaultSidebar docked onDock={false} />,
      DEFAULT_SIDEBAR.name,
      async () => {
        expect(h.state.defaultSidebarDockedPreference).toBe(false);

        const { sidebar } = await assertSidebarDockButton(false);
        expect(sidebar).toHaveClass("sidebar--docked");
      },
    );
  });

  it("when `docked={true}` & `onDock={undefined}`, should force-dock sidebar", async () => {
    await assertExcalidrawWithSidebar(
      <DefaultSidebar docked />,
      DEFAULT_SIDEBAR.name,
      async () => {
        expect(h.state.defaultSidebarDockedPreference).toBe(false);

        const { sidebar } = await assertSidebarDockButton(false);
        expect(sidebar).toHaveClass("sidebar--docked");
      },
    );
  });

  it("when `docked={false}` & `onDock={undefined}`, should force-undock sidebar", async () => {
    await assertExcalidrawWithSidebar(
      <DefaultSidebar docked={false} />,
      DEFAULT_SIDEBAR.name,
      async () => {
        expect(h.state.defaultSidebarDockedPreference).toBe(false);

        const { sidebar } = await assertSidebarDockButton(false);
        expect(sidebar).not.toHaveClass("sidebar--docked");
      },
    );
  });
});
