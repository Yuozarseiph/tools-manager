# Current interface and file exports

Applies to **27.1.1**. The active catalogue has 53 entries. My system info, What is my IP and the empty System category have been removed from the catalogue, docs, sitemap and routing configuration.

## Opening and converting files

Choose a file using the upload control, drop it in the upload area, or paste it with Ctrl+V or Command+V when the browser supplies a file. Text-only clipboard content continues to work in editable fields. If a page has several upload controls, focus the intended control before pasting.

The audio editor shares one file across Trim, Volume, Equalizer and Convert format. Moving between tabs preserves editing settings and pauses preview playback. Format conversion uses the original file, with MP3, WAV, OGG, M4A and FLAC output. The browser may download FFmpeg on the first conversion. Audio files stay on the device.

The web app and Windows builds are at 27.1.1. The download page links to the Setup and Portable executables in the GitHub release.

## Saving a file

1. Provide input, choose settings and request a downloadable export.
2. Once the file is ready, keep or edit its suggested name in the save dialog. The extension follows the generated format; Persian and other Unicode names are supported.
3. Select **Save file** to hand the file to the browser, or **Cancel** to close without starting a download. The browser controls the final location and any operating-system save prompt.

There is no filename panel above tool pages. Pending exports stay in memory and are cancelled when navigating away. Code-editor files connected to disk keep the editor's own save controls. Pinned-tool backups keep their existing export dialog.

## Inline status

| Operation | Location and meaning |
| --- | --- |
| Reading a selected file | Beside input controls; a local read, not a server upload |
| Receiving a model, engine or requested resource | Beside the relevant controls; received/total bytes when known and transfer speed while running |
| Processing | A separate short inline message for running, completed, cancelled or failed processing |
| Saving generated output | Beside output controls; confirms handoff to the browser, not a completed disk write |

The floating activity-history panel has been removed. Unknown totals use indeterminate progress. Finished notices expire; errors remain visible longer. Internal Blob reads are not shown as new user-file uploads. Resource caches contain public engines/models, not user input.

## Navigation and accessibility

The header floats away from the viewport edges and uses a theme-aware translucent surface with backdrop blur. Text, inputs, cards and visible keyboard focus follow shared light/dark tokens. Persian UI uses the supplied Persian font; English UI retains Latin digits. Cards, filters and layout controls adapt to narrow viewports.

The save dialog selects the suggested filename, traps focus, blocks background scrolling and supports Escape. Closing restores focus to the initiating control. Text-file import uses a native button with Enter support. Reduced-motion preferences and the reduced-transparency header fallback are retained.

## Developer integration

Use `saveFile(blob, suggestedName, mime?)` from `src/lib/files/file-export.ts`, or `saveText(...)` from `src/lib/files/transfer.ts`, for downloadable output. The returned promise resolves to `true` after confirmation or `false` on cancellation. Anchor/downloadjs paths, XLSX serialization and PDF Blob generation feed this flow. Native download initiation belongs in `downloadExport`, after confirmation.

`ExportDialog` mounts once in `SiteLayout`. `ActivityCenter` now routes inline notices to the initiating controls. `activity-origin.ts` scopes notices to the current route and retains nearby placement if controls are replaced. `OutputNameSettings` is a compatibility no-op with no visible panel.

Registry entries drive the catalogue, categories, sitemap and Apache configuration. In-app documentation contains one entry per active tool, with duplicate guides merged, missing entries filled and links taken from the registry. Retired IDs are filtered from loaded/imported pins. Retired localized, legacy and Markdown URLs were checked for HTTP 404 locally. Static-export development mode allows those parameters to reach the category's not-found guard; production category exports include active categories only.

## Verification and limits

```text
node scripts/verify-documentation.mjs
node scripts/verify-interface.mjs
node scripts/verify-ui-contrast.mjs
node scripts/verify-output-names.mjs
node scripts/verify-export-flow.mjs
node scripts/verify-processing.mjs
```

Chromium smoke checks cover all 38 built-in tools with file inputs in Persian and English, at 1366 px and 390 px. Each tool received a small fixture of an accepted type. The home-page pinned settings import was also checked. End-to-end checks cover representative image, document, spreadsheet and text imports, keyboard paste, audio tab state and downloadable output in all five conversion formats. Browser and device limits still apply to large inputs and to formats made available by the system clipboard.
