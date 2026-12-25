---
"utsuri": patch
---

Improve reading rhythm and keep labels intact across languages.

Titles have tighter leading. Headings in prose sit closer to the text they introduce, and turning on optics no longer moves the first one. Callout text keeps a readable line length. Inline code uses the monospace token. In browsers that support `calc-size()`, badges and tags no longer split a short word in a crowded row.

The default text size follows the browser's font preference and stays 15px at the default setting. Chinese, Japanese and Korean titles use looser leading without negative tracking when `lang` is set. Arabic, Persian, Hebrew and Urdu text uses system fonts. To adjust these defaults, set `--ut-leading-title`, `--ut-tracking-title` or `--ut-measure`.

SizeMorph follows its content after a font finishes loading or the text size changes. It wraps when the container is too narrow.

RollingNumber and MetricTile keep digits visible with custom line spacing and expose the value as text to assistive technology. If a test finds RollingNumber by `aria-label`, read its text instead.

OTPField and the ColorPicker hex value read from left to right in right-to-left layouts. Long labels wrap in MetricTile, GaugeChart, Divider and navigation headings. Selection rails in Select and menus move to the right edge in right-to-left layouts.
