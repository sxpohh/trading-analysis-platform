import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-bold uppercase tracking-[0.1em] whitespace-nowrap transition-all outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-[var(--spotify-green-hover)] hover:scale-[1.02]",
        outline:
          "bg-transparent text-foreground shadow-[inset_0_0_0_1px_var(--ring)] hover:bg-secondary hover:shadow-[inset_0_0_0_1px_var(--foreground)]",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-popover",
        ghost:
          "bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground normal-case tracking-normal",
        destructive:
          "bg-destructive/15 text-destructive hover:bg-destructive/25 normal-case tracking-normal",
        link: "normal-case tracking-normal text-muted-foreground underline-offset-4 hover:text-foreground hover:underline font-bold",
        pill:
          "bg-secondary text-foreground hover:bg-popover font-bold uppercase tracking-[0.1em]",
        play:
          "rounded-full bg-primary text-primary-foreground hover:bg-[var(--spotify-green-hover)] hover:scale-105 shadow-[0_8px_24px_rgba(0,0,0,0.5)]",
      },
      size: {
        default: "h-9 gap-2 px-4 text-[0.875rem]",
        xs: "h-7 gap-1 px-3 text-[0.75rem] tracking-[0.08em]",
        sm: "h-8 gap-1.5 px-4 text-[0.8125rem]",
        lg: "h-11 gap-2 px-[2.6875rem] text-[0.875rem]",
        icon: "size-9 rounded-full",
        "icon-xs": "size-7 rounded-full [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-8 rounded-full",
        "icon-lg": "size-11 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  render,
  nativeButton,
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  const resolvedNativeButton = nativeButton ?? (render ? false : undefined)
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      render={render}
      nativeButton={resolvedNativeButton}
      {...props}
    />
  )
}

export { Button, buttonVariants }
