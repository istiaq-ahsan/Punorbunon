import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Button from '../src/components/ui/Button.jsx';
import Modal from '../src/components/ui/Modal.jsx';

function ModalHarness() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open dialog</Button>
      <Modal
        footer={<Button onClick={() => setOpen(false)}>Save</Button>}
        onClose={() => setOpen(false)}
        open={open}
        title="Example dialog"
      >
        <input aria-label="Example field" />
      </Modal>
    </>
  );
}

describe('modal keyboard access', () => {
  it('focuses the dialog, traps tab navigation, closes on Escape, and restores focus', () => {
    render(<ModalHarness />);
    const trigger = screen.getByRole('button', { name: 'Open dialog' });
    trigger.focus();
    fireEvent.click(trigger);

    const closeButton = screen.getByRole('button', { name: 'Close' });
    const saveButton = screen.getByRole('button', { name: 'Save' });
    expect(document.activeElement).toBe(closeButton);

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(saveButton);
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });
});
