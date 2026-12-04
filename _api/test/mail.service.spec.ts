import { MailService } from "@/service";
import { Logger } from "@nestjs/common";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sleep, render } = vi.hoisted(() => ({ sleep: vi.fn(), render: vi.fn() }));

vi.mock("node:timers/promises", () => ({ setTimeout: sleep }));
vi.mock("@/utils", () => ({ renderVerifyEmail: render }));

const smtpError = (props: { code?: string; responseCode?: number }) =>
    Object.assign(new Error("smtp failure"), props);

describe("MailService", () => {
    let mailer: any;
    let service: MailService;

    const send = () => service.sendVerificationCode("bob@gmail.com", "Bob", "042917");

    beforeEach(() => {
        sleep.mockReset().mockResolvedValue(undefined);
        render.mockReset().mockResolvedValue({ html: "<p>042917</p>", text: "042917" });
        vi.spyOn(Math, "random").mockReturnValue(0);
        vi.spyOn(Logger.prototype, "warn").mockImplementation(() => { });

        mailer = { sendMail: vi.fn().mockResolvedValue(undefined) };
        service = new MailService(mailer);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("renders the template and sends it once", async () => {
        await send();

        expect(render).toHaveBeenCalledWith({ username: "Bob", code: "042917", expiresInMinutes: 15 });
        expect(mailer.sendMail).toHaveBeenCalledExactlyOnceWith({
            to: "bob@gmail.com",
            subject: "Verify your email",
            html: "<p>042917</p>",
            text: "042917",
        });
        expect(sleep).not.toHaveBeenCalled();
    });

    it.each([{ code: "ECONNREFUSED" }, { code: "ETIMEDOUT" }, { responseCode: 421 }])(
        "retries the transient error %o",
        async (props) => {
            mailer.sendMail.mockRejectedValueOnce(smtpError(props));

            await expect(send()).resolves.toBeUndefined();
            expect(mailer.sendMail).toHaveBeenCalledTimes(2);
        },
    );

    it("gives up after 3 attempts with growing delays", async () => {
        mailer.sendMail.mockRejectedValue(smtpError({ code: "ECONNRESET" }));

        await expect(send()).rejects.toThrow("smtp failure");
        expect(mailer.sendMail).toHaveBeenCalledTimes(3);
        expect(sleep.mock.calls).toEqual([[500], [1000]]);
    });

    it.each([{ responseCode: 550 }, { code: "EAUTH" }, {}])(
        "does not retry the permanent error %o",
        async (props) => {
            mailer.sendMail.mockRejectedValue(smtpError(props));

            await expect(send()).rejects.toThrow("smtp failure");
            expect(mailer.sendMail).toHaveBeenCalledOnce();
        },
    );
});