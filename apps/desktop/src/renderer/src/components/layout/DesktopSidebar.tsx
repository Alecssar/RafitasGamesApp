import { useState } from 'react'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  LogOut,
  Moon,
  Wallet
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import logoRafitas from '@/assets/logo-mini.png'

export type DesktopPage = 'jornada' | 'consolas' | 'apartados' | 'desveladas'
const links = [
  { id: 'jornada', label: 'Caja y cortes', icon: Wallet },
  { id: 'consolas', label: 'Consolas', icon: Gamepad2 },
  { id: 'apartados', label: 'Apartados', icon: CalendarDays },
  { id: 'desveladas', label: 'Desveladas', icon: Moon }
] as const

export function DesktopSidebar({
  page,
  onNavigate,
  onExit
}: {
  page: DesktopPage
  onNavigate: (page: DesktopPage) => void
  onExit: () => void
}): React.JSX.Element {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside
      className={cn(
        'sticky top-0 flex h-screen shrink-0 flex-col gap-5 overflow-hidden bg-[#101114] p-4 transition-[width] duration-200',
        collapsed ? 'w-[76px]' : 'w-56 xl:w-[16.5%]'
      )}
    >
      <div
        className={cn(
          'flex items-center gap-3 rounded-2xl bg-secondary p-3',
          collapsed && 'justify-center px-0'
        )}
      >
        <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full border-2 border-primary bg-black">
          <img src={logoRafitas} alt="Rafitas Games" className="size-full scale-125 object-contain" />
        </span>
        {!collapsed && (
          <div>
            <p className="text-lg font-semibold whitespace-nowrap">Rafitas Games</p>
            <p className="text-xs text-muted-foreground">Operación local</p>
          </div>
        )}
      </div>

      <div className={cn('flex items-center', collapsed ? 'justify-center' : 'justify-between')}>
        {!collapsed && <p className="text-xs font-medium text-muted-foreground">OPERACIÓN</p>}
        <Button
          variant="ghost"
          onClick={() => setCollapsed(!collapsed)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expandir menú' : 'Contraer menú'}
          title={collapsed ? 'Expandir menú' : 'Contraer menú'}
          className="size-8 shrink-0 p-0 text-muted-foreground"
        >
          {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </Button>
      </div>

      <nav aria-label="Operación" className="flex flex-col gap-3">
        {links.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            variant="ghost"
            onClick={() => onNavigate(id)}
            aria-current={page === id ? 'page' : undefined}
            aria-label={label}
            title={collapsed ? label : undefined}
            className={cn(
              'relative h-12 rounded-xl text-base font-normal text-muted-foreground',
              collapsed ? 'justify-center px-0' : 'justify-start gap-3 px-3',
              page === id && 'border-primary bg-primary/20 text-foreground hover:bg-primary/25',
              page === id &&
                !collapsed &&
                'after:absolute after:right-3 after:h-6 after:w-0.5 after:rounded after:bg-primary'
            )}
          >
            <Icon className={cn('size-5', page === id && 'text-primary')} />
            {!collapsed && label}
          </Button>
        ))}
      </nav>

      <div className="mt-auto space-y-3">
        <Button
          variant="ghost"
          onClick={onExit}
          aria-label="Volver al acceso"
          title={collapsed ? 'Volver al acceso' : undefined}
          className={cn(
            'w-full text-muted-foreground',
            collapsed ? 'justify-center px-0' : 'justify-start'
          )}
        >
          <LogOut />
          {!collapsed && 'Volver al acceso'}
        </Button>
        <div
          title="Sistema en línea"
          className={cn(
            'flex items-center gap-2 rounded-xl bg-secondary px-3 py-3 text-xs text-muted-foreground',
            collapsed && 'justify-center px-0'
          )}
        >
          <span className="size-2 rounded-full bg-emerald-500" />
          {!collapsed && 'Sistema en línea'}
        </div>
      </div>
    </aside>
  )
}