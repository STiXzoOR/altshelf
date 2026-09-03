import { Button } from '@altshelf/ui/components/button'

export default function Page() {
  return (
    <main id='main' className='flex min-h-svh flex-col items-center justify-center gap-3 p-6 text-center'>
      <h1 className='text-3xl font-semibold tracking-tight'>AltShelf</h1>
      <p className='text-muted-foreground'>Every AltStore source, on one shelf.</p>
      <Button className='mt-3'>Get</Button>
    </main>
  )
}
