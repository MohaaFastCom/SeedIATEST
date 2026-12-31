import type { ButtonHTMLAttributes } from "react";

export function GlowButton({ className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`block-btn block-btn-clair whitespace-nowrap px-5 py-3 ${className}`} {...props} />;
}
export default GlowButton;
