'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getTorrentManager } from '@/lib/p2p/TorrentManager';
import { VideoProcessor } from '@/lib/videoProcessor';
import { VideoMetadata } from '@/lib/blockchain/Block';

export default function UploadPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [uploader, setUploader] = useState('');
  const [tags, setTags] = useState('');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (selectedFile: File) => {
    const validation = VideoProcessor.validateVideoFile(selectedFile);

    if (!validation.valid) {
      alert(validation.error);
      return;
    }

    setFile(selectedFile);
    if (!title) {
      setTitle(selectedFile.name.replace(/\.[^/.]+$/, ''));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!file || !title || !uploader) {
      alert('Please fill in all required fields');
      return;
    }

    setUploading(true);
    setProgress(10);
    setStatus('Processing video...');

    try {
      // Process video metadata
      const metadata = await VideoProcessor.processVideo({
        file,
        title,
        description,
        uploader,
        tags: tags
          .split(',')
          .map((t) => t.trim())
          .filter((t) => t),
      });

      setProgress(30);
      setStatus('Creating torrent and seeding...');

      // Seed the video file
      const torrentManager = getTorrentManager();
      const { magnetURI, infoHash } = await torrentManager.seedVideo(file);

      setProgress(60);
      setStatus('Adding to blockchain...');

      // Update metadata with torrent info
      const completeMetadata: VideoMetadata = {
        ...metadata,
        magnetURI,
        infoHash,
      };

      // Add to blockchain
      const response = await fetch('/api/blockchain', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'add-video',
          data: completeMetadata,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to add video to blockchain');
      }

      setProgress(100);
      setStatus('Upload complete! Redirecting...');

      setTimeout(() => {
        router.push(`/watch?v=${metadata.videoId}`);
      }, 1500);
    } catch (error: any) {
      console.error('Upload error:', error);
      alert('Upload failed: ' + error.message);
      setUploading(false);
      setProgress(0);
      setStatus('');
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '2rem', marginBottom: '2rem' }}>Upload Video</h1>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Video File *</label>
          <div
            className={`file-upload ${dragActive ? 'active' : ''}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => document.getElementById('file-input')?.click()}
          >
            <input
              id="file-input"
              type="file"
              accept="video/mp4,video/webm,video/ogg"
              style={{ display: 'none' }}
              onChange={(e) =>
                e.target.files && handleFileSelect(e.target.files[0])
              }
              disabled={uploading}
            />
            {file ? (
              <div>
                <p style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
                  📹 {file.name}
                </p>
                <p style={{ color: 'var(--text-secondary)' }}>
                  {VideoProcessor.formatFileSize(file.size)}
                </p>
              </div>
            ) : (
              <div>
                <p style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>
                  📤 Drop video file here or click to browse
                </p>
                <p style={{ color: 'var(--text-secondary)' }}>
                  Supports MP4, WebM, OGG (Max 2GB)
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="title">
            Title *
          </label>
          <input
            id="title"
            type="text"
            className="form-input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            disabled={uploading}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="uploader">
            Your Name *
          </label>
          <input
            id="uploader"
            type="text"
            className="form-input"
            value={uploader}
            onChange={(e) => setUploader(e.target.value)}
            required
            disabled={uploading}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="description">
            Description
          </label>
          <textarea
            id="description"
            className="form-textarea"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={uploading}
          />
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="tags">
            Tags (comma-separated)
          </label>
          <input
            id="tags"
            type="text"
            className="form-input"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="e.g., tutorial, gaming, music"
            disabled={uploading}
          />
        </div>

        {uploading && (
          <div style={{ marginBottom: '2rem' }}>
            <p style={{ marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
              {status}
            </p>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          className="btn btn-primary"
          disabled={uploading || !file}
          style={{ width: '100%' }}
        >
          {uploading ? 'Uploading...' : 'Upload to Blockchain'}
        </button>
      </form>

      <div
        className="card"
        style={{ marginTop: '2rem', backgroundColor: 'rgba(99, 102, 241, 0.1)' }}
      >
        <h3 style={{ marginBottom: '1rem' }}>How it works:</h3>
        <ol style={{ paddingLeft: '1.5rem', color: 'var(--text-secondary)' }}>
          <li>Your video is processed and validated locally</li>
          <li>A torrent is created and you become the first seeder</li>
          <li>Video metadata is added to the blockchain</li>
          <li>
            Other peers can discover and stream your video via P2P connection
          </li>
          <li>Keep this tab open to continue seeding your video!</li>
        </ol>
      </div>
    </div>
  );
}
