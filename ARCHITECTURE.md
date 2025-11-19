# BlockTube Architecture

## System Overview

BlockTube is a decentralized video platform that combines three key technologies:
1. **Blockchain** for immutable metadata storage
2. **BitTorrent** for efficient content distribution
3. **WebRTC** for peer-to-peer connections

## Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                       Browser Client                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌────────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │   React    │  │   WebTorrent │  │   Blockchain     │  │
│  │   UI       │──│   Client     │──│   Client         │  │
│  └────────────┘  └──────────────┘  └──────────────────┘  │
│         │              │                     │            │
└─────────┼──────────────┼─────────────────────┼────────────┘
          │              │                     │
          │              │                     │
          ▼              ▼                     ▼
    ┌─────────┐    ┌──────────┐        ┌──────────┐
    │ Next.js │    │ Signaling│        │Blockchain│
    │  API    │    │  Server  │        │  Storage │
    └─────────┘    └──────────┘        └──────────┘
          │              │                     │
          │              │                     │
          └──────────────┴─────────────────────┘
                         │
                    ┌────▼─────┐
                    │   P2P    │
                    │ Network  │
                    └──────────┘
```

## Component Details

### 1. Frontend Layer (Next.js + React)

**Location**: `src/app/`

**Responsibilities**:
- Render user interface
- Handle user interactions
- Manage client-side state
- Coordinate between blockchain and P2P layers

**Key Pages**:
- `/` - Home page with video grid
- `/upload` - Video upload interface
- `/watch` - Video player with P2P streaming
- `/stats` - Network statistics dashboard

### 2. Blockchain Layer

**Location**: `src/lib/blockchain/`

**Components**:
- `Block.ts` - Block data structure with proof-of-work
- `Blockchain.ts` - Chain management and validation

**Features**:
- Stores video metadata immutably
- Proof-of-work mining (configurable difficulty)
- Search and retrieval operations
- Chain validation
- Persistence to local storage

**Block Structure**:
```typescript
{
  index: number,
  timestamp: number,
  data: {
    type: 'video',
    payload: {
      videoId: string,
      title: string,
      description: string,
      uploader: string,
      uploadDate: number,
      duration: number,
      magnetURI: string,
      infoHash: string,
      fileSize: number,
      tags: string[]
    }
  },
  previousHash: string,
  hash: string,
  nonce: number
}
```

### 3. P2P Layer

**Location**: `src/lib/p2p/`

**Components**:
- `TorrentManager.ts` - WebTorrent wrapper for video distribution
- `PeerManager.ts` - Peer discovery and management

**Features**:
- Creates torrents from video files
- Downloads and streams video chunks
- Tracks seeder/leecher statistics
- Manages peer connections
- Reports network health

**Torrent Flow**:
1. Video file → WebTorrent → Torrent creation
2. Generate magnet URI and info hash
3. Connect to peers via signaling server
4. Download chunks from multiple peers
5. Stream video while downloading
6. Automatically seed for other peers

### 4. Signaling Server

**Location**: `server/signaling-server.ts`

**Protocol**: WebSocket

**Responsibilities**:
- Peer discovery and announcement
- Maintain peer lists for each torrent
- Relay connection information
- Track active torrents
- Health monitoring

**Message Types**:
```typescript
// Client → Server
{ type: 'announce', torrents: string[] }
{ type: 'torrent-announce', infoHash: string }
{ type: 'request-peers', infoHash: string }
{ type: 'ping' }

// Server → Client
{ type: 'connected', peerId: string, peers: Peer[] }
{ type: 'peer-list', infoHash: string, peers: Peer[] }
{ type: 'peer-joined', peer: Peer }
{ type: 'peer-left', peerId: string }
{ type: 'torrent-announce', peerId: string, infoHash: string }
{ type: 'pong' }
```

### 5. Video Processing

**Location**: `src/lib/videoProcessor.ts`

**Responsibilities**:
- Validate video files
- Extract metadata (duration, size)
- Format utilities (duration, file size)
- Client-side processing

## Data Flow

### Video Upload Flow

```
1. User selects video file
   ↓
2. VideoProcessor validates file
   ↓
3. Extract metadata (duration, size)
   ↓
4. TorrentManager creates torrent
   ↓
5. Generate magnet URI and info hash
   ↓
6. Create video metadata object
   ↓
7. Blockchain adds new block
   ↓
8. Mine block (proof-of-work)
   ↓
9. Persist blockchain to storage
   ↓
