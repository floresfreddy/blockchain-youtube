import CryptoJS from 'crypto-js';

export interface VideoMetadata {
  videoId: string;
  title: string;
  description: string;
  uploader: string;
  uploadDate: number;
  duration: number;
  magnetURI: string; // BitTorrent magnet link
  infoHash: string; // Torrent info hash
  fileSize: number;
  tags: string[];
}

export interface BlockData {
  type: 'video' | 'user' | 'transaction';
  payload: VideoMetadata | any;
}

export class Block {
  public hash: string;
  public nonce: number = 0;

  constructor(
    public index: number,
    public timestamp: number,
    public data: BlockData,
    public previousHash: string = ''
  ) {
    this.hash = this.calculateHash();
  }

  calculateHash(): string {
    return CryptoJS.SHA256(
      this.index +
        this.previousHash +
        this.timestamp +
        JSON.stringify(this.data) +
        this.nonce
    ).toString();
  }

  mineBlock(difficulty: number): void {
    const target = Array(difficulty + 1).join('0');

    while (this.hash.substring(0, difficulty) !== target) {
      this.nonce++;
      this.hash = this.calculateHash();
    }

    console.log(`Block mined: ${this.hash}`);
  }

  isValid(): boolean {
    return this.hash === this.calculateHash();
  }
}
