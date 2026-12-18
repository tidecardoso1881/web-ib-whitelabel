import { StrictMode, useState } from 'react'
import { readShareCode, type BrandConfig } from '@ib/tema'
import { neutralBrand } from '@ib/ui/theme/brands'
import { Alert } from '@ib/ui/feedback/Alert'
import { Spinner } from '@ib/ui/ui/Spinner'
import { servicos } from '@/servicos'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { createAppRouter } from '@/app/router'
import { NavegacaoIB } from '@/config/NavegacaoIB'
import { BrandProvider } from '@ib/ui/theme/BrandProvider'
import '@ib/ui/theme/fonts'
import './index.css'

const chaveMarca = 'ib:marca-cms'
const root = createRoot(document.getElementById('root')!)

function AvisoMarca({ mensagem }: { mensagem: string }) {
  const [aberto, setAberto] = useState(true)
  return (
    aberto && (
      <Alert
        className="fixed top-4 right-4 z-50"
        title={mensagem}
        onClose={() => setAberto(false)}
      />
    )
  )
}

function abrir(marca?: BrandConfig, aviso?: string) {
  const router = createAppRouter()
  root.render(
    <StrictMode>
      <BrandProvider initialBrand={marca}>
        {aviso && <AvisoMarca mensagem={aviso} />}
        <NavegacaoIB>
          <RouterProvider router={router} />
        </NavegacaoIB>
      </BrandProvider>
    </StrictMode>,
  )
}

async function iniciar() {
  const parametro = new URLSearchParams(location.search).get('marca')
  if (parametro === null && readShareCode(location.hash)) {
    sessionStorage.removeItem(chaveMarca)
    return abrir()
  }
  const id = parametro ?? sessionStorage.getItem(chaveMarca)
  if (id === null) return abrir()

  root.render(
    <div className="grid min-h-dvh place-items-center">
      <Spinner label="Carregando marca" />
    </div>,
  )
  try {
    const marca = await servicos.marcas.obter(id)
    if (marca) {
      sessionStorage.setItem(chaveMarca, id)
      return abrir(marca)
    }
    sessionStorage.removeItem(chaveMarca)
    abrir(neutralBrand, 'Marca não encontrada')
  } catch {
    sessionStorage.removeItem(chaveMarca)
    abrir(
      neutralBrand,
      'Não foi possível carregar a marca. Recarregue a página para tentar de novo.',
    )
  }
}

void iniciar()
