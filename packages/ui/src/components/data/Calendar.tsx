import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { DayPicker, type DayPickerProps } from 'react-day-picker'
import { cn } from '@ib/ui/lib/cn'
import { monthTitle } from './dates'

/**
 * Calendário (Figma "Calendário"): painel branco, mês no topo com setas redondas, dias
 * da semana numa letra, hoje em destaque e o dia escolhido num círculo escuro.
 * A semana começa na segunda, como no Figma. Setas do teclado andam entre os dias.
 */
export function Calendar({ className, ...props }: DayPickerProps) {
  return (
    <DayPicker
      locale={ptBR}
      weekStartsOn={1}
      showOutsideDays
      formatters={{
        formatCaption: (d) => monthTitle(d),
        formatWeekdayName: (d) => format(d, 'EEEEE', { locale: ptBR }).toUpperCase(),
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === 'left' ? (
            <ChevronLeft aria-hidden className="size-4" />
          ) : (
            <ChevronRight aria-hidden className="size-4" />
          ),
      }}
      className={cn('relative w-fit rounded-lg bg-light p-4 text-content-on-light', className)}
      classNames={{
        months: 'flex flex-col gap-4',
        month: 'flex flex-col gap-2',
        month_caption: 'flex h-9 items-center justify-center',
        caption_label: 'text-body font-medium',
        nav: 'absolute inset-x-4 top-4 flex justify-between',
        button_previous:
          'flex size-9 items-center justify-center rounded-full bg-light-subtle hover:brightness-95 focus-visible:outline-2 focus-visible:outline-line-focus disabled:opacity-40',
        button_next:
          'flex size-9 items-center justify-center rounded-full bg-light-subtle hover:brightness-95 focus-visible:outline-2 focus-visible:outline-line-focus disabled:opacity-40',
        month_grid: 'border-collapse',
        weekdays: '',
        weekday: 'size-10 text-detail font-normal text-content-on-light-secondary',
        week: '',
        day: 'size-10 p-0 text-center',
        day_button:
          'size-10 rounded-full text-body hover:bg-light-subtle focus-visible:outline-2 focus-visible:outline-line-focus',
        today: 'font-bold text-brand-strong',
        selected:
          '[&>button]:bg-content-on-light [&>button]:font-medium [&>button]:text-light [&>button]:hover:bg-content-on-light',
        range_middle:
          '[&>button]:rounded-none [&>button]:bg-light-subtle [&>button]:font-normal [&>button]:text-content-on-light',
        outside: 'text-content-on-light-secondary',
        disabled: 'opacity-40 [&>button]:cursor-not-allowed',
      }}
      {...props}
    />
  )
}
