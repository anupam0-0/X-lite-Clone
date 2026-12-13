"use client";

import { memo, useMemo } from "react";
import { formatCompactTime } from "@/lib/utils";

export const FormattedTime = memo(function FormattedTime({
  date,
  className,
}: {
  date: Date | string | number;
  className?: string;
}) {
  const formatted = useMemo(() => {
    const d = date instanceof Date ? date : new Date(date);
    return {
      iso: d.toISOString(),
      title: d.toLocaleString(),
      label: formatCompactTime(d),
    };
  }, [date]);

  return (
    <time
      dateTime={formatted.iso}
      title={formatted.title}
      className={className}
      suppressHydrationWarning
    >
      {formatted.label}
    </time>
  );
});
