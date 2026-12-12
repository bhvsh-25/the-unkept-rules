exports.handler = async function () {
  const CHANNEL_ID = 'UCWQzGmOhuBITxVihQcLMYsA';
  const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
  try {
    const res = await fetch(rssUrl, {
      headers: { 'User-Agent': 'TheUnkeptRules-NetlifySync/1.0' }
    });
    if (!res.ok) throw new Error('YouTube RSS status ' + res.status);
    const xml = await res.text();
    const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => {
      const block = m[1];
      const get = (re) => (block.match(re) || [])[1] || '';
      const id = get(/<yt:videoId>([^<]+)<\/yt:videoId>/);
      const rawTitle = get(/<title>([^<]+)<\/title>/);
      const title = rawTitle
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>');
      const pubRaw = get(/<published>([^<]+)<\/published>/);
      const dt = pubRaw ? new Date(pubRaw) : null;
      const published = dt && !isNaN(dt)
        ? dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : 'YouTube';
      return {
        id,
        title,
        duration: '',
        published,
        thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        url: `https://www.youtube.com/watch?v=${id}`
      };
    }).filter((v) => v.id);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, max-age=300'
      },
      body: JSON.stringify({ channelId: CHANNEL_ID, videos: entries })
    };
  } catch (err) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: err.message, videos: [] })
    };
  }
};
