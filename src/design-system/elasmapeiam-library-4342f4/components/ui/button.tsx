import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";
import { Icon } from "./icon";
const buttonVariants = cva("h-control rounded-pill px-6 py-0 inline-flex shrink-0 items-center justify-center gap-2 font-sans text-body leading-subtitle font-medium transition-[color,background-color,border-color,transform] duration-160 ease-out-strong active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-tinta focus-visible:outline-offset-2 disabled:pointer-events-none disabled:text-cinza", {
  variants: {
    variant: {
      primary: "bg-tinta text-papel border border-tinta hover:bg-tinta/90 disabled:bg-nevoa disabled:border-nevoa",
      secondary: "border-[1.5px] border-tinta bg-papel text-tinta hover:bg-nevoa disabled:border-nevoa disabled:bg-papel",
      icon: "w-control px-0 border border-transparent text-tinta hover:bg-nevoa disabled:bg-nevoa [&_svg]:size-6",
      fab: "h-fab w-fab px-0 border border-transparent bg-tinta text-papel shadow-fab hover:bg-tinta/90 disabled:bg-nevoa [&_svg]:size-6",
    },
    iconTone: { rose: "", lilac: "" },
  },
  compoundVariants: [
    { variant: "icon", iconTone: "rose", className: "bg-nevoa hover:bg-tinta/8" },
    { variant: "icon", iconTone: "lilac", className: "bg-nevoa hover:bg-tinta/8" },
  ],
  defaultVariants: { variant: "primary", iconTone: "rose" },
});
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> { loading?: boolean }
/** Pill action; icon and fab are circular and require a Portuguese aria-label.
 * (10/12) Encolhe 3% ao apertar (160ms): no celular não existe hover, é o sinal de que o toque foi recebido. */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant = "primary", iconTone, loading = false, disabled, children, type = "button", ...props }, ref) => {
  return <button ref={ref} type={type} className={cn(buttonVariants({variant,iconTone}),className)} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>{loading && <span className="size-4 animate-spin rounded-pill border-2 border-current border-t-transparent" aria-hidden="true"/>}{children ?? (variant === "fab" ? <Icon name="Plus"/> : null)}</button>;
});
