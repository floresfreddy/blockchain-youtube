export interface Video {
  videoId: string;
  title: string;
  description: string;
  uploader: string;
  uploadDate: number;
  duration: number;
  magnetURI: string;
  infoHash: string;
  fileSize: number;
  tags: string[];
}

export interface BlockchainStats {
  totalBlocks: number;
  totalVideos: number;
  isValid: boolean;
  latestBlockHash: string;
}

export interface NetworkStats {
  totalPeers: number;
  totalTorrents: number;
  torrents: {
    infoHash: string;
    peerCount: number;
  }[];
}
