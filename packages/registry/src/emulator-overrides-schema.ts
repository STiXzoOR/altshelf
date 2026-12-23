/**
 * The shape of a reviewed emulator override: a bundle id, and whether the app is an emulator.
 *
 * Both answers are useful. `true` is for an emulator whose listing never says the word, and `false` for a game whose
 * listing does.
 */
import * as z from 'zod'

export const emulatorOverridesSchema = z.record(z.string().min(1), z.boolean())
