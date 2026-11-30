import { describe, expect, it } from 'vitest'
import { facebookUrl, parseEmail, parseFacebook, parseInstagram } from './social'

describe('parseInstagram', () => {
  it.each([
    ['https://www.instagram.com/Tomas.K/?igsh=abc123', 'tomas.k'],
    ['instagram.com/usetri.app', 'usetri.app'],
    ['@nick_1', 'nick_1'],
    ['nick', 'nick'],
  ])('%s → %s', (input, out) => expect(parseInstagram(input)).toBe(out))

  it.each(['', 'https://instagram.com/p/xyz', 'https://evil.com/nick', 'bad nick', 'a'.repeat(31)])(
    'rejects %s',
    (input) => expect(parseInstagram(input)).toBeNull(),
  )
})

describe('parseFacebook', () => {
  it('keeps usernames and numeric ids', () => {
    expect(parseFacebook('https://www.facebook.com/tomas.kotik')).toBe('tomas.kotik')
    expect(parseFacebook('m.facebook.com/profile.php?id=100012345678')).toBe('id:100012345678')
    expect(facebookUrl('id:100012345678')).toBe('https://facebook.com/profile.php?id=100012345678')
  })
  it('rejects other hosts and junk', () => {
    expect(parseFacebook('https://instagram.com/tomas')).toBeNull()
    expect(parseFacebook('facebook.com/share/abc')).toBeNull()
  })
})

describe('parseEmail', () => {
  it('normalises and validates', () => {
    expect(parseEmail(' Tomas@Example.CZ ')).toBe('tomas@example.cz')
    expect(parseEmail('nope')).toBeNull()
  })
})
