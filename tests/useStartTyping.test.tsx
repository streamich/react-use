/** @jest-environment jsdom */

import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import useStartTyping from '../src/useStartTyping';

const Demo = ({ onStartTyping }: { onStartTyping: (event: KeyboardEvent) => void }) => {
  useStartTyping(onStartTyping);

  return (
    <div>
      <div contentEditable suppressContentEditableWarning>
        <span data-testid="editable-descendant" tabIndex={0} />
        <span data-testid="noneditable-descendant" contentEditable={false} tabIndex={0} />
      </div>
      <input data-testid="input" />
      <textarea data-testid="textarea" />
      <svg data-testid="svg" tabIndex={0} />
    </div>
  );
};

describe('useStartTyping', () => {
  it('ignores typing inside an inherited editable region', () => {
    const onStartTyping = jest.fn();
    const { getByTestId } = render(<Demo onStartTyping={onStartTyping} />);
    const target = getByTestId('editable-descendant');
    // jsdom does not compute the editing state of contenteditable descendants.
    Object.defineProperty(target, 'isContentEditable', { value: true });
    target.focus();

    fireEvent.keyDown(target, { keyCode: 65 });

    expect(onStartTyping).not.toHaveBeenCalled();
  });

  it('detects typing when the focused descendant disables editing', () => {
    const onStartTyping = jest.fn();
    const { getByTestId } = render(<Demo onStartTyping={onStartTyping} />);
    const target = getByTestId('noneditable-descendant');
    Object.defineProperty(target, 'isContentEditable', { value: false });
    target.focus();

    fireEvent.keyDown(target, { keyCode: 65 });

    expect(onStartTyping).toHaveBeenCalledTimes(1);
  });

  it('still ignores typing in inputs and textareas', () => {
    const onStartTyping = jest.fn();
    const { getByTestId } = render(<Demo onStartTyping={onStartTyping} />);

    for (const id of ['input', 'textarea']) {
      const target = getByTestId(id);
      target.focus();
      fireEvent.keyDown(target, { keyCode: 65 });
    }

    expect(onStartTyping).not.toHaveBeenCalled();
  });

  it('detects typing with a non-HTML element focused', () => {
    const onStartTyping = jest.fn();
    const { getByTestId } = render(<Demo onStartTyping={onStartTyping} />);
    const target = getByTestId('svg');
    const activeElement = jest.spyOn(document, 'activeElement', 'get').mockReturnValue(target);
    try {
      fireEvent.keyDown(target, { keyCode: 65 });
      expect(onStartTyping).toHaveBeenCalledTimes(1);
    } finally {
      activeElement.mockRestore();
    }
  });
});
