# QodeForge

**A browser-based toolbox by XenonQode.** Convert PDFs and office files, edit images, prepare text for AI workflows, and work with code from one catalogue. QodeForge supports English and Persian, including right-to-left layouts. Many tools process files on your device. Each tool’s guide explains how it works and what it accepts.

**[Open QodeForge](https://qodeforge.ir/en)** · **[نسخهٔ فارسی](https://qodeforge.ir/fa)** · **[XenonQode.ir](https://xenonqode.ir/)**

## Tools and features

- **Documents and PDFs** — Merge PDFs, edit pages, and convert between document and image formats.
- **Images** — Compress and resize images, remove backgrounds, stitch photos, and extract text.
- **Audio** — Trim, adjust volume and equalize the same source across tabs. Convert an audio file to MP3, WAV, OGG, M4A or FLAC in your browser.
- **AI and development** — Prepare prompts and files, review AI responses, edit code, and format JSON.
- **Forge Send** — Share files, folders, and text directly between devices. [Open Forge Send](https://send.qodeforge.ir/)

Browse in a grid or list, filter and sort by category or name, and pin the tools you use most. See the [release notes](https://qodeforge.ir/en/changelog) for version history.

## Local development

Use Node.js 22 and npm.

```sh
npm ci
npm run dev
```

Open [the English interface](http://localhost:3000/en) or [the Persian interface](http://localhost:3000/fa). The production build writes a static export to `out/`.

```sh
npm run build
npm run verify-seo
npm run verify-interface
npm run verify-processing
```

| Path | Purpose |
| --- | --- |
| `src/app/[locale]/` | Localized Next.js routes and page metadata |
| `src/features/tools/` | Tool implementations and tool-specific interface content |
| `src/config/tools.ts` | Tool catalogue and route registration |
| `src/components/ui/` | Shared controls and file transfer components |

- [Current interface and export workflow](docs/current-interface-and-exports.md)
- [Shared controls and keyboard behavior](docs/panel-controls.md)
- [AI tools and processing](docs/ai-tools-and-processing.md)
- [SEO, locale routing, and deployment checks](docs/seo-and-accessibility.md)

## License

QodeForge is proprietary software released under the XenonQode brand. Copyright 2025 YUO ZAR SEIPH. All rights reserved.

The license permits personal and educational use. It prohibits commercial use, redistribution, forks, derivative works, and reuse of the source code or interface design. The [full license](./LICENSE) governs use of the software and sets the terms for contributions.

For licensing or product inquiries, use the [QodeForge contact page](https://qodeforge.ir/en/contact).
