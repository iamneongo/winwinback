import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { test } from "node:test";
import pg from "pg";
import { serializeSignedCookie } from "better-call";

const base = process.env.MOBILE_TEST_BASE_URL;
test(
  "authenticated push registration isolates devices, accounts and inbox details",
  {
    skip: !base || !process.env.DATABASE_URL || !process.env.BETTER_AUTH_SECRET,
  },
  async () => {
    // Only a local test server is permitted. Never create users through sign-up
    // or send verification email. Every fixture below is removed in finally.
    assert.ok(["localhost", "127.0.0.1"].includes(new URL(base).hostname));
    const client = new pg.Client({
      connectionString: process.env.DATABASE_URL,
    });
    await client.connect();
    const users = [randomUUID(), randomUUID()];
    const sessions = [randomUUID(), randomUUID()];
    const tokens = [
      randomBytes(32).toString("hex"),
      randomBytes(32).toString("hex"),
    ];
    const installation = randomUUID() + randomUUID();
    const foreignInstallation = randomUUID() + randomUUID();
    const token = `ExpoPushToken[qa_${randomBytes(16).toString("hex")}]`;
    const notification = randomUUID();
    const cookies = await Promise.all(
      tokens.map(
        async (value) =>
          (
            await serializeSignedCookie(
              `${new URL(process.env.BETTER_AUTH_URL ?? base).protocol === "https:" ? "__Secure-" : ""}better-auth.session_token`,
              value,
              process.env.BETTER_AUTH_SECRET,
            )
          ).split(";")[0],
      ),
    );
    async function post(owner, action, key = installation, pushToken = token) {
      return fetch(`${base}/api/mobile/push-device`, {
        method: "POST",
        headers: {
          Cookie: cookies[owner],
          Origin: "winwinback://",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          key,
          action,
          token: pushToken,
          platform: "android",
        }),
      });
    }
    try {
      for (let i = 0; i < 2; i++) {
        await client.query(
          "INSERT INTO users(id,email,name,email_verified) VALUES($1,$2,'Push API QA fixture',true)",
          [users[i], `push-qa-${users[i]}@example.invalid`],
        );
        await client.query(
          "INSERT INTO sessions(id,user_id,token,expires_at) VALUES($1,$2,$3,now()+interval '10 minutes')",
          [sessions[i], users[i], tokens[i]],
        );
      }
      // Insert before opt-in; this fixture can never enter the push outbox.
      if (process.env.CRON_SECRET) {
        const headers = {
          "x-cron-secret": process.env.CRON_SECRET,
          "Content-Type": "application/json",
        };
        const invalid = await fetch(`${base}/api/cron/push-notifications`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            email: `push-qa-${users[0]}@example.invalid`,
            requestId: "bad/key",
          }),
        });
        assert.equal(invalid.status, 400);
        const noDevice = await fetch(`${base}/api/cron/push-notifications`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            email: `push-qa-${users[0]}@example.invalid`,
            requestId: "test-without-device",
          }),
        });
        assert.equal(noDevice.status, 409);
        assert.deepEqual(await noDevice.json(), {
          error: "no_active_device",
          registeredDevices: 0,
          activeDevices: 0,
        });
      }
      await client.query(
        "INSERT INTO notifications(id,user_id,type,title,body) VALUES($1,$2,'system','Push QA fixture','Ownership verification')",
        [notification, users[1]],
      );
      let response = await post(0, "status");
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {
        configured: true,
        enabled: false,
      });
      assert.equal(
        (await post(0, "enable", installation, "invalid-token")).status,
        400,
      );
      response = await post(0, "enable");
      assert.equal(response.status, 200);
      assert.equal((await response.json()).enabled, true);
      let device = (
        await client.query(
          "SELECT user_id,session_id,enabled FROM mobile_push_devices WHERE token=$1",
          [token],
        )
      ).rows[0];
      assert.equal(device.user_id, users[0]);
      assert.equal(device.session_id, sessions[0]);
      await post(1, "disable", foreignInstallation);
      assert.equal(
        (await (await post(0, "status")).json()).enabled,
        true,
        "another installation cannot disable this device",
      );
      assert.equal(
        (await post(1, "enable", foreignInstallation)).status,
        503,
        "another installation cannot take an existing token",
      );
      response = await fetch(
        `${base}/api/mobile/notification?id=${notification}`,
        { headers: { Cookie: cookies[0] } },
      );
      assert.equal(
        response.status,
        404,
        "foreign inbox detail remains private",
      );
      response = await fetch(
        `${base}/api/mobile/notification?id=${notification}`,
        { headers: { Cookie: cookies[1] } },
      );
      assert.equal(response.status, 200);
      assert.equal((await response.json()).id, notification);
      response = await post(1, "status");
      assert.equal(
        (await response.json()).enabled,
        false,
        "account switch detaches the old recipient before enabling",
      );
      device = (
        await client.query(
          "SELECT user_id,token,enabled FROM mobile_push_devices WHERE user_id=$1",
          [users[1]],
        )
      ).rows[0];
      assert.equal(device.token, null);
      assert.equal(device.enabled, false);
      assert.equal((await post(1, "enable")).status, 200);
      await client.query("DELETE FROM sessions WHERE id=$1", [sessions[1]]);
      assert.equal(
        (
          await client.query(
            "SELECT count(*)::int AS n FROM mobile_push_devices WHERE user_id=$1",
            [users[1]],
          )
        ).rows[0].n,
        0,
        "session deletion removes delivery targets",
      );
      assert.equal((await post(1, "status")).status, 401);
      assert.equal(
        (
          await client.query(
            "SELECT count(*)::int AS n FROM mobile_push_deliveries q JOIN notifications n ON n.id=q.notification_id WHERE n.user_id=ANY($1::uuid[])",
            [users],
          )
        ).rows[0].n,
        0,
        "no synthetic push was sent",
      );
    } finally {
      await client.query(
        "DELETE FROM users WHERE id=ANY($1::uuid[]) AND name='Push API QA fixture'",
        [users],
      );
      await client.end();
    }
  },
);
