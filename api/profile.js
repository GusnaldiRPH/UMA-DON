const UMA_PROFILE_URL = 'https://uma.moe/api/v4/user/profile';

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Metode tidak didukung. Gunakan GET.' });
    return;
  }

  const apiKey = process.env.UMA_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Server belum dikonfigurasi: UMA_API_KEY wajib diisi.' });
    return;
  }

  const viewerId = String(req.query.viewer_id || '');
  if (!/^\d{9,12}$/.test(viewerId)) {
    res.status(400).json({ error: 'Parameter viewer_id harus berupa 9-12 digit angka.' });
    return;
  }

  const url = `${UMA_PROFILE_URL}/${encodeURIComponent(viewerId)}`;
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

  if (!upstream.ok) {
    res.status(upstream.status).json(body);
    return;
  }

  const trainer = body && body.trainer;
  if (!trainer) {
    res.status(502).json({ error: 'Respons uma.moe tidak berisi data trainer.' });
    return;
  }

  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
  res.status(200).json({
    viewer_id: String(trainer.account_id ?? viewerId),
    trainer_name: trainer.name ?? null,
    leader_chara_dress_id: trainer.leader_chara_dress_id ?? null
  });
};
