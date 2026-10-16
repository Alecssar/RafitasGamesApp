import { CalendarDays, Gamepad2, LogOut, Moon, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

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
  return (
    <aside className="sticky top-0 flex h-screen w-56 shrink-0 flex-col gap-5 bg-[#101114] p-4 xl:w-[16.5%]">
      <div className="flex items-center gap-3 rounded-2xl bg-secondary p-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-primary text-primary">
          <Gamepad2 />
        </span>
        <div>
          <p className="text-lg font-semibold whitespace-nowrap">Rafitas Games</p>
          <p className="text-xs text-muted-foreground">Operación local</p>
        </div>
      </div>
      <p className="text-xs font-medium text-muted-foreground">OPERACIÓN</p>
      <nav aria-label="Operación" className="flex flex-col gap-3">
        {links.map(({ id, label, icon: Icon }) => (
          <Button
            key={id}
            variant="ghost"
            onClick={() => onNavigate(id)}
            aria-current={page === id ? 'page' : undefined}
            className={cn(
              'relative h-12 justify-start gap-3 rounded-xl px-3 text-base font-normal text-muted-foreground',
              page === id &&
                'border-primary bg-primary/20 text-foreground hover:bg-primary/25 after:absolute after:right-3 after:h-6 after:w-0.5 after:rounded after:bg-primary'
            )}
          >
            <Icon className={cn('size-5', page === id && 'text-primary')} />
            {label}
          </Button>
        ))}
      </nav>
      <div className="mt-auto space-y-3">
        <Button
          variant="ghost"
          onClick={onExit}
          className="w-full justify-start text-muted-foreground"
        >
          <LogOut />
          Volver al acceso
        </Button>
        <div className="flex items-center gap-2 rounded-xl bg-secondary px-3 py-3 text-xs text-muted-foreground">
          <span className="size-2 rounded-full bg-emerald-500" />
          Sistema en línea
        </div>
      </div>
    </aside>
  )
}
