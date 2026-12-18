import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "../../lib/utils";
export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> { variant?: "pink" | "green" | "blue" | "yellow" | "lilac" | "neutral" }
const variants = {pink:"bg-nevoa",green:"bg-nevoa",blue:"bg-nevoa",yellow:"bg-nevoa",lilac:"bg-nevoa",neutral:"bg-nevoa text-secondary-foreground"};
export const Badge = forwardRef<HTMLSpanElement,BadgeProps>(({className,variant="neutral",...props},ref)=><span ref={ref} className={cn("inline-flex items-center gap-1 rounded-pill px-3 py-1 text-chip leading-chip font-medium text-tinta",variants[variant],className)} {...props}/>);
