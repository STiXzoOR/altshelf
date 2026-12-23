/** The reviewed emulator overrides as a value, validated on import. See `category-overrides.ts`. */
import raw from '../registry/emulators.json' with { type: 'json' }
import { emulatorOverridesSchema } from './emulator-overrides-schema.ts'

export const EMULATOR_OVERRIDES: Readonly<Record<string, boolean>> = emulatorOverridesSchema.parse(raw)
