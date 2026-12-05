// Minimal stand-in for the shadcn/ui Button (only the variants this app uses).
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors " +
  "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-300/50 " +
  "disabled:pointer-events-none disabled:opacity-50 h-9 px-4 py-2";

const variants = {
  default: "bg-cyan-500/20 text-cyan-50 shadow hover:bg-cyan-500/30",
  outline: "border bg-transparent shadow-sm",
};

export const Button = forwardRef(function Button({ className, variant = "default", ...props }, ref) {
  return <button ref={ref} className={cn(base, variants[variant] || variants.default, className)} {...props} />;
});
