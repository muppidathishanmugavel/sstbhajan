interface Req {
  method?: string;
  body?: { passcode?: string } | string;
}

interface Res {
  status: (code: number) => Res;
  json: (data: unknown) => void;
}

export default function handler(req: Req, res: Res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const expected = process.env.ADMIN_PASSCODE;
  if (!expected) {
    res.status(200).json({ ok: false, configured: false });
    return;
  }

  let bodyObj: { passcode?: string } = {};
  if (typeof req.body === 'string') {
    try {
      bodyObj = JSON.parse(req.body);
    } catch {
      bodyObj = {};
    }
  } else if (req.body && typeof req.body === 'object') {
    bodyObj = req.body;
  }

  if (String(bodyObj.passcode || '') === String(expected)) {
    res.status(200).json({ ok: true, configured: true });
    return;
  }

  res.status(401).json({ ok: false, configured: true, error: 'தவறான நிர்வாகி கடவுச்சொல்.' });
}
