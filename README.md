# BlockTube - Decentralized YouTube Clone

A fully decentralized video platform built with blockchain technology, peer-to-peer connections, and BitTorrent-like video distribution.

## Features

- **Decentralized Video Storage**: Videos are distributed across peers using WebTorrent technology
- **Blockchain-based Metadata**: All video metadata is stored immutably on a blockchain
- **P2P Streaming**: Direct peer-to-peer video streaming with no central server
- **Torrent-like Distribution**: Videos are chunked and distributed efficiently across the network
- **Seeder/Leecher System**: Users who watch videos automatically become seeders
- **Real-time Statistics**: Track peers, download/upload speeds, and network health
- **Video Search**: Search videos by title, description, tags, or uploader

## Technology Stack

- **Frontend**: Next.js 14 (React) with TypeScript
- **P2P Streaming**: WebTorrent for BitTorrent protocol in the browser
- **Blockchain**: Custom blockchain implementation with proof-of-work
- **Signaling Server**: WebSocket-based peer discovery server
- **Video Processing**: Client-side video processing and validation

## Architecture

### Components

1. **Blockchain Layer** (`src/lib/blockchain/`)
   - Custom blockchain for storing video metadata
   - Proof-of-work mining for new blocks
   - Immutable storage of video information
   - Search and retrieval functionality

2. **P2P Layer** (`src/lib/p2p/`)
   - WebTorrent integration for video distribution
   - Peer management and discovery
   - Real-time statistics tracking
   - Automatic seeding for watched videos

3. **Signaling Server** (`server/`)
   - WebSocket server for peer discovery
   - Torrent announcement tracking
   - Peer list management
   - Network statistics

4. **Frontend** (`src/app/`)
   - Home page with video grid
   - Upload interface with drag-and-drop
   - Video player with P2P streaming
   - Network statistics dashboard

## Getting Started

### Prerequisites

- Node.js 18+ and npm
- Modern web browser with WebRTC support

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd blockchain-youtube
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

This will start:
- Next.js frontend on http://localhost:3000
- Signaling server on ws://localhost:8080

### Usage

#### Uploading Videos

1. Navigate to the Upload page
2. Drag and drop a video file (MP4, WebM, or OGG)
3. Fill in the title, description, and tags
4. Click "Upload to Blockchain"
5. Keep the tab open to seed your video!

#### Watching Videos

1. Browse videos on the home page
2. Click on a video to watch
3. The video will stream via P2P from other seeders
4. Your browser automatically becomes a seeder while watching
5. Check the P2P statistics to see peer count and speeds

#### Searching Videos

1. Use the search bar on the home page
2. Search by title, description, tags, or uploader
3. Results are retrieved from the blockchain

## How It Works

### Video Upload Flow

1. **Client Processing**: Video file is processed and validated in the browser
2. **Torrent Creation**: WebTorrent creates a torrent and generates a magnet URI
3. **Blockchain Recording**: Video metadata (title, description, magnet URI) is added to the blockchain
4. **Seeding**: The uploader's browser starts seeding the video automatically

### Video Streaming Flow

1. **Discovery**: Video metadata is retrieved from the blockchain
2. **Peer Connection**: Browser connects to the signaling server to find peers
3. **P2P Download**: Video chunks are downloaded from multiple peers simultaneously
4. **Streaming**: Video starts playing as soon as enough data is buffered
5. **Seeding**: Viewer becomes a seeder for other peers

### Blockchain Structure

Each block contains:
- Index
- Timestamp
- Video metadata (title, description, uploader, magnet URI, etc.)
- Previous block hash
- Current block hash
- Nonce (proof-of-work)

## API Routes

### GET /api/blockchain

Query parameters:
- `action=videos` - Get all videos
- `action=video&videoId=<id>` - Get specific video
- `action=search&query=<query>` - Search videos
- `action=stats` - Get blockchain statistics
- `action=validate` - Validate blockchain integrity

