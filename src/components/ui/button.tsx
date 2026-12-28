import type { ButtonHTMLAttributes } from "react";

export function Button({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...props}
    className={`rounded-xl bg-grass-500 px-5 py-3 font-semibold leading-none text-black shadow-[0_4px_0_var(--color-grass-800)] hover:bg-grass-400 active:translate-y-1 active:shadow-none disabled:opacity-40 ${className}`} />;
}
