import type { ComponentPropsWithoutRef } from "react";
import styles from "./Button.module.css";

type Props = ComponentPropsWithoutRef<"button"> & {
  variant?: "flat" | "primary";
};

export function Button({
  variant,
  className,
  type = "button",
  ...props
}: Props) {
  return (
    <button
      type={type}
      className={[variant && styles[variant], className]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
}
