import { Money } from '@/components/data/Money'

/** Mostra o valor do rótulo ("... · R$ 1.126,40") com `Money`, para "Ocultar valores" valer aqui. */
export function RotuloExemplo({ rotulo }: { rotulo: string }) {
  const partes = /^(.*) · R\$ ([\d.]+,\d{2})$/.exec(rotulo)
  if (!partes) return rotulo
  const valor = Number(partes[2].replaceAll('.', '').replace(',', '.'))
  return (
    <>
      {partes[1]} · <Money value={valor} />
    </>
  )
}
