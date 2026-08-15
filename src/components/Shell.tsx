import type { ReactNode } from 'react'

export function IntegrityBanner() {
  return (
    <aside className="integrity" role="note">
      <strong>Integrity lock.</strong> Bart answers only from your uploaded or captured
      assigned reading and from verified public opinions (CourtListener). It will not
      invent facts, cases, or hypotheticals.
    </aside>
  )
}

export function Panel({
  title,
  eyebrow,
  children,
  actions,
}: {
  title: string
  eyebrow?: string
  children: ReactNode
  actions?: ReactNode
}) {
  return (
    <section className="panel">
      <header className="panel__head">
        <div>
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h2>{title}</h2>
        </div>
        {actions ? <div className="panel__actions">{actions}</div> : null}
      </header>
      <div className="panel__body">{children}</div>
    </section>
  )
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>
}
