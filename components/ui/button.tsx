import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "tertiary" | "text";

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-primary-500 text-white shadow-xs hover:bg-[#ea580c] disabled:bg-primary-100 disabled:text-primary-200 disabled:shadow-none",
  secondary:
    "border border-neutral-200 bg-white text-neutral-900 hover:border-primary-300 hover:bg-primary-100/50 disabled:border-neutral-100 disabled:bg-neutral-50 disabled:text-neutral-300",
  tertiary:
    "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 disabled:border-neutral-100 disabled:bg-neutral-50 disabled:text-neutral-300",
  text: "text-primary-500 hover:text-[#ea580c] disabled:text-neutral-300",
};

const sizeClasses = {
  md: "h-10 gap-2 px-3 text-sm",
  lg: "h-11 gap-2 px-[18px] text-base",
} as const;

interface CommonButtonProps {
  variant?: ButtonVariant;
  size?: keyof typeof sizeClasses;
  className?: string;
  children?: ReactNode;
}

function baseClasses(variant: ButtonVariant, size: keyof typeof sizeClasses, className?: string) {
  return cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-md font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-400 disabled:cursor-not-allowed",
    variantClasses[variant],
    sizeClasses[size],
    className,
  );
}

type ButtonProps = CommonButtonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & { href?: string };

export function Button({ variant = "primary", size = "lg", href, className, children, ...props }: ButtonProps) {
  const classes = baseClasses(variant, size, className);
  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }
  return (
    <button className={classes} {...props}>
      {children}
    </button>
  );
}
