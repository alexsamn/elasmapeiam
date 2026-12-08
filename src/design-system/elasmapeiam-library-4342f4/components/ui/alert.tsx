import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "../../lib/utils";
export interface AlertProps extends HTMLAttributes<HTMLDivElement> { variant?: "info" | "success" | "warning" | "error" }
const variants={info:"border-lilas bg-lilas-soft",success:"border-safe bg-safe-soft",warning:"border-unconfirmed bg-unconfirmed-soft",error:"border-error bg-error-soft"};
export const Alert = forwardRef<HTMLDivElement,AlertProps>(({className,variant="info",...props},ref)=><div ref={ref} role={variant === "error" ? "alert" : "status"} className={cn("rounded-input border p-4 text-subtitle leading-subtitle text-preto",variants[variant],className)} {...props}/>);
