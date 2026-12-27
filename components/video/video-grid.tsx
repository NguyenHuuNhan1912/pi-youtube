import type { ReactNode } from "react";

export function VideoGrid({ children }: { children: ReactNode }) {
  return <ul className="video-grid">{children}</ul>;
}

export function Bone({ className }: { className: string }) {
  return (
    <div className={`relative overflow-hidden bg-hover ${className}`}>
      <div className="absolute inset-0 animate-shimmer bg-linear-to-r from-transparent via-foreground/5 to-transparent" />
    </div>
  );
}

export function VideoGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div aria-hidden className="video-grid">
      {Array.from({ length: count }, (_, index) => (
        <div key={index}>
          <Bone className="aspect-video rounded-xl" />
          <div className="mt-3 flex gap-3">
            <Bone className="size-9 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2 pt-1">
              <Bone className="h-4 rounded" />
              <Bone className="h-3 w-2/3 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function RowsSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div aria-hidden className="space-y-4">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex gap-3 p-2">
          <Bone className="aspect-video w-32 rounded-lg sm:w-44" />
          <div className="flex-1 space-y-2 pt-1">
            <Bone className="h-4 max-w-md rounded" />
            <Bone className="h-3 w-1/3 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}
