import WebTorrent, { Instance, Torrent, TorrentFile } from 'webtorrent';

export interface TorrentStats {
  infoHash: string;
  magnetURI: string;
  downloaded: number;
  uploaded: number;
  downloadSpeed: number;
  uploadSpeed: number;
  progress: number;
  numPeers: number;
  ratio: number;
}

export class TorrentManager {
  private client: Instance;
  private activeTorrents: Map<string, Torrent> = new Map();

  constructor() {
    if (typeof window !== 'undefined') {
      this.client = new WebTorrent();

      this.client.on('error', (err) => {
        console.error('WebTorrent error:', err);
      });
    } else {
      // Server-side placeholder
      this.client = null as any;
    }
  }

  /**
   * Seed a video file and return magnet URI
   */
  async seedVideo(file: File): Promise<{ magnetURI: string; infoHash: string }> {
    return new Promise((resolve, reject) => {
      if (!this.client) {
        reject(new Error('WebTorrent not available'));
        return;
      }

      this.client.seed(file, (torrent) => {
        console.log('Seeding:', torrent.magnetURI);

        this.activeTorrents.set(torrent.infoHash, torrent);

        torrent.on('error', (err) => {
          console.error('Torrent error:', err);
          reject(err);
        });

        resolve({
          magnetURI: torrent.magnetURI,
          infoHash: torrent.infoHash,
        });
      });
    });
  }

  /**
   * Download and stream a video using magnet URI
   */
  async downloadVideo(
    magnetURI: string,
    onProgress?: (progress: number) => void
  ): Promise<TorrentFile> {
    return new Promise((resolve, reject) => {
      if (!this.client) {
        reject(new Error('WebTorrent not available'));
        return;
      }

      const torrent = this.client.add(magnetURI, (torrent) => {
        console.log('Downloading:', torrent.name);

        // Get the largest file (assumed to be the video)
        const file = torrent.files.reduce((a, b) =>
          a.length > b.length ? a : b
        );

        this.activeTorrents.set(torrent.infoHash, torrent);

        torrent.on('download', () => {
          if (onProgress) {
            onProgress(torrent.progress);
          }
        });

        torrent.on('done', () => {
          console.log('Download complete:', torrent.name);
        });

        resolve(file);
      });

      torrent.on('error', (err) => {
        console.error('Torrent download error:', err);
        reject(err);
      });
    });
  }

  /**
   * Get streaming URL for a video file
   */
  getStreamURL(file: TorrentFile): string {
    if (typeof window !== 'undefined') {
      return file.getBlobURL() as string;
    }
    return '';
  }

  /**
   * Create a renderable stream for video.js or HTML5 video
   */
  async streamToElement(
    file: TorrentFile,
    videoElement: HTMLVideoElement
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        file.renderTo(videoElement, {
          autoplay: true,
          controls: true,
        }, (err) => {
          if (err) {
            reject(err);
          } else {
            resolve();
          }
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Get statistics for a specific torrent
   */
  getTorrentStats(infoHash: string): TorrentStats | null {
    const torrent = this.activeTorrents.get(infoHash);

    if (!torrent) return null;

    return {
      infoHash: torrent.infoHash,
      magnetURI: torrent.magnetURI,
      downloaded: torrent.downloaded,
      uploaded: torrent.uploaded,
      downloadSpeed: torrent.downloadSpeed,
      uploadSpeed: torrent.uploadSpeed,
      progress: torrent.progress,
      numPeers: torrent.numPeers,
      ratio: torrent.uploaded / (torrent.downloaded || 1),
    };
  }

  /**
   * Get stats for all active torrents
   */
  getAllStats(): TorrentStats[] {
    const stats: TorrentStats[] = [];

    this.activeTorrents.forEach((torrent) => {
      const stat = this.getTorrentStats(torrent.infoHash);
      if (stat) stats.push(stat);
    });

    return stats;
  }

  /**
   * Remove a torrent from the client
   */
  removeTorrent(infoHash: string): void {
    const torrent = this.activeTorrents.get(infoHash);

    if (torrent) {
      torrent.destroy();
      this.activeTorrents.delete(infoHash);
    }
  }

  /**
   * Destroy all torrents and clean up
   */
  destroy(): void {
    if (this.client) {
      this.client.destroy();
    }
    this.activeTorrents.clear();
  }

  /**
   * Check if client is ready
   */
  isReady(): boolean {
    return this.client !== null;
  }

  /**
   * Get number of active peers across all torrents
   */
  getTotalPeers(): number {
    let total = 0;
    this.activeTorrents.forEach((torrent) => {
      total += torrent.numPeers;
    });
    return total;
  }
}

// Singleton instance
let torrentManager: TorrentManager | null = null;

export function getTorrentManager(): TorrentManager {
  if (!torrentManager) {
    torrentManager = new TorrentManager();
  }
  return torrentManager;
}
