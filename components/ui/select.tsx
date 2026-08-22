import { ChevronDown } from "lucide-react";
import { fieldClasses } from "./input";

export interface SelectOption {
  label: string;
  value: string;
}

export function Select({
  options,
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { options: SelectOption[] }) {
  return (
    <div className={`relative ${className ?? ""}`}>
      <select
        className={`${fieldClasses} cursor-pointer appearance-none pr-11`}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronRight />
    </div>
  );
}

function ChevronRight() {
  return (
    <ChevronDown
      aria-hidden
      strokeWidth={2}
      className="pointer-events-none absolute right-4 top-1/2 size-4.5 -translate-y-1/2 text-neutral-500"
    />
  );
}
