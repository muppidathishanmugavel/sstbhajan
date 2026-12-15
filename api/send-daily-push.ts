import webpush from 'web-push';

interface Req {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
}

interface Res {
  status: (code: number) => Res;
  json: (data: unknown) => void;
}

export default async function handler(req: Req, res: Res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization;
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    res.status(401).json({ ok: false, error: 'Unauthorized' });
    return;
  }

  const vapidPublic = process.env.VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  const sheetUrl = process.env.VITE_GOOGLE_SHEET_API_URL;
  const sheetSecret = process.env.CRON_SECRET || process.env.ADMIN_PASSCODE || '';

  if (!vapidPublic || !vapidPrivate || !sheetUrl || !sheetSecret) {
    res.status(200).json({
      ok: false,
      configured: false,
      message: 'Missing VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VITE_GOOGLE_SHEET_API_URL, or CRON_SECRET.',
    });
    return;
  }

  webpush.setVapidDetails('mailto:admin@sstbhajan.vercel.app', vapidPublic, vapidPrivate);

  try {
    const sheetRes = await fetch(sheetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'getPushSubscribers',
        secret: sheetSecret,
      }),
    });

    const data = (await sheetRes.json()) as {
      ok: boolean;
      subscribers?: Array<{ id: string; email: string; push_subscription_json: string }>;
      error?: string;
    };

    if (!data.ok) {
      res.status(500).json({ ok: false, error: data.error || 'Sheet fetch error' });
      return;
    }

    const payload = JSON.stringify({
      title: 'SST BHAJAN – மாலை 7 மணி பஜனை நேரம்',
      body: 'மாலை வழிபாட்டுப் பக்திப் பாடல்களைப் படிக்க SST BHAJAN டிஜிட்டல் புத்தகத்தைத் திறக்கவும்.',
      url: '/',
    });

    let sent = 0;
    let failed = 0;
    for (const sub of data.subscribers ?? []) {
      try {
        const subscription = JSON.parse(sub.push_subscription_json);
        await webpush.sendNotification(subscription, payload);
        sent += 1;
      } catch {
        failed += 1;
      }
    }

    res.status(200).json({ ok: true, sent, failed });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Push dispatch error',
    });
  }
}
