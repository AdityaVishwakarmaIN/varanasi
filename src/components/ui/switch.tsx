"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

interface SwitchProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  checked?: boolean
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
}

const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
  ({ className, checked, defaultChecked = false, onCheckedChange, onClick, disabled, style, ...props }, ref) => {
    const [uncontrolled, setUncontrolled] = React.useState(defaultChecked)
    const isControlled = checked !== undefined
    const isChecked = isControlled ? checked : uncontrolled
    const state = isChecked ? "checked" : "unchecked"

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      onClick?.(e)
      if (e.defaultPrevented || disabled) return
      const next = !isChecked
      if (!isControlled) setUncontrolled(next)
      onCheckedChange?.(next)
    }

    return (
      <button
        type="button"
        role="switch"
        aria-checked={isChecked}
        data-state={state}
        disabled={disabled}
        onClick={handleClick}
        className={cn(
          "peer inline-flex shrink-0 cursor-pointer items-center rounded-none border-2 border-chrome-border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-chrome-text data-[state=checked]:border-chrome-text data-[state=unchecked]:bg-chrome-well",
          className
        )}
        style={{ width: '44px', minWidth: '44px', height: '24px', ...style }}
        {...props}
        ref={ref}
      >
        <span
          data-state={state}
          className="pointer-events-none block rounded-none border border-chrome-text bg-chrome-panel ring-0 transition-transform data-[state=checked]:translate-x-6 data-[state=unchecked]:translate-x-0"
          style={{ width: '16px', height: '16px' }}
        />
      </button>
    )
  }
)
Switch.displayName = "Switch"

export { Switch }
