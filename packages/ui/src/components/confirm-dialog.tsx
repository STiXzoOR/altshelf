'use client'

import {
  ResponsiveAlertDialog,
  ResponsiveAlertDialogAction,
  ResponsiveAlertDialogCancel,
  ResponsiveAlertDialogContent,
  ResponsiveAlertDialogDescription,
  ResponsiveAlertDialogFooter,
  ResponsiveAlertDialogHeader,
  ResponsiveAlertDialogTitle
} from '@altshelf/ui/components/responsive-alert-dialog'

/**
 * The two-answer question, assembled.
 *
 * Reach for this before composing a confirmation by hand. Every hand-built one drifts a little — the destructive
 * answer ends up on the left in one place and the right in another, or the cancel loses its autofocus — and none
 * of that is visible until someone deletes the wrong thing.
 *
 * Every string is a prop. §18 forbids a translatable sentence living inside a component.
 */
interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  confirmLabel: string
  cancelLabel: string
  /** Paints the confirming answer as destructive. Removal and revocation; not "save". */
  destructive?: boolean
  onConfirm: () => void
}

export function ConfirmDialog(props: ConfirmDialogProps) {
  return (
    <ResponsiveAlertDialog open={props.open} onOpenChange={props.onOpenChange}>
      <ResponsiveAlertDialogContent>
        <ResponsiveAlertDialogHeader>
          <ResponsiveAlertDialogTitle>{props.title}</ResponsiveAlertDialogTitle>
          {props.description !== undefined && (
            <ResponsiveAlertDialogDescription>{props.description}</ResponsiveAlertDialogDescription>
          )}
        </ResponsiveAlertDialogHeader>
        <ResponsiveAlertDialogFooter>
          <ResponsiveAlertDialogCancel variant='secondary'>{props.cancelLabel}</ResponsiveAlertDialogCancel>
          <ResponsiveAlertDialogAction
            variant={props.destructive === true ? 'destructive' : 'default'}
            onClick={() => {
              props.onConfirm()
              props.onOpenChange(false)
            }}
          >
            {props.confirmLabel}
          </ResponsiveAlertDialogAction>
        </ResponsiveAlertDialogFooter>
      </ResponsiveAlertDialogContent>
    </ResponsiveAlertDialog>
  )
}
