"use client";

import { useState } from "react";

export function ExpandableText({
  text,
  limit = 140,
  className = "",
}: {
  text: string;
  limit?: number;
  className?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  if (!text || text.length <= limit) {
    return <span className={className}>{text}</span>;
  }
  return (
    <span className={className}>
      {expanded ? text : text.slice(0, limit).trimEnd() + "… "}
      <button
        type="button"
        className="text-link link-inline inline text-xs"
        aria-expanded={expanded}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setExpanded((prev) => !prev);
        }}
      >
        {expanded ? "Show less" : "Show more"}
      </button>
    </span>
  );
}
