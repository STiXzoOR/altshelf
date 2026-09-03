interface Props {
  variant?: string
  className?: string
  title?: string
}
export function withDefault(props: Props): string {
  const { variant = 'default' } = props
  return variant
}
export function withRest(props: Props): Props {
  const { className, ...rest } = props
  return rest
}
