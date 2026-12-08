import { describe, expect, it } from 'vitest'
import { isClientError } from '../../app/utils/sentryFilter'

describe('isClientError', () => {
    it('treats 4xx errors as client errors', () => {
        expect(isClientError({ statusCode: 404 })).toBe(true)
        expect(isClientError({ statusCode: 400 })).toBe(true)
    })

    it('keeps server errors and unknown errors', () => {
        expect(isClientError({ statusCode: 500 })).toBe(false)
        expect(isClientError(new Error('boom'))).toBe(false)
        expect(isClientError(null)).toBe(false)
        expect(isClientError('oops')).toBe(false)
    })
})
