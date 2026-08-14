import { useState } from 'react';
import { cn } from '../lib/utils';

export function AppIcon({
  src,
  name,
  size = "md",
}: {
  src: string;
  name: string;
  size?: "sm" | "md";
}) {
  const [error, setError] = useState(false);
  const dims =
    size === "sm"
      ? "w-6 h-6 rounded-lg text-[10px]"
      : "w-10 h-10 rounded-xl text-xs";

  if (error || !src) {
    return (
      <div
        className={cn(
          dims,
          "bg-surface border border-border flex items-center justify-center font-bold text-text-muted shrink-0",
        )}
      >
        {name.charAt(0)}
      </div>
    );
  }

  return (
    <img src={src}
      alt={name}
      onError={() => setError(true)}
      className={cn(
        dims,
        "object-contain bg-surface border border-border p-1 shrink-0 shadow-sm",
      )}
    />
  );
}
