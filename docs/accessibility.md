# Accessibility assurance

Use WCAG 2.2 A and AA as the engineering baseline. Track AAA enhancements separately. This is a review plan. A passing build cannot establish [conformance for complete pages and processes](https://www.w3.org/TR/WCAG22/#conformance-reqs).

- **Kit** covers defaults, interaction primitives and reference examples. **Host** covers application content and workflows. Utsuri owns both on the catalog site.
- **Shared** requires checking the integrated result. **Media** applies when a host supplies the corresponding content. Criterion 4.1.1 was removed.
- Check all supplied presets and rendered states. Keep imported palette choices intact. Use the Inspector for contrast guidance and test composite backgrounds manually. Host overrides and imported palettes still count when evaluating a finished page.

## Repeatable checks

Run `bun run verify` and `bun run site:visual`. The [catalog runner](../scripts/verify-site.ts) covers keyboard paths, naming, motion, touch, reflow and examples. [Relationship checks](../scripts/verify-assurance.ts) catch broken references, positive tab indices and missing alt attributes in the initial rendered demos. The negative fixture checks the detector. The search, badge and filtered picker flows exercise additional states. Attribute presence cannot prove meaning or spoken output.

For each component below, repeat its task with keyboard only, touch and a supported screen reader. Check both polarities, forced colors, reduced motion, narrow layouts and a long RTL translation. Record revision, browser, OS, reader and voice, locale, state, expected behavior, observed result and any exception. Keep untested cases open. Distinguish browser accessibility tree evidence from actual speech. Recheck after changing a primitive or adding a component.

## Criteria and ownership

| Criterion | Level | Owner | Review task |
| --- | --- | --- | --- |
| [1.1.1 Non-text Content](https://www.w3.org/TR/WCAG22/#non-text-content) | A | Shared | Review informative images, icon names, chart summaries and decorative alternatives. |
| [1.2.1 Audio-only and Video-only (Prerecorded)](https://www.w3.org/TR/WCAG22/#audio-only-and-video-only-prerecorded) | A | Media | Check alternatives, captions, descriptions and signing for the media type and level. |
| [1.2.2 Captions (Prerecorded)](https://www.w3.org/TR/WCAG22/#captions-prerecorded) | A | Media | Check alternatives, captions, descriptions and signing for the media type and level. |
| [1.2.3 Audio Description or Media Alternative (Prerecorded)](https://www.w3.org/TR/WCAG22/#audio-description-or-media-alternative-prerecorded) | A | Media | Check alternatives, captions, descriptions and signing for the media type and level. |
| [1.2.4 Captions (Live)](https://www.w3.org/TR/WCAG22/#captions-live) | AA | Media | Check alternatives, captions, descriptions and signing for the media type and level. |
| [1.2.5 Audio Description (Prerecorded)](https://www.w3.org/TR/WCAG22/#audio-description-prerecorded) | AA | Media | Check alternatives, captions, descriptions and signing for the media type and level. |
| [1.2.6 Sign Language (Prerecorded)](https://www.w3.org/TR/WCAG22/#sign-language-prerecorded) | AAA | Media | Check alternatives, captions, descriptions and signing for the media type and level. |
| [1.2.7 Extended Audio Description (Prerecorded)](https://www.w3.org/TR/WCAG22/#extended-audio-description-prerecorded) | AAA | Media | Check alternatives, captions, descriptions and signing for the media type and level. |
| [1.2.8 Media Alternative (Prerecorded)](https://www.w3.org/TR/WCAG22/#media-alternative-prerecorded) | AAA | Media | Check alternatives, captions, descriptions and signing for the media type and level. |
| [1.2.9 Audio-only (Live)](https://www.w3.org/TR/WCAG22/#audio-only-live) | AAA | Media | Check alternatives, captions, descriptions and signing for the media type and level. |
| [1.3.1 Info and Relationships](https://www.w3.org/TR/WCAG22/#info-and-relationships) | A | Shared | Inspect headings, label relationships, groups, row headers and option ownership. |
| [1.3.2 Meaningful Sequence](https://www.w3.org/TR/WCAG22/#meaningful-sequence) | A | Shared | Compare reading order with the visual sequence after wrapping and reordering. |
| [1.3.3 Sensory Characteristics](https://www.w3.org/TR/WCAG22/#sensory-characteristics) | A | Host | Give instructions independent of shape, direction and sound. |
| [1.3.4 Orientation](https://www.w3.org/TR/WCAG22/#orientation) | AA | Shared | Rotate the viewport and repeat each task. |
| [1.3.5 Identify Input Purpose](https://www.w3.org/TR/WCAG22/#identify-input-purpose) | AA | Host | Provide the correct autocomplete purpose for personal information. |
| [1.3.6 Identify Purpose](https://www.w3.org/TR/WCAG22/#identify-purpose) | AAA | Shared | Expose purpose through landmarks, native controls and meaningful icons. |
| [1.4.1 Use of Color](https://www.w3.org/TR/WCAG22/#use-of-color) | A | Shared | Distinguish errors, selections and chart series without hue. |
| [1.4.2 Audio Control](https://www.w3.org/TR/WCAG22/#audio-control) | A | Media | Allow independent control of automatic audio. |
| [1.4.3 Contrast (Minimum)](https://www.w3.org/TR/WCAG22/#contrast-minimum) | AA | Shared | Measure actual backgrounds at 4.5:1 for normal text and 3:1 for large text with applicable exceptions. |
| [1.4.4 Resize Text](https://www.w3.org/TR/WCAG22/#resize-text) | AA | Shared | Double text size and check that controls, content and recovery remain available. |
| [1.4.5 Images of Text](https://www.w3.org/TR/WCAG22/#images-of-text) | AA | Host | Use live text except where essential or customizable. |
| [1.4.6 Contrast (Enhanced)](https://www.w3.org/TR/WCAG22/#contrast-enhanced) | AAA | Shared | Measure 7:1 for normal text and 4.5:1 for large text with applicable exceptions. |
| [1.4.7 Low or No Background Audio](https://www.w3.org/TR/WCAG22/#low-or-no-background-audio) | AAA | Media | Compare narration and background sound levels. |
| [1.4.8 Visual Presentation](https://www.w3.org/TR/WCAG22/#visual-presentation) | AAA | Host | Check user control of block typography, spacing, colors and measure. |
| [1.4.9 Images of Text (No Exception)](https://www.w3.org/TR/WCAG22/#images-of-text-no-exception) | AAA | Host | Review images of text against enhanced exceptions. |
| [1.4.10 Reflow](https://www.w3.org/TR/WCAG22/#reflow) | AA | Shared | Zoom a 1280 CSS pixel viewport to 400%. Limit two-axis scrolling to essential content. |
| [1.4.11 Non-text Contrast](https://www.w3.org/TR/WCAG22/#non-text-contrast) | AA | Shared | Check required boundaries, state indicators and graphics against adjacent colors at 3:1. |
| [1.4.12 Text Spacing](https://www.w3.org/TR/WCAG22/#text-spacing) | AA | Shared | Set line height to 1.5, paragraph spacing to 2em, letter spacing to .12em and word spacing to .16em. Check clipping and lost actions. |
| [1.4.13 Content on Hover or Focus](https://www.w3.org/TR/WCAG22/#content-on-hover-or-focus) | AA | Kit | Dismiss hover content, move into it and verify persistence until dismissal or loss of relevance. |
| [2.1.1 Keyboard](https://www.w3.org/TR/WCAG22/#keyboard) | A | Shared | Complete the flow in both directions by keyboard. Check exit paths and any path-dependent gestures. |
| [2.1.2 No Keyboard Trap](https://www.w3.org/TR/WCAG22/#no-keyboard-trap) | A | Shared | Complete the flow in both directions by keyboard. Check exit paths and any path-dependent gestures. |
| [2.1.3 Keyboard (No Exception)](https://www.w3.org/TR/WCAG22/#keyboard-no-exception) | AAA | Shared | Complete the flow in both directions by keyboard. Check exit paths and any path-dependent gestures. |
| [2.1.4 Character Key Shortcuts](https://www.w3.org/TR/WCAG22/#character-key-shortcuts) | A | Kit | Type punctuation outside inputs. Require a modifier, local focus or user control. |
| [2.2.1 Timing Adjustable](https://www.w3.org/TR/WCAG22/#timing-adjustable) | A | Host | Extend, adjust or disable time limits where required. |
| [2.2.2 Pause, Stop, Hide](https://www.w3.org/TR/WCAG22/#pause-stop-hide) | A | Shared | Pause, stop or hide moving or updating content where required. |
| [2.2.3 No Timing](https://www.w3.org/TR/WCAG22/#no-timing) | AAA | Host | Review timing, interruptions, reauthentication and inactivity warnings without losing data. |
| [2.2.4 Interruptions](https://www.w3.org/TR/WCAG22/#interruptions) | AAA | Host | Review timing, interruptions, reauthentication and inactivity warnings without losing data. |
| [2.2.5 Re-authenticating](https://www.w3.org/TR/WCAG22/#re-authenticating) | AAA | Host | Review timing, interruptions, reauthentication and inactivity warnings without losing data. |
| [2.2.6 Timeouts](https://www.w3.org/TR/WCAG22/#timeouts) | AAA | Host | Review timing, interruptions, reauthentication and inactivity warnings without losing data. |
| [2.3.1 Three Flashes or Below Threshold](https://www.w3.org/TR/WCAG22/#three-flashes-or-below-threshold) | A | Shared | Inspect repeated flashes, including transitions between routes. |
| [2.3.2 Three Flashes](https://www.w3.org/TR/WCAG22/#three-flashes) | AAA | Shared | Inspect repeated flashes, including transitions between routes. |
| [2.3.3 Animation from Interactions](https://www.w3.org/TR/WCAG22/#animation-from-interactions) | AAA | Kit | Enable reduced motion and repeat interactions without nonessential animation. |
| [2.4.1 Bypass Blocks](https://www.w3.org/TR/WCAG22/#bypass-blocks) | A | Host | Skip repeated navigation and confirm a descriptive page title. |
| [2.4.2 Page Titled](https://www.w3.org/TR/WCAG22/#page-titled) | A | Host | Skip repeated navigation and confirm a descriptive page title. |
| [2.4.3 Focus Order](https://www.w3.org/TR/WCAG22/#focus-order) | A | Shared | Track focus through inserts, portals, close, failure and return. |
| [2.4.4 Link Purpose (In Context)](https://www.w3.org/TR/WCAG22/#link-purpose-in-context) | A | Host | Read link purpose with its programmatic context. |
| [2.4.5 Multiple Ways](https://www.w3.org/TR/WCAG22/#multiple-ways) | AA | Host | Find a page through navigation and search where applicable. |
| [2.4.6 Headings and Labels](https://www.w3.org/TR/WCAG22/#headings-and-labels) | AA | Shared | Confirm that headings and labels describe the task. |
| [2.4.7 Focus Visible](https://www.w3.org/TR/WCAG22/#focus-visible) | AA | Kit | Follow the keyboard indicator through every state. |
| [2.4.8 Location](https://www.w3.org/TR/WCAG22/#location) | AAA | Host | Identify location, read links in isolation and inspect section headings. |
| [2.4.9 Link Purpose (Link Only)](https://www.w3.org/TR/WCAG22/#link-purpose-link-only) | AAA | Host | Identify location, read links in isolation and inspect section headings. |
| [2.4.10 Section Headings](https://www.w3.org/TR/WCAG22/#section-headings) | AAA | Host | Identify location, read links in isolation and inspect section headings. |
| [2.4.11 Focus Not Obscured (Minimum)](https://www.w3.org/TR/WCAG22/#focus-not-obscured-minimum) | AA | Shared | Check sticky headers and footers for full and partial focus occlusion. |
| [2.4.12 Focus Not Obscured (Enhanced)](https://www.w3.org/TR/WCAG22/#focus-not-obscured-enhanced) | AAA | Shared | Check sticky headers and footers for full and partial focus occlusion. |
| [2.4.13 Focus Appearance](https://www.w3.org/TR/WCAG22/#focus-appearance) | AAA | Kit | Compare focused and unfocused pixels for contrast change and indicator area. |
| [2.5.1 Pointer Gestures](https://www.w3.org/TR/WCAG22/#pointer-gestures) | A | Kit | Use one pointer and cancel by releasing outside or undoing. |
| [2.5.2 Pointer Cancellation](https://www.w3.org/TR/WCAG22/#pointer-cancellation) | A | Kit | Use one pointer and cancel by releasing outside or undoing. |
| [2.5.3 Label in Name](https://www.w3.org/TR/WCAG22/#label-in-name) | A | Shared | Speak the visible label and compare it with the computed accessible name. |
| [2.5.4 Motion Actuation](https://www.w3.org/TR/WCAG22/#motion-actuation) | A | Host | Provide a control for motion activation and allow disabling it. |
| [2.5.5 Target Size (Enhanced)](https://www.w3.org/TR/WCAG22/#target-size-enhanced) | AAA | Shared | Measure enhanced 44 CSS pixel targets and document exceptions. |
| [2.5.6 Concurrent Input Mechanisms](https://www.w3.org/TR/WCAG22/#concurrent-input-mechanisms) | AAA | Shared | Switch between keyboard, touch and pointer without a lockout. |
| [2.5.7 Dragging Movements](https://www.w3.org/TR/WCAG22/#dragging-movements) | AA | Kit | Complete drag operations with taps or clicks alone. |
| [2.5.8 Target Size (Minimum)](https://www.w3.org/TR/WCAG22/#target-size-minimum) | AA | Shared | Measure 24 CSS pixel targets, spacing and applicable exceptions. |
| [3.1.1 Language of Page](https://www.w3.org/TR/WCAG22/#language-of-page) | A | Host | Check document and inline language tags in mixed-language content. |
| [3.1.2 Language of Parts](https://www.w3.org/TR/WCAG22/#language-of-parts) | AA | Host | Check document and inline language tags in mixed-language content. |
| [3.1.3 Unusual Words](https://www.w3.org/TR/WCAG22/#unusual-words) | AAA | Host | Review specialized terms, abbreviations, reading level and ambiguous pronunciation. |
| [3.1.4 Abbreviations](https://www.w3.org/TR/WCAG22/#abbreviations) | AAA | Host | Review specialized terms, abbreviations, reading level and ambiguous pronunciation. |
| [3.1.5 Reading Level](https://www.w3.org/TR/WCAG22/#reading-level) | AAA | Host | Review specialized terms, abbreviations, reading level and ambiguous pronunciation. |
| [3.1.6 Pronunciation](https://www.w3.org/TR/WCAG22/#pronunciation) | AAA | Host | Review specialized terms, abbreviations, reading level and ambiguous pronunciation. |
| [3.2.1 On Focus](https://www.w3.org/TR/WCAG22/#on-focus) | A | Shared | Focus and edit fields without unexpected navigation or submission. |
| [3.2.2 On Input](https://www.w3.org/TR/WCAG22/#on-input) | A | Shared | Focus and edit fields without unexpected navigation or submission. |
| [3.2.3 Consistent Navigation](https://www.w3.org/TR/WCAG22/#consistent-navigation) | AA | Host | Compare navigation order and control names across pages. |
| [3.2.4 Consistent Identification](https://www.w3.org/TR/WCAG22/#consistent-identification) | AA | Host | Compare navigation order and control names across pages. |
| [3.2.5 Change on Request](https://www.w3.org/TR/WCAG22/#change-on-request) | AAA | Shared | Trigger context changes on request or provide a way to turn them off. |
| [3.2.6 Consistent Help](https://www.w3.org/TR/WCAG22/#consistent-help) | A | Host | Keep repeated help mechanisms in a consistent relative order. |
| [3.3.1 Error Identification](https://www.w3.org/TR/WCAG22/#error-identification) | A | Shared | Submit errors, locate each field and confirm that the correction is explained and announced. |
| [3.3.2 Labels or Instructions](https://www.w3.org/TR/WCAG22/#labels-or-instructions) | A | Shared | Submit errors, locate each field and confirm that the correction is explained and announced. |
| [3.3.3 Error Suggestion](https://www.w3.org/TR/WCAG22/#error-suggestion) | AA | Shared | Submit errors, locate each field and confirm that the correction is explained and announced. |
| [3.3.4 Error Prevention (Legal, Financial, Data)](https://www.w3.org/TR/WCAG22/#error-prevention-legal-financial-data) | AA | Host | Provide help, review, verification or reversal appropriate to the transaction. |
| [3.3.5 Help](https://www.w3.org/TR/WCAG22/#help) | AAA | Host | Provide help, review, verification or reversal appropriate to the transaction. |
| [3.3.6 Error Prevention (All)](https://www.w3.org/TR/WCAG22/#error-prevention-all) | AAA | Host | Provide help, review, verification or reversal appropriate to the transaction. |
| [3.3.7 Redundant Entry](https://www.w3.org/TR/WCAG22/#redundant-entry) | A | Host | Reuse information entered earlier in the same process where required. |
| [3.3.8 Accessible Authentication (Minimum)](https://www.w3.org/TR/WCAG22/#accessible-authentication-minimum) | AA | Host | Test paste, password managers and alternatives to cognitive authentication tasks. |
| [3.3.9 Accessible Authentication (Enhanced)](https://www.w3.org/TR/WCAG22/#accessible-authentication-enhanced) | AAA | Host | Test paste, password managers and alternatives to cognitive authentication tasks. |
| [4.1.2 Name, Role, Value](https://www.w3.org/TR/WCAG22/#name-role-value) | A | Kit | Inspect computed names, roles, states and values before and after interaction. |
| [4.1.3 Status Messages](https://www.w3.org/TR/WCAG22/#status-messages) | AA | Shared | Listen for results, progress and errors without moving focus. |

## Component review tasks

| Catalog slug | Manual acceptance |
| --- | --- |
| button | Activate once with Enter and Space. Verify pending, disabled and recovered labels. |
| icon | Check the parent action name and suppress redundant decorative speech. |
| card | Read the heading and reach nested actions without focusing the container. |
| divider | Distinguish decorative lines from meaningful separators and read any label once. |
| accordion | Toggle each heading and skip collapsed content. |
| tabs | Move by arrows and verify the selected panel and its label. |
| segmented-control | Identify the selected value and change it without moving the group. |
| dropdown-menu | Skip unavailable commands and return to the trigger after Escape. |
| command-palette | Search using an IME and verify the active command before execution. |
| pagination | Find the current page and inspect the first and last boundaries. |
| select | Confirm the label and selected option separately after closing. |
| input | Read label, requirement, hint and error after invalid input. |
| checkbox | Hear checked, unchecked and mixed states when available. |
| radio-group | Enter once, change by arrow and leave the group. |
| switch | Toggle without changing the accessible label and confirm the state. |
| slider | Compare tap and arrow changes with the announced value and units. |
| badge | Read the status without color and confirm the trigger contains its visible label. |
| table | Sort and filter, then check headers and focus after row replacement. |
| charts | Find equivalent values and series labels without color or hover. |
| timeline | Confirm chronological order and the position of newly added events. |
| popover | Reach content, dismiss and return to the invoker. |
| breadcrumb | Identify the current page and skip decorative separators. |
| color-picker | Change a value by text alone and compare the resulting swatch. |
| flow-view | Hear each step title on arrival. Go back and land on the control that opened the step. |
| form | Submit incomplete data, correct the errors and retain valid fields. |
| virtual-list | Filter to a distant row, select it by keyboard and recover trigger focus. |
| dialog | Check title, initial focus, modal containment and return. |
| drawer | Reach the close control with enlarged text and restore the opener. |
| toast | Verify speech without a focus jump and allow recovery from timed dismissal. |
| progress | Check name and current value, including indeterminate progress. |
| upload-queue | Identify the failed file and reach retry or removal. |
| calendar | Navigate month boundaries, read the date and skip unavailable days. |
| tree-view | Expand and collapse by keyboard and verify hierarchy and position. |
| file-drop-zone | Select without dragging and verify rejection feedback. |
| tag-input | Compose and remove a named tag without losing the input cursor. |
| date-range-field | Distinguish endpoints and recover from reversed dates. |
| empty-state | Read the explanation before the recovery action. |
| alert-dialog | Verify the warning is read and cancellation is safe. |
| autocomplete | Check suggestions, no results, dismissal and retained text. |
| avatar | Confirm identity with a failed image and avoid duplicated initials. |
| checkbox-group | Read the group name, individual choices and validation feedback. |
| collapsible | Confirm expanded state and that hidden descendants leave the tab order. |
| combobox | Check active option changes while focus stays in the input. |
| context-menu | Open without a pointer and restore the original context. |
| field | Verify that the control references the correct label and description. |
| fieldset | Confirm the legend and inherited disabled state. |
| menubar | Navigate across top-level entries and exit nested menus. |
| meter | Hear the measurement, range and units without progress semantics. |
| navigation-menu | Reach every destination and dismiss transient panels. |
| number-field | Check typed and stepped values, limits and button names. |
| otp-field | Paste a complete code and correct an individual digit. Hear the reason when a code is rejected. |
| preview-card | Move from trigger into the preview and dismiss without moving the pointer. |
| scroll-area | Scroll by keyboard and exit at both ends. |
| toggle | Keep a stable name while the pressed state changes. |
| toggle-group | Inspect single and multiple selection behavior and roving focus. |
| toolbar | Move between tools, operate them and exit with Tab. |
| tooltip | Show by focus, dismiss with Escape and verify the trigger name. |
