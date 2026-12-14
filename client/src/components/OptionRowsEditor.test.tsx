// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { OptionRowsEditor } from "./OptionRowsEditor";
import { createEmptyOption, type EditorOption } from "./optionRows";

afterEach(cleanup);

function EditorHarness({
  initialOptions,
}: {
  initialOptions?: EditorOption[];
}) {
  const [options, setOptions] = useState<EditorOption[]>(
    () => initialOptions ?? [createEmptyOption(true), createEmptyOption(false)],
  );

  return <OptionRowsEditor options={options} onChange={setOptions} />;
}

describe("OptionRowsEditor", () => {
  it("1. has exactly one radio checked for the initial data", () => {
    render(<EditorHarness />);

    const radios = screen.getAllByRole("radio") as HTMLInputElement[];
    const checkedRadios = radios.filter((radio) => radio.checked);

    expect(radios).toHaveLength(2);
    expect(checkedRadios).toHaveLength(1);
    expect(checkedRadios[0].getAttribute("aria-label")).toBe(
      "Option 1 is correct",
    );
  });

  it("2. adds a row on Add Option and disables Add Option at 6 rows", () => {
    render(<EditorHarness />);

    const addButton = screen.getByRole("button", {
      name: /add option/i,
    }) as HTMLButtonElement;
    expect(addButton.disabled).toBe(false);

    // Starts with 2 rows -> click 4 times to reach 6 rows
    for (let i = 0; i < 4; i++) {
      fireEvent.click(addButton);
    }

    expect(screen.getAllByRole("radio")).toHaveLength(6);
    expect(addButton.disabled).toBe(true);
  });

  it("3. disables Remove buttons when there are only 2 rows", () => {
    render(<EditorHarness />);

    const removeButtons = screen.getAllByRole("button", {
      name: /remove/i,
    }) as HTMLButtonElement[];

    expect(removeButtons).toHaveLength(2);
    for (const btn of removeButtons) {
      expect(btn.disabled).toBe(true);
    }
  });

  it("4. makes the first remaining row correct when the correct row is removed", () => {
    const seeded: EditorOption[] = [
      { key: 101, text: "First", isCorrect: false },
      { key: 102, text: "Second (correct)", isCorrect: true },
      { key: 103, text: "Third", isCorrect: false },
    ];

    render(<EditorHarness initialOptions={seeded} />);

    const option2Radio = screen.getByRole("radio", {
      name: "Option 2 is correct",
    }) as HTMLInputElement;
    expect(option2Radio.checked).toBe(true);

    // Remove row 2 (currently marked correct)
    const removeButtons = screen.getAllByRole("button", { name: /remove/i });
    fireEvent.click(removeButtons[1]);

    const remainingInputs = screen.getAllByRole(
      "textbox",
    ) as HTMLInputElement[];
    expect(remainingInputs).toHaveLength(2);
    expect(remainingInputs[0].value).toBe("First");
    expect(remainingInputs[1].value).toBe("Third");

    const updatedRadios = screen.getAllByRole("radio") as HTMLInputElement[];
    expect(updatedRadios[0].checked).toBe(true);
    expect(updatedRadios[1].checked).toBe(false);
  });

  it("5. keeps the same DOM element for remaining rows and detaches the removed row", () => {
    const seeded: EditorOption[] = [
      { key: 201, text: "", isCorrect: true },
      { key: 202, text: "", isCorrect: false },
      { key: 203, text: "", isCorrect: false },
    ];

    render(<EditorHarness initialOptions={seeded} />);

    const inputs = screen.getAllByRole("textbox") as HTMLInputElement[];
    fireEvent.change(inputs[0], { target: { value: "Alpha answer" } });
    fireEvent.change(inputs[1], { target: { value: "Middle to delete" } });
    fireEvent.change(inputs[2], { target: { value: "Omega answer" } });

    const middleInput = inputs[1];
    const omegaInput = inputs[2];

    const removeButtons = screen.getAllByRole("button", { name: /remove/i });
    fireEvent.click(removeButtons[1]);

    expect(omegaInput.isConnected).toBe(true);
    expect(middleInput.isConnected).toBe(false);

    const updatedInputs = screen.getAllByRole("textbox") as HTMLInputElement[];
    expect(updatedInputs).toHaveLength(2);
    expect(updatedInputs[0].value).toBe("Alpha answer");
    expect(updatedInputs[1]).toBe(omegaInput);
    expect(updatedInputs[1].value).toBe("Omega answer");
  });
});
