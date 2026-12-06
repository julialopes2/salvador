import { cn } from "@/lib/utils";

/** Ícones Material Symbols, os mesmos do protótipo original. */
export function Icon({ name, filled, className }: { name: string; filled?: boolean; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("material-symbols-outlined select-none text-[1.25em]", filled && "filled", className)}>
      {name}
    </span>
  );
}
