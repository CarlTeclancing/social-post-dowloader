import React, { useState } from 'react';
import './styles.css';

function App() {
  const [url, setUrl] = useState('');
  const [media, setMedia] = useState(null);
  const [loading, setLoading] = useState(false);
  const backend = process.env.REACT_APP_BACKEND || 'http://localhost:5000';

  const fetchMedia = async () => {
    setLoading(true);
    setMedia(null);
    try {
      const res = await fetch(`${backend}/fetch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      setMedia(data);
    } catch (err) {
      alert('Error: ' + err.message);
    } finally { setLoading(false); }
  };

  const download = () => {
    if (!media || !media.downloadUrl) return;
    const name = (media.title || 'download').replace(/[^a-z0-9\.\-_]/gi, '_') + (media.type === 'video' ? '.mp4' : '.jpg');
    const downloadUrl = `${backend}/download?fileUrl=${encodeURIComponent(media.downloadUrl)}&filename=${encodeURIComponent(name)}`;
    // Use an anchor to trigger download
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="container">
      <h1>Social Saver</h1>
      <div className="card">
        <input value={url} onChange={e => setUrl(e.target.value)} placeholder="Paste social post URL" />
        <div className="row">
          <button onClick={fetchMedia} disabled={loading || !url}>{loading ? 'Fetching...' : 'Fetch'}</button>
          <button onClick={download} disabled={!media}>Download</button>
        </div>
      </div>

      {media && (
        <div className="preview">
          <h3>{media.title || 'Preview'}</h3>
          {media.type === 'video' ? (
            <video controls src={media.downloadUrl} width="480" />
          ) : (
            <img src={media.downloadUrl} alt="preview" width="480" />
          )}
          <pre className="meta">{JSON.stringify(media.meta || {}, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}

export default App;
