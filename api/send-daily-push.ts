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

    const istNow = new Date(Date.now() + 330 * 60 * 1000);
    const dayTopics = [
      {
        title: 'ஞாயிறு மாலை பஜனை – விநாயகர் துதி',
        body: 'சங்கன்திரடு Sst Bhajan புத்தகத்தில் இன்றைய விநாயகர் பக்திப் பாடல்களைப் படிக்கலாம்.',
      },
      {
        title: 'திங்கள் மாலை பஜனை – சிவன் பாடல்கள்',
        body: 'சங்கன்திரடு Sst Bhajan புத்தகத்தில் இன்றைய சிவ நாமாவளி மற்றும் பஜனைப் பாடல்களைப் படிக்கலாம்.',
      },
      {
        title: 'செவ்வாய் மாலை பஜனை – முருகன் பாடல்கள்',
        body: 'சங்கன்திரடு Sst Bhajan புத்தகத்தில் கந்தன் மற்றும் முருகன் பக்திப் பாடல்களைப் படிக்கலாம்.',
      },
      {
        title: 'புதன் மாலை பஜனை – பெருமாள் துதி',
        body: 'சங்கன்திரடு Sst Bhajan புத்தகத்தில் இன்றைய பெருமாள் மற்றும் நாமாவளிப் பாடல்களைப் படிக்கலாம்.',
      },
      {
        title: 'வியாழன் மாலை பஜனை – ஐயப்பன் பாடல்கள்',
        body: 'சங்கன்திரடு Sst Bhajan புத்தகத்தில் சபரிமலை ஐயப்பன் பக்திப் பாடல்களைப் படிக்கலாம்.',
      },
      {
        title: 'வெள்ளி மாலை பஜனை – அம்மன் பாடல்கள்',
        body: 'சங்கன்திரடு Sst Bhajan புத்தகத்தில் முப்பிடாதி அம்மன் மற்றும் அம்பாள் பாடல்களைப் படிக்கலாம்.',
      },
      {
        title: 'சனி மாலை பஜனை – ஆஞ்சநேயர் & ஐயப்பன்',
        body: 'சங்கன்திரடு Sst Bhajan புத்தகத்தில் சனிக்கிழமை மாலை பக்திப் பாடல்களைப் படிக்கலாம்.',
      },
    ];
    const topic = dayTopics[istNow.getUTCDay()] ?? dayTopics[0];
    const payload = JSON.stringify({
      title: topic.title,
      body: topic.body,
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
