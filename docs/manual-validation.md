# Manual acceptance checklist — v1.1.0

Record device, operating system, browser/version, date, tester, outcome and any defect. Do not mark a check passed unless it was performed. Browser emulation is not a physical-device test.

| Check | Expected outcome |
| --- | --- |
| Windows Chrome/Edge; macOS Safari; Android Chrome; iPhone/iPad Safari | App opens, controls respond, Greek/English switch works |
| Real classroom projector / interactive board | Number, groups and timer are legible at distance; touch and close controls work |
| Native full screen | Enters/exits where supported; otherwise ordinary presentation view still works |
| Installation | Native browser menu / iOS Add to Home Screen; icon and standalone launch work |
| Offline after initial load | Disconnect network, reopen installed or cached app; draw, groups, timer, history and CSV work |
| Update | New cache activates after old app windows close; numeric session persists |
| Audio | Default silent; when enabled, audible completion signal if device allows it; visual signal always present |
| Keyboard only | Skip link, tab order, visible focus, Enter in range fields, controls, dialog focus and Escape work |
| NVDA or JAWS with desktop browser; VoiceOver with Safari | Labels, numeric result, statuses and dialog are announced; timer does not announce every tick |
| 200% zoom and narrow viewport | No loss of controls or horizontal page scrolling |
| High contrast / forced colors | Controls and current presentation selection remain distinguishable |
| Reduced motion | No distracting motion; no essential information conveyed solely through animation |
| Storage blocked / private browsing | Temporary-session warning, app remains functional |
| Classroom privacy | Only numbers; no student name fields, accounts or rosters |

Automated axe-core checks supplement, but do not replace, manual WCAG 2.2 assessment. No claim of certified conformance is made.
