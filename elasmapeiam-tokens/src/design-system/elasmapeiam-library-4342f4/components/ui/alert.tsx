import { forwardRef, type HTMLAttributes } from "react";
import { cn } from "../../lib/utils";
export interface AlertProps extends HTMLAttributes<HTMLDivElement> { variant?: "info" | "success" | "warning" | "error" }
const variants={info:"border-tinta bg-nevoa",success:"border-verde bg-nevoa",warning:"border-tinta bg-nevoa",error:"border-tinta bg-nevoa"};
export const Alert = forwardRef<HTMLDivElement,AlertProps>(({className,variant="info",...props},ref)=><div ref={ref} role={variant === "error" ? "alert" : "status"} className={cn("rounded-input border p-4 text-subtitle leading-subtitle text-tinta",variants[variant],className)} {...props}/>);
