# Overleaf – Jump Back

**Go Back / Go Forward** for Overleaf's PDF viewer – like the back button in your browser or in VS Code.

You click a `\ref` link to "Section 3.2", an equation number or a citation in the PDF … and now you want to get back to where you were reading? Press **Alt + ,**.

| Action      | Windows / Linux | macOS          |
|-------------|-----------------|----------------|
| Go back     | `Alt` + `,`     | `Option` + `,` |
| Go forward  | `Alt` + `.`     | `Option` + `.` |

**[➜ Install the script](https://raw.githubusercontent.com/Andi-3108/overleaf-jump-back/main/overleaf-jump-back.user.js)** (needs Tampermonkey – see below)

## What counts as a jump?

- Clicking a link inside the PDF: sections, equations, figures, citations, table of contents
- Overleaf's "jump to PDF" arrow (code → PDF)

Normal scrolling with the mouse wheel, scrollbar or keyboard, and zooming, are **not** recorded – the history only contains the places you actually jumped away from.

## Installation (step by step)

### 1. Install Tampermonkey

Tampermonkey is a browser extension that runs small scripts ("userscripts") on websites.

- **Chrome / Comet / Brave / other Chromium browsers:** [Chrome Web Store](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo)
- **Firefox:** [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/tampermonkey/)
- **Edge:** [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/tampermonkey/iikmkjmpaadaobahmlepeloendndfphd)
- **Safari:** [Mac App Store](https://apps.apple.com/app/tampermonkey/id1482490089)

### 2. Allow user scripts (Chromium browsers only – important!)

Chrome and other Chromium-based browsers block userscripts until you allow them. Without this step the script is installed but **never runs**.

1. Open `chrome://extensions` (in Edge: `edge://extensions`).
2. Click **Details** under Tampermonkey.
3. Turn on **Allow User Scripts**.
   On older browser versions this switch doesn't exist – turn on **Developer mode** (top right) instead.

You can tell it's missing if the Tampermonkey menu shows a blue box saying *"Please enable the `Allow User Scripts` extension setting"*.

Firefox and Safari don't need this step.

### 3. Install the script

**Option A – one click:** open the [install link](https://raw.githubusercontent.com/Andi-3108/overleaf-jump-back/main/overleaf-jump-back.user.js). Tampermonkey shows an install page – click **Install**.

**Option B – manually:**

1. Click the Tampermonkey icon → **Create a new script…**
2. Delete the template text.
3. Paste the full contents of [`overleaf-jump-back.user.js`](overleaf-jump-back.user.js).
4. Save with `Ctrl` + `S` (`Cmd` + `S` on Mac).

### 4. Try it

1. Open (or reload with `F5`) an Overleaf project.
2. The Tampermonkey icon should show a small red **1** – the script is active on this page.
3. In the PDF, click a link (e.g. a section reference), then press **Alt + ,** – the PDF jumps back to where you were.

Tip: pin Tampermonkey to the toolbar (puzzle-piece icon → pin) so you can see the red badge.

## Configuration

Edit the `CONFIG` block at the top of the script (Tampermonkey icon → Dashboard → click the script):

- `target` – where the shortcuts jump:
  - `'pdf'` (default) – in the PDF viewer
  - `'editor'` – cursor jumps in the code editor (e.g. after clicking in the file outline)
  - `'auto'` – in whichever pane you used last
- `minJumpLines` – how far the editor cursor must move to count as a jump (default 8 lines)
- `maxHistory` – how many positions are remembered (default 100)

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Nothing happens, no red badge on the Tampermonkey icon | Script isn't running → see step 2 (*Allow User Scripts*), then reload Overleaf |
| Tampermonkey shows the script greyed out | Same – *Allow User Scripts* is off |
| Red badge is there, but the PDF doesn't jump back | Press `F12`, type `__overleafJumpBackPdf.container` in the console. If it says `null`, the PDF viewer wasn't detected – please [open an issue](https://github.com/Andi-3108/overleaf-jump-back/issues) |
| Works with the "Browser" PDF viewer? | No – set Overleaf's PDF viewer to **Overleaf** (Settings → PDF Viewer) |

## Limitations

- Relies on Overleaf's PDF.js viewer markup and the `UNSTABLE_editor:extensions` hook, which Overleaf may change without notice.
- History lives in the open tab only and is gone after a reload.
- In editor mode, the history is per file and resets when you switch files.

## Contributing

Bug reports and pull requests are welcome! Ideas for future versions:

- Toolbar buttons ← →
- Mouse back/forward buttons
- Cross-file history in editor mode
- Packaging as a Chrome/Firefox extension

## Background

Jumping back is a long-requested Overleaf feature ([overleaf/overleaf#1311](https://github.com/overleaf/overleaf/issues/1311)). This script fills the gap until Overleaf builds it in.

## Disclaimer

This is an independent, unofficial project. It is not affiliated with, endorsed by or sponsored by Overleaf / Digital Science. "Overleaf" is a trademark of its respective owner and is used here only to describe what the script works with.

The script runs entirely in your own browser: it only reads and changes the cursor and scroll position on your screen. It sends no data anywhere, does not access Overleaf's servers or APIs, and does not collect anything.

## License

[MIT](LICENSE) © 2026 Andreas Kagerbauer
