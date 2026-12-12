"use client";
import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
export default function Reminders({
  db,
  user,
}: {
  db: SupabaseClient;
  user: string;
}) {
  const [prefs, set] = useState<{
      email_enabled: boolean;
      subscription: any;
    }>(),
    [error, show] = useState("");
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const email = process.env.NEXT_PUBLIC_EMAIL_REMINDERS === "on";
  useEffect(() => {
    db.from("delivery_preferences")
      .select("*")
      .eq("owner", user)
      .maybeSingle()
      .then(({ data, error }) =>
        error
          ? show(error.message)
          : set(data || { email_enabled: false, subscription: null }),
      );
  }, [db, user]);
  if (!email && !key) return null;
  async function change(push: boolean) {
    if (!prefs) return;
    try {
      show("");
      const next = { ...prefs, owner: user };
      if (push) {
        if (prefs.subscription) next.subscription = null;
        else {
          if (!key || !navigator.serviceWorker || !window.PushManager)
            throw Error("This browser does not support push.");
          if ((await Notification.requestPermission()) !== "granted")
            throw Error("Notification permission required.");
          const sw = await navigator.serviceWorker.ready;
          const subscription = await sw.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: key,
          });
          next.subscription = subscription.toJSON();
        }
      } else next.email_enabled = !prefs.email_enabled;
      const { error } = await db.from("delivery_preferences").upsert(next);
      if (error) throw error;
      set(next);
    } catch (e: any) {
      show(e.message);
    }
  }
  return (
    <>
      <h3>Due reminders</h3>
      {error && <p role="alert">{error}</p>}
      {prefs && (
        <>
          {email && (
            <label>
              <input
                type="checkbox"
                checked={prefs.email_enabled}
                onChange={() => change(false)}
              />{" "}
              Email reminders
            </label>
          )}
          {key && (
            <label>
              <input
                type="checkbox"
                checked={!!prefs.subscription}
                onChange={() => change(true)}
              />{" "}
              Web Push on one device
            </label>
          )}
        </>
      )}
    </>
  );
}
