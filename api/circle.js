const UMA_CIRCLES_URL = 'https://uma.moe/api/v4/circles';

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Metode tidak didukung. Gunakan GET.' });
    return;
  }

  const apiKey = process.env.UMA_API_KEY;
  const circleId = process.env.CIRCLE_ID;
  if (!apiKey || !circleId) {
    res.status(500).json({ error: 'Server belum dikonfigurasi: UMA_API_KEY dan CIRCLE_ID wajib diisi.' });
    return;
  }

  const year = Number(req.query.year);
  const month = Number(req.query.month);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    res.status(400).json({ error: 'Parameter year tidak valid.' });
    return;
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    res.status(400).json({ error: 'Parameter month harus berupa angka 1-12.' });
    return;
  }

  const url = new URL(UMA_CIRCLES_URL);
  url.searchParams.set('circle_id', circleId);
  url.searchParams.set('year', String(year));
  url.searchParams.set('month', String(month));

  let upstream;
  let text;
  try {
    upstream = await fetch(url, {
      headers: {
        'X-API-Key': apiKey,
        Accept: 'application/json'
      }
    });
    text = await upstream.text();
  } catch {
    res.status(502).json({ error: 'Gagal menghubungi uma.moe. Coba lagi beberapa saat lagi.' });
    return;
  }

  let body;
  try {
    body = JSON.parse(text);
  } catch {
    res.status(upstream.ok ? 502 : upstream.status).json({ error: 'Respons uma.moe tidak valid.' });
    return;
  }

  if (upstream.ok) {
    res.setHeader('Cache-Control', 's-maxage=300');
  }
  res.status(upstream.status).json(body);
};
