import { Demo, StateGrid } from '@/features/catalog/Showcase'
import type { CatalogEntry } from '@/features/catalog/types'
import { carteiras } from './campos.data'
import {
  ComboboxDemo,
  FileDropDemo,
  MultiSelectDemo,
  SearchDemo,
  SelectDemo,
  ValidatedFieldDemo,
} from './campos.demos'
import { Select } from './Select'
import { TextField } from './TextField'

const entries: CatalogEntry[] = [
  {
    id: 'campo-texto',
    name: 'Campo de texto',
    group: 'campos',
    order: 1,
    description:
      'Nome em cima e uma linha embaixo, como nos campos do Figma. A linha clareia quando há valor, ganha a cor da marca com foco e fica vermelha com erro.',
    usage: [
      'O nome fica sempre visível; o exemplo dentro do campo é só uma dica.',
      'Erro explica o que fazer ("Digite um e-mail válido…"), não só o que deu errado.',
      'Unidades e moedas ficam fora do valor ("R$", "% ao dia").',
    ],
    figma: ['select-estados', 'campo-unidade'],
    render: () => (
      <>
        <StateGrid
          title="Estados"
          states={['Vazio', 'Preenchido', 'Com erro', 'Desabilitado']}
          rows={[
            {
              label: '40 px',
              cells: [
                <TextField key="v" label="Nome" placeholder="Nome completo" />,
                <TextField key="p" label="Nome" defaultValue="Cobrança - Station Zero" />,
                <TextField
                  key="e"
                  label="CPF"
                  defaultValue="123.456.789-0"
                  error="CPF incompleto"
                />,
                <TextField key="d" label="Agência" defaultValue="0001" disabled />,
              ],
            },
            {
              label: '32 px',
              cells: [
                <TextField key="v" label="Juros" size="sm" suffix="% ao dia" />,
                <TextField key="p" label="Juros" size="sm" defaultValue="0,33" suffix="% ao dia" />,
                <TextField
                  key="e"
                  label="Valor"
                  size="sm"
                  prefix="R$"
                  defaultValue="0,00"
                  error="Valor acima do limite"
                />,
                <TextField
                  key="d"
                  label="Valor"
                  size="sm"
                  prefix="R$"
                  defaultValue="250,00"
                  disabled
                />,
              ],
            },
          ]}
        />
        <Demo title="Validação enquanto digita">
          <ValidatedFieldDemo />
        </Demo>
        <Demo title="Senha com mostrar e esconder">
          <TextField label="Senha" type="password" defaultValue="segredo" className="w-full" />
        </Demo>
      </>
    ),
  },
  {
    id: 'busca',
    name: 'Busca',
    group: 'campos',
    order: 2,
    description:
      'Busca em pílula com lupa (Figma "Busca"). Com texto, aparece o botão de limpar; Esc também limpa. No topo das telas, começa como um círculo e abre ao clicar.',
    figma: ['busca-pilula', 'busca-sugestoes'],
    render: () => (
      <Demo title="Busca do topo (clique na lupa) e busca de lista" wide>
        <SearchDemo />
      </Demo>
    ),
  },
  {
    id: 'select',
    name: 'Seleção',
    group: 'campos',
    order: 3,
    description:
      'Escolha de uma opção numa lista branca sobre o fundo escuro, como o "select dropdown" do Figma. A seta vira para cima e ganha a cor da marca quando a lista está aberta.',
    usage: ['Funciona pelo teclado: setas, Enter e Esc, ou digitando o começo da opção.'],
    figma: ['select-estados', 'select-preenchido'],
    render: () => (
      <>
        <Demo title="Escolha uma carteira (clique)">
          <SelectDemo />
        </Demo>
        <Demo title="Preenchido, com erro e desabilitado">
          <div className="flex w-full flex-col gap-5">
            <Select label="Carteira" options={carteiras} defaultValue="07" size="sm" />
            <Select label="Carteira" options={carteiras} error="Escolha a carteira" size="sm" />
            <Select label="Carteira" options={carteiras} defaultValue="01" size="sm" disabled />
          </div>
        </Demo>
      </>
    ),
  },
  {
    id: 'busca-sugestoes',
    name: 'Busca com sugestões',
    group: 'campos',
    order: 4,
    description:
      'Campo que sugere opções enquanto a pessoa digita (Figma "Busca 2"). Serve para listas grandes, como pagadores e favorecidos. Ignora acentos e maiúsculas.',
    figma: ['busca-sugestoes'],
    render: () => (
      <Demo title="Encontre um pagador (digite)" wide>
        <ComboboxDemo />
      </Demo>
    ),
  },
  {
    id: 'selecao-multipla',
    name: 'Seleção múltipla',
    group: 'campos',
    order: 5,
    description:
      'Várias escolhas na mesma lista branca, com marcação em cada item. O campo mostra o nome quando é um só e a contagem quando são vários.',
    usage: ['Usada nos filtros de listas (situação do boleto, tipo de transação).'],
    figma: ['select-estados'],
    render: () => (
      <Demo title="Filtrar por situação (clique)">
        <MultiSelectDemo />
      </Demo>
    ),
  },
  {
    id: 'enviar-arquivo',
    name: 'Enviar arquivo',
    group: 'campos',
    order: 6,
    description:
      'Área para arrastar ou escolher um arquivo, como as remessas CNAB. Confere tipo e tamanho na hora e mostra o arquivo escolhido com o botão de remover.',
    render: () => (
      <Demo title="Envie uma remessa (.rem ou .txt)" wide>
        <FileDropDemo />
      </Demo>
    ),
  },
]

export default entries
