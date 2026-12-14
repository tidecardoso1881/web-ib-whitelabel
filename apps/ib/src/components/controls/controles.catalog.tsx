import { Demo, StateGrid } from '@/features/catalog/Showcase'
import type { CatalogEntry } from '@/features/catalog/types'
import { Checkbox } from './Checkbox'
import {
  ChipsDemo,
  FilterChipsDemo,
  RadioDemo,
  SelectAllDemo,
  SwitchDemo,
  TabsDemo,
} from './controles.demos'
import { RadioGroup } from './RadioGroup'
import { Switch } from './Switch'

const entries: CatalogEntry[] = [
  {
    id: 'checkbox',
    name: 'Caixa de marcação',
    group: 'controles',
    order: 1,
    description:
      'Marca um ou vários itens (Figma "Checkbox"). Vazia tem contorno claro; marcada fica branca com o visto na cor da marca. O "Selecionar tudo" mostra um traço quando só alguns estão marcados.',
    figma: ['checkbox'],
    render: () => (
      <>
        <StateGrid
          title="Estados"
          states={['Desmarcada', 'Marcada', 'Alguns marcados', 'Desabilitada']}
          rows={[
            {
              label: 'Padrão',
              cells: [
                <Checkbox key="a" label="Boleto" />,
                <Checkbox key="b" label="Boleto" defaultChecked />,
                <Checkbox key="c" label="Todos" checked="indeterminate" />,
                <Checkbox key="d" label="Boleto" defaultChecked disabled />,
              ],
            },
          ]}
        />
        <Demo title="Selecionar tudo (clique)" wide>
          <SelectAllDemo />
        </Demo>
      </>
    ),
  },
  {
    id: 'radio',
    name: 'Opção única',
    group: 'controles',
    order: 2,
    description:
      'Escolha de uma entre poucas opções, todas visíveis (Figma "Radio Button"). Para muitas opções, use a Seleção.',
    usage: ['As setas do teclado trocam a opção escolhida.'],
    figma: ['radio'],
    render: () => (
      <>
        <Demo title="Quando pagar (clique)">
          <RadioDemo />
        </Demo>
        <Demo title="Lado a lado e desabilitado">
          <div className="flex flex-col gap-6">
            <RadioGroup
              label="Conta"
              orientation="horizontal"
              defaultValue="corrente"
              options={[
                { value: 'corrente', label: 'Corrente' },
                { value: 'poupanca', label: 'Poupança' },
              ]}
            />
            <RadioGroup
              label="Conta"
              orientation="horizontal"
              defaultValue="corrente"
              disabled
              options={[
                { value: 'corrente', label: 'Corrente' },
                { value: 'poupanca', label: 'Poupança' },
              ]}
            />
          </div>
        </Demo>
      </>
    ),
  },
  {
    id: 'chave',
    name: 'Chave liga e desliga',
    group: 'controles',
    order: 3,
    description:
      'Liga ou desliga uma preferência na hora, sem botão de salvar (Figma "switch button"). Desligada, a bolinha fica clara à esquerda; ligada, fica na cor da marca à direita.',
    figma: ['switch'],
    render: () => (
      <>
        <Demo title="Preferências (clique)">
          <SwitchDemo />
        </Demo>
        <Demo title="Estados">
          <div className="flex flex-col gap-4">
            <Switch label="Desligada" labelSide="right" />
            <Switch label="Ligada" labelSide="right" defaultChecked />
            <Switch label="Desabilitada" labelSide="right" defaultChecked disabled />
          </div>
        </Demo>
      </>
    ),
  },
  {
    id: 'abas',
    name: 'Abas',
    group: 'controles',
    order: 4,
    description:
      'Separa uma tela em partes do mesmo assunto (Figma "Tab"). A aba ativa fica na cor da marca, com a linha embaixo. O número mostra quantos itens tem cada aba.',
    usage: ['As setas do teclado andam entre as abas.'],
    figma: ['tabela-lista'],
    render: () => (
      <Demo title="Situação dos boletos (clique)" wide>
        <TabsDemo />
      </Demo>
    ),
  },
  {
    id: 'chips',
    name: 'Chips',
    group: 'controles',
    order: 5,
    description:
      'Escolha rápida em pílulas, como o tipo de transferência no PIX. O escolhido fica branco com texto escuro. Também servem para mostrar filtros aplicados, com o X para remover.',
    figma: ['chips'],
    render: () => (
      <>
        <Demo title="Tipo de transferência (clique)" wide>
          <ChipsDemo />
        </Demo>
        <Demo title="Filtros aplicados (remova)" wide>
          <FilterChipsDemo />
        </Demo>
      </>
    ),
  },
]

export default entries
