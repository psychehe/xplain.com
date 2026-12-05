import type { ReactNode } from 'react'

type Props = {
  selected: boolean
  onToggle: () => void
  children: ReactNode
  disabled?: boolean
}

/** Toggle button used for every multi- or single-choice survey item. */
export default function Chip({ selected, onToggle, children, disabled }: Props) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onToggle}
      className={[
        'min-h-11 rounded-full border px-3.5 py-2 text-sm transition-colors',
        selected
          ? 'border-accent bg-accent/15 text-neutral-50'
          : 'border-neutral-700 text-neutral-300 hover:border-neutral-500',
        disabled ? 'cursor-not-allowed opacity-40' : '',
      ].join(' ')}
    >
      {children}
    </button>
  )
}
