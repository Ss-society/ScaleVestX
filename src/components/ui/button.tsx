import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../utils/cn";

/**
 * Merged Button:
 * - Uses cva variants + asChild (Radix Slot) support
 * - Uses your preferred sizes (h-11 / h-12) and focus ring (blue)
 * - Keeps outline/ghost visibility + dark mode support
 * - Keeps icon rules
 */
export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2 whitespace-nowrap",
    "rounded-lg font-medium transition-colors",
    "disabled:pointer-events-none disabled:opacity-50",
    "focus:outline-none focus:ring-2 focus:ring-blue-500/30",
    // icon rules
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ].join(" "),
  {
    variants: {
      variant: {
        default:
          "bg-blue-600 text-white hover:bg-blue-700 border border-transparent " +
          "dark:bg-blue-600 dark:text-white dark:hover:bg-blue-700",
        destructive:
          "bg-red-600 text-white hover:bg-red-700 border border-transparent " +
          "dark:bg-red-600 dark:text-white dark:hover:bg-red-700",
        outline:
          "bg-white text-slate-900 border border-slate-300 hover:bg-slate-50 " +
          "dark:border-white/15 dark:bg-transparent dark:text-white dark:hover:bg-white/10",
        secondary:
          "bg-slate-100 text-slate-900 hover:bg-slate-200 border border-transparent " +
          "dark:bg-white/10 dark:text-white dark:hover:bg-white/15",
        ghost:
          "bg-transparent text-slate-900 hover:bg-slate-100 border border-transparent " +
          "dark:text-white dark:hover:bg-white/10",
        link: "text-blue-600 underline-offset-4 hover:underline dark:text-blue-400",
      },
      size: {
        sm: "h-9 px-4 text-sm",
        default: "h-11 px-5 text-sm",
        lg: "h-12 px-6 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        data-slot="button"
        type={type ?? "button"}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
