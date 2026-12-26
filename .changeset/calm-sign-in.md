---
"utsuri": patch
---

Add the pieces a sign-in flow needs.

FlowView shows one step of a task at a time. It animates in the direction of travel, moves focus to the new step and returns it on the way back. PasswordInput adds a reveal button that keeps the caret in place and hides the value again when the form is submitted.

OTPField accepts `description`, `error` and `autoComplete`. Include `error` from the start to reserve its line. Field announces errors that arrive while the control already has focus, and it now shows `error` when you set `invalid`. An input inside an input group shows the danger border when `aria-invalid` is true.

New icons: `device-mobile`, `envelope-simple`, `eye`, `eye-slash`, `fingerprint`, `password` and `user-circle`.
