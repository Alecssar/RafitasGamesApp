import { useState } from 'react'
import { DesktopSidebar, type DesktopPage } from '@/components/layout/DesktopSidebar'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { CajaActualPage } from '@/features/jornada/pages/CajaActualPage'
import { ConsolasPage, type InicioSesion } from '@/features/sesiones/pages/ConsolasPage'
import { ApartadosPage } from '@/features/apartados/pages/ApartadosPage'
import { DesveladasPage } from '@/features/desveladas/pages/DesveladasPage'

export default function App(): React.JSX.Element {
  const [entered, setEntered] = useState(false)
  const [page, setPage] = useState<DesktopPage>('jornada')
  // Atender un apartado o iniciar una desvelada abre Consolas con esa consola ya elegida.
  const [inicio, setInicio] = useState<InicioSesion | null>(null)
  const iniciarSesion = (datos: InicioSesion): void => {
    setInicio(datos)
    setPage('consolas')
  }
  return (
    <div className="dark min-h-screen bg-background text-foreground">
      {!entered ? (
        <LoginPage onEnter={() => setEntered(true)} />
      ) : (
        <div className="flex min-h-screen">
          <DesktopSidebar page={page} onNavigate={setPage} onExit={() => setEntered(false)} />
          <main className="min-w-0 flex-1 p-6 lg:p-8 xl:p-10">
            {page === 'jornada' && <CajaActualPage />}
            {page === 'consolas' && <ConsolasPage inicio={inicio} onInicioUsado={() => setInicio(null)} />}
            {page === 'apartados' && <ApartadosPage onIniciarSesion={(claveConsola) => iniciarSesion({ claveConsola })} />}
            {page === 'desveladas' && <DesveladasPage onIrAConsolas={() => setPage('consolas')} />}
          </main>
        </div>
      )}
    </div>
  )
}
