import { WebSocketServer, WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';

interface Peer {
  id: string;
  ws: WebSocket;
  torrents: string[];
  lastSeen: number;
}

interface Message {
  type: string;
  [key: string]: any;
}

const PORT = process.env.SIGNALING_PORT ? parseInt(process.env.SIGNALING_PORT) : 8080;

class SignalingServer {
  private wss: WebSocketServer;
  private peers: Map<string, Peer> = new Map();
  private torrentPeers: Map<string, Set<string>> = new Map(); // infoHash -> Set<peerId>

  constructor(port: number) {
    this.wss = new WebSocketServer({ port });

    this.wss.on('connection', (ws: WebSocket) => {
      this.handleConnection(ws);
    });

    console.log(`🚀 Signaling server running on ws://localhost:${port}`);

    // Clean up inactive peers every 30 seconds
    setInterval(() => {
      this.cleanupInactivePeers();
    }, 30000);
  }

  private handleConnection(ws: WebSocket): void {
    const peerId = uuidv4();

    const peer: Peer = {
      id: peerId,
      ws,
      torrents: [],
      lastSeen: Date.now(),
    };

    this.peers.set(peerId, peer);

    console.log(`✅ Peer connected: ${peerId} (Total: ${this.peers.size})`);

    // Send peer their ID and current peer list
    this.send(ws, {
      type: 'connected',
      peerId,
      peers: this.getPeerList(),
    });

    // Notify other peers
    this.broadcast(
      {
        type: 'peer-joined',
        peer: {
          id: peerId,
          torrents: [],
          lastSeen: Date.now(),
        },
      },
      peerId
    );

    ws.on('message', (data: Buffer) => {
      this.handleMessage(peerId, data.toString());
    });

    ws.on('close', () => {
      this.handleDisconnection(peerId);
    });

    ws.on('error', (error) => {
      console.error(`❌ WebSocket error for peer ${peerId}:`, error);
    });

    ws.on('pong', () => {
      const peer = this.peers.get(peerId);
      if (peer) {
        peer.lastSeen = Date.now();
      }
    });
  }

  private handleMessage(peerId: string, data: string): void {
    const peer = this.peers.get(peerId);
    if (!peer) return;

    try {
      const message: Message = JSON.parse(data);
      peer.lastSeen = Date.now();

      switch (message.type) {
        case 'announce':
          this.handleAnnounce(peerId, message.torrents || []);
          break;

        case 'torrent-announce':
          this.handleTorrentAnnounce(peerId, message.infoHash);
          break;

        case 'request-peers':
          this.handleRequestPeers(peerId, message.infoHash);
          break;

        case 'ping':
          this.send(peer.ws, { type: 'pong' });
          break;

        default:
          console.log(`Unknown message type from ${peerId}:`, message.type);
      }
    } catch (error) {
      console.error(`Error handling message from ${peerId}:`, error);
    }
  }

  private handleAnnounce(peerId: string, torrents: string[]): void {
    const peer = this.peers.get(peerId);
    if (!peer) return;

    peer.torrents = torrents;

    // Update torrent-to-peer mapping
    torrents.forEach((infoHash) => {
      if (!this.torrentPeers.has(infoHash)) {
        this.torrentPeers.set(infoHash, new Set());
      }
      this.torrentPeers.get(infoHash)!.add(peerId);
    });

    // Notify other peers
    this.broadcast(
      {
        type: 'torrent-announce',
        peerId,
        torrents,
      },
      peerId
    );
  }

  private handleTorrentAnnounce(peerId: string, infoHash: string): void {
    const peer = this.peers.get(peerId);
    if (!peer) return;

    if (!peer.torrents.includes(infoHash)) {
      peer.torrents.push(infoHash);
    }

    if (!this.torrentPeers.has(infoHash)) {
      this.torrentPeers.set(infoHash, new Set());
    }
    this.torrentPeers.get(infoHash)!.add(peerId);

    console.log(`📢 Peer ${peerId} announced torrent ${infoHash}`);

    // Notify other peers
    this.broadcast(
      {
        type: 'torrent-announce',
        peerId,
        infoHash,
      },
      peerId
    );
  }

  private handleRequestPeers(peerId: string, infoHash: string): void {
    const peer = this.peers.get(peerId);
    if (!peer) return;

    const torrentPeerIds = this.torrentPeers.get(infoHash);
    const peers: any[] = [];

    if (torrentPeerIds) {
      torrentPeerIds.forEach((pid) => {
        if (pid !== peerId) {
          const p = this.peers.get(pid);
          if (p) {
            peers.push({
              id: p.id,
              torrents: p.torrents,
              lastSeen: p.lastSeen,
            });
          }
        }
      });
    }

    this.send(peer.ws, {
      type: 'peer-list',
      infoHash,
      peers,
    });
  }

  private handleDisconnection(peerId: string): void {
    const peer = this.peers.get(peerId);
    if (!peer) return;

    // Remove from torrent-to-peer mapping
    peer.torrents.forEach((infoHash) => {
      const torrentPeers = this.torrentPeers.get(infoHash);
      if (torrentPeers) {
        torrentPeers.delete(peerId);
        if (torrentPeers.size === 0) {
          this.torrentPeers.delete(infoHash);
        }
      }
    });

    this.peers.delete(peerId);

    console.log(`👋 Peer disconnected: ${peerId} (Total: ${this.peers.size})`);

    // Notify other peers
    this.broadcast({
      type: 'peer-left',
      peerId,
    });
  }

  private cleanupInactivePeers(): void {
    const now = Date.now();
    const timeout = 60000; // 1 minute

    this.peers.forEach((peer, peerId) => {
      if (now - peer.lastSeen > timeout) {
        console.log(`🧹 Cleaning up inactive peer: ${peerId}`);
        peer.ws.terminate();
        this.handleDisconnection(peerId);
      } else {
        // Send ping to check if peer is still alive
        try {
          peer.ws.ping();
        } catch (error) {
          console.error(`Error pinging peer ${peerId}:`, error);
        }
      }
    });
  }

  private getPeerList(): any[] {
    const peerList: any[] = [];

    this.peers.forEach((peer) => {
      peerList.push({
        id: peer.id,
        torrents: peer.torrents,
        lastSeen: peer.lastSeen,
      });
    });

    return peerList;
  }

  private send(ws: WebSocket, message: Message): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  private broadcast(message: Message, excludePeerId?: string): void {
    this.peers.forEach((peer) => {
      if (peer.id !== excludePeerId) {
        this.send(peer.ws, message);
      }
    });
  }

  getStats() {
    return {
      totalPeers: this.peers.size,
      totalTorrents: this.torrentPeers.size,
      torrents: Array.from(this.torrentPeers.entries()).map(([infoHash, peers]) => ({
        infoHash,
        peerCount: peers.size,
      })),
    };
  }
}

// Start the server
const server = new SignalingServer(PORT);

// Log stats every minute
setInterval(() => {
  const stats = server.getStats();
  console.log('📊 Server stats:', JSON.stringify(stats, null, 2));
}, 60000);

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Shutting down signaling server...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 Shutting down signaling server...');
  process.exit(0);
});
