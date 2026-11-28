import React, { useState } from "react";
import { Check, Copy, FileCode2 } from "lucide-react";

const KEYWORDS = new Set([
  "def",
  "return",
  "if",
  "elif",
  "else",
  "for",
  "while",
  "import",
  "from",
  "as",
  "class",
  "try",
  "except",
  "raise",
  "with",
  "const",
  "let",
  "var",
  "function",
  "async",
  "await",
  "export",
  "default",
  "true",
  "false",
  "True",
  "False",
  "None",
  "null",
  "undefined",
  "and",
  "or",
  "not",
  "in",
  "is",
]);

function highlightTokens(line) {
  // Tokenize comments, strings, numbers, and keywords cleanly without innerHTML
  const trimmed = line.trimStart();
  if (trimmed.startsWith("#") || trimmed.startsWith("//")) {
    return <span className="text-slate-500 italic">{line}</span>;
  }

  const tokenRegex = /("[^"\\]*(?:\\.[^"\\]*)*"|'[^'\\]*(?:\\.[^'\\]*)*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
  const parts = [];
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = tokenRegex.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('"') || token.startsWith("'")) {
      parts.push(
        <span key={key++} className="text-amber-300">
          {token}
        </span>
      );
    } else if (/^\d/.test(token)) {
      parts.push(
        <span key={key++} className="text-purple-300">
          {token}
        </span>
      );
    } else if (KEYWORDS.has(token)) {
      parts.push(
        <span key={key++} className="text-blue-400 font-medium">
          {token}
        </span>
      );
    } else {
      parts.push(token);
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

export default function CodeBlock({
  code = "",
  title = "Code Snippet",
  language = "text",
  showLineNumbers = true,
  isDiff = false,
}) {
  const [copied, setCopied] = useState(false);
  const lines = String(code).split("\n");
  const looksLikeDiff =
    isDiff ||
    language === "diff" ||
    lines.some((l) => l.startsWith("+++") || l.startsWith("---") || l.startsWith("@@"));

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-xl border border-[#222634] bg-[#0B0D12] overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-[#13161F] border-b border-[#222634]">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode2 className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
          <span className="font-mono text-xs text-slate-200 truncate">{title}</span>
          {language && (
            <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#0B0D12] border border-[#222634] text-slate-400">
              {language}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[28px] rounded-md text-xs font-mono text-slate-300 bg-[#0B0D12] border border-[#222634] hover:border-blue-500/50 hover:text-blue-300 transition"
          aria-label={`Copy ${title} to clipboard`}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span className="text-emerald-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
        <span className="sr-only" aria-live="polite">
          {copied ? `${title} copied to clipboard` : ""}
        </span>
      </div>

      <div className="overflow-x-auto font-mono text-xs leading-6">
        <pre className="p-0 m-0">
          <code className="block min-w-max">
            {lines.map((line, index) => {
              const isAdded = looksLikeDiff && line.startsWith("+") && !line.startsWith("+++");
              const isRemoved = looksLikeDiff && line.startsWith("-") && !line.startsWith("---");
              const isHunk = looksLikeDiff && line.startsWith("@@");

              const rowBg = isAdded
                ? "bg-emerald-500/10 text-emerald-200"
                : isRemoved
                ? "bg-rose-500/10 text-rose-200"
                : isHunk
                ? "bg-blue-500/10 text-blue-300"
                : "text-slate-200";

              const gutterClass = isAdded
                ? "text-emerald-400 border-r border-emerald-500/30 bg-emerald-500/10"
                : isRemoved
                ? "text-rose-400 border-r border-rose-500/30 bg-rose-500/10"
                : "text-slate-500 border-r border-[#1E2332]";

              return (
                <div key={index} className={`flex items-stretch px-3 ${rowBg}`}>
                  {showLineNumbers && (
                    <span
                      className={`select-none w-10 shrink-0 pr-3 mr-3 text-right tabular-nums ${gutterClass}`}
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                  )}
                  <span className="whitespace-pre flex-1">
                    {isAdded || isRemoved || isHunk ? line : highlightTokens(line)}
                  </span>
                </div>
              );
            })}
          </code>
        </pre>
      </div>
    </div>
  );
}
