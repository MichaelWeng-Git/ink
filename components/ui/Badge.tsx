import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default: "bg-foreground text-background",
        secondary: "bg-muted text-foreground",
        outline: "border-2 border-border text-foreground bg-transparent",
        cinnabar: "bg-cinnabar-soft text-cinnabar-deep",
        jade: "bg-jade-soft text-jade-deep",
        apricot: "bg-apricot-soft text-apricot-deep",
        sky: "bg-sky-soft text-sky-deep",
        plum: "bg-plum-soft text-plum",
      },
    },
    defaultVariants: { variant: "secondary" },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
