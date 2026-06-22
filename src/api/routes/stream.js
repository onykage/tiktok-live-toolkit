import { TikTokLiveConnection } from "tiktok-live-connector";
import { creatorsRepo } from "../../db/repositories/creators.js";
import { createLogger } from "../../util/logger.js";

const log = createLogger("stream");

const streamCache = new Map();
const CACHE_TTL = 60_000;

export function streamRoutes(app) {
  const { sourceManager, config } = app.context;

  app.get("/api/stream/:username", async (request, reply) => {
    const username = request.params.username.toLowerCase().replace(/^@/, "");
    const info = await fetchStreamInfo(username, config.tiktok);
    if (!info) {
      return reply.code(404).send({ error: "Creator not live or stream not found" });
    }
    return info;
  });

  app.get("/stream/:username", async (request, reply) => {
    const username = request.params.username.toLowerCase().replace(/^@/, "");
    reply.type("text/html").send(streamViewerHtml(username, config));
  });
}

async function fetchStreamInfo(username, tiktokConfig) {
  const cached = streamCache.get(username);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  try {
    const opts = { fetchRoomInfoOnConnect: true, processInitialData: false };
    if (tiktokConfig.signApiKey) opts.signApiKey = tiktokConfig.signApiKey;

    const connection = new TikTokLiveConnection(username, opts);
    const roomInfo = await connection.fetchRoomInfo();
    await connection.disconnect().catch(() => {});

    if (!roomInfo?.data) return null;

    const streamUrls = extractStreamUrls(roomInfo.data);
    const info = {
      username,
      roomId: roomInfo.data?.id_str ?? roomInfo.data?.room_id ?? null,
      title: roomInfo.data?.title ?? "",
      viewerCount: roomInfo.data?.user_count ?? roomInfo.data?.like_count ?? 0,
      coverUrl: roomInfo.data?.cover?.url_list?.[0] ?? "",
      ownerName: roomInfo.data?.owner?.nickname ?? username,
      ownerAvatar: roomInfo.data?.owner?.avatar_thumb?.url_list?.[0] ?? "",
      status: roomInfo.data?.status,
      streamUrls,
    };

    streamCache.set(username, { data: info, timestamp: Date.now() });
    return info;
  } catch (err) {
    log.warn(`Failed to fetch stream info for ${username}: ${err?.message}`);
    return null;
  }
}

function extractStreamUrls(data) {
  const urls = { flv: null, hls: null };

  const streamUrl = data?.stream_url;
  if (!streamUrl) return urls;

  if (streamUrl.flv_pull_url) {
    const flvEntries = Object.entries(streamUrl.flv_pull_url);
    urls.flv = flvEntries.find(([k]) => k.includes("SD"))?.[1]
      ?? flvEntries.find(([k]) => k.includes("LD"))?.[1]
      ?? flvEntries[0]?.[1]
      ?? null;
  }

  if (streamUrl.hls_pull_url_map) {
    const hlsEntries = Object.entries(streamUrl.hls_pull_url_map);
    urls.hls = hlsEntries.find(([k]) => k.includes("SD"))?.[1]
      ?? hlsEntries.find(([k]) => k.includes("LD"))?.[1]
      ?? hlsEntries[0]?.[1]
      ?? null;
  }

  if (!urls.hls && streamUrl.hls_pull_url) {
    urls.hls = streamUrl.hls_pull_url;
  }

  if (!urls.flv && streamUrl.rtmp_pull_url) {
    urls.flv = streamUrl.rtmp_pull_url;
  }

  const liveCore = streamUrl.live_core_sdk_data;
  if (liveCore) {
    try {
      const parsed = typeof liveCore === "string" ? JSON.parse(liveCore) : liveCore;
      const pullData = parsed?.pull_data;
      if (pullData?.stream_data) {
        const sd = typeof pullData.stream_data === "string" ? JSON.parse(pullData.stream_data) : pullData.stream_data;
        const mainStream = sd?.data?.origin?.main;
        if (mainStream?.flv && !urls.flv) urls.flv = mainStream.flv;
        if (mainStream?.hls && !urls.hls) urls.hls = mainStream.hls;
      }
    } catch {}
  }

  return urls;
}

