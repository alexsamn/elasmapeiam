import {forwardRef, type SVGProps} from "react";
import {cn} from "../../lib/utils";

export interface ULockIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
  strokeWidth?: number | string;
}
/** U-lock (cadeado de bike) desenhado para a linha "Leve cadeado", com a mesma API de tamanho do Lucide. */
export const ULockIcon = forwardRef<SVGSVGElement, ULockIconProps>(
  ({size = 24, strokeWidth = 2, className, children, ...props}, ref) => (
    <svg ref={ref} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("shrink-0", className)} {...props}>
      <path d="M8.5 16V6.5a3.5 3.5 0 0 1 7 0V16"/>
      <rect x="5" y="16" width="14" height="4" rx="2"/>
      {children}
    </svg>
  ),
);