10. User's browser starts seeding
```

### Video Streaming Flow

```
1. User clicks on video
   ↓
2. Fetch metadata from blockchain
   ↓
3. Extract magnet URI
   ↓
4. PeerManager connects to signaling server
   ↓
5. Announce interest in torrent
   ↓
6. Receive list of peers seeding video
   ↓
7. TorrentManager connects to peers
   ↓
8. Download chunks from multiple peers
   ↓
9. Buffer and start playback
   ↓
10. Continue downloading in background
    ↓
11. Automatically seed for other peers
```

### Peer Discovery Flow

```
1. Browser connects to signaling server (WebSocket)
   ↓
2. Receive unique peer ID
   ↓
3. Announce torrents being seeded/downloaded
   ↓
4. Signaling server maintains torrent→peer mapping
   ↓
5. When requesting peers for a torrent:
   - Query signaling server with info hash
   - Receive list of peer IDs seeding that torrent
   - WebTorrent establishes direct P2P connections
   ↓
6. Direct WebRTC connections between peers
```

## Technology Choices

### Why Next.js?
- Server-side rendering for SEO
- API routes for blockchain operations
- Built-in routing
- Excellent developer experience
- Production-ready optimization

### Why WebTorrent?
- Browser-native BitTorrent
- No server needed for file transfer
- Efficient chunk-based downloading
- Automatic peer connections
- Battle-tested protocol

### Why Custom Blockchain?
- Full control over data structure
- Lightweight (no cryptocurrency needed)
- Easy to understand and modify
- Local persistence
- Proof-of-work prevents spam

### Why WebSocket Signaling?
- Real-time peer discovery
- Low latency
- Bidirectional communication
- Simple protocol
- Easy to scale

## Scalability Considerations

### Current Limitations
- Blockchain stored locally (not distributed)
- Signaling server is centralized
- No DHT for peer discovery
- Limited to browser-capable peers

### Scaling Strategies

1. **Distributed Blockchain**
   - Replicate blockchain across peers
   - Consensus mechanism for new blocks
   - Periodic synchronization

2. **DHT Integration**
   - Remove centralized signaling server
   - Use BitTorrent DHT for peer discovery
   - Fully decentralized architecture

3. **IPFS Integration**
   - Store blockchain on IPFS
   - Content-addressed storage
   - Built-in replication

4. **Multiple Signaling Servers**
   - Load balancing
   - Geographic distribution
   - Failover support

## Security Model

### Threat Model

**Protected Against**:
- Video content tampering (blockchain integrity)
- Metadata modification (immutable blocks)
- Malicious file types (client-side validation)

**Vulnerable To**:
- Blockchain local modification (not distributed)
- Signaling server downtime (centralized)
- Video unavailability (if no seeders)
- Client-side vulnerabilities

### Security Measures

1. **Blockchain Validation**
   - Hash verification for every block
   - Chain integrity checking
   - Proof-of-work prevents spam

2. **File Validation**
   - MIME type checking
   - File size limits
   - Format verification

3. **WebRTC Encryption**
   - All P2P connections encrypted
   - DTLS for data channels
   - No plaintext video transmission

4. **Input Sanitization**
   - XSS prevention
   - SQL injection N/A (no SQL)
   - File upload restrictions

## Performance Optimization

### Client-Side
- Lazy loading components
- Video chunk streaming
- Efficient state management
- Progressive enhancement

### P2P Network
- Multiple peer connections
- Chunk prioritization
- Adaptive bitrate (future)
- Parallel downloads

### Blockchain
- Indexed searching
- Caching recent blocks
- Efficient serialization
- Background mining

## Monitoring & Debugging

### Available Metrics
- Number of blocks in chain
- Total videos stored
- Active torrents count
- Connected peers per torrent
- Download/upload speeds
- Share ratios

### Debug Tools
- Browser DevTools Network tab (WebSocket)
- Console logging (verbose mode)
- Stats page (real-time metrics)
- Blockchain validation endpoint

## Future Architecture Evolution

### Phase 1: Current State ✅
- Local blockchain
- Centralized signaling
- Browser-only clients

### Phase 2: Planned
- Distributed blockchain
- Multiple signaling servers
- Desktop client support

### Phase 3: Vision
- Fully decentralized (DHT)
- Mobile app support
- IPFS integration
- Smart contracts for incentives
- Decentralized identity

---

This architecture balances simplicity with functionality, providing a solid foundation for a decentralized video platform while leaving room for future enhancements.
