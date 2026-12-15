import { Slot } from '@radix-ui/react-slot'
import type { ComponentProps, ElementType } from 'react'

import { cn } from '@/lib'

type ButtonVariant = 'default' | 'cta' | 'neutral' | 'soft' | 'destructive'
type ButtonSize = 'default' | 'sm' | 'md' | 'lg' | 'xl'

const variants: Record<ButtonVariant, string> = {
  default: 'bg-main enabled:hover:bg-[#c7b0ff]',
  cta: 'bg-sun enabled:hover:bg-[#ffed7c]',
  neutral: 'bg-white enabled:hover:bg-[#ffec9d]',
  soft: 'bg-tint enabled:hover:bg-[#ffec9d]',
  destructive: 'bg-coral enabled:hover:bg-[#ffc6d5]',
}

const sizes: Record<ButtonSize, string> = {
  default:
    'h-[51px] gap-3 rounded-[10px] border-[3px] px-[17px] text-base shadow-[4px_4px_0_#000] max-[700px]:h-[45px] max-[700px]:gap-2 max-[700px]:rounded-base max-[700px]:border-2 max-[700px]:px-[13px] max-[700px]:text-[15px] max-[700px]:shadow-[3px_3px_0_#000]',
  sm: 'h-[42px] gap-2 rounded-[7px] border-2 px-3.5 text-[15px] shadow-[3px_3px_0_#000] max-[700px]:h-[38px] max-[700px]:text-sm max-[380px]:gap-[5px] max-[380px]:px-1.5 max-[380px]:text-[13px]',
  md: 'h-[46px] gap-2.5 rounded-base border-2 px-[17px] text-base shadow-[3px_3px_0_#000] max-[780px]:h-10 max-[780px]:px-3 max-[780px]:text-sm',
  lg: 'h-[62px] gap-3 rounded-[10px] border-[3px] px-4 text-xl tracking-[-0.03em] shadow-[5px_5px_0_#000] max-[1020px]:text-lg max-[780px]:h-[54px] max-[780px]:gap-2 max-[780px]:text-[17px] max-[370px]:px-2 max-[370px]:text-[15px]',
  xl: 'h-[59px] gap-3 rounded-[10px] border-[3px] px-[23px] text-xl shadow-[5px_5px_0_#000] max-[930px]:h-[50px] max-[930px]:px-[15px] max-[930px]:text-[17px] max-[700px]:h-[45px] max-[700px]:gap-[7px] max-[700px]:rounded-base max-[700px]:border-2 max-[700px]:px-[13px] max-[700px]:text-[15px] max-[700px]:shadow-[3px_3px_0_#000] max-[380px]:px-2 max-[380px]:text-sm',
}

type ButtonProps = ComponentProps<'button'> & {
  asChild?: boolean
  variant?: ButtonVariant
  size?: ButtonSize
}

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  type,
  ...props
}: ButtonProps) {
  const Comp = (asChild ? Slot : 'button') as ElementType

  return (
    <Comp
      type={asChild ? undefined : type || 'button'}
      className={cn(
        'inline-flex items-center justify-center whitespace-nowrap border-border font-extrabold tracking-[-0.015em] text-main-foreground transition-[background-color,box-shadow,transform] duration-100 enabled:active:translate-x-0.5 enabled:active:translate-y-0.5 enabled:active:shadow-[1px_1px_0_#000] focus-visible:shadow-none disabled:cursor-not-allowed disabled:opacity-40 [&_svg:not([class*="size-"])]:size-[1.26em] [&_svg]:shrink-0',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    />
  )
}

export { Button }
