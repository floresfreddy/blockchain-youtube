'use client';

import { useEffect, useState } from 'react';
import { getTorrentManager, TorrentStats } from '@/lib/p2p/TorrentManager';
import { VideoProcessor } from '@/lib/videoProcessor';

interface BlockchainStats {
  totalBlocks: number;
  totalVideos: number;
  isValid: boolean;
  latestBlockHash: string;
}

export default function StatsPage() {
  const [blockchainStats, setBlockchainStats] = useState<BlockchainStats | null>(
    null
  );
  const [torrentStats, setTorrentStats] = useState<TorrentStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
    const interval = setInterval(loadStats, 2000);
    return () => clearInterval(interval);
  }, []);

  const loadStats = async () => {
    try {
      // Load blockchain stats
      const response = await fetch('/api/blockchain?action=stats');
      const data = await response.json();
      setBlockchainStats(data);

      // Load torrent stats
      const torrentManager = getTorrentManager();
      const torrents = torrentManager.getAllStats();
      setTorrentStats(torrents);
    } catch (error) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="spinner" />;
  }

  return (
    <div>
      <h1 style={{ fontSize: '2rem', marginBottom: '2rem' }}>Network Statistics</h1>

      {blockchainStats && (
        <>
          <div className="card" style={{ marginBottom: '2rem' }}>
            <h2 style={{ marginBottom: '1rem' }}>Blockchain Status</h2>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1rem',
              }}
            >
              <span
                className={`badge ${
                  blockchainStats.isValid ? 'badge-success' : 'badge-error'
                }`}
              >
                {blockchainStats.isValid ? '✓ Valid' : '✗ Invalid'}
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Latest Block: <code>{blockchainStats.latestBlockHash}</code>
            </p>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">{blockchainStats.totalBlocks}</div>
              <div className="stat-label">Total Blocks</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">{blockchainStats.totalVideos}</div>
              <div className="stat-label">Total Videos</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">{torrentStats.length}</div>
              <div className="stat-label">Active Torrents</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">
                {torrentStats.reduce((sum, t) => sum + t.numPeers, 0)}
              </div>
              <div className="stat-label">Total Peers</div>
            </div>
          </div>
        </>
      )}

      {torrentStats.length > 0 && (
        <div style={{ marginTop: '2rem' }}>
          <h2 style={{ marginBottom: '1rem' }}>Active Torrents</h2>

          {torrentStats.map((torrent) => (
            <div key={torrent.infoHash} className="card" style={{ marginBottom: '1rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'start',
                  marginBottom: '1rem',
                }}
              >
                <div>
                  <p style={{ fontWeight: 'bold', marginBottom: '0.5rem' }}>
                    Info Hash
                  </p>
                  <code style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    {torrent.infoHash}
                  </code>
                </div>
                <span className="badge badge-success">{torrent.numPeers} peers</span>
              </div>

              <div className="progress-bar" style={{ marginBottom: '1rem' }}>
                <div
                  className="progress-fill"
                  style={{ width: `${torrent.progress * 100}%` }}
                />
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '1rem',
                  fontSize: '0.9rem',
                  color: 'var(--text-secondary)',
                }}
              >
                <div>
                  <strong>Progress:</strong>{' '}
                  {Math.round(torrent.progress * 100)}%
                </div>
                <div>
                  <strong>Downloaded:</strong>{' '}
                  {VideoProcessor.formatFileSize(torrent.downloaded)}
                </div>
                <div>
                  <strong>Uploaded:</strong>{' '}
                  {VideoProcessor.formatFileSize(torrent.uploaded)}
                </div>
                <div>
                  <strong>Down Speed:</strong>{' '}
                  {VideoProcessor.formatFileSize(torrent.downloadSpeed)}/s
                </div>
                <div>
                  <strong>Up Speed:</strong>{' '}
                  {VideoProcessor.formatFileSize(torrent.uploadSpeed)}/s
                </div>
                <div>
                  <strong>Ratio:</strong> {torrent.ratio.toFixed(2)}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {torrentStats.length === 0 && !loading && (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', marginTop: '2rem' }}>
          <h3>No active torrents</h3>
          <p style={{ color: 'var(--text-secondary)', marginTop: '1rem' }}>
            Upload or watch a video to see P2P statistics here.
          </p>
        </div>
      )}

      <div
        className="card"
        style={{
          marginTop: '2rem',
          backgroundColor: 'rgba(99, 102, 241, 0.1)',
        }}
      >
        <h3 style={{ marginBottom: '1rem' }}>About BlockTube</h3>
        <ul style={{ paddingLeft: '1.5rem', color: 'var(--text-secondary)', lineHeight: '1.8' }}>
          <li>
            <strong>Decentralized:</strong> Videos are distributed peer-to-peer,
            eliminating single points of failure
          </li>
          <li>
            <strong>Blockchain-based:</strong> Video metadata is stored immutably on
            a blockchain
          </li>
          <li>
            <strong>Torrent technology:</strong> Videos are chunked and distributed
            like torrents for efficient streaming
          </li>
          <li>
            <strong>Community-powered:</strong> The more people watch and seed, the
            faster videos load
          </li>
        </ul>
      </div>
    </div>
  );
}
