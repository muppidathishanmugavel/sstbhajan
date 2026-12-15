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
        title: 'ஞாயிறு மாலை மந்திரம் – ஸ்ரீ விநாயகர்',
        body: 'சுக்லாம்பரதரம் விஷ்ணும் சசிவர்ணம் சதுர்புஜம் | ப்ரஸன்னவதனம் த்யாயேத் ஸர்வவிக்னோபசாந்தயே — சுவாமியே சரணம் ஐயப்பா.',
      },
      {
        title: 'திங்கள் மாலை மந்திரம் – ஸ்ரீ சிவன்',
        body: 'ஓம் த்ர்யம்பகம் யஜாமஹே சுகந்திம் புஷ்டிவர்த்தனம் | உர்வாருகமிவ பந்தநாத் ம்ருத்யோர் முக்ஷீய மாம்ருதாத் — சுவாமியே சரணம் ஐயப்பா.',
      },
      {
        title: 'செவ்வாய் மாலை மந்திரம் – சரஸ்வதி & விநாயகர்',
        body: 'ஸரஸ்வதி நமஸ்துப்யம் வரதே காமரூபிணி | வித்யாரம்பம் கரிஷ்யாமி ஸித்திர் பவது மே ஸதா — சுவாமியே சரணம் ஐயப்பா.',
      },
      {
        title: 'புதன் மாலை மந்திரம் – ஸ்ரீ மஹாவிஷ்ணு',
        body: 'சாந்தாகாரம் புஜகசயனம் பத்மநாபம் சுரேசம்... வந்தே விஷ்ணும் பவபயஹரம் ஸர்வலோகைக நாதம் — சுவாமியே சரணம் ஐயப்பா.',
      },
      {
        title: 'வியாழன் மாலை மந்திரம் – ஸ்ரீ குரு வணக்கம்',
        body: 'குருர் பிரம்மா குருர் விஷ்ணு: குருர் தேவோ மஹேஸ்வர: | தஸ்மை ஸ்ரீ குரவே நமஹ — சுவாமியே சரணம் ஐயப்பா.',
      },
      {
        title: 'வெள்ளி மாலை மந்திரம் – பார்வதி தேவி',
        body: 'ஓம் ஸர்வ மங்கள மாங்கல்யே சிவே ஸர்வார்த்த ஸாதிகே | சரண்யே த்ர்யம்பகே கௌரி நாராயணி நமோஸ்துதே — சுவாமியே சரணம் ஐயப்பா.',
      },
      {
        title: 'சனி மாலை மந்திரம் – ஸ்ரீ ஆஞ்சநேயர்',
        body: 'புத்திர் பலம் யசோ தைர்யம் நிர்பயத்வம் அரோகதா | அஜாட்யம் வாக்படுத்வம் ச ஹனூமத் ஸ்மரணாத் பவேத் — சுவாமியே சரணம் ஐயப்பா.',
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
