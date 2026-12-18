import { readLimitedText } from "./readLimitedText";

describe("readLimitedText", () => {
  it("reads a response within its byte limit", async () => {
    const response = new Response("Oportia feed");
    await expectAsync(readLimitedText(response, 100)).toBeResolvedTo("Oportia feed");
  });
  it("rejects a response larger than the configured limit", async () => {
    const response = new Response("This response is too large");
    await expectAsync(readLimitedText(response, 5)).toBeRejectedWithError("Response exceeds the configured safety limit.");
  });
  it("enforces the byte limit while streaming even when the declared length is smaller", async () => {
    const response = new Response(new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode("123456")); controller.close(); } }), { headers: { "content-length": "1" } });
    await expectAsync(readLimitedText(response, 5)).toBeRejectedWithError("Response exceeds the configured safety limit.");
  });
  it("counts UTF-8 bytes rather than characters", async () => {
    const response = new Response("é");
    await expectAsync(readLimitedText(response, 2)).toBeResolvedTo("é");
    await expectAsync(readLimitedText(new Response("é"), 1)).toBeRejectedWithError("Response exceeds the configured safety limit.");
  });
});