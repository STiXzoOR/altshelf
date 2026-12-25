import { configure } from '@testing-library/react'
import { ASYNC_UTIL_TIMEOUT } from '@altshelf/vitest-config/jsdom'

configure({ asyncUtilTimeout: ASYNC_UTIL_TIMEOUT })
