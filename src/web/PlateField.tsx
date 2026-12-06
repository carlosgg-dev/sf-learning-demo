import type { RefObject } from 'react';

interface PlateFieldProps {
  readonly value: string;
  readonly error: string | undefined;
  readonly onChange: (value: string) => void;
  readonly input: RefObject<HTMLInputElement | null>;
}

export function PlateField({ value, error, onChange, input }: PlateFieldProps) {
  return (
    <div className="field">
      <label className="field__label" htmlFor="plate">
        Matrícula
      </label>
      <input
        ref={input}
        id="plate"
        className="field__input"
        type="text"
        value={value}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="characters"
        spellCheck={false}
        aria-invalid={error !== undefined}
        aria-describedby={error && 'plate-error'}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      {error && (
        <p id="plate-error" className="field__error">
          {error}
        </p>
      )}
    </div>
  );
}
