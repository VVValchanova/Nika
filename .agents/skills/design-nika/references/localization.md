# English and Bulgarian

## Content and structure

- Support locale codes `bg` and `en`. Translate headings, navigation, labels, actions, state messages, server error presentation, placeholders, field validation, tooltips, alt text, accessibility labels, and metadata. Preserve source identifiers and use verified localized station or place names where available.
- Use the existing framework localization library when present. Otherwise use a single typed dictionary with matching flat keys such as `nav.trains`, `hero.cta`, and `stat.speed`. Keep UI copy out of React components. A plain HTML artifact may use the same keys through `data-i18n`.
- Use natural Bulgarian railway terms such as влак, гара, перон, билет, маршрут, разписание, локомотив, вагон, пътнически, товарен, закъснение, and спирка. Use Bulgarian quotes „…“. Keep Nika and BDZ in Latin script and use БДЖ in Bulgarian where natural.
- Use locale-aware dates and numbers. Bulgarian formatting includes `29.11.2026 г.`, 24-hour times, decimal commas, and grouped thousands with a space. Use `€` for Nika's current fares and retain any actual currency stored in historical data. Preserve metric units and use their standard locale abbreviations.
- Allow Bulgarian text to expand. Give controls and tiles flexible widths and wrapping. If truncation is essential, provide an accessible way to read the full text.

## Language selection

- An explicit `/bg/…` or `/en/…` URL selects its locale. On a neutral entry point, prefer the saved choice. Then use the browser language if available (`bg*` → `bg`, otherwise `en`). Use Bulgarian when neither preference is available and for the server fallback.
- Place the compact **BG | EN** switcher at the upper right. Label the group `Language / Език`, show the selected language in bold blue, and expose selection programmatically. Provide visible keyboard focus. Switch without a full reload and preserve the current route, query, scroll, and ongoing interaction state.
- Save the choice in a cookie or in `localStorage` with errors handled. Update the document's `lang`, title, and meta description. On routed websites, use corresponding `/bg/…` and `/en/…` addresses with reciprocal `hreflang` links for both locales.
- In a bilingual micro-label, show the active language first and the other second in a muted style. Tag each label with its language for screen readers. In a single-language deliverable, use only the requested label.
