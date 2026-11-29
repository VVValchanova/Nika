---
name: design-nika
description: Apply Nika's bilingual EN/BG design system and railway UI rules. Use for Nika or its BDZ (БДЖ) and Bulgarian rail content, including site pages, PWA screens, sections, components, dashboards, slides, posters, visual reviews, translations, and language switchers.
---

# Design Nika

Design an engineering-style company profile around a cool slate canvas, crisp white rounded panels, electric-blue typography, and bilingual captions. For web and visual deliverables, read [the visual system](references/visual-system.md). For localization, UI implementation, or web QA, read [EN/BG rules](references/localization.md).

## Apply to the task

- Identify the requested deliverable and section list. When no list is provided for a profile, use About, Trains, and Routes and Services, with Tickets and Contact where relevant.
- For an existing implementation, identify the actual route, preview the current build, and reuse working railway workflows, routing, session state, API calls, and data models. Set up tokens and localization before layout, then build the header, panels, and hero as needed.
- Ensure every user-facing string ships in English and Bulgarian together. Present intentional compact bilingual labels where the profile design calls for them.
- Verify model names, stock imagery, routes, schedules, prices, and statistics from the user or official sources. Label sample data and clearly mark placeholders. Use an official logo, asset, or affiliation claim only when supplied or verified. Keep the project name Nika and the official source identity distinct where relevant.

## Review

- Check the running build on mobile and desktop. Verify hierarchy, crop, actual Bulgarian Cyrillic glyphs including italic, text wrapping, contrast, visible focus, and comfortable touch targets.
- Switch languages with pointer and keyboard. Check scroll position, current route, selected data and form state, language persistence, document language, metadata, and locale-aware formatting.
- Exercise affected railway flows against the available backend. Note where fixtures, placeholders, or externally linked sources are used.