### POST /api/blockchain

```json
{
  "action": "add-video",
  "data": {
    "videoId": "uuid",
    "title": "Video Title",
    "description": "Description",
    "uploader": "Username",
    "magnetURI": "magnet:?xt=...",
    "infoHash": "...",
    "fileSize": 1234567,
    "duration": 120,
    "tags": ["tag1", "tag2"]
  }
}
```

## Configuration

### Environment Variables

Create a `.env.local` file:

```env
SIGNALING_PORT=8080
```

### Network Configuration

The signaling server WebSocket URL is set to `ws://localhost:8080` by default. For production, update this in the `PeerManager` constructor.

## Limitations

- Maximum video size: 2GB
- Supported formats: MP4, WebM, OGG
- Requires modern browser with WebRTC support
- Videos are only available while seeders are online
- Blockchain data is stored locally (not distributed)

## Future Enhancements

- [ ] Distributed blockchain across peers
- [ ] DHT (Distributed Hash Table) for peer discovery
- [ ] Video transcoding for multiple quality levels
- [ ] User accounts and authentication
- [ ] Video comments and ratings
- [ ] Cryptocurrency rewards for seeders
- [ ] Mobile app support
- [ ] IPFS integration for additional redundancy
- [ ] WebRTC data channels for faster peer exchange

## Security Considerations

- All video processing happens client-side
- No central server stores video content
- Blockchain ensures metadata integrity
- Peer-to-peer connections are WebRTC encrypted
- File validation prevents malicious uploads

## Performance Tips

1. **For Uploaders**:
   - Keep your browser tab open to seed your videos
   - Faster upload speeds help initial distribution
   - Tag videos properly for better discovery

2. **For Viewers**:
   - Videos load faster when more seeders are available
   - Keep watching to help distribute to other viewers
   - Use a fast internet connection for better P2P performance

3. **Network Health**:
   - The more active users, the faster videos load
   - Popular videos are distributed automatically
   - Rare videos might need the original uploader online

## Troubleshooting

### Video Won't Upload
- Check file format (MP4, WebM, OGG only)
- Ensure file size is under 2GB
- Check browser console for errors

### Video Won't Stream
- Ensure seeders are available (check stats page)
- Check browser WebRTC support
- Verify signaling server is running
- Check browser console for connection errors

### Signaling Server Issues
- Ensure port 8080 is available
- Check firewall settings
- Verify WebSocket connections in browser DevTools

## Development

### Project Structure

```
blockchain-youtube/
├── src/
│   ├── app/                    # Next.js pages
│   │   ├── api/               # API routes
│   │   ├── upload/            # Upload page
│   │   ├── watch/             # Video player page
│   │   ├── stats/             # Statistics page
│   │   └── page.tsx           # Home page
│   └── lib/
│       ├── blockchain/        # Blockchain implementation
│       ├── p2p/              # P2P and torrent management
│       └── videoProcessor.ts  # Video processing utilities
├── server/
│   └── signaling-server.ts   # WebSocket signaling server
├── package.json
├── tsconfig.json
└── README.md
```

### Running in Production

1. Build the application:
```bash
npm run build
```

2. Start the production server:
```bash
npm start
```

### Testing

Open multiple browser windows to test P2P functionality:
1. Upload a video in one window
2. Open the video in another window
3. Watch P2P statistics update in real-time

## Contributing

Contributions are welcome! Areas for improvement:
- Enhanced blockchain consensus mechanisms
- Better peer discovery algorithms
- Mobile responsive design improvements
- Additional video format support
- Performance optimizations

## License

MIT License - feel free to use this project for learning and development.

## Acknowledgments

- WebTorrent for P2P streaming technology
- Next.js team for the excellent React framework
- The BitTorrent protocol creators
- Blockchain and cryptocurrency pioneers

---

Built with ❤️ for a decentralized future
