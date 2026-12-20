# Motion direction

## Adopted behavior

Use a spring for direct input, one clear label for the result and short travel for anchored content. Start them together. Their different completion times tell the user which change deserves attention first.

| Role | Default | Review question |
| --- | --- | --- |
| Switch thumb | 200 ms spring | Does reversal keep the thumb moving from its visible position? |
| Selection | Update weight and fill immediately. Keep the symbol sharp. | Does moving selection between buttons preserve each icon and its focus target? |
| Replacement | Remove the old value immediately. Soften the incoming symbol for 200 ms or a changed short label for 120 ms. | Is only the new value visible during the transition? |
| Anchored content | Travel 4 px in 240 ms, fade in over 140 ms and exit in 130 ms. | Does the surface follow the resolved opening side without scaling its text? |

Reduced motion takes precedence.

## Implementation boundary

- Use the shared [motion tokens](../packages/utsuri/src/css/tokens.css). Use the same anchored transition for menus, selects, popovers and tooltips. When a popup flips, its displacement must change axis or sign accordingly. Keep the modal, drawer and navigation transitions independent.
- Use [Swap](../packages/utsuri/src/swap.tsx) for a changing value. It renders the initial value without animation and replaces it when the displayed label changes. Pass one localized `labels` map keyed by `stateKey` for stable sizing. Do not animate a second accessible or interactive copy of the old value. Reserve replacement blur for a different symbol or short label.
- Popovers retain Base UI placement, dismissal and focus management.

## Acceptance

Run `bun run verify`. The [browser comparison](../scripts/verify-direction.ts) checks both default polarities at representative widths, rapid keyboard reversal, focus, equal spring travel, label visibility, overlay timing, reduced motion and stable layout. The [transition contract](../packages/utsuri/test/transition-contract.test.ts) checks shared component styles. Inspect a real menu, a popover, a modal and recurring status updates. Review the settled appearance with `bun run site:visual` in the reference environment.
