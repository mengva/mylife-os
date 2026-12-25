import { describe, expect, it } from "bun:test";
import { pathForAccessLog } from "./server.requestLogger";

describe("request access logging", () => {
    it("keeps WebSocket tickets and all query values out of the log path", () => {
        const ticket = "one-time-websocket-ticket";
        const path = pathForAccessLog(`https://api.example.test/ws?ticket=${ticket}&email=noy%40example.test`);

        expect(path).toBe("/ws");
        expect(path).not.toContain(ticket);
        expect(path).not.toContain("email");
    });

    it("keeps the route path needed to diagnose the request", () => {
        expect(pathForAccessLog("https://api.example.test/trpc/app.auth.signIn?batch=1")).toBe(
            "/trpc/app.auth.signIn"
        );
    });
});
