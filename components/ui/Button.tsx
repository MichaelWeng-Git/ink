import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        // Primary CTA — liquid glass, breeze. Was cinnabar.
        breeze:
          "glass-pill-filled text-white",
        // Legacy alias: cinnabar → now ALSO liquid glass breeze (kept for
        // backwards compat with components passing variant="cinnabar"; the
        // brand stopped being cinnabar-primary in the May 2026 palette pass).
        cinnabar:
          "glass-pill-filled text-white",
        // Confirmation / success — liquid glass jade
        jade:
          "glass-pill-filled glass-pill-filled-jade text-white",
        // Highlight — liquid glass apricot
        apricot:
          "glass-pill-filled glass-pill-filled-apricot text-white",
        // Plum accent
        plum:
          "glass-pill-filled glass-pill-filled-plum text-white",
        // Ink primary — flat dark, used for non-CTA / "back" actions
        ink:
          "bg-foreground text-background hover:brightness-110 active:scale-[0.97]",
        // Tertiary / secondary — translucent breeze glass
        outline:
          "glass-pill",
        ghost:
          "hover:bg-muted text-foreground active:scale-[0.97]",
        // Aliases for backwards compat
        default: "bg-foreground text-background hover:brightness-110 active:scale-[0.97]",
        secondary: "bg-muted text-foreground hover:brightness-95 active:scale-[0.97]",
      },
      size: {
        sm: "h-9 px-4 text-[13px] rounded-full",
        md: "h-11 px-5 text-sm rounded-full",
        lg: "h-12 px-7 text-[15px] rounded-full",
        icon: "h-10 w-10 rounded-full",
      },
    },
    defaultVariants: { variant: "ink", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  ),
);
Button.displayName = "Button";

export { buttonVariants };
