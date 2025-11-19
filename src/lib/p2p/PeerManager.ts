export interface Peer {
  id: string;
  lastSeen: number;
  torrents: string[]; // Info hashes of torrents they're seeding
}

export class PeerManager {
  private peers: Map<string, Peer> = new Map();
  private wsConnection: WebSocket | null = null;
  private reconnectTimeout: NodeJS.Timeout | null = null;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;

  constructor(private signalingServerUrl: string) {
    this.connect();
  }

  private connect(): void {
    if (typeof window === 'undefined') return;

    try {
      this.wsConnection = new WebSocket(this.signalingServerUrl);

      this.wsConnection.onopen = () => {
        console.log('Connected to signaling server');
        this.reconnectAttempts = 0;

        // Announce ourselves
        this.announce();
      };

      this.wsConnection.onmessage = (event) => {
        this.handleMessage(event.data);
      };

      this.wsConnection.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      this.wsConnection.onclose = () => {
        console.log('Disconnected from signaling server');
        this.attemptReconnect();
      };
    } catch (error) {
      console.error('Failed to connect to signaling server:', error);
      this.attemptReconnect();
    }
  }

  private attemptReconnect(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);

      console.log(`Reconnecting in ${delay}ms... (attempt ${this.reconnectAttempts})`);

      this.reconnectTimeout = setTimeout(() => {
        this.connect();
      }, delay);
    } else {
      console.error('Max reconnection attempts reached');
    }
  }

  private handleMessage(data: string): void {
    try {
      const message = JSON.parse(data);

      switch (message.type) {
        case 'peer-list':
          this.updatePeerList(message.peers);
          break;
        case 'peer-joined':
          this.addPeer(message.peer);
          break;
        case 'peer-left':
          this.removePeer(message.peerId);
          break;
        case 'torrent-announce':
          this.updatePeerTorrents(message.peerId, message.torrents);
          break;
        default:
          console.log('Unknown message type:', message.type);
      }
    } catch (error) {
      console.error('Error handling message:', error);
    }
  }

  private announce(): void {
    if (this.wsConnection?.readyState === WebSocket.OPEN) {
      this.wsConnection.send(
        JSON.stringify({
          type: 'announce',
          torrents: [], // Will be updated when seeding
        })
      );
    }
  }

  announceTorrent(infoHash: string): void {
    if (this.wsConnection?.readyState === WebSocket.OPEN) {
      this.wsConnection.send(
        JSON.stringify({
          type: 'torrent-announce',
          infoHash,
        })
      );
    }
  }

  private updatePeerList(peers: Peer[]): void {
    this.peers.clear();
    peers.forEach((peer) => {
      this.peers.set(peer.id, peer);
    });
    console.log(`Updated peer list: ${this.peers.size} peers`);
  }

  private addPeer(peer: Peer): void {
    this.peers.set(peer.id, peer);
    console.log(`Peer joined: ${peer.id}`);
  }

  private removePeer(peerId: string): void {
    this.peers.delete(peerId);
    console.log(`Peer left: ${peerId}`);
  }

  private updatePeerTorrents(peerId: string, torrents: string[]): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.torrents = torrents;
      peer.lastSeen = Date.now();
    }
  }

  getPeersForTorrent(infoHash: string): Peer[] {
    const peers: Peer[] = [];

    this.peers.forEach((peer) => {
      if (peer.torrents.includes(infoHash)) {
        peers.push(peer);
      }
    });

    return peers;
  }

  getAllPeers(): Peer[] {
    return Array.from(this.peers.values());
  }

  getPeerCount(): number {
    return this.peers.size;
  }

  disconnect(): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }

    if (this.wsConnection) {
      this.wsConnection.close();
      this.wsConnection = null;
    }

    this.peers.clear();
  }
}
