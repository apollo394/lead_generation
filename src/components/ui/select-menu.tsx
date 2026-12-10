"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectMenuOption {
  value: string;
  label: string;
}

export function SelectMenu({
  value,
  options,
  placeholder = "Select…",
  onChange,
  className,
  triggerClassName,
  menuClassName,
  placement = "bottom",
  size = "md",
  align = "left",
}: {
  value: string;
  options: SelectMenuOption[];
  placeholder?: string;
  onChange: (value: string) => void;
  className?: string;
  triggerClassName?: string;
  menuClassName?: string;
  placement?: "top" | "bottom";
  size?: "sm" | "md";
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-zinc-200 bg-white text-left text-zinc-800 shadow-sm transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/20",
          size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3 text-sm",
          triggerClassName
        )}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className={cn("truncate", !selected && "text-zinc-400")}>
          {selected?.label || placeholder}
        </span>
        <ChevronDown
          className={cn(
            "shrink-0 text-zinc-400 transition-transform",
            size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          className={cn(
            "absolute z-50 max-h-56 min-w-full overflow-auto rounded-lg border border-zinc-200 bg-white py-1 shadow-lg",
            placement === "top" ? "bottom-[calc(100%+4px)]" : "top-[calc(100%+4px)]",
            align === "right" ? "right-0" : "left-0",
            size === "sm" ? "text-xs" : "text-sm",
            menuClassName
          )}
        >
          {options.length === 0 ? (
            <li className="px-3 py-2 text-zinc-400">No options available</li>
          ) : (
            options.map((option) => {
              const active = option.value === value;
              return (
                <li key={option.value}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={cn(
                      "flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left transition-colors",
                      active
                        ? "bg-teal-50 text-teal-900"
                        : "text-zinc-700 hover:bg-zinc-50"
                    )}
                    onClick={() => {
                      onChange(option.value);
                      setOpen(false);
                    }}
                  >
                    <span className="truncate">{option.label}</span>
                    {active && <Check className="h-3.5 w-3.5 shrink-0 text-teal-700" />}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}
