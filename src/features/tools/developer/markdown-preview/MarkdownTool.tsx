// components/tools/developer/markdown/MarkdownTool.tsx
"use client";
import { AccessibleTextarea } from "@/components/ui/AccessibleControls";

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Trash2, Copy, Check } from "@/components/icons";

import { useThemeColors } from "@/hooks/useThemeColors";
import {
  useMarkdownContent,
  type MarkdownToolContent,
} from "./markdown.content";

export default function MarkdownTool() {
  const theme = useThemeColors();
  const content: MarkdownToolContent = useMarkdownContent();

  const [markdown, setMarkdown] = useState(content.ui.demo.defaultMarkdown);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6 h-[600px]">
      {/* ویرایشگر */}
      <div
        className={`flex flex-col rounded-3xl border shadow-sm overflow-hidden ${theme.card} ${theme.border}`}
      >
        <div
          className={`flex items-center justify-between px-4 py-3 border-b ${theme.border} bg-zinc-50 dark:bg-zinc-900/50`}
        >
          <span className={`text-xs font-bold ${theme.textMuted}`}>
            {content.ui.editor.title}
          </span>
          <div className="flex gap-2">
            <button aria-label={content.ui.buttons.clear}
              onClick={() => setMarkdown("")}
              className="p-2 text-[var(--app-error-text)] hover:bg-[var(--app-error-bg)] rounded-lg transition-colors"
              title={content.ui.buttons.clear}
            >
              <Trash2 size={16} />
            </button>
            <button aria-label={content.ui.buttons.copy}
              onClick={handleCopy}
              className={`p-2 rounded-lg transition-colors ${
                copied
                  ? "text-[var(--app-success-text)] bg-[var(--app-success-bg)]"
                  : "text-zinc-400 hover:bg-zinc-100"
              }`}
              title={content.ui.buttons.copy}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </div>
        </div>
        <AccessibleTextarea
          value={markdown}
          onChange={(e) => setMarkdown(e.target.value)}
          className={`flex-1 w-full p-6 resize-none focus:outline-none font-mono text-sm leading-relaxed bg-transparent ${theme.text}`}
          placeholder={content.ui.editor.placeholder}
        />
      </div>

      {/* پیش‌نمایش */}
      <div
        className={`flex flex-col rounded-3xl border shadow-sm overflow-hidden ${theme.card} ${theme.border}`}
      >
        <div
          className={`px-4 py-3 border-b ${theme.border} bg-zinc-50 dark:bg-zinc-900/50`}
        >
          <span className={`text-xs font-bold ${theme.textMuted}`}>
            {content.ui.preview.title}
          </span>
        </div>

        <div
          className={`flex-1 w-full p-8 overflow-auto markdown-body ${theme.text}`}
        >
          {/* استایل‌های اختصاصی برای پیش‌نمایش */}
          <style jsx global>{`
            .markdown-body h1,
            .markdown-body .md-h1 {
              font-size: 2em;
              font-weight: 800;
              margin-bottom: 0.5em;
              border-bottom: none;
              padding-bottom: 0;
              margin-top: 0;
            }
            .markdown-body h2 {
              font-size: 1.5em;
              font-weight: 700;
              margin-top: 1em;
              margin-bottom: 0.5em;
              border-bottom: 1px solid #ddd;
              padding-bottom: 0.3em;
            }
            .markdown-body h3 {
              font-size: 1.25em;
              font-weight: 600;
              margin-top: 1em;
              margin-bottom: 0.5em;
            }
            .markdown-body p {
              margin-bottom: 1em;
              line-height: 1.7;
            }
            .markdown-body ul {
              list-style-type: disc;
              padding-right: 1.5em;
              margin-bottom: 1em;
            }
            .markdown-body ol {
              list-style-type: decimal;
              padding-right: 1.5em;
              margin-bottom: 1em;
            }
            .markdown-body blockquote {
              border-right: 4px solid #ddd;
              padding-right: 1em;
              color: #666;
              font-style: italic;
              margin: 1em 0;
            }
            .markdown-body code {
              background: rgba(100, 100, 100, 0.1);
              padding: 0.2em 0.4em;
              font-family: monospace;
              font-size: 0.9em;
              border-radius: 6px;
            }
            .markdown-body pre {
              background: #1e1e1e;
              color: #eee;
              padding: 1em;
              border-radius: 12px;
              overflow-x: auto;
              margin: 1em 0;
              direction: ltr;
              text-align: left;
            }
            .markdown-body pre code {
              background: transparent;
              padding: 0;
              color: inherit;
            }
            .markdown-body a {
              color: var(--app-accent);
              text-decoration: underline;
            }
            .markdown-body hr {
              border: 0;
              border-top: 2px solid #eee;
              margin: 2em 0;
            }
            .markdown-body img {
              max-width: 100%;
              border-radius: 12px;
            }
            .markdown-body table {
              width: 100%;
              border-collapse: collapse;
              margin: 1em 0;
            }
            .markdown-body th,
            .markdown-body td {
              border: 1px solid #ddd;
              padding: 8px;
              text-align: right;
            }
            .markdown-body th {
              background-color: rgba(0, 0, 0, 0.05);
              font-weight: bold;
            }
          `}</style>

          <ReactMarkdown components={{ h1: ({ children }) => <h2 className="md-h1">{children}</h2> }}>{markdown}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
