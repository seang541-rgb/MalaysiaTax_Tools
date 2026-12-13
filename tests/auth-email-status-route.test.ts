import { it, expect } from "vitest";
import { POST } from "@/app/api/auth/email-status/route";
it("retired membership lookup never queries user data", async () => {
  const result = POST();
  expect(result.status).toBe(410);
  expect(await result.json()).toEqual({ registered: false });
});
