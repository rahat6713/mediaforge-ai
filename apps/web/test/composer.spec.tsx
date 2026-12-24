import { expect, jest, test } from "@jest/globals";
import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { PromptComposer } from "../src/features/dashboard/components/PromptComposer";

test("generation requires text and stays disconnected with the local preset", async () => {
  const user = userEvent.setup();
  render(<PromptComposer />);
  const input = screen.getByRole("textbox", { name: "Creation prompt" });
  const generate = screen.getByRole("button", { name: "Generate" });
  const model = screen.getByRole("combobox", { name: "AI model preset" });
  expect(generate).toBeDisabled();
  expect(screen.getByRole("button", { name: "Voice input unavailable" })).toBeDisabled();
  expect(within(model).getAllByRole("option")).toHaveLength(1);
  await user.selectOptions(model, "MediaForge Local");
  expect(model).toHaveValue("MediaForge Local");
  expect(model).toHaveAccessibleDescription(/No AI model is connected/);
  await user.type(input, "  ");
  expect(generate).toBeDisabled();
  await user.paste("a".repeat(501));
  expect(input).toHaveValue("  " + "a".repeat(498));
  await user.click(generate);
  expect(screen.getByRole("status")).toHaveTextContent(
    "Generation services are not connected yet.",
  );
  expect(window.fetch).not.toHaveBeenCalled();
  expect(XMLHttpRequest.prototype.send).not.toHaveBeenCalled();
  await user.clear(input);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(generate).toBeDisabled();
});

test("both attachment controls activate the hidden picker and removal permits reselection", async () => {
  const user = userEvent.setup();
  const { container } = render(<PromptComposer />);
  // The native picker deliberately has no accessible role.
  const picker = container.querySelector("input[type=file]");
  if (!(picker instanceof HTMLInputElement)) throw new Error("Missing file input");
  const choose = jest.spyOn(picker, "click");
  const file = new File([new Uint8Array(2048)], "local.webp", { type: "image/webp" });
  for (const name of ["Upload", "Attach a local media file"]) {
    await user.click(screen.getByRole("button", { name }));
    expect(choose).toHaveBeenCalledTimes(1);
    choose.mockClear();
    await user.upload(picker, file);
    expect(screen.getByText("local.webp · 2 KB")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/selected locally/);
    expect(picker).toHaveValue("");
    await user.click(screen.getByRole("button", { name: "Remove selected file" }));
    expect(screen.queryByText(/local.webp/)).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Selected file removed.");
  }
  expect(window.fetch).not.toHaveBeenCalled();
  expect(XMLHttpRequest.prototype.send).not.toHaveBeenCalled();
});

test("display settings survive closing and reopening the dialog for this page", async () => {
  const user = userEvent.setup();
  render(<PromptComposer />);
  const open = screen.getByRole("button", { name: "Settings" });
  await user.click(open);
  const dialog = within(screen.getByRole("dialog", { name: "Generation settings" }));
  await user.selectOptions(dialog.getByRole("combobox", { name: "Media type" }), "Image");
  await user.selectOptions(dialog.getByRole("combobox", { name: "Aspect ratio" }), "1:1");
  await user.selectOptions(dialog.getByRole("combobox", { name: "Duration" }), "30 seconds");
  await user.click(dialog.getByRole("button", { name: "Save settings" }));
  expect(screen.getByRole("status")).toHaveTextContent(/saved for this page/);
  await user.click(open);
  expect(screen.getByRole("combobox", { name: "Media type" })).toHaveValue("Image");
  expect(screen.getByRole("combobox", { name: "Aspect ratio" })).toHaveValue("1:1");
  expect(screen.getByRole("combobox", { name: "Duration" })).toHaveValue("30 seconds");
});
