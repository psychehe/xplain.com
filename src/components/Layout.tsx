import type { ReactNode } from 'react'
import { deleteAllLocalData } from '../lib/profile'
import { href } from '../lib/router'

export default function Layout({ children, hasProfile }: { children: ReactNode; hasProfile: boolean }) {
  const onDelete = () => {
    if (window.confirm('Delete your profile and all notes stored by this app on this device?')) deleteAllLocalData()
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4">
      <header className="sticky top-0 z-10 -mx-4 flex items-center justify-between border-b border-neutral-800 bg-neutral-950/95 px-4 py-3 backdrop-blur">
        <a href={href('/')} className="text-base font-semibold tracking-tight">
          XPLAIN <span className="text-accent">Talks</span>
        </a>
        <a
          href={href('setup')}
          className="rounded-full border border-neutral-700 px-3 py-1.5 text-sm text-neutral-200 hover:border-accent"
        >
          {hasProfile ? 'My profile' : 'Set up'}
        </a>
      </header>

      <main className="flex-1 py-4">{children}</main>

      <footer className="space-y-2 border-t border-neutral-800 py-4 text-xs leading-relaxed text-neutral-400">
        <p>
          No account. Your profile and notes stay in this browser. Only coded choices (for example, an area code) are
          used to select explanations.
        </p>
        <p>
          Programme data © ACM CHI 2026, licensed under{' '}
          <a className="underline" href="https://creativecommons.org/licenses/by-nc-sa/4.0/" rel="noopener noreferrer" target="_blank">
            CC BY-NC-SA 4.0
          </a>
          . Papers are linked to the ACM Digital Library.
        </p>
        <button type="button" onClick={onDelete} className="underline decoration-dotted hover:text-neutral-200">
          Delete my data on this device
        </button>
      </footer>
    </div>
  )
}
