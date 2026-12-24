'use client'

/**
 * Suggestions that come from a request: it waits for a pause in the typing, and stops the request a newer one replaces.
 * UI SDK's own, passed on because only this package imports UI SDK (ADR 0049).
 */
export { useAsyncOptions } from '@ui-sdk/react/async-options'
