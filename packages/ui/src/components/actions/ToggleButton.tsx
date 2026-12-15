import { Button, type ButtonProps } from './Button'

export interface ToggleButtonProps extends Omit<ButtonProps, 'variant' | 'aria-pressed'> {
  /** Ligado: preenchido na cor da marca (estado "Ativado" do Figma). */
  pressed: boolean
  onPressedChange: (pressed: boolean) => void
}

/** Botão que liga e desliga, como filtros rápidos ("Hoje", "7 dias") e seleções. */
export function ToggleButton({ pressed, onPressedChange, onClick, ...rest }: ToggleButtonProps) {
  return (
    <Button
      {...rest}
      variant="secondary"
      aria-pressed={pressed}
      onClick={(e) => {
        onClick?.(e)
        onPressedChange(!pressed)
      }}
    />
  )
}
