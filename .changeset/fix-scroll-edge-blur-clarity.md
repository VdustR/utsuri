---
"utsuri": patch
---

Replace the 48px `backdrop-filter` scroll-edge blur inside dialogs and form-bearing overlays (`utilities.css`) with a shallow 16px pure-gradient fade (`backdrop-filter: none`) so active form inputs inside bottom-sheet and modal dialogs stay sharp and legible while preserving scroll-edge glass on bounded inner scroll lists and sticky page headers.
