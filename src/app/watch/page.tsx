'use client';

import { useEffect, useState, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { VideoMetadata } from '@/lib/blockchain/Block';
import { getTorrentManager, TorrentStats } from '@/lib/p2p/TorrentManager';
import { VideoProcessor } from '@/lib/videoProcessor';

function WatchContent() {
  const searchParams = useSearchParams();
  const videoId = searchParams.get('v');

  const [video, setVideo] = useState<VideoMetadata | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [stats, setStats] = useState<TorrentStats | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoId) {
      loadVideo();
    }
  }, [videoId]);

  useEffect(() => {
    if (video && video.infoHash) {
      const interval = setInterval(updateStats, 1000);
      return () => clearInterval(interval);
    }
  }, [video]);

  const loadVideo = async () => {
    try {
      const response = await fetch(
        `/api/blockchain?action=video&videoId=${videoId}`
      );
      const data = await response.json();

      if (data.error) {
        alert('Video not found');
        return;
      }

      setVideo(data.video);
      await startStreaming(data.video);
    } catch (error) {
      console.error('Error loading video:', error);
      alert('Failed to load video');
    } finally {
      setLoading(false);
    }
  };

  const startStreaming = async (videoData: VideoMetadata) => {
    setDownloading(true);

    try {
      const torrentManager = getTorrentManager();

      console.log('Starting download:', videoData.magnetURI);

      const file = await torrentManager.downloadVideo(
        videoData.magnetURI,
        (progress) => {
          setDownloadProgress(progress * 100);
        }
      );

      console.log('Video file ready:', file.name);

      if (videoRef.current) {
        await torrentManager.streamToElement(file, videoRef.current);
        setDownloading(false);
      }
    } catch (error) {
      console.error('Streaming error:', error);
      alert('Failed to stream video. Make sure there are seeders available.');
      setDownloading(false);
    }
  };

  const updateStats = () => {
    if (!video) return;

    const torrentManager = getTorrentManager();
    const torrentStats = torrentManager.getTorrentStats(video.infoHash);

    if (torrentStats) {
      setStats(torrentStats);
    }
  };

  if (loading) {
    return <div className="spinner" />;
  }

  if (!video) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
        <h2>Video not found</h2>
      </div>
    );
  }

  return (
    <div>
      <div className="video-player-container">
        {downloading ? (
          <div
            className="video-player"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '1rem',
            }}
          >
            <div className="spinner" />
            <p>Connecting to peers and downloading...</p>
            <div className="progress-bar" style={{ width: '50%' }}>
              <div
                className="progress-fill"
                style={{ width: `${downloadProgress}%` }}
              />
            </div>
            <p>{Math.round(downloadProgress)}%</p>
          </div>
        ) : (
          <video
            ref={videoRef}
            className="video-player"
            controls
            autoPlay
            style={{ width: '100%', height: '100%' }}
          />
        )}
      </div>

      <div className="card" style={{ marginTop: '2rem' }}>
        <h1 style={{ fontSize: '1.8rem', marginBottom: '1rem' }}>
          {video.title}
        </h1>

        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
          <span className="badge badge-success">
            {VideoProcessor.formatDuration(video.duration)}
          </span>
          <span className="badge badge-success">
            {VideoProcessor.formatFileSize(video.fileSize)}
          </span>
        </div>

        <div style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
          <p>👤 Uploaded by: {video.uploader}</p>
          <p>📅 {new Date(video.uploadDate).toLocaleString()}</p>
        </div>

        {video.description && (
          <div style={{ marginTop: '1rem', lineHeight: '1.6' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Description</h3>
            <p style={{ color: 'var(--text-secondary)' }}>{video.description}</p>
          </div>
        )}

        {video.tags.length > 0 && (
          <div style={{ marginTop: '1rem' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Tags</h3>
            <div className="tags">
              {video.tags.map((tag, i) => (
                <span key={i} className="tag">
                  {tag}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {stats && (
        <div className="card" style={{ marginTop: '2rem' }}>
          <h2 style={{ marginBottom: '1rem' }}>P2P Statistics</h2>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{stats.numPeers}</div>
              <div className="stat-label">Connected Peers</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">
                {VideoProcessor.formatFileSize(stats.downloadSpeed)}/s
              </div>
              <div className="stat-label">Download Speed</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">
                {VideoProcessor.formatFileSize(stats.uploadSpeed)}/s
              </div>
              <div className="stat-label">Upload Speed</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">{stats.ratio.toFixed(2)}</div>
              <div className="stat-label">Share Ratio</div>
            </div>
          </div>

          <div style={{ marginTop: '1.5rem' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              📊 Downloaded: {VideoProcessor.formatFileSize(stats.downloaded)} •
              Uploaded: {VideoProcessor.formatFileSize(stats.uploaded)}
            </p>
            <div className="progress-bar" style={{ marginTop: '0.5rem' }}>
              <div
                className="progress-fill"
                style={{ width: `${stats.progress * 100}%` }}
              />
            </div>
            <p
              style={{
                color: 'var(--text-secondary)',
                fontSize: '0.9rem',
                marginTop: '0.5rem',
              }}
            >
              Progress: {Math.round(stats.progress * 100)}%
            </p>
          </div>
        </div>
      )}

      <div
        className="card"
        style={{ marginTop: '2rem', backgroundColor: 'rgba(16, 185, 129, 0.1)' }}
      >
        <h3 style={{ marginBottom: '1rem' }}>Keep Seeding!</h3>
        <p style={{ color: 'var(--text-secondary)' }}>
          Keep this tab open to help distribute this video to other viewers. The more
          seeders, the faster the video streams for everyone!
        </p>
      </div>
    </div>
  );
}

export default function WatchPage() {
  return (
    <Suspense fallback={<div className="spinner" />}>
      <WatchContent />
    </Suspense>
  );
}
