import { cn } from "@/lib/utils";

export function Skeleton({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-xl bg-muted/80",
        className,
      )}
      {...props}
    />
  );
}

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-2xl border border-border bg-surface p-5", className)}>
      <Skeleton className="h-5 w-1/2 mb-3" />
      <Skeleton className="h-4 w-3/4 mb-2" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

export function HanziSkeleton({ size = 200 }: { size?: number }) {
  return (
    <div
      className="rounded-2xl bg-muted/60 animate-pulse flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <div className="font-hanzi text-foreground/10 select-none" style={{ fontSize: size * 0.45 }}>
        字
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <CardSkeleton key={i} />
      ))}
    </div>
  );
}
