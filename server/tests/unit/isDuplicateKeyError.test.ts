import { isDuplicateKeyError } from '../../src/utils/isDuplicateKeyError';

describe('isDuplicateKeyError', () => {
  it('recognises the MongoDB duplicate-key code 11000', () => {
    expect(isDuplicateKeyError({ code: 11000 })).toBe(true);
  });

  it.each([
    ['null', null],
    ['a string', 'E11000'],
    ['an Error without a code', new Error('boom')],
    ['another error code', { code: 11001 }],
    ['a code that is a string', { code: '11000' }],
  ])('returns false for %s', (_label, value) => {
    expect(isDuplicateKeyError(value)).toBe(false);
  });
});
