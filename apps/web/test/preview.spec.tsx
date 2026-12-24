import { expect, jest, test } from "@jest/globals";
import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { VideoPreview } from "../src/features/dashboard/components/VideoPreview";

function preview() {
  const user = userEvent.setup();
  render(<VideoPreview />);
  const video = screen.getByLabelText<HTMLVideoElement>(/Silent 10-second/);
  return { user, video, seek: screen.getByRole("slider", { name: "Seek Dubai skyline video" }) };
}

test("metadata enables seeking and time updates synchronize the accessible slider", () => {
  const { video, seek } = preview();
  expect(video).toHaveAttribute("preload", "none");
  expect(video.muted).toBe(true);
  expect(seek).toBeDisabled();
  expect(seek).toHaveAttribute("aria-valuetext", "0:00 of duration unavailable");
  jest.spyOn(video, "duration", "get").mockReturnValue(10);
  fireEvent.loadedMetadata(video);
  expect(seek).toBeEnabled();
  fireEvent.change(seek, { target: { value: "3.5" } });
  expect(video.currentTime).toBe(3.5);
  video.currentTime = 8.2;
  fireEvent.timeUpdate(video);
  expect(seek).toHaveAttribute("aria-valuetext", "0:08 of 0:10");
});

test("play, pause and ended events update both controls and replay resets time", async () => {
  const { video, user } = preview();
  const play = jest.spyOn(video, "play").mockResolvedValue(undefined);
  const pause = jest.spyOn(video, "pause").mockImplementation(() => {});
  await user.click(screen.getByRole("button", { name: "Play Dubai skyline video" }));
  expect(play).toHaveBeenCalledTimes(1);
  jest.spyOn(video, "paused", "get").mockReturnValue(false);
  fireEvent.play(video);
  await user.click(screen.getByRole("button", { name: "Pause Dubai video controls" }));
  expect(pause).toHaveBeenCalledTimes(1);
  fireEvent.pause(video);
  expect(screen.getByRole("button", { name: "Play Dubai skyline video" })).toBeInTheDocument();
  video.currentTime = 10;
  jest.spyOn(video, "ended", "get").mockReturnValue(true);
  fireEvent.ended(video);
  await user.click(screen.getByRole("button", { name: "Replay Dubai video" }));
  expect(video.currentTime).toBe(0);
  expect(play).toHaveBeenCalledTimes(2);
});

test("rejected play, media errors and absent fullscreen support have distinct messages", async () => {
  const { video, user } = preview();
  jest.spyOn(video, "play").mockRejectedValue(new Error("blocked"));
  await user.click(screen.getByRole("button", { name: "Play Dubai video controls" }));
  expect(screen.getByRole("status")).toHaveTextContent(/playback could not start/);
  fireEvent.error(video);
  expect(screen.getByRole("status")).toHaveTextContent(/poster image is still available/);
  await user.click(screen.getByRole("button", { name: "Enter fullscreen" }));
  expect(screen.getByRole("status")).toHaveTextContent(/Fullscreen is not supported/);
});

test("Escape requests exit only when this player owns fullscreen", async () => {
  const { video, user } = preview();
  const player = video.parentElement;
  if (!player) throw new Error("Missing video player");
  const enter = jest.fn<() => Promise<void>>().mockResolvedValue(undefined);
  const exit = jest.fn<() => Promise<void>>().mockRejectedValue(new Error("blocked"));
  Object.assign(player, { requestFullscreen: enter });
  Object.assign(document, { fullscreenElement: null, exitFullscreen: exit });
  try {
    await user.keyboard("{Escape}");
    expect(exit).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Enter fullscreen" }));
    expect(enter).toHaveBeenCalledTimes(1);
    Object.assign(document, { fullscreenElement: player });
    fireEvent(document, new Event("fullscreenchange"));
    expect(screen.getByRole("button", { name: "Exit fullscreen" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(exit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("status")).toHaveTextContent(/Fullscreen could not be closed/);
  } finally {
    Reflect.deleteProperty(document, "fullscreenElement");
    Reflect.deleteProperty(document, "exitFullscreen");
  }
});
