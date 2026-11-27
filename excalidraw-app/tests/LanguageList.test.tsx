import { Excalidraw, MainMenu } from "@excalidraw/excalidraw";
import {
  defaultLang,
  getLanguage,
  languages,
  setLanguage,
  t,
} from "@excalidraw/excalidraw/i18n";
import { UI } from "@excalidraw/excalidraw/tests/helpers/ui";
import {
  screen,
  fireEvent,
  render,
} from "@excalidraw/excalidraw/tests/test-utils";

import { LanguageList } from "../app-language/LanguageList";
import {
  getPreferredLanguage,
  languageDetector,
} from "../app-language/language-detector";
import { useAppLangCode } from "../app-language/language-state";
import { Provider } from "../app-jotai";

const TestApp = () => {
  const [langCode] = useAppLangCode();

  return (
    <Excalidraw langCode={langCode}>
      <MainMenu>
        <MainMenu.ItemCustom>
          <LanguageList />
        </MainMenu.ItemCustom>
      </MainMenu>
    </Excalidraw>
  );
};

describe("English-only language support", () => {
  afterEach(async () => {
    vi.restoreAllMocks();
    await setLanguage(defaultLang);
  });

  it("keeps the UI in English and hides the language picker", async () => {
    await render(
      <Provider>
        <TestApp />
      </Provider>,
    );

    UI.clickTool("rectangle");
    expect(screen.queryByTitle(/thin/i)).not.toBeNull();
    fireEvent.click(document.querySelector(".dropdown-menu-button")!);
    expect(
      screen.queryByRole("combobox", { name: t("buttons.selectLanguage") }),
    ).toBeNull();
  });

  it.each(["fr-FR", "ar-SA", "__test__", "__test__.rtl"])(
    "falls back to English for unsupported language %s",
    async (code) => {
      await setLanguage({ code, label: "Unsupported", rtl: true });

      expect(getLanguage()).toEqual(defaultLang);
      expect(document.documentElement.lang).toBe("en");
      expect(document.documentElement.dir).toBe("ltr");
      expect(t("buttons.selectLanguage")).toBe("Select language");
    },
  );

  it("ignores unsupported saved or browser language preferences", () => {
    vi.spyOn(languageDetector, "detect").mockReturnValue(["fr-FR", "ar-SA"]);

    expect(getPreferredLanguage()).toBe(defaultLang.code);
    expect(languages).toEqual([defaultLang]);
  });

  it("falls back to English when an embed requests another language", async () => {
    await render(<Excalidraw langCode="ar-SA" />);

    UI.clickTool("rectangle");
    expect(screen.queryByTitle(/thin/i)).not.toBeNull();
    expect(getLanguage()).toEqual(defaultLang);
    expect(document.documentElement.dir).toBe("ltr");
  });
});
