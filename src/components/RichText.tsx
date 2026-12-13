import Link from "next/link";
import { Fragment, memo } from "react";

const INLINE_TOKEN_RE =
  /(\*\*[^*\n]+\*\*|\*[^*\n]+\*|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<]+|@[a-zA-Z0-9_]+|#[a-zA-Z0-9_]+)/g;

function renderInlineTokens(text: string): React.ReactNode[] {
  const parts = text.split(INLINE_TOKEN_RE);

  return parts.map((part, idx) => {
    if (!part) return null;

    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }

    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }

    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-muted px-1.5 py-0.5 font-mono text-[13px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    if (part.startsWith("[")) {
      const match = part.match(/^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (match) {
        return (
          <a
            key={idx}
            href={match[2]}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-sky-500 hover:underline break-all"
          >
            {match[1]}
          </a>
        );
      }
    }

    if (part.startsWith("http://") || part.startsWith("https://")) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="text-sky-500 hover:underline break-all"
        >
          {part}
        </a>
      );
    }

    if (part.startsWith("@") && part.length > 1) {
      const username = part.slice(1);
      return (
        <Link
          key={idx}
          href={`/profile/${username}`}
          onClick={(e) => e.stopPropagation()}
          className="text-sky-500 hover:underline"
        >
          {part}
        </Link>
      );
    }

    if (part.startsWith("#") && part.length > 1) {
      const tag = part.slice(1);
      return (
        <Link
          key={idx}
          href={`/explore?q=${encodeURIComponent(tag)}`}
          onClick={(e) => e.stopPropagation()}
          className="text-sky-500 hover:underline"
        >
          {part}
        </Link>
      );
    }

    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export const RichText = memo(function RichText({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const lines = content.split("\n");

  return (
    <div className={className}>
      {lines.map((line, i) => {
        const bulletMatch = line.match(/^[-*]\s+(.*)$/);
        if (bulletMatch) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-muted-foreground/70 shrink-0" />
              <span className="min-w-0 flex-1 break-words">
                {renderInlineTokens(bulletMatch[1])}
              </span>
            </div>
          );
        }

        if (!line) {
          return <div key={i} className="h-2" />;
        }

        return (
          <p key={i} className="break-words">
            {renderInlineTokens(line)}
          </p>
        );
      })}
    </div>
  );
});
