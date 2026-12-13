// @vitest-environment node
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import Stripe from "stripe";
import { expect, it, vi } from "vitest";
import { POST } from "@/app/api/billing/stripe/webhook/route";
import { BILLING_PACKS } from "@/lib/billing/plans";

vi.mock("server-only", () => ({}));
const db = new PGlite();
const uid = "00000000-0000-4000-8000-000000000001";
vi.mock("@/lib/supabase/admin", () => ({
  createSupabaseAdminClient: () => ({
    from: (table: string) => {
      expect(table).toBe("sandbox_stripe_events");
      return {
        select: () => ({
          eq: (_: string, id: string) => ({
            maybeSingle: async () => ({
              data: (
                await db.query(
                  "select id from sandbox_stripe_events where id=$1",
                  [id],
                )
              ).rows[0],
            }),
          }),
        }),
        insert: async (row: { id: string; type: string; payload: unknown }) => {
          await db.query(
            "insert into sandbox_stripe_events(id,type,payload) values($1,$2,$3)",
            [row.id, row.type, JSON.stringify(row.payload)],
          );
          return { error: null };
        },
      };
    },
    rpc: async (name: string, p: Record<string, unknown>) => {
      expect(name).toBe("sandbox_grant_credits");
      const result = await db.query<{ balance: number }>(
        "select sandbox_grant_credits($1,$2,$3,$4,$5) as balance",
        [
          p.p_user_id,
          p.p_amount,
          p.p_stripe_session_id,
          p.p_stripe_event_id,
          JSON.stringify(p.p_metadata),
        ],
      );
      return { data: result.rows[0].balance };
    },
  }),
}));

it("authenticates Stripe fixtures and credits each session once in isolated Postgres", async () => {
  const ref = "abcdefghijklmnopqrst";
  const secret = "whsec_isolated";
  vi.stubEnv("VERCEL_ENV", "preview");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_isolated");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", secret);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", `https://${ref}.supabase.co`);
  vi.stubEnv("BILLING_SANDBOX_PROJECT_REF", "");
  const stripe = new Stripe("sk_test_isolated");
  try {
    expect((await POST(new Request("https://example.invalid"))).status).toBe(
      503,
    );
    vi.stubEnv("BILLING_SANDBOX_PROJECT_REF", ref);
    await db.exec(
      "create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key,email text); create function auth.uid() returns uuid language sql as $$ select null::uuid $$;",
    );
    for (const file of [
      "billing-credits",
      "plan-b",
      "plan-b.test",
      "sandbox",
    ]) {
      await db.exec(
        readFileSync(`supabase/${file}.sql`, "utf8").replace(
          "create extension if not exists pgcrypto;",
          "",
        ),
      );
    }
    await db.query("insert into auth.users(id) values($1)", [uid]);
    let balance = 0;
    for (const pack of BILLING_PACKS) {
      const send = async (id: string, live = false) => {
        const payload = JSON.stringify({
          id,
          livemode: live,
          type: "checkout.session.completed",
          data: {
            object: {
              id: "cs_test_" + pack.id,
              livemode: live,
              payment_status: "paid",
              mode: "payment",
              currency: "myr",
              amount_total: pack.priceMyr * 100,
              client_reference_id: uid,
              metadata: {
                user_id: uid,
                pack_id: pack.id,
                credits: String(pack.credits),
              },
            },
          },
        });
        const sig = stripe.webhooks.generateTestHeaderString({
          payload,
          secret,
        });
        return POST(
          new Request("https://example.invalid/api/billing/stripe/webhook", {
            method: "POST",
            headers: { "stripe-signature": sig },
            body: payload,
          }),
        );
      };
      expect((await send("wrong", true)).status).toBe(400);
      expect((await send(pack.id)).status).toBe(200);
      expect(await (await send(pack.id)).json()).toMatchObject({
        duplicate: true,
      });
      expect((await send(pack.id + "_retry")).status).toBe(200);
      balance += pack.credits;
      expect(
        (
          await db.query(
            "select balance,trials_remaining from sandbox_credit_balances",
          )
        ).rows,
      ).toEqual([{ balance, trials_remaining: 5 }]);
    }
    expect(
      (
        await db.query(
          "select * from sandbox_credit_transactions where kind='purchase'",
        )
      ).rows,
    ).toHaveLength(3);
    for (let n = 4; n >= 0; n--) {
      expect(
        (
          await db.query(
            "select * from sandbox_use_feature($1,'batch_pcb_run',5,true)",
            [uid],
          )
        ).rows[0],
      ).toMatchObject({ used_trial: true, trials_remaining: n, balance: 170 });
    }
    expect(
      (
        await db.query(
          "select * from sandbox_use_feature($1,'batch_pcb_run',5,true)",
          [uid],
        )
      ).rows[0],
    ).toMatchObject({ success: false, balance: 170 });
    expect(
      (
        await db.query(
          "select * from sandbox_use_feature($1,'batch_pcb_run',5)",
          [uid],
        )
      ).rows[0],
    ).toMatchObject({ success: true, balance: 165 });
    expect(
      (await db.query("select balance,trials_remaining from credit_balances"))
        .rows,
    ).toEqual([{ balance: 0, trials_remaining: 5 }]);
  } finally {
    vi.unstubAllEnvs();
    await db.close();
  }
}, 60000);
