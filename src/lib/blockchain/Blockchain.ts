import { Block, BlockData, VideoMetadata } from './Block';
import fs from 'fs';
import path from 'path';

export class Blockchain {
  public chain: Block[];
  public difficulty: number = 2; // Difficulty for proof of work
  private persistencePath: string;

  constructor(persistencePath: string = './blockchain-data/chain.json') {
    this.persistencePath = persistencePath;
    this.chain = this.loadChain() || [this.createGenesisBlock()];
  }

  private createGenesisBlock(): Block {
    return new Block(0, Date.now(), {
      type: 'video',
      payload: {
        videoId: 'genesis',
        title: 'Genesis Block',
        description: 'The first block in the blockchain',
        uploader: 'system',
        uploadDate: Date.now(),
        duration: 0,
        magnetURI: '',
        infoHash: '',
        fileSize: 0,
        tags: ['genesis'],
      },
    });
  }

  getLatestBlock(): Block {
    return this.chain[this.chain.length - 1];
  }

  addBlock(data: BlockData): Block {
    const newBlock = new Block(
      this.chain.length,
      Date.now(),
      data,
      this.getLatestBlock().hash
    );

    newBlock.mineBlock(this.difficulty);
    this.chain.push(newBlock);
    this.saveChain();

    return newBlock;
  }

  addVideo(metadata: VideoMetadata): Block {
    return this.addBlock({
      type: 'video',
      payload: metadata,
    });
  }

  getVideo(videoId: string): VideoMetadata | null {
    for (let i = this.chain.length - 1; i >= 0; i--) {
      const block = this.chain[i];
      if (
        block.data.type === 'video' &&
        block.data.payload.videoId === videoId
      ) {
        return block.data.payload as VideoMetadata;
      }
    }
    return null;
  }

  getAllVideos(): VideoMetadata[] {
    const videos: VideoMetadata[] = [];

    for (const block of this.chain) {
      if (block.data.type === 'video' && block.data.payload.videoId !== 'genesis') {
        videos.push(block.data.payload as VideoMetadata);
      }
    }

    return videos.reverse(); // Most recent first
  }

  searchVideos(query: string): VideoMetadata[] {
    const lowerQuery = query.toLowerCase();
    return this.getAllVideos().filter((video) => {
      return (
        video.title.toLowerCase().includes(lowerQuery) ||
        video.description.toLowerCase().includes(lowerQuery) ||
        video.tags.some((tag) => tag.toLowerCase().includes(lowerQuery)) ||
        video.uploader.toLowerCase().includes(lowerQuery)
      );
    });
  }

  isChainValid(): boolean {
    for (let i = 1; i < this.chain.length; i++) {
      const currentBlock = this.chain[i];
      const previousBlock = this.chain[i - 1];

      if (!currentBlock.isValid()) {
        return false;
      }

      if (currentBlock.previousHash !== previousBlock.hash) {
        return false;
      }
    }
    return true;
  }

  private saveChain(): void {
    try {
      const dir = path.dirname(this.persistencePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.persistencePath, JSON.stringify(this.chain, null, 2));
    } catch (error) {
      console.error('Error saving blockchain:', error);
    }
  }

  private loadChain(): Block[] | null {
    try {
      if (fs.existsSync(this.persistencePath)) {
        const data = fs.readFileSync(this.persistencePath, 'utf-8');
        const chainData = JSON.parse(data);

        return chainData.map((blockData: any) => {
          const block = new Block(
            blockData.index,
            blockData.timestamp,
            blockData.data,
            blockData.previousHash
          );
          block.hash = blockData.hash;
          block.nonce = blockData.nonce;
          return block;
        });
      }
    } catch (error) {
      console.error('Error loading blockchain:', error);
    }
    return null;
  }

  getChainStats() {
    return {
      totalBlocks: this.chain.length,
      totalVideos: this.getAllVideos().length,
      isValid: this.isChainValid(),
      latestBlockHash: this.getLatestBlock().hash,
    };
  }
}
