import {
  ArrowRight,
  Bell,
  Calendar,
  Check,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  Copy,
  Download,
  EllipsisVertical,
  Eye,
  Filter,
  Info,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  TriangleAlert,
  Upload,
  X,
} from 'lucide-react'
import { Demo } from '@/features/catalog/Showcase'
import type { CatalogEntry } from '@/features/catalog/types'
import { Spinner } from './Spinner'

const icons = {
  Eye,
  Download,
  Upload,
  Filter,
  Search,
  Trash2,
  Copy,
  Calendar,
  Bell,
  ChevronRight,
  ArrowRight,
  EllipsisVertical,
  Plus,
  Check,
  X,
  RefreshCw,
  Info,
  CircleCheck,
  CircleAlert,
  TriangleAlert,
}

const entries: CatalogEntry[] = [
  {
    id: 'icones',
    name: 'Ícones',
    group: 'fundamentos',
    order: 1,
    description:
      'Biblioteca lucide-react, continuação do Feather usado no Figma. O ícone herda a cor do texto em volta, então acompanha a marca e o tema.',
    usage: [
      'Tamanhos: 16 px em textos pequenos, 20 px em botões e campos, 24 px em atalhos.',
      'Ícone sozinho sempre tem um rótulo para leitor de tela (o IconButton cuida disso).',
    ],
    render: () => (
      <>
        <Demo title="Ícones mais usados no portal">
          <ul className="grid w-full grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-3">
            {Object.entries(icons).map(([name, Icon]) => (
              <li
                key={name}
                className="flex flex-col items-center gap-2 rounded-md p-3 text-content-secondary"
              >
                <Icon aria-hidden className="size-6" />
                <span className="text-caption">{name}</span>
              </li>
            ))}
          </ul>
        </Demo>
        <Demo title="Herdando cores dos tokens">
          <Download aria-hidden className="size-6 text-content" />
          <Download aria-hidden className="size-6 text-brand-primary" />
          <CircleCheck aria-hidden className="size-6 text-success" />
          <TriangleAlert aria-hidden className="size-6 text-warning" />
          <CircleAlert aria-hidden className="size-6 text-danger" />
          <Info aria-hidden className="size-6 text-info" />
        </Demo>
      </>
    ),
  },
  {
    id: 'carregando',
    name: 'Carregando (Spinner)',
    group: 'fundamentos',
    order: 2,
    description:
      'Indicador de espera. Usado dentro de botões e áreas que estão buscando dados. Para de girar quando a pessoa pede menos movimento no sistema.',
    render: () => (
      <>
        <Demo title="Tamanhos">
          <Spinner className="size-4" />
          <Spinner />
          <Spinner className="size-8" />
        </Demo>
        <Demo title="Cores">
          <Spinner className="text-content" />
          <Spinner className="text-brand-primary" />
          <span className="flex items-center gap-2 rounded-md bg-brand-fill px-3 py-2 text-button text-on-brand">
            <Spinner className="size-4" label="Enviando" /> Enviando
          </span>
        </Demo>
        <Demo title="Sobre fundo claro" surface="light">
          <Spinner className="text-content-on-light" />
          <Spinner className="text-brand-primary" />
        </Demo>
      </>
    ),
  },
]

export default entries
