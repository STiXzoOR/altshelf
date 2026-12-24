'use client'

import Image from 'next/image'
import type { IconSvgElement } from '@hugeicons/react'
import { Button } from '@altshelf/ui/components/button'
import { Icon } from '@altshelf/ui/components/icon'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle
} from '@altshelf/ui/components/responsive-dialog'

export interface InstallWords {
  title: string
  lede: string
  install: string
  notNow: string
  close: string
}

/** One thing to press, with the sign it has in the browser. */
export interface InstallStep {
  icon: IconSvgElement
  label: string
}

interface InstallSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  words: InstallWords
  /** What to press, in order, or nothing where the browser installs by itself. */
  steps: readonly InstallStep[] | undefined
  onInstall: () => void
}

/**
 * Add to Home Screen (redesign §7.4): the browser's own prompt behind one button, or the steps where there is none.
 *
 * The steps are for reading while they are done: an iPhone's bar stays under the sheet, and the sheet stays open.
 */
export function InstallSheet(props: InstallSheetProps) {
  return (
    <ResponsiveDialog open={props.open} onOpenChange={props.onOpenChange}>
      <ResponsiveDialogContent closeLabel={props.words.close}>
        <ResponsiveDialogHeader className='phone:px-6.25'>
          {/* The very icon it will have. The title says what it is. */}
          <Image
            data-slot='install-icon'
            src='/icons/icon-192.png'
            alt=''
            width={64}
            height={64}
            unoptimized
            className='mb-3 rounded-icon shadow-sm'
          />
          <ResponsiveDialogTitle className='pe-8 text-title-1 font-bold text-balance'>
            {props.words.title}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription className='text-body'>{props.words.lede}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className='flex flex-col gap-4 phone:px-6.25 phone:pb-6'>
          {props.steps === undefined ? (
            <Button variant='tinted' className='h-13 w-full text-[1.0625rem]' onClick={props.onInstall}>
              {props.words.install}
            </Button>
          ) : (
            <ol className='shrink-0 overflow-hidden rounded-3xl bg-card ring-[0.5px] ring-border'>
              {props.steps.map((step) => (
                <li
                  key={step.label}
                  data-slot='install-step'
                  className='flex min-h-13 items-center gap-3 border-b-[0.5px] border-border px-3.5 py-2.5 text-body font-semibold last:border-b-0'
                >
                  <span className='grid size-8 shrink-0 place-items-center rounded-[10px] bg-primary/12 text-primary dark:bg-primary/17'>
                    <Icon icon={step.icon} size={18} strokeWidth={2} />
                  </span>
                  {step.label}
                </li>
              ))}
            </ol>
          )}
          <Button variant='pill' className='h-11 w-full text-body' onClick={() => props.onOpenChange(false)}>
            {props.words.notNow}
          </Button>
        </ResponsiveDialogBody>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
