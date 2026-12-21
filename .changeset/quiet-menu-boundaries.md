---
"utsuri": patch
---

Keep inline menu and option surfaces in the page scroll flow. DropdownMenu, ContextMenu, Menubar, NavigationMenu, Select, Combobox, and Autocomplete still constrain their popups automatically. If you reuse internal menu styles for a custom popup, set `data-scroll-boundary="contain"` on its scroll container to retain the height limit and scroll isolation.

Mounting a control no longer writes optics preferences to the host document. Explicit engine settings still apply to the root, and segmented controls follow their own canvas availability.
