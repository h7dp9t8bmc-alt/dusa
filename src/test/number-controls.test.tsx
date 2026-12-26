import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NumberInput } from "@/components/app/NumberInput";
import { SetPicker } from "@/components/app/SetPicker";

vi.mock("@/components/app/PreferencesProvider", () => ({ usePreferences: () => ({ t: (text: string) => text }) }));
afterEach(cleanup);

describe("Number controls", () => {
  it("keeps typing and commits plus/minus without exceeding bounds", () => {
    const commit = vi.fn();
    render(<NumberInput label="Rounds" value={2} min={1} max={3} onCommit={commit} />);
    fireEvent.click(screen.getByRole("button", { name: "Increase: Rounds" }));
    expect(commit).toHaveBeenLastCalledWith("3");
    expect(screen.getByRole("button", { name: "Increase: Rounds" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Decrease: Rounds" }));
    expect(commit).toHaveBeenLastCalledWith("2");
    fireEvent.click(screen.getByRole("textbox", { name: "Rounds" }));
    fireEvent.click(screen.getByRole("button", { name: "Type value: Rounds" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Rounds" }), { target: { value: "1" } });
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(commit).toHaveBeenLastCalledWith("1");
    expect(screen.getByRole("button", { name: "Decrease: Rounds" })).toBeDisabled();
  });
  it("wheel cancellation leaves the value unchanged, Done commits it", () => {
    const commit = vi.fn();
    render(<NumberInput label="Rounds" value={2} min={1} max={5} onCommit={commit} />);
    fireEvent.click(screen.getByRole("textbox", { name: "Rounds" }));
    fireEvent.keyDown(screen.getByRole("spinbutton", { name: "Rounds" }), { key: "ArrowDown" });
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(commit).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Rounds" })).toHaveValue("2");
    fireEvent.click(screen.getByRole("textbox", { name: "Rounds" }));
    fireEvent.keyDown(screen.getByRole("spinbutton", { name: "Rounds" }), { key: "ArrowDown" });
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(commit).toHaveBeenCalledWith("3");
  });
  it("set plus/minus remains staged until Done", () => {
    const save = vi.fn();
    render(<SetPicker setNumber={1} reps={10} weight={20} focus="reps" onSave={save} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Increase: Reps" }));
    fireEvent.click(screen.getByRole("button", { name: "Decrease: Weight kg" }));
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(save).toHaveBeenCalledWith({ reps: 11, weight: 17.5 });
  });
  it("opens on the number field without a separate wheel control and keeps open stepping staged", () => {
    const commit = vi.fn();
    render(<NumberInput label="Rounds" value={2} min={1} max={5} onCommit={commit} />);
    expect(screen.queryByRole("button", { name: "Number wheel: Rounds" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("textbox", { name: "Rounds" }));
    expect(screen.getByRole("spinbutton", { name: "Rounds" })).toHaveAttribute("aria-valuenow", "2");
    fireEvent.click(screen.getByRole("button", { name: "Increase: Rounds" }));
    expect(screen.getByRole("spinbutton", { name: "Rounds" })).toHaveAttribute("aria-valuenow", "3");
    expect(commit).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("textbox", { name: "Rounds" })).toHaveValue("2");
  });
});