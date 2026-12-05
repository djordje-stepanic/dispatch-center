import { describe, expect, it } from 'vitest';
import { defaultConfig, parseAppConfig } from './app-config';

describe('parseAppConfig', () => {
  it('reads a valid config', () => {
    const config = parseAppConfig({
      brand: 'northgate',
      locale: 'sr-Latn',
      features: { liveMode: true },
    });

    expect(config).toEqual({ brand: 'northgate', locale: 'sr-Latn', features: { liveMode: true } });
  });

  it('falls back to defaults for missing or wrong fields', () => {
    const config = parseAppConfig({ brand: 42, features: { liveMode: 'yes' } });

    expect(config).toEqual(defaultConfig);
  });

  it('falls back to defaults when the file is not an object', () => {
    expect(parseAppConfig(null)).toEqual(defaultConfig);
    expect(parseAppConfig(['default'])).toEqual(defaultConfig);
  });
});
