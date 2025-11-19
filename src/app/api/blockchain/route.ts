import { NextRequest, NextResponse } from 'next/server';
import { Blockchain } from '@/lib/blockchain/Blockchain';

// Create a singleton blockchain instance
let blockchain: Blockchain | null = null;

function getBlockchain(): Blockchain {
  if (!blockchain) {
    blockchain = new Blockchain();
  }
  return blockchain;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action');

  const bc = getBlockchain();

  try {
    switch (action) {
      case 'stats':
        return NextResponse.json(bc.getChainStats());

      case 'videos':
        const videos = bc.getAllVideos();
        return NextResponse.json({ videos });

      case 'video': {
        const videoId = searchParams.get('videoId');
        if (!videoId) {
          return NextResponse.json({ error: 'Video ID required' }, { status: 400 });
        }

        const video = bc.getVideo(videoId);
        if (!video) {
          return NextResponse.json({ error: 'Video not found' }, { status: 404 });
        }

        return NextResponse.json({ video });
      }

      case 'search': {
        const query = searchParams.get('query');
        if (!query) {
          return NextResponse.json({ error: 'Query required' }, { status: 400 });
        }

        const results = bc.searchVideos(query);
        return NextResponse.json({ results });
      }

      case 'validate':
        const isValid = bc.isChainValid();
        return NextResponse.json({ valid: isValid });

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error: any) {
    console.error('Blockchain API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const bc = getBlockchain();

  try {
    const body = await request.json();
    const { action, data } = body;

    switch (action) {
      case 'add-video': {
        if (!data) {
          return NextResponse.json({ error: 'Video data required' }, { status: 400 });
        }

        const block = bc.addVideo(data);
        return NextResponse.json({ success: true, block });
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error: any) {
    console.error('Blockchain API error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
