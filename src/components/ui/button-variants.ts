// Plain module (no Solid imports) so Astro components can share the button
// classes without shipping or rendering any Solid runtime.
import { cva } from "class-variance-authority";

// Typography and focus treatment of the UI SDK buttons. The `subtle` and
// `inverse` variants leave it out because the Astro Button and the login
// submit button inherit the font weight and use the browser focus outline.
const uiButton =
  "justify-center whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:shrink-0";

const buttonVariants = cva("inline-flex items-center gap-2", {
  variants: {
    variant: {
      default: `${uiButton} bg-primary text-primary-foreground hover:bg-primary/90`,
      destructive: `${uiButton} bg-destructive text-destructive-foreground hover:bg-destructive/90`,
      outline: `${uiButton} border border-tertiary hover:bg-accent hover:text-accent-foreground`,
      secondary: `${uiButton} bg-secondary text-secondary-foreground hover:bg-secondary/80`,
      ghost: `${uiButton} hover:bg-accent hover:text-accent-foreground`,
      link: `${uiButton} text-primary underline-offset-4 hover:underline`,
      // Bordered pill used by the Astro Button ("Back to top", RSS subscribe).
      subtle:
        "relative group w-fit flex-nowrap rounded-sm border border-black/15 text-sm transition-[color,background-color,transform] duration-300 ease-in-out hover:bg-black/5 hover:text-black active:scale-[0.96] dark:border-white/20 dark:hover:bg-white/5 dark:hover:text-white hover:cursor-pointer",
      // High-contrast form submit (login).
      inverse:
        "flex justify-center rounded-lg bg-black font-medium text-white transition-colors hover:bg-black/90 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-black dark:hover:bg-white/90",
    },
    size: {
      default: "h-10 px-4 py-2",
      sm: "h-9 px-3 text-xs",
      lg: "h-11 px-8",
      icon: "size-10",
      compact: "px-3 py-1.5",
      block: "w-full px-4 py-3",
    },
  },
  defaultVariants: {
    variant: "default",
    size: "default",
  },
});

export { buttonVariants };
