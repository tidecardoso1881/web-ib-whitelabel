import { clsx, type ClassValue } from 'clsx'

/**
 * Junta classes condicionais. Não usamos tailwind-merge: os nomes dos nossos tokens
 * (ex.: text-title e text-content) seriam confundidos e uma classe sumiria.
 */
export function cn(...values: ClassValue[]): string {
  return clsx(values)
}
