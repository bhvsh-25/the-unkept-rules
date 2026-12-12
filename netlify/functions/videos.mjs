function formatDuration(duration = '') {
  const match = duration.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!match) return '';
  const [, days = 0, hours = 0, minutes = 0, seconds = 0] = match;
  const totalHours = Number(days) * 24 + Number(hours);
  const paddedSeconds = String(seconds).padStart(2, '0');
  return totalHours
    ? `${totalHours}:${String(minutes).padStart(2, '0')}:${paddedSeconds}`
    : `${minutes}:${paddedSeconds}`;
}

function videoEntry(id, title, publishedAt, duration = '') {
  const date = publishedAt ? new Date(publishedAt) : null;
  return {
    id,
    title,
    duration,
    published: date && !isNaN(date)
      ? date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : 'YouTube',
    thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    url: `https://www.youtube.com/watch?v=${id}`
  };
}

async function fetchApiVideos(apiKey) {
  const signal = AbortSignal.timeout(8000);
  async function fetchPage(resource, params) {
    const query = new URLSearchParams(params);
    const res = await fetch(`https://www.googleapis.com/youtube/v3/${resource}?${query}`, {
      headers: { 'x-goog-api-key': apiKey },
      redirect: 'error',
      signal
    });
    if (!res.ok) throw new Error('YouTube API status ' + res.status);
    const data = await res.json();
    if (!Array.isArray(data.items)) throw new Error('Invalid YouTube API response');
    return data;
  }

  const entries = [];
  let pageToken;
  do {
    const page = await fetchPage('playlistItems', {
      part: 'contentDetails',
      playlistId: 'UUWQzGmOhuBITxVihQcLMYsA',
      maxResults: '50',
      ...(pageToken ? { pageToken } : {})
    });
    pageToken = page.nextPageToken;
    const ids = page.items.map((item) => item.contentDetails?.videoId).filter(Boolean);
    if (!ids.length) continue;

    const { items } = await fetchPage('videos', {
      part: 'snippet,contentDetails,status',
      id: ids.join(',')
    });
    const publicVideos = new Map(items
      .filter((video) => video.status?.privacyStatus === 'public')
      .map((video) => [video.id, video]));
    for (const id of ids) {
      const video = publicVideos.get(id);
      if (!video) continue;
      entries.push(videoEntry(id, video.snippet.title, video.snippet.publishedAt,
        formatDuration(video.contentDetails?.duration)));
    }
  } while (pageToken);
  return entries;
}

async function fetchRssVideos(channelId) {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, {
    headers: { 'User-Agent': 'TheUnkeptRules-NetlifySync/1.0' },
    signal: AbortSignal.timeout(8000)
  });
  if (!res.ok) throw new Error('YouTube RSS status ' + res.status);
  const xml = await res.text();
  return [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((match) => {
    const block = match[1];
    const get = (re) => (block.match(re) || [])[1] || '';
    const id = get(/<yt:videoId>([^<]+)<\/yt:videoId>/);
    const title = get(/<title>([^<]+)<\/title>/)
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
    return videoEntry(id, title, get(/<published>([^<]+)<\/published>/));
  }).filter((video) => video.id);
}

export default async function (request) {
  const channelId = 'UCWQzGmOhuBITxVihQcLMYsA';
  const fresh = new URL(request.url).searchParams.get('fresh') === '1';
  const headers = { 'Cache-Control': fresh ? 'no-store' : 'public, max-age=60' };
  const apiKey = process.env.YOUTUBE_API_KEY;

  try {
    const videos = apiKey ? await fetchApiVideos(apiKey).catch(() => fetchRssVideos(channelId))
      : await fetchRssVideos(channelId);
    return Response.json({ channelId, videos }, { headers });
  } catch {
    return Response.json({ error: 'Unable to fetch YouTube videos', videos: [] }, { status: 500, headers });
  }
}
