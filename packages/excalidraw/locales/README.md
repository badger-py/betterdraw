## Supported languages

This fork currently supports English only. Other translation files are kept as resources for future use, but are not loaded or bundled into the app.

To enable another language, add an entry to `supportedLanguages` in [../i18n.ts](../i18n.ts) with its metadata and an explicit translation loader:

```ts
{
  language: { code: "fr-FR", label: "Français" },
  load: () => import("./locales/fr-FR.json").then((module) => module.default),
}
```

Use `rtl: true` in the language metadata for right-to-left languages. The language picker automatically appears when more than one language is registered. Browser language detection and saved preferences only select registered languages; unsupported languages fall back to English.

English strings, translation keys, interpolation, and fallback handling remain in place. Update `en.json` when adding or changing UI text. Review a translation for completeness before enabling it; `percentages.json` and the locale coverage scripts remain available for that purpose.
