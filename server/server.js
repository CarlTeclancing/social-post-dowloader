require('dotenv').config();
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const ytdl = require('ytdl-core');
const { URL } = require('url');
const app = express();
app.use(cors());
app.use(express.json());

// Simple health check
app.get('/', (req, res) => res.send({ status: 'ok' }));

// POST /fetch
// Body: { url: "https://..." }
// This route tries to identify a platform and return metadata + a downloadable URL.
// For YouTube it uses ytdl-core. For other platforms (TikTok, Instagram, X) you'll need
// to plug an extractor API. Set EXTRACTOR_API in .env to an extractor service endpoint that accepts ?url=
//
app.post('/fetch', async (req, res) => {
  const { url } = req.body;
  if (!url) return res.status(400).json({ error: 'Missing url in body' });

  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();

    // YouTube handler (example)
    if (host.includes('youtube.com') || host.includes('youtu.be')) {
      if (!ytdl.validateURL(url)) return res.status(400).json({ error: 'Invalid YouTube URL' });
      const info = await ytdl.getInfo(url);
      const formats = ytdl.filterFormats(info.formats, 'videoandaudio');
      const best = formats.find(f => f.container === 'mp4') || formats[0];
      return res.json({
        title: info.videoDetails.title,
        author: info.videoDetails.author?.name || null,
        type: 'video',
        downloadUrl: best.url,
        meta: { lengthSeconds: info.videoDetails.lengthSeconds }
      });
    }

    // Fallback: call external extractor API (you must set EXTRACTOR_API)
    const extractorBase = process.env.EXTRACTOR_API;
    if (!extractorBase) {
      return res.status(501).json({
        error: 'Extractor not configured. Set EXTRACTOR_API in .env for non-YouTube links.'
      });
    }

    // Example: extractor expects GET /extract?url=...
    const extractorRes = await axios.get(`${extractorBase}?url=${encodeURIComponent(url)}`, { timeout: 20000 });
    // The extractor must return { title, type, downloadUrl }
    const data = extractorRes.data;
    if (!data || !data.downloadUrl) return res.status(502).json({ error: 'Extractor returned invalid data' });

    res.json({
      title: data.title || null,
      type: data.type || (data.downloadUrl.includes('.mp4') ? 'video' : 'image'),
      downloadUrl: data.downloadUrl,
      meta: data.meta || {}
    });
  } catch (err) {
    console.error(err && err.message);
    res.status(500).json({ error: 'Failed to fetch media info', detail: err.message });
  }
});

// GET /download?fileUrl=...
// Streams the remote file through the server so clients can download reliably.
app.get('/download', async (req, res) => {
  const { fileUrl, filename } = req.query;
  if (!fileUrl) return res.status(400).json({ error: 'Missing fileUrl query param' });

  try {
    // Basic validation
    const parsed = new URL(fileUrl);
    // Use axios stream
    const response = await axios.get(fileUrl, { responseType: 'stream', timeout: 20000 });
    const disposition = filename ? `attachment; filename="${filename}"` : 'attachment';
    res.setHeader('Content-Disposition', disposition);
    // Forward content-type and length if present
    if (response.headers['content-type']) res.setHeader('Content-Type', response.headers['content-type']);
    if (response.headers['content-length']) res.setHeader('Content-Length', response.headers['content-length']);
    response.data.pipe(res);
  } catch (err) {
    console.error('download error', err && err.message);
    res.status(500).json({ error: 'Could not download file', detail: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log('Server running on port', PORT));
