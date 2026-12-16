import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SidePanel } from './side-panel';

function renderPanel(open: boolean, onClose = vi.fn()) {
  const view = render(
    <SidePanel open={open} onClose={onClose} title="New incident" closeLabel="Close">
      <label>
        Call type <input />
      </label>
    </SidePanel>,
  );

  return { ...view, onClose };
}

describe('SidePanel', () => {
  it('opens as a dialog named by its title, with focus on the first field', () => {
    renderPanel(true);

    expect(screen.getByRole('dialog', { name: 'New incident' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Call type' })).toHaveFocus();
  });

  it('stays closed until it is opened', () => {
    renderPanel(false);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('asks the app to close it from the close button and from Escape', async () => {
    const { onClose } = renderPanel(true);

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    // The browser sends "cancel" for Escape; the panel lets the app decide.
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));

    expect(onClose).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('closes when the app says so', async () => {
    const { rerender } = renderPanel(true);

    rerender(
      <SidePanel open={false} onClose={vi.fn()} title="New incident" closeLabel="Close">
        <input />
      </SidePanel>,
    );

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('puts the page back where it was when it closes', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const { rerender } = renderPanel(true);

    // Safari on iOS scrolls the page to the field when the keyboard opens.
    vi.spyOn(window, 'scrollY', 'get').mockReturnValue(602);

    rerender(
      <SidePanel open={false} onClose={vi.fn()} title="New incident" closeLabel="Close">
        <input />
      </SidePanel>,
    );

    await waitFor(() => {
      expect(scrollTo).toHaveBeenCalledWith({ left: 0, top: 0, behavior: 'instant' });
    });
    vi.restoreAllMocks();
  });

  describe('with an on-screen keyboard', () => {
    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it('moves up by the part of the screen the keyboard covers', () => {
      // Like Safari on iOS: the page keeps its height, the visible part gets smaller.
      const viewport = Object.assign(new EventTarget(), { height: 844, offsetTop: 0 });

      vi.stubGlobal('visualViewport', viewport);
      vi.stubGlobal('innerHeight', 844);
      renderPanel(true);
      const dialog = screen.getByRole('dialog');

      viewport.height = 508;
      viewport.dispatchEvent(new Event('resize'));
      expect(dialog.style.getPropertyValue('--dc-keyboard-inset')).toBe('336px');
      expect(dialog.style.getPropertyValue('--dc-visible-height')).toBe('508px');

      viewport.height = 844;
      viewport.dispatchEvent(new Event('resize'));
      expect(dialog.style.getPropertyValue('--dc-keyboard-inset')).toBe('0px');
    });
  });
});
