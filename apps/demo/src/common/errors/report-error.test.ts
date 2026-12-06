import { describe, expect, it, vi } from 'vitest';
import { reportError } from './report-error';

describe('reportError', () => {
  it('says where the error happened', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = new Error('offline');

    reportError(error, 'load incidents');

    expect(log).toHaveBeenCalledWith('[load incidents]', error);
  });
});
