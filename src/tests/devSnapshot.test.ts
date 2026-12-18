import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  collectDomContext,
  extractImageFromClipboard,
  captureScreenSnapshot,
} from '../utils/devSnapshot';

// Ensure mock localStorage exists if running in Node environment
let store: Record<string, string> = {};
const mockStorage: Storage = {
  getItem: (key: string) => store[key] || null,
  setItem: (key: string, value: string) => {
    store[key] = value.toString();
  },
  removeItem: (key: string) => {
    delete store[key];
  },
  clear: () => {
    store = {};
  },
  key: (index: number) => Object.keys(store)[index] || null,
  get length() {
    return Object.keys(store).length;
  },
};

if (typeof globalThis.localStorage === 'undefined' || !globalThis.localStorage?.clear) {
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
}

describe('devSnapshot Utilities', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    if (typeof localStorage !== 'undefined' && localStorage.clear) {
      localStorage.clear();
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
    if (typeof localStorage !== 'undefined' && localStorage.clear) {
      localStorage.clear();
    }
  });

  describe('1. collectDomContext', () => {
    it('serializes pathname, search, viewport dimensions, and userAgent', () => {
      window.innerWidth = 1024;
      window.innerHeight = 768;

      const context = collectDomContext();

      expect(context.route).toBeDefined();
      expect(context.viewport).toEqual({ width: 1024, height: 768 });
      expect(context.userAgent).toBe(navigator.userAgent);
      expect(context.context?.viewport).toEqual({ width: 1024, height: 768 });
    });

    it('extracts question metadata from DOM data attributes when present', () => {
      const qContainer = document.createElement('div');
      qContainer.setAttribute('data-question-id', 'math_l4_fractions_01');
      qContainer.setAttribute('data-question-topic', 'Brüche Erweitern');
      qContainer.setAttribute('data-question-level', '4');
      qContainer.setAttribute('data-question-subject', 'math');
      qContainer.setAttribute('data-question-text', 'Erweitere den Bruch 3/4 mit 3');
      qContainer.setAttribute('data-question-answer', '9/12');
      document.body.appendChild(qContainer);

      const context = collectDomContext();

      expect(context.questionMetadata).toBeDefined();
      expect(context.questionMetadata?.questionId).toBe('math_l4_fractions_01');
      expect(context.questionMetadata?.topic).toBe('Brüche Erweitern');
      expect(context.questionMetadata?.level).toBe(4);
      expect(context.questionMetadata?.subject).toBe('math');
      expect(context.questionMetadata?.questionText).toBe('Erweitere den Bruch 3/4 mit 3');
      expect(context.questionMetadata?.correctAnswer).toBe('9/12');
    });

    it('extracts active student name and session ID from DOM or storage', () => {
      const studentEl = document.createElement('div');
      studentEl.setAttribute('data-active-student', 'Lena Muster');
      document.body.appendChild(studentEl);

      localStorage.setItem('nachhilfe_active_session_id', 'sess_test_123');

      const context = collectDomContext();

      expect(context.context?.studentName).toBe('Lena Muster');
      expect(context.context?.activeSessionId).toBe('sess_test_123');
    });
  });

  describe('2. extractImageFromClipboard', () => {
    it('returns null when event or data is null or empty', async () => {
      const result = await extractImageFromClipboard(null);
      expect(result).toBeNull();
    });

    it('extracts data URL from direct image Blob or File', async () => {
      const pngBlob = new Blob(['fake-image-bytes'], { type: 'image/png' });
      const result = await extractImageFromClipboard(pngBlob);

      expect(result).not.toBeNull();
      expect(result).toContain('data:image/png;base64');
    });

    it('extracts data URL from ClipboardEvent items', async () => {
      const fakeImageBlob = new Blob(['sample-png-data'], { type: 'image/png' });
      const mockItem = {
        type: 'image/png',
        getAsFile: () => fakeImageBlob,
      };

      const mockClipboardEvent = {
        clipboardData: {
          items: [mockItem],
          files: [],
          types: ['image/png'],
        },
      } as unknown as ClipboardEvent;

      const result = await extractImageFromClipboard(mockClipboardEvent);
      expect(result).not.toBeNull();
      expect(result).toContain('data:image/png;base64');
    });

    it('extracts data URL from DragEvent dataTransfer files', async () => {
      const fakeJpegFile = new File(['sample-jpeg-data'], 'screenshot.jpg', { type: 'image/jpeg' });
      const mockDragEvent = {
        dataTransfer: {
          files: [fakeJpegFile],
          items: [],
        },
      } as unknown as DragEvent;

      const result = await extractImageFromClipboard(mockDragEvent);
      expect(result).not.toBeNull();
      expect(result).toContain('data:image/jpeg;base64');
    });

    it('returns null when clipboard contains only text items', async () => {
      const mockTextItem = {
        type: 'text/plain',
        getAsFile: () => null,
      };

      const mockClipboardEvent = {
        clipboardData: {
          items: [mockTextItem],
          files: [],
          types: ['text/plain'],
        },
      } as unknown as ClipboardEvent;

      const result = await extractImageFromClipboard(mockClipboardEvent);
      expect(result).toBeNull();
    });
  });

  describe('3. captureScreenSnapshot', () => {
    it('returns null gracefully when mediaDevices or getDisplayMedia is undefined', async () => {
      const originalMediaDevices = navigator.mediaDevices;
      Object.defineProperty(navigator, 'mediaDevices', {
        value: undefined,
        configurable: true,
        writable: true,
      });

      const result = await captureScreenSnapshot();
      expect(result).toBeNull();

      Object.defineProperty(navigator, 'mediaDevices', {
        value: originalMediaDevices,
        configurable: true,
        writable: true,
      });
    });

    it('returns null gracefully when user denies permission or cancel occurs', async () => {
      const mockGetDisplayMedia = vi.fn().mockRejectedValue(new Error('Permission denied'));
      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getDisplayMedia: mockGetDisplayMedia },
        configurable: true,
        writable: true,
      });

      const result = await captureScreenSnapshot();
      expect(result).toBeNull();
      expect(mockGetDisplayMedia).toHaveBeenCalled();
    });

    it('captures frame, downsamples if width exceeds maxWidth, and stops media tracks', async () => {
      const stopTrackMock = vi.fn();
      const mockTrack = { stop: stopTrackMock };
      const mockStream = {
        getVideoTracks: () => [mockTrack],
        getTracks: () => [mockTrack],
      };

      const mockGetDisplayMedia = vi.fn().mockResolvedValue(mockStream);
      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getDisplayMedia: mockGetDisplayMedia },
        configurable: true,
        writable: true,
      });

      // Ensure prototype methods exist on HTMLCanvasElement in test environment
      if (!HTMLCanvasElement.prototype.getContext) {
        HTMLCanvasElement.prototype.getContext = (() => ({})) as any;
      }
      if (!HTMLCanvasElement.prototype.toDataURL) {
        HTMLCanvasElement.prototype.toDataURL = (() => '') as any;
      }

      const mockDrawImage = vi.fn();
      const mockToDataURL = vi.fn().mockReturnValue('data:image/jpeg;base64,mocked_snapshot_data');

      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        drawImage: mockDrawImage,
      } as unknown as CanvasRenderingContext2D);

      vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockImplementation(mockToDataURL);

      if (typeof HTMLVideoElement.prototype.play === 'function') {
        vi.spyOn(HTMLVideoElement.prototype, 'play').mockResolvedValue();
      }

      const result = await captureScreenSnapshot(1280, 0.7);

      expect(result).toBe('data:image/jpeg;base64,mocked_snapshot_data');
      expect(stopTrackMock).toHaveBeenCalled();
    });
  });
});
