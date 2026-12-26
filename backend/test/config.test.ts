import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';

const DATABASE_URL = 'postgres://localhost/food';

describe('loadConfig', () => {
  it('reads DATABASE_URL and PORT', () => {
    expect(loadConfig({ DATABASE_URL, PORT: '8080' })).toEqual({
      databaseUrl: DATABASE_URL,
      port: 8080,
    });
  });

  it('uses port 5000 when PORT is empty', () => {
    expect(loadConfig({ DATABASE_URL }).port).toBe(5000);
  });

  it('refuses a missing database address and a wrong port', () => {
    expect(() => loadConfig({})).toThrow('DATABASE_URL is missing');
    expect(() => loadConfig({ DATABASE_URL, PORT: 'abc' })).toThrow('PORT must be');
  });

  it('never shows the database address in an error', () => {
    expect(() => loadConfig({ DATABASE_URL: 'mysql://user:hidden@host' })).toThrow(
      /^DATABASE_URL must start with postgres:\/\/ or postgresql:\/\/\.$/,
    );
  });
});
