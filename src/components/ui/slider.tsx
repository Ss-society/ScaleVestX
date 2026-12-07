import React from "react";

type Props = {
  id?: string;
  min?: number;
  max?: number;
  step?: number;
  value?: number[];
  onValueChange?: (value: number[]) => void;
  className?: string;
};

export function Slider({ id, min = 0, max = 100, step = 1, value = [0], onValueChange, className="" }: Props) {
  return (
    <input
      id={id}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value[0] ?? 0}
      onChange={(e) => onValueChange?.([Number(e.target.value)])}
      className={`w-full ${className}`}
    />
  );
}
