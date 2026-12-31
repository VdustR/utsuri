---
"utsuri": patch
---

Scope reduced-motion and `[hidden]` rules in `utsuri/no-reset.css` (`utilities.css`) to Utsuri selectors so host-page transitions, animations, and `[hidden]` overrides are never clobbered by layered `!important` rules. Move global `[hidden]` and universal reduced-motion resets to `reset.css` and `SHADOW_HOST_BASELINE` in `utsuri/shadow`, declare the explicit `@layer` order header across `styles.css`, `no-reset.css`, and `shadow`, move `dialog.ut-native-dialog` into `components.css`, deduplicate `.ut-fieldset`, and add `[popover]` reset styles to `utsuri/shadow`.
