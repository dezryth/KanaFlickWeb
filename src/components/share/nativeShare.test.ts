import { afterEach, expect, it, vi } from "vitest";
import { preloadResultImage, shareNativeResult } from "./nativeShare";

const link = { title: "S rank", text: "Race me", url: "https://kanaflick.com/r/sample" };
afterEach(() => vi.unstubAllGlobals());

it("hands the PNG and challenge link to file-capable share sheets", async () => {
  const share = vi.fn();
  vi.stubGlobal("navigator", { share, canShare: () => true });
  const fetchImage = vi.fn(() => Promise.resolve(new Response(new Uint8Array([137,80,78,71]), {
    headers: { "Content-Type": "image/png" },
  })));
  vi.stubGlobal("fetch", fetchImage);
  const file = await preloadResultImage("sample", "rank.png");
  expect(file?.type).toBe("image/png");
  expect(await preloadResultImage("sample", "rank.png")).toBe(file);
  expect(fetchImage).toHaveBeenCalledTimes(1);
  expect(await shareNativeResult({ ...link, file })).toBe("shared");
  expect(share).toHaveBeenCalledWith({ ...link, files: [file] });
});

it("shares the link alone when files are unsupported and respects cancellation", async () => {
  const share = vi.fn().mockRejectedValue(new DOMException("Cancelled", "AbortError"));
  vi.stubGlobal("navigator", { share, canShare: () => false });
  expect(await shareNativeResult({ ...link, file: new File([], "rank.png") })).toBe("cancelled");
  expect(share).toHaveBeenCalledExactlyOnceWith(link);
});
