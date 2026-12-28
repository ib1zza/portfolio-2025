import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { MacPromptDialog } from './MacPromptDialog';

describe('MacPromptDialog', () => {
  const defaultProps = {
    initialValue: 'test',
    label: 'Name',
    title: 'Enter Name',
    onCancel: vi.fn(),
    onConfirm: vi.fn(),
  };

  it('renders with given title and label', () => {
    render(<MacPromptDialog {...defaultProps} />);
    expect(screen.getByText('Enter Name')).toBeInTheDocument();
    expect(screen.getByText('Name:')).toBeInTheDocument();
  });

  it('displays initial value in input', () => {
    render(<MacPromptDialog {...defaultProps} />);
    expect(screen.getByRole('textbox')).toHaveValue('test');
  });

  it('calls onConfirm with the input value on form submit', async () => {
    const handleConfirm = vi.fn();
    render(<MacPromptDialog {...defaultProps} onConfirm={handleConfirm} />);

    await userEvent.click(screen.getByText('OK'));

    expect(handleConfirm).toHaveBeenCalledWith('test');
  });

  it('calls onConfirm with updated value after editing', async () => {
    const handleConfirm = vi.fn();
    render(<MacPromptDialog {...defaultProps} onConfirm={handleConfirm} />);

    const input = screen.getByRole('textbox');
    await userEvent.clear(input);
    await userEvent.type(input, 'new value');
    await userEvent.click(screen.getByText('OK'));

    expect(handleConfirm).toHaveBeenCalledWith('new value');
  });

  it('keeps focus in the prompt and cancels from the buttons', async () => {
    const onCancel = vi.fn();
    render(<MacPromptDialog {...defaultProps} onCancel={onCancel} />);
    expect(screen.getByRole('textbox')).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'OK' })).toHaveFocus();
    await userEvent.keyboard('[Escape]');
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('calls onCancel when Escape is pressed', async () => {
    const handleCancel = vi.fn();
    render(<MacPromptDialog {...defaultProps} onCancel={handleCancel} />);

    const input = screen.getByRole('textbox');
    input.focus();
    await userEvent.keyboard('[Escape]');

    expect(handleCancel).toHaveBeenCalled();
  });

  it('disables OK button when value is empty (whitespace only)', () => {
    render(<MacPromptDialog {...defaultProps} initialValue="   " />);
    const okButton = screen.getByText('OK').closest('button');
    expect(okButton).toBeDisabled();
  });

  it('keeps an imported name intact and requires a supported replacement to confirm', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<MacPromptDialog {...defaultProps} initialValue="Имя.ttf" onConfirm={onConfirm} />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveValue("Имя.ttf");
    expect(screen.getByRole('button', { name: 'OK' })).toBeDisabled();
    await user.keyboard('{Enter}');
    expect(onConfirm).not.toHaveBeenCalled();
    await user.paste('New.ttf');
    await user.keyboard('{Enter}');
    expect(onConfirm).toHaveBeenCalledWith('New.ttf');
  });

  it('renders with dialog role and aria-modal', () => {
    render(<MacPromptDialog {...defaultProps} />);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });
});
