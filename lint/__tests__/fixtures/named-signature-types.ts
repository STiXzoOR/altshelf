interface Options {
  force?: boolean
}
interface Result {
  ok: boolean
}
export function run(options: Options): Result {
  return { ok: options.force === true }
}
