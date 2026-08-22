import type { InputHTMLAttributes, ReactNode, Ref } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/cn";

export const fieldClasses =
  "h-11 w-full rounded-md border border-neutral-200 bg-white px-4 text-body-sm text-neutral-900 transition-colors placeholder:text-neutral-500 focus:border-primary-400 focus:outline-none disabled:border-neutral-100 disabled:bg-neutral-50 disabled:text-neutral-300";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  leadingIcon?: ReactNode;
  trailingSlot?: ReactNode;
  /** React 19: reaches the native input via prop spread. */
  ref?: Ref<HTMLInputElement>;
}

export function Input({ className, leadingIcon, trailingSlot, ...props }: InputProps) {
  return (
    <div className={cn("relative flex items-center", className)}>
      {leadingIcon ? (
        <span aria-hidden className="pointer-events-none absolute left-4 text-neutral-500 [&>svg]:size-4.5">
          {leadingIcon}
        </span>
      ) : null}
      <input
        className={cn(fieldClasses, leadingIcon ? "pl-11" : undefined, trailingSlot ? "pr-14" : undefined)}
        {...props}
      />
      {trailingSlot ? (
        <span className="pointer-events-none absolute right-3.5 flex items-center">{trailingSlot}</span>
      ) : null}
    </div>
  );
}

export function SearchInput(props: InputProps) {
  return (
    <Input
      type="search"
      placeholder="Search anything..."
      aria-label="Search anything"
      leadingIcon={<Search strokeWidth={2} />}
      trailingSlot={
        <kbd className="pointer-events-none rounded-xs border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 font-sans text-caption text-neutral-500">
          ⌘ K
        </kbd>
      }
      {...props}
    />
  );
}