function streamViewerHtml(username, config) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>@${esc(username)} — TikTok LIVE</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    background: #0e0e10;
    color: #efeff1;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    overflow: hidden;
    height: 100vh;
    display: flex;
    flex-direction: column;
  }
  .header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    background: #18181b;
    border-bottom: 1px solid #2f2f35;
    flex-shrink: 0;
    -webkit-app-region: drag;
  }
  .header img { width: 28px; height: 28px; border-radius: 50%; }
  .header .name { font-weight: 600; font-size: 14px; }
  .header .viewers { color: #bf94ff; font-size: 12px; margin-left: auto; }
  .header .pip-btn, .header .close-btn {
    background: none; border: none; color: #efeff1; cursor: pointer;
    font-size: 16px; padding: 4px 8px; border-radius: 4px;
    -webkit-app-region: no-drag;
  }
  .header .pip-btn:hover, .header .close-btn:hover { background: #2f2f35; }
  #video-container {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #000;
    position: relative;
  }
  video {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .status {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    text-align: center;
    color: #adadb8;
    font-size: 14px;
  }
  .status .spinner {
    width: 32px; height: 32px;
    border: 3px solid #2f2f35;
    border-top: 3px solid #bf94ff;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin: 0 auto 12px;
  }
  @keyframes spin { to { transform: rotate(360deg); } }
  .live-badge {
    display: inline-block;
    background: #eb0400;
    color: #fff;
    font-size: 10px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 3px;
    text-transform: uppercase;
    margin-left: 6px;
  }
  .error { color: #eb0400; }
  .footer {
    padding: 6px 12px;
    background: #18181b;
    border-top: 1px solid #2f2f35;
    font-size: 11px;
    color: #adadb8;
    text-align: center;
    flex-shrink: 0;
  }
  .footer a { color: #bf94ff; text-decoration: none; }
  .footer a:hover { text-decoration: underline; }
</style>
</head>
<body>
<div class="header">
  <img id="avatar" src="" alt="">
  <span class="name" id="streamer-name">@${esc(username)}</span>
  <span class="live-badge">LIVE</span>
  <span class="viewers" id="viewer-count"></span>
  <button class="pip-btn" id="pip-btn" title="Picture-in-Picture">⧉</button>
</div>
<div id="video-container">
  <video id="player" autoplay muted playsinline></video>
  <div class="status" id="status">
    <div class="spinner"></div>
    <div>Connecting to stream...</div>
  </div>
</div>
<div class="footer">
  <a href="https://www.tiktok.com/@${esc(username)}/live" target="_blank">Open on TikTok</a>
  &nbsp;·&nbsp; Powered by TikTok LIVE Toolkit
</div>
<script src="https://cdn.jsdelivr.net/npm/flv.js@1.6.2/dist/flv.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js"></script>
<script>
(function() {
  const username = ${JSON.stringify(username)};
  const apiBase = ${JSON.stringify(config.overlay.publicUrl)};
  const video = document.getElementById('player');
  const statusEl = document.getElementById('status');
  const avatarEl = document.getElementById('avatar');
  const nameEl = document.getElementById('streamer-name');
  const viewerEl = document.getElementById('viewer-count');
  const pipBtn = document.getElementById('pip-btn');
  let player = null;
  let retryCount = 0;

  async function loadStream() {
    try {
      const resp = await fetch(apiBase + '/api/stream/' + encodeURIComponent(username));
      if (!resp.ok) {
        showStatus('Creator is not currently LIVE', true);
        scheduleRetry(15000);
        return;
      }
      const info = await resp.json();

      if (info.ownerAvatar) avatarEl.src = info.ownerAvatar;
      nameEl.textContent = info.ownerName || ('@' + username);
      if (info.viewerCount) viewerEl.textContent = info.viewerCount.toLocaleString() + ' viewers';

      if (info.streamUrls?.flv && flvjs.isSupported()) {
        statusEl.style.display = 'none';
        player = flvjs.createPlayer({
          type: 'flv',
          url: info.streamUrls.flv,
          isLive: true,
        }, {
          enableWorker: true,
          enableStashBuffer: false,
          stashInitialSize: 128,
          lazyLoad: false,
        });
        player.attachMediaElement(video);
        player.load();
        player.play();
        player.on(flvjs.Events.ERROR, () => {
          cleanup();
          showStatus('Stream interrupted, reconnecting...', false);
          scheduleRetry(5000);
        });
        retryCount = 0;
      } else if (info.streamUrls?.hls && Hls.isSupported()) {
        statusEl.style.display = 'none';
        const hls = new Hls({ liveSyncDuration: 3, liveMaxLatencyDuration: 10 });
        hls.loadSource(info.streamUrls.hls);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, () => video.play());
        hls.on(Hls.Events.ERROR, (_, data) => {
          if (data.fatal) {
            hls.destroy();
            showStatus('Stream interrupted, reconnecting...', false);
            scheduleRetry(5000);
          }
        });
        player = hls;
        retryCount = 0;
      } else if (info.streamUrls?.hls) {
        statusEl.style.display = 'none';
        video.src = info.streamUrls.hls;
        video.play();
        retryCount = 0;
      } else {
        showStatus('No playable stream URL found', true);
        scheduleRetry(10000);
      }
    } catch (err) {
      showStatus('Failed to connect: ' + err.message, true);
      scheduleRetry(10000);
    }
  }

  function cleanup() {
    if (player) {
      if (player.destroy) player.destroy();
      else if (player.unload) player.unload();
      player = null;
    }
    video.src = '';
  }

  function showStatus(msg, isError) {
    statusEl.style.display = 'block';
    statusEl.innerHTML = (isError ? '' : '<div class="spinner"></div>') +
      '<div class="' + (isError ? 'error' : '') + '">' + msg + '</div>';
  }

  function scheduleRetry(ms) {
    retryCount++;
    const delay = Math.min(ms * retryCount, 30000);
    setTimeout(() => { cleanup(); loadStream(); }, delay);
  }

  // Picture-in-Picture
  pipBtn.addEventListener('click', async () => {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (video.readyState >= 2) {
        await video.requestPictureInPicture();
      }
    } catch (err) {
      console.warn('PiP not available:', err);
    }
  });

  // Unmute on click
  video.addEventListener('click', () => {
    video.muted = !video.muted;
  });

  // Refresh stream info periodically
  setInterval(async () => {
    try {
      const resp = await fetch(apiBase + '/api/stream/' + encodeURIComponent(username));
      if (resp.ok) {
        const info = await resp.json();
        if (info.viewerCount) viewerEl.textContent = info.viewerCount.toLocaleString() + ' viewers';
      }
    } catch {}
  }, 30000);

  loadStream();
})();
</script>
</body>
</html>`;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
