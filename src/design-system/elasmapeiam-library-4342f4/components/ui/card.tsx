import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "../../lib/utils";
export interface CardProps extends HTMLAttributes<HTMLDivElement> { variant?: "default" | "soft" | "selected" }
export const Card = forwardRef<HTMLDivElement,CardProps>(({className,variant="default",...props},ref)=><div ref={ref} className={cn("rounded-card border p-6 sm:p-6 font-sans text-body leading-body text-card-foreground",variant === "soft" ? "bg-nevoa border-nevoa" : variant === "selected" ? "bg-papel border-[1.5px] border-tinta" : "bg-papel border-nevoa",className)} {...props}/>);
