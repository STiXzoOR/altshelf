/**
 * A page of artwork for glass to stand on: every hue, black and white, so that a word which fades into one is seen to.
 *
 * In styles and not in classes, because the stylesheet reads no classes from a story.
 */
const TILES = [
  'linear-gradient(135deg, oklch(0.75 0.18 55), oklch(0.59 0.24 0))',
  'linear-gradient(135deg, oklch(0.75 0.15 233), oklch(0.46 0.24 277))',
  'oklch(1 0 0)',
  'linear-gradient(135deg, oklch(0.9 0.2 125), oklch(0.51 0.12 166))',
  'oklch(0 0 0)',
  'linear-gradient(135deg, oklch(0.74 0.24 322), oklch(0.44 0.22 304))',
  'linear-gradient(135deg, oklch(0.9 0.18 95), oklch(0.64 0.24 25))',
  'linear-gradient(135deg, oklch(0.86 0.13 181), oklch(0.55 0.25 263))'
]

export function ColourfulPage(props: React.PropsWithChildren) {
  return (
    <div style={{ position: 'relative', minHeight: '100dvh' }}>
      <div
        aria-hidden='true'
        style={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gridAutoRows: '140px',
          overflow: 'hidden'
        }}
      >
        {Array.from({ length: 48 }, (_, index) => (
          <div key={index} style={{ background: TILES[(index * 5 + Math.floor(index / 4)) % TILES.length] }} />
        ))}
      </div>
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
          padding: '96px 40px 40px'
        }}
      >
        {props.children}
      </div>
    </div>
  )
}
