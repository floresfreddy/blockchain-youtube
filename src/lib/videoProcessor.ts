import { VideoMetadata } from './blockchain/Block';
import { v4 as uuidv4 } from 'uuid';

export interface VideoUploadData {
  file: File;
  title: string;
  description: string;
  uploader: string;
  tags: string[];
}

export class VideoProcessor {
  /**
   * Process video file and extract metadata
   */
  static async processVideo(data: VideoUploadData): Promise<VideoMetadata> {
    const videoId = uuidv4();

    // Get video duration
    const duration = await this.getVideoDuration(data.file);

    // Create metadata (magnet URI will be added after seeding)
    const metadata: VideoMetadata = {
      videoId,
      title: data.title,
      description: data.description,
      uploader: data.uploader,
      uploadDate: Date.now(),
      duration,
      magnetURI: '', // Will be set after seeding
      infoHash: '', // Will be set after seeding
      fileSize: data.file.size,
      tags: data.tags,
    };

    return metadata;
  }

  /**
   * Extract video duration from file
   */
  static getVideoDuration(file: File): Promise<number> {
    return new Promise((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';

      video.onloadedmetadata = () => {
        window.URL.revokeObjectURL(video.src);
        resolve(Math.floor(video.duration));
      };

      video.onerror = () => {
        reject(new Error('Failed to load video metadata'));
      };

      video.src = URL.createObjectURL(file);
    });
  }

  /**
   * Format duration in HH:MM:SS
   */
  static formatDuration(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs
        .toString()
        .padStart(2, '0')}`;
    }

    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  }

  /**
   * Format file size in human-readable format
   */
  static formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  }

  /**
   * Validate video file
   */
  static validateVideoFile(file: File): { valid: boolean; error?: string } {
    const validTypes = ['video/mp4', 'video/webm', 'video/ogg'];
    const maxSize = 2 * 1024 * 1024 * 1024; // 2GB

    if (!validTypes.includes(file.type)) {
      return {
        valid: false,
        error: 'Invalid file type. Please upload MP4, WebM, or OGG video.',
      };
    }

    if (file.size > maxSize) {
      return {
        valid: false,
        error: 'File size exceeds 2GB limit.',
      };
    }

    return { valid: true };
  }
}
