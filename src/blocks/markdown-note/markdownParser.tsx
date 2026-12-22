import type { ReactNode } from 'react';

/**
 * Lightweight, XSS-safe Markdown-to-React renderer for study notes.
 * Supports headings (#, ##, ###), bullet lists, blockquotes, bold, italic, and inline code.
 */
function renderInline(text: string): ReactNode[] {
  const tokens: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold text-slate-900">
          {raw.slice(2, -2)}
        </strong>
      );
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[12px] text-slate-800"
        >
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push(
        <em key={key++} className="italic text-slate-700">
          {raw.slice(1, -1)}
        </em>
      );
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

export function renderMarkdownBlocks(markdown: string): ReactNode[] {
  const lines = markdown.split('\n');
  const elements: ReactNode[] = [];
  let listItems: string[] = [];
  let key = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    elements.push(
      <ul
        key={`ul-${key++}`}
        className="my-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-700"
      >
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInline(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2));
      continue;
    }

    flushList();

    if (!line.trim()) {
      continue;
    }

    if (line.startsWith('### ')) {
      elements.push(
        <h3
          key={`h3-${key++}`}
          className="mt-4 mb-1.5 text-sm font-semibold text-slate-900"
        >
          {renderInline(line.slice(4))}
        </h3>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h2
          key={`h2-${key++}`}
          className="mt-5 mb-2 text-base font-semibold text-slate-900"
        >
          {renderInline(line.slice(3))}
        </h2>
      );
    } else if (line.startsWith('# ')) {
      elements.push(
        <h1
          key={`h1-${key++}`}
          className="mt-1 mb-3 border-b border-slate-100 pb-2 text-lg font-bold text-slate-900"
        >
          {renderInline(line.slice(2))}
        </h1>
      );
    } else if (line.startsWith('> ')) {
      elements.push(
        <blockquote
          key={`bq-${key++}`}
          className="my-3 rounded-r-lg border-l-3 border-slate-300 bg-slate-50 px-3.5 py-2 text-xs leading-relaxed text-slate-600"
        >
          {renderInline(line.slice(2))}
        </blockquote>
      );
    } else {
      elements.push(
        <p
          key={`p-${key++}`}
          className="my-2 text-sm leading-relaxed text-slate-700"
        >
          {renderInline(line)}
        </p>
      );
    }
  }

  flushList();
  return elements;
}
