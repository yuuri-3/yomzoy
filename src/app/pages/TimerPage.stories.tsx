import { within, expect, userEvent, waitFor } from "storybook/test";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { TimerPage } from "./TimerPage";
import { MockAppProvider } from "../stories/MockAppProvider";
import { createDemoBooks } from "../stories/demoData";

export default {
  title: "Pages/TimerPage",
  component: TimerPage,
  parameters: {
    layout: "fullscreen",
  },
  decorators: [
    (Story) => (
      <div className="min-h-dvh w-full">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TimerPage>;

type Story = StoryObj<typeof TimerPage>;

export const Default: Story = {
  render: () => (
    <MockAppProvider initialBooks={createDemoBooks({ variant: "simple" })}>
      <TimerPage />
    </MockAppProvider>
  ),
};

export const WithElapsedTime: Story = {
  render: () => (
    <MockAppProvider
      initialBooks={createDemoBooks({ variant: "simple" })}
      initialTimerSeconds={1120}
    >
      <TimerPage />
    </MockAppProvider>
  ),
};

export const Running: Story = {
  render: () => (
    <MockAppProvider
      initialBooks={createDemoBooks({ variant: "simple" })}
      initialTimerSeconds={727}
      initialTimerRunning
    >
      <TimerPage />
    </MockAppProvider>
  ),
};

export const AttachedPhotos: Story = {
  ...WithElapsedTime,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const picker = canvasElement.querySelector<HTMLInputElement>(
      "input[type=file][multiple]",
    )!;
    await waitFor(() => expect(picker).toBeEnabled());
    const image = document.createElement("canvas");
    image.width = 2000;
    image.height = 1000;
    const ctx = image.getContext("2d")!;
    ctx.fillStyle = "#85a9be";
    ctx.fillRect(0, 0, 2000, 1000);
    const blob = await new Promise<Blob>((resolve) =>
      image.toBlob((b) => resolve(b!)),
    );
    const file = new File([blob], "photo.png", { type: "image/png" });
    await userEvent.upload(picker, [file, file]);
    const remove = await canvas.findByLabelText("写真2を削除");
    const preview = (
      await canvas.findAllByAltText("記録の写真")
    )[0] as HTMLImageElement;
    await waitFor(() => expect(preview.naturalWidth).toBe(1600));
    await userEvent.click(remove);
    await waitFor(() =>
      expect(canvas.queryByLabelText("写真2を削除")).toBeNull(),
    );
    await userEvent.click(canvas.getByLabelText("写真1を拡大"));
    const page = within(canvasElement.ownerDocument.body);
    const dialog = await page.findByRole("dialog");
    await userEvent.keyboard("{Escape}");
    const removeFirst = canvas.getByLabelText("写真1を削除");
    await waitFor(() => {
      expect(dialog).not.toBeInTheDocument();
      expect(getComputedStyle(removeFirst).pointerEvents).not.toBe("none");
    });
    await userEvent.click(removeFirst);
    await waitFor(() =>
      expect(canvas.queryByLabelText("写真1を削除")).toBeNull(),
    );
  },
};
