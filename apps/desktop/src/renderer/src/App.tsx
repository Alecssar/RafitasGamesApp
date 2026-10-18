import { useState } from 'react'
import { DesktopSidebar, type DesktopPage } from '@/components/layout/DesktopSidebar'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { CajaActualPage } from '@/features/jornada/pages/CajaActualPage'
import { ConsolasPage } from '@/features/sesiones/pages/ConsolasPage'
import { ApartadosPage } from '@/features/apartados/pages/ApartadosPage'
import { DesveladasPage } from '@/features/desveladas/pages/DesveladasPage'

export default function App(): React.JSX.Element {
  const [entered, setEntered] = useState(false)
  const [page, setPage] = useState<DesktopPage>('jornada')
  return (
    <div className="dark min-h-screen bg-background text-foreground">
      {!entered ? (
        <LoginPage onEnter={() => setEntered(true)} />
      ) : (
        <div className="flex min-h-screen">
          <DesktopSidebar page={page} onNavigate={setPage} onExit={() => setEntered(false)} />
          <main className="min-w-0 flex-1 p-6 lg:p-8 xl:p-10">
            {page === 'jornada' && <CajaActualPage />}
            {page === 'consolas' && <ConsolasPage />}
            {page === 'apartados' && <ApartadosPage />}
            {page === 'desveladas' && <DesveladasPage />}
          </main>
        </div>
      )}
    </div>
  )
}
