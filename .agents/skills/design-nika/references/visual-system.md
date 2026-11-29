# Nika × BDZ visual system

## Tokens

| Role | Value | Application |
| --- | --- | --- |
| Canvas | `#868CA3` | Slate backdrop, optionally shaded from `#8D93AA` to `#7B829A` |
| Header strip | `#8E93A5` | Slightly lighter slate with a 1 px divider |
| Card | `#FFFFFF → #F2F4F8` | White panels with an optional soft vertical gradient |
| Primary blue | `#1B55C9` | Headings, numerals, values, links and primary actions |
| Deep navy | `#0B3A8C` | Highlight ribbons, high-contrast header text and hover |
| Bright blue | `#2F6BFF` | Icons, focus rings and highlight dots |
| Main text | `#2B2F3A` | Body copy on light surfaces |
| Muted reference | `#7A8190` | Darken as needed for small captions on light panels |
| Radius and shadow | `6–10px`, `0 6px 18px rgba(20,30,60,.18)` | Consistent panels, no text shadows |

Expose the roles as semantic tokens. Keep a single blue hue plus cool neutrals, with warm hues confined to imagery. Preserve status meaning with text and icons. Use supplied and verified BDZ brand assets in the corresponding roles if the user authorizes them. Keep the slate-and-white composition in this style. Use 4.5:1 contrast for body copy and small labels. For the white wordmark, use a navy field within the slate strip if needed to meet contrast.

## Composition

- Aim for a wide 9:4 profile board or a responsive web layout up to approximately 1440 px. Use a 12-column grid, about 2.5% outer gutters and 1.5% column gaps. Stack to one column below 768 px.
- Use a header strip with a heavy white Nika wordmark and a small BDZ / БДЖ and page-type label stack. Put main navigation and the language switcher on the right. Arrange the white profile panels vertically, with visible slate between them.
- In profile panels, put a blue section numeral at the upper left, around 48 px at weight 500–600, and two uppercase micro-labels beside it. Use CSS casing and approximately `.06em` tracking. Set micro text at least 11 px on screen. Use two or three content columns within a panel as space permits.
- Use Montserrat 700–800 with Cyrillic italic for display and Manrope or Inter for body text. Use tabular figures for railway data. Stat values are typically 14–22 px, with a muted unit or caption.

## Hero and components

- Give the hero's left third two or three verified spec tiles, a navy highlight ribbon when supported by real data, and a framed inset image if it adds information. Use a small blue circle with a thin white icon for tile labels where appropriate.
- In the right two thirds, set the verified model name in extra-bold italic blue at `clamp(64px, 9vw, 140px)` with tight tracking. Overlap it with the train image in a higher stacking layer. Crop the visual deliberately while preserving the full accessible name and readable content on mobile. If no model is confirmed, use an approved heading or a marked placeholder.
- Use a licensed photograph or photoreal silver/white train render with cool studio light, in side or three-quarter view. Use cool isometric or aerial imagery for scenario cards when it supports their actual content. In the absence of an image, use a light neutral panel and blue train outline. Localize alt text.
- A scenario panel may pair two or three image-led cards with an explanatory column. Use genuine titles, figures, and descriptions, or explicit placeholders. Make an optional zoom affordance functional and accessible.
- Use blue fill, white text, an 8 px radius, and navy hover for the primary action. Use a white surface with blue outline for secondary actions. Keep labels and focus visible while allowing text and controls to wrap.
