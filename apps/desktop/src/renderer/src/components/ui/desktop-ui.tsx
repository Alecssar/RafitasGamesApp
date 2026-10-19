import { useState, type ReactNode, type InputHTMLAttributes } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function PageHeader({
  title,
  subtitle
}: {
  title: string
  subtitle: string
}): React.JSX.Element {
  return (
    <header className="mb-8">
      <h1 className="text-3xl font-bold tracking-tight xl:text-4xl">{title}</h1>
      <p className="mt-2 text-base text-muted-foreground">{subtitle}</p>
    </header>
  )
}
export function Panel({
  children,
  className
}: {
  children: ReactNode
  className?: string
}): React.JSX.Element {
  return (
    <div className={cn('rounded-[20px] border border-border bg-card p-4 xl:p-5', className)}>
      {children}
    </div>
  )
}
export function StatCard({
  label,
  value,
  note,
  tone = 'muted'
}: {
  label: string
  value: string
  note: string
  tone?: 'green' | 'red' | 'amber' | 'orange' | 'muted'
}): React.JSX.Element {
  return (
    <Panel>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="my-2 text-3xl font-bold tracking-tight">{value}</p>
      <p
        className={cn(
          'text-sm',
          {
            green: 'text-emerald-500',
            red: 'text-primary',
            amber: 'text-amber-500',
            orange: 'text-orange-500',
            muted: 'text-muted-foreground'
          }[tone]
        )}
      >
        {note}
      </p>
    </Panel>
  )
}
export function StatusBadge({
  children,
  tone = 'green',
  className
}: {
  children: ReactNode
  tone?: 'green' | 'red' | 'amber' | 'orange'
  className?: string
}): React.JSX.Element {
  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-lg border px-3 py-1.5 text-sm font-semibold',
        {
          green: 'border-emerald-500 bg-emerald-500/15 text-emerald-500',
          red: 'border-primary bg-primary/15 text-primary',
          amber: 'border-amber-500 bg-amber-500/20 text-amber-400',
          orange: 'border-orange-500 bg-orange-500/20 text-orange-500'
        }[tone],
        className
      )}
    >
      {children}
    </span>
  )
}
export function Field({
  label,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label: string }): React.JSX.Element {
  return (
    <label className="block space-y-2 text-sm text-muted-foreground">
      <span>{label}</span>
      <input
        {...props}
        className={cn(
          'h-13 w-full rounded-xl border border-border bg-secondary px-3 text-base text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30',
          className
        )}
      />
    </label>
  )
}

export function DemoButton({
  children,
  secondary = false,
  className,
  onClick
}: {
  children: ReactNode
  secondary?: boolean
  className?: string
  onClick?: () => void
}): React.JSX.Element {
  const [notice, setNotice] = useState(false)
  return (
    <div className={className}>
      <Button
        variant={secondary ? 'secondary' : 'default'}
        className="h-12 w-full min-w-48 rounded-xl px-4 font-bold"
        onClick={onClick ?? (() => setNotice(!notice))}
      >
        {children}
      </Button>
      {notice && !onClick && (
        <p role="status" className="mt-2 max-w-80 text-xs text-muted-foreground">
          Vista de demostración. Esta acción estará disponible al conectar la operación.
        </p>
      )}
    </div>
  )
}

export function RecordsTable({
  rows
}: {
  rows: { id: string; detail: string; pending?: boolean }[]
}): React.JSX.Element {
  return (
    <Panel className="overflow-x-auto p-2 xl:p-3">
      <table className="w-full min-w-[640px] table-fixed border-separate border-spacing-2 text-left text-base">
        <thead className="text-sm text-muted-foreground">
          <tr>
            <th className="px-3 py-3">Elemento/Folio</th>
            <th className="px-3 py-3 text-center">Detalle registro</th>
            <th className="px-3 py-3 text-center">Estado</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td className="rounded-xl bg-secondary px-3 py-3 text-muted-foreground">{row.id}</td>
              <td className="rounded-xl bg-secondary px-3 py-3 text-center">{row.detail}</td>
              <td>
                <StatusBadge
                  tone={row.pending ? 'amber' : 'green'}
                  className="w-full py-3 text-base"
                >
                  {row.pending ? 'Pendiente' : 'Vigente'}
                </StatusBadge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Panel>
  )
}
