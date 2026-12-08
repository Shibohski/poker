import type { ButtonHTMLAttributes } from 'react'
import { buttonClass, type ButtonVariant } from './buttonClass'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  block?: boolean
}

export function Button({ variant = 'primary', block = false, className = '', ...rest }: Props) {
  return <button {...rest} className={buttonClass(variant, block, className)} />
}
