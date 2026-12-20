import type { Meta, StoryObj } from "@storybook/react-vite";

import { MockAppProvider } from "../stories/MockAppProvider";
import { createDemoBooks } from "../stories/demoData";
import { TimerSection } from "./TimerSection";

export default {
  title: "Components/TimerSection",
  component: TimerSection,
  parameters: {
    layout: "centered",
  },
  decorators: [
    (Story) => (
      <div className="min-h-dvh w-full">
        <div className="reading w-[min(393px,100vw)]">
          <Story />
        </div>
      </div>
    ),
  ],
} satisfies Meta<typeof TimerSection>;

type Story = StoryObj<typeof TimerSection>;

export const Default: Story = {
  render: () => (
    <MockAppProvider initialBooks={createDemoBooks({ variant: "simple" })}>
      <TimerSection />
    </MockAppProvider>
  ),
};

export const WithElapsedTime: Story = {
  render: () => (
    <MockAppProvider
      initialBooks={createDemoBooks({ variant: "simple" })}
      initialTimerSeconds={65}
    >
      <TimerSection />
    </MockAppProvider>
  ),
};

export const Running: Story = {
  render: () => (
    <MockAppProvider
      initialBooks={createDemoBooks({ variant: "simple" })}
      initialTimerSeconds={12}
      initialTimerRunning
    >
      <TimerSection />
    </MockAppProvider>
  ),
};
