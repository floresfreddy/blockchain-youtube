'use client';

import { useEffect, useState } from 'react';
import { VideoMetadata } from '@/lib/blockchain/Block';
import { VideoProcessor } from '@/lib/videoProcessor';
import Link from 'next/link';

export default function Home() {
  const [videos, setVideos] = useState<VideoMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadVideos();
  }, []);

  const loadVideos = async () => {
    try {
      const response = await fetch('/api/blockchain?action=videos');
      const data = await response.json();
      setVideos(data.videos || []);
    } catch (error) {
      console.error('Error loading videos:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      loadVideos();
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `/api/blockchain?action=search&query=${encodeURIComponent(searchQuery)}`
      );
      const data = await response.json();
      setVideos(data.results || []);
    } catch (error) {
      console.error('Error searching videos:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="hero">
        <h1 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>
          Welcome to BlockTube
        </h1>
        <p style={{ fontSize: '1.2rem', color: 'var(--text-secondary)', marginBottom: '2rem' }}>
          Decentralized video platform powered by blockchain and P2P technology
        </p>

        <form onSubmit={handleSearch} style={{ marginBottom: '2rem' }}>
          <div style={{ display: 'flex', gap: '1rem', maxWidth: '600px' }}>
            <input
              type="text"
              placeholder="Search videos..."
              className="form-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">
              Search
            </button>
          </div>
        </form>
      </div>

      {loading ? (
        <div className="spinner" />
      ) : videos.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h2>No videos found</h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: '1rem' }}>
            Be the first to upload a video!
          </p>
          <Link href="/upload" className="btn btn-primary" style={{ marginTop: '1rem' }}>
            Upload Video
          </Link>
        </div>
      ) : (
        <>
          <h2 style={{ marginBottom: '1rem' }}>
            {searchQuery ? 'Search Results' : 'All Videos'} ({videos.length})
          </h2>
          <div className="video-grid">
            {videos.map((video) => (
              <Link
                key={video.videoId}
                href={`/watch?v=${video.videoId}`}
                style={{ textDecoration: 'none', color: 'inherit' }}
              >
                <div className="video-card">
                  <div className="video-thumbnail">🎬</div>
                  <div className="video-info">
                    <div className="video-title">{video.title}</div>
                    <div className="video-meta">
                      <span>👤 {video.uploader}</span>
                      <span>
                        ⏱️ {VideoProcessor.formatDuration(video.duration)} •{' '}
                        {VideoProcessor.formatFileSize(video.fileSize)}
                      </span>
                      <span>
                        📅 {new Date(video.uploadDate).toLocaleDateString()}
                      </span>
                      {video.tags.length > 0 && (
                        <div className="tags">
                          {video.tags.slice(0, 3).map((tag, i) => (
                            <span key={i} className="tag">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
