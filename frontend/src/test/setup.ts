import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'

// jsdom keeps localStorage for the whole test file, so one test's saved sign-in would
// sign the next test in. Start every test signed out.
afterEach(() => localStorage.clear())
