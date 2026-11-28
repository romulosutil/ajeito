import { tv } from "tailwind-variants";
import type { CSSProperties } from "react";

const chip = tv({
  slots: { base: "inline-flex items-center", label: "font-medium" },
  variants: {
    tone: { neutral: { base: "bg-slate-100" }, info: { base: "bg-sky-100" } },
    size: { sm: { base: "text-xs" }, md: { base: "text-sm" } },
  },
  defaultVariants: { tone: "neutral", size: "md" },
  compoundSlots: [
    { slots: ["label"], tone: "info", size: "sm", class: "px-2" },
    { slots: ["label"], tone: "info", size: "md", class: "px-3" },
  ],
});

type ChipProps = {
  tone?: "neutral" | "info";
  size?: "sm" | "md";
  labelStyle?: CSSProperties;
  children: string;
};

export function Chip({ tone, size, labelStyle, children }: ChipProps) {
  const { base, label } = chip({ tone, size });
  return <span className={base()}><span className={label()} style={labelStyle}>{children}</span></span>;
}
