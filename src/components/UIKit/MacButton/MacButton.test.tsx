import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test, describe, vi } from 'vitest';
import { MacButton } from './MacButton';
import styles from './MacButton.module.scss';

describe('MacButton', () => {
  test('renders children correctly', () => {
    render(<MacButton>Click me</MacButton>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  test.each(['default', 'secondary'] as const)('uses the %s button style', (variant) => {
    render(<MacButton variant={variant}>Save</MacButton>);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass(styles[variant]);
  });

  test('keeps focus while aria-disabled and prevents clicks and form submission', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const onSubmit = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <MacButton aria-disabled type="submit" onClick={onClick}>Save</MacButton>
      </form>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    await user.tab();
    expect(button).toHaveFocus();
    await user.keyboard('{Enter} ');
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  test('shows a held touch and clears it on release or cancellation', () => {
    const onCancel = vi.fn();
    const onClick = vi.fn();
    render(<MacButton onPointerCancel={onCancel} onClick={onClick}>Save</MacButton>);
    const button = screen.getByRole('button', { name: 'Save' });
    const touch = { pointerType: 'touch', isPrimary: true };
    fireEvent.pointerDown(button, touch);
    expect(button).toHaveClass(styles.pressed);
    fireEvent.pointerCancel(button, touch);
    expect(button).not.toHaveClass(styles.pressed);
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onClick).not.toHaveBeenCalled();
    fireEvent.pointerDown(button, touch);
    fireEvent.pointerUp(button, touch);
    expect(button).not.toHaveClass(styles.pressed);
  });

  test('handles click events', async () => {
    const handleClick = vi.fn();
    render(<MacButton onClick={handleClick}>Click me</MacButton>);

    await userEvent.click(screen.getByText('Click me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
