import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, expect, vi } from 'vitest';
import { createRef, useState } from 'react';
import { LatinInput, MacTextArea, MacTextInput } from './MacTextInput';

function Controlled({ initial = "abcd", rejectMixed = false }: { initial?: string; rejectMixed?: boolean }) {
  const [value, setValue] = useState(initial);
  return <MacTextInput value={value} rejectMixed={rejectMixed} onChange={(e) => setValue(e.currentTarget.value)} />;
}

describe('MacTextInput', () => {
  it('renders an input element', () => {
    render(<MacTextInput />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
  });

  it('applies className correctly', () => {
    render(<MacTextInput className="custom-class" />);
    const input = screen.getByRole('textbox');
    expect(input.className).toContain('custom-class');
  });

  it('forwards ref to the input element', () => {
    const ref = createRef<HTMLInputElement>();
    render(<MacTextInput ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
  });

  it('passes through HTML input props', () => {
    render(<MacTextInput placeholder="Enter text" maxLength={10} disabled />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('placeholder', 'Enter text');
    expect(input).toHaveAttribute('maxlength', '10');
    expect(input).toBeDisabled();
  });

  it('handles value and onChange events', async () => {
    const handleChange = vi.fn();
    render(<MacTextInput value="hello" onChange={handleChange} />);

    const input = screen.getByRole('textbox');
    await userEvent.type(input, 'x');

    expect(handleChange).toHaveBeenCalled();
  });

  it('supports controlled value updates', () => {
    const { rerender } = render(<MacTextInput value="initial" readOnly />);
    expect(screen.getByRole('textbox')).toHaveValue('initial');

    rerender(<MacTextInput value="updated" readOnly />);
    expect(screen.getByRole('textbox')).toHaveValue('updated');
  });

  it('keeps the original selection on rejection and inserts filtered text at the cursor', async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    input.focus();
    input.setSelectionRange(1, 3);
    await user.paste("нет");
    expect(input).toHaveValue("abcd");
    expect([input.selectionStart, input.selectionEnd]).toEqual([1, 3]);
    await user.paste("жA!Б");
    expect(input).toHaveValue("aA!d");
    expect(input.selectionStart).toBe(3);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(input).toHaveAccessibleDescription("Use A-Z, numbers and punctuation.");
    await user.keyboard("X");
    expect(input).toHaveValue("aA!Xd");
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('rejects a mixed command in full without calling the listener', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<LatinInput defaultValue="help" className="prompt" rejectMixed onChange={onChange} />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    input.select();
    input.focus();
    await user.paste("rm путь");
    expect(input).toHaveClass("prompt");
    expect(input).toHaveValue("help");
    expect(onChange).not.toHaveBeenCalled();
  });

  it('does not replace a selection with spaces left over from rejected words', async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    input.focus();
    input.setSelectionRange(1, 3);
    await user.paste('Чёрное и белое');
    expect(input).toHaveValue('abcd');
    expect([input.selectionStart, input.selectionEnd]).toEqual([1, 3]);
    await user.paste('  ');
    expect(input).toHaveValue('a  d');
  });

  it('cancels a disallowed keystroke before the browser replaces a selection', () => {
    render(<Controlled />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    input.setSelectionRange(1, 3, "backward");
    const event = new InputEvent("beforeinput", {
      bubbles: true, cancelable: true, inputType: "insertText", data: "Ж",
    });
    fireEvent(input, event);
    expect(event.defaultPrevented).toBe(true);
    expect([input.selectionStart, input.selectionEnd, input.selectionDirection]).toEqual([1, 3, "backward"]);
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it('rejects a whole URL even when the browser only emits a change event', () => {
    render(<Controlled initial="https://old.test" rejectMixed />);
    const input = screen.getByRole('textbox');
    fireEvent.change(input, { target: { value: "https://new.test/путь" } });
    expect(input).toHaveValue("https://old.test");
  });

  it('normalizes multiline paste and applies maxLength after filtering', async () => {
    const user = userEvent.setup();
    render(<MacTextArea maxLength={5} />);
    const input = screen.getByRole('textbox');
    input.focus();
    await user.paste("русA\r\nB\t!123");
    expect(input).toHaveValue("A\nB!1");
  });

  it('accepts Windows newlines in paragraphs without a warning', async () => {
    const user = userEvent.setup();
    render(<MacTextArea />);
    const input = screen.getByRole('textbox');
    input.focus();
    await user.paste("Line 1\r\nLine 2");
    expect(input).toHaveValue("Line 1\nLine 2");
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('does not rewrite a legacy value on mount or unrelated edits', async () => {
    const user = userEvent.setup();
    render(<Controlled initial="Файл" />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveValue("Файл");
    await user.type(input, "20Я");
    expect(input).toHaveValue("Файл20");
  });

  it('commits only the final IME text and restores the selected range on rejection', () => {
    render(<Controlled />);
    const input = screen.getByRole<HTMLInputElement>('textbox');
    input.setSelectionRange(1, 3);
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: "a文d" } });
    fireEvent.compositionEnd(input, { data: "文" });
    expect(input).toHaveValue("abcd");
    expect([input.selectionStart, input.selectionEnd]).toEqual([1, 3]);
    fireEvent.compositionStart(input);
    fireEvent.change(input, { target: { value: "aBc文d" } });
    fireEvent.compositionEnd(input, { data: "Bc文" });
    expect(input).toHaveValue("aBcd");
    expect(input.selectionStart).toBe(3);
  });
});
