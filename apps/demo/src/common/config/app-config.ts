// Read at startup, so the same build works for every brand and environment.
export interface AppConfig {
  brand: string;
  locale: string;
  features: {
    liveMode: boolean;
  };
}

export const defaultConfig: AppConfig = {
  brand: 'default',
  locale: 'en',
  features: { liveMode: false },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// External input: check each field, fall back to defaults.
export function parseAppConfig(input: unknown): AppConfig {
  if (!isRecord(input)) {
    return defaultConfig;
  }
  const features = isRecord(input.features) ? input.features : {};

  return {
    brand: typeof input.brand === 'string' ? input.brand : defaultConfig.brand,
    locale: typeof input.locale === 'string' ? input.locale : defaultConfig.locale,
    features: {
      liveMode:
        typeof features.liveMode === 'boolean'
          ? features.liveMode
          : defaultConfig.features.liveMode,
    },
  };
}

export async function loadAppConfig(url = `${import.meta.env.BASE_URL}config.json`) {
  try {
    const response = await fetch(url, { cache: 'no-cache' });
    if (!response.ok) {
      return defaultConfig;
    }
    return parseAppConfig(await response.json());
  } catch {
    // A bad config should not stop the app.
    return defaultConfig;
  }
}
