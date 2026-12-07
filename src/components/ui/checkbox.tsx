import React from "react";

type Props = {
  id?: string;
  checked?: boolean;
  className?: string;
  onCheckedChange?: (checked: boolean) => void;
};

export function Checkbox({ id, checked, onCheckedChange, className = "" }: Props) {
  return (
    <input
      id={id}
      type="checkbox"
      checked={!!checked}
      onChange={(e) => onCheckedChange?.(e.target.checked)}
      className={`h-4 w-4 ${className}`}
    />
  );
}
