// Supabase Edge Function: send-reminders
//
// Cron-invoked (e.g. every 15 min). Sends the daily check-in Web Push to users
// whose reminder time has passed in their own timezone and who haven't checked
// in today — even when the app is fully closed.
//
// Deploy:  supabase functions deploy send-reminders --no-verify-jwt
// Secrets: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, CRON_SECRET (opt)
// Schedule: see README "Background push reminders".

import webpush from 'npm:web-push@3.6.7';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const admin = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') ?? 'mailto:hello@stackd.app',
  Deno.env.get('VAPID_PUBLIC_KEY') ?? '',
  Deno.env.get('VAPID_PRIVATE_KEY') ?? '',
);

interface LocalParts {
  date: string; // YYYY-MM-DD in the user's timezone
  minutes: number; // minutes since local midnight
}

function localParts(timeZone: string, date: Date): LocalParts {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const parts: Record<string, string> = {};
  for (const part of fmt.formatToParts(date)) parts[part.type] = part.value;
  const hour = Number(parts.hour === '24' ? '00' : parts.hour);
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: hour * 60 + Number(parts.minute),
  };
}

Deno.serve(async (req) => {
  // Optional shared-secret guard (the function is deployed --no-verify-jwt).
  const cronSecret = Deno.env.get('CRON_SECRET');
  if (cronSecret && req.headers.get('Authorization') !== `Bearer ${cronSecret}`) {
    return new Response('Unauthorized', { status: 401 });
  }

  const now = new Date();

  const { data: users, error } = await admin
    .from('users')
    .select('id, reminder_time, timezone, reminder_last_sent')
    .eq('reminder_enabled', true);
  if (error) return new Response(error.message, { status: 500 });

  let sent = 0;
  for (const user of users ?? []) {
    const tz = user.timezone || 'UTC';
    const { date: localToday, minutes: nowMinutes } = localParts(tz, now);

    // Already sent today, or not yet due in their local time?
    if (user.reminder_last_sent === localToday) continue;
    const [hStr, mStr] = (user.reminder_time || '20:00').split(':');
    const dueMinutes = Number(hStr) * 60 + Number(mStr);
    if (Number.isNaN(dueMinutes) || nowMinutes < dueMinutes) continue;

    // Skip if they've already checked in today (in their timezone).
    const since = new Date(now.getTime() - 36 * 3600 * 1000).toISOString();
    const { data: checkIns } = await admin
      .from('check_ins')
      .select('checked_in_at')
      .eq('user_id', user.id)
      .gte('checked_in_at', since);
    const checkedInToday = (checkIns ?? []).some(
      (c) => localParts(tz, new Date(c.checked_in_at)).date === localToday,
    );
    if (checkedInToday) continue;

    const { data: subs } = await admin
      .from('push_subscriptions')
      .select('endpoint, p256dh, auth')
      .eq('user_id', user.id);
    if (!subs || subs.length === 0) continue;

    const payload = JSON.stringify({
      title: 'Time for your check-in 🔥',
      body: 'How are you feeling about your spending today? It takes 30 seconds.',
      url: '/home',
      tag: 'stackd-checkin',
    });

    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
          payload,
        );
      } catch (err) {
        // Prune subscriptions the push service has dropped.
        const status = (err as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await admin
            .from('push_subscriptions')
            .delete()
            .eq('endpoint', sub.endpoint);
        }
      }
    }

    await admin
      .from('users')
      .update({ reminder_last_sent: localToday })
      .eq('id', user.id);
    sent += 1;
  }

  return new Response(JSON.stringify({ ok: true, sent }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
