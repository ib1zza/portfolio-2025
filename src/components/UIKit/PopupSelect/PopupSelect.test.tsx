import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { PopupSelect } from './PopupSelect';
import type { PopupSelectOption } from './PopupSelect';

const options: PopupSelectOption<string>[] = [
  { value: 'a', label: 'Option A' },
  { value: 'b', label: 'Option B' },
  { value: 'c', label: 'Option C' },
];

describe('PopupSelect', () => {
  it('associates the label and current value with the trigger and the label with the menu', async () => {
    render(<PopupSelect label="Theme" value="b" options={options} onChange={vi.fn()} />);
    const user = userEvent.setup();
    const button = screen.getByRole('button', { name: 'Theme Option B' });
    await user.click(screen.getByText('Theme'));
    const menu = screen.getByRole('listbox', { name: 'Theme' });
    expect(button).toHaveAttribute('aria-controls', menu.id);
    expect(screen.getByRole('option', { name: 'Option B' })).toHaveFocus();
  });

  it('skips disabled items and returns focus to the trigger after a keyboard selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const choices = options.map(option => ({ ...option, disabled: option.value === 'b' }));
    render(<PopupSelect label="Theme" value="a" options={choices} onChange={onChange} />);
    const button = screen.getByRole('button');
    button.focus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(screen.getByRole('option', { name: 'Option B' })).toBeDisabled();
    expect(screen.getByRole('option', { name: 'Option C' })).toHaveFocus();
    await user.keyboard('{ArrowUp}{End}{Home}');
    expect(screen.getByRole('option', { name: 'Option A' })).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard('{End}{Enter}');
    expect(onChange).toHaveBeenCalledExactlyOnceWith('c');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(button).toHaveFocus();
  });

  it('leaves the selection unchanged and keeps Escape inside the open menu', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const parentKey = vi.fn();
    render(
      <div onKeyDown={parentKey}>
        <PopupSelect label="Theme" value="b" options={options} onChange={onChange} />
      </div>,
    );
    const button = screen.getByRole('button');
    await user.click(button);
    await user.keyboard('{ArrowDown}{Escape}');
    expect(onChange).not.toHaveBeenCalled();
    expect(parentKey).not.toHaveBeenCalled();
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await user.keyboard('{Escape}');
    expect(parentKey).toHaveBeenCalledTimes(1);
  });

  it('closes on reverse Tab and continues to the preceding control', async () => {
    const user = userEvent.setup();
    render(
      <>
        <button>Previous</button>
        <PopupSelect label="Theme" value="b" options={options} onChange={vi.fn()} />
      </>,
    );
    await user.click(screen.getByRole('button', { name: /theme/i }));
    await user.tab({ shift: true });
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(screen.getByRole('button', { name: 'Previous' })).toHaveFocus();
  });

  it('disables the trigger and closes its menu when disabled during selection', async () => {
    const user = userEvent.setup();
    const props = { label: 'Theme', value: 'a', options, onChange: vi.fn() };
    const { rerender } = render(<PopupSelect {...props} />);
    const button = screen.getByRole('button');
    await user.click(button);
    rerender(<PopupSelect {...props} disabled />);
    expect(button).toBeDisabled();
    expect(screen.queryByRole('listbox')).toBeNull();
    rerender(<PopupSelect {...props} />);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    rerender(<PopupSelect {...props} options={[]} />);
    expect(button).toBeDisabled();
  });

  it('renders label and selected value', () => {
    render(<PopupSelect label="Theme" value="a" options={options} onChange={() => {}} />);
    expect(screen.getByText('Theme')).toBeInTheDocument();
    expect(screen.getByText('Option A')).toBeInTheDocument();
  });

  it('opens menu on button click', async () => {
    render(<PopupSelect label="Theme" value="a" options={options} onChange={() => {}} />);

    const button = screen.getByRole('button', { name: /option a/i });
    await userEvent.click(button);

    expect(screen.getByText('Option B')).toBeInTheDocument();
    expect(screen.getByText('Option C')).toBeInTheDocument();
  });

  it('calls onChange with selected value when an option is clicked', async () => {
    const handleChange = vi.fn();
    render(<PopupSelect label="Theme" value="a" options={options} onChange={handleChange} />);

    const button = screen.getByRole('button', { name: /option a/i });
    await userEvent.click(button);

    const optionB = screen.getByText('Option B');
    await userEvent.click(optionB);

    expect(handleChange).toHaveBeenCalledWith('b');
  });

  it('marks the currently selected option as aria-selected', async () => {
    render(<PopupSelect label="Theme" value="b" options={options} onChange={() => {}} />);

    const button = screen.getByRole('button', { name: /option b/i });
    await userEvent.click(button);

    const menuItems = screen.getAllByRole('option');
    expect(menuItems[0]).toHaveAttribute('aria-selected', 'false');
    expect(menuItems[1]).toHaveAttribute('aria-selected', 'true');
    expect(menuItems[2]).toHaveAttribute('aria-selected', 'false');
  });

  it('closes menu when clicking outside', async () => {
    render(
      <div>
        <span data-testid="outside">Outside</span>
        <PopupSelect label="Theme" value="a" options={options} onChange={() => {}} />
      </div>,
    );

    const button = screen.getByRole('button', { name: /option a/i });
    await userEvent.click(button);
    expect(screen.getByText('Option B')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('outside'));

    expect(screen.queryByText('Option B')).not.toBeInTheDocument();
  });

  it('has proper aria attributes when closed', () => {
    render(<PopupSelect label="Theme" value="a" options={options} onChange={() => {}} />);

    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('aria-haspopup', 'listbox');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('has proper aria attributes when open', async () => {
    render(<PopupSelect label="Theme" value="a" options={options} onChange={() => {}} />);

    const button = screen.getByRole('button');
    await userEvent.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('toggles menu with Enter key', async () => {
    render(<PopupSelect label="Theme" value="a" options={options} onChange={() => {}} />);

    const button = screen.getByRole('button');
    button.focus();
    await userEvent.keyboard('[Enter]');

    expect(screen.getByText('Option B')).toBeInTheDocument();
  });

  it('toggles menu with Space key', async () => {
    render(<PopupSelect label="Theme" value="a" options={options} onChange={() => {}} />);

    const button = screen.getByRole('button');
    button.focus();
    await userEvent.keyboard(' ');

    expect(screen.getByText('Option B')).toBeInTheDocument();
  });

  it('closes menu with Escape key', async () => {
    render(<PopupSelect label="Theme" value="a" options={options} onChange={() => {}} />);

    const button = screen.getByRole('button');
    button.focus();
    await userEvent.keyboard('[Enter]');
    expect(screen.getByText('Option B')).toBeInTheDocument();

    await userEvent.keyboard('[Escape]');
    expect(screen.queryByText('Option B')).not.toBeInTheDocument();
  });

  it('closes menu on blur', async () => {
    render(
      <div>
        <PopupSelect label="Theme" value="a" options={options} onChange={() => {}} />
        <button data-testid="other">Other</button>
      </div>,
    );

    const button = screen.getByRole('button', { name: /option a/i });
    await userEvent.click(button);
    expect(screen.getByText('Option B')).toBeInTheDocument();

    await userEvent.click(screen.getByTestId('other'));

    expect(screen.queryByText('Option B')).not.toBeInTheDocument();
  });

  it('keeps the menu open when the first option covers the opening click', () => {
    const handleChange = vi.fn();
    render(<PopupSelect label="Theme" value="b" options={options} onChange={handleChange} />);
    fireEvent.pointerDown(screen.getByRole('button'), { pointerType: 'mouse', clientY: 41 });
    fireEvent.pointerUp(screen.getByRole('option', { name: 'Option A' }), { pointerType: 'mouse', clientY: 42 });
    expect(screen.getByRole('listbox')).toBeVisible();
    expect(handleChange).not.toHaveBeenCalled();
  });

  it('opens on a completed tap and selects only on the next tap', async () => {
    const handleChange = vi.fn();
    render(<PopupSelect label="Theme" value="b" options={options} onChange={handleChange} />);
    const user = userEvent.setup();
    await user.pointer({ keys: '[TouchA>]', target: screen.getByRole('button') });
    expect(screen.queryByRole('listbox')).toBeNull();
    await user.pointer({ keys: '[/TouchA]' });
    expect(handleChange).not.toHaveBeenCalled();
    await user.pointer({ keys: '[TouchA]', target: screen.getByRole('option', { name: 'Option C' }) });
    expect(handleChange).toHaveBeenCalledExactlyOnceWith('c');
  });

  it('selects an option on drag and release', () => {
    const handleChange = vi.fn();
    render(<PopupSelect label="Theme" value="a" options={options} onChange={handleChange} />);
    fireEvent.pointerDown(screen.getByRole('button'), { pointerType: 'mouse', clientY: 40 });
    fireEvent.pointerUp(screen.getByText('Option B'), { pointerType: 'mouse', clientY: 68 });
    expect(handleChange).toHaveBeenCalledWith('b');
  });

  it('supports stacked layout and custom className', () => {
    const { container } = render(
      <PopupSelect
        label="Theme"
        value="a"
        options={options}
        onChange={() => {}}
        stacked
        className="custom-class"
      />,
    );

    const root = container.firstElementChild;
    expect(root).toHaveClass('custom-class');
    expect(root?.className).toContain('stacked');
  });
});
