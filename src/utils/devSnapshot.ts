import type { DevClientContext, DevQuestionMetadata } from '../types/dev';

export interface CollectedDomContext {
  route: string;
  search: string;
  viewport: { width: number; height: number };
  userAgent: string;
  questionMetadata?: DevQuestionMetadata;
  context?: DevClientContext;
}

/**
 * Capture a visual screenshot of the current window/tab via navigator.mediaDevices.getDisplayMedia,
 * downsampling to a maximum width (e.g. 1280px) and compressing as JPEG.
 *
 * Gracefully returns null if unsupported, permission is denied, or the user cancels the picker.
 */
export async function captureScreenSnapshot(maxWidth: number = 1280, quality: number = 0.7): Promise<string | null> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.getDisplayMedia !== 'function'
  ) {
    console.warn('Screen capture is not supported in this browser environment.');
    return null;
  }

  let stream: MediaStream | null = null;
  let video: HTMLVideoElement | null = null;

  try {
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { displaySurface: 'browser' } as MediaTrackConstraints,
      audio: false,
    });

    if (!stream || !stream.getVideoTracks || stream.getVideoTracks().length === 0) {
      return null;
    }

    if (typeof document === 'undefined') {
      return null;
    }

    video = document.createElement('video');
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;

    try {
      video.srcObject = stream;
    } catch {
      // In testing / happy-dom environments srcObject setter may be restricted
    }

    // Wait for video frame to load
    await new Promise<void>((resolve) => {
      if (!video) return resolve();
      let isDone = false;
      const handleDone = () => {
        if (!isDone) {
          isDone = true;
          resolve();
        }
      };
      video.onloadedmetadata = handleDone;
      video.onerror = handleDone;
      // Safety timeout
      setTimeout(handleDone, 50);
    });

    if (typeof video.play === 'function') {
      await video.play().catch(() => {
        // Ignore play rejection if browser already started stream
      });
    }

    let srcWidth = video.videoWidth || 1280;
    let srcHeight = video.videoHeight || 720;

    let targetWidth = srcWidth;
    let targetHeight = srcHeight;

    if (targetWidth > maxWidth) {
      const scale = maxWidth / targetWidth;
      targetWidth = maxWidth;
      targetHeight = Math.round(srcHeight * scale);
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext ? canvas.getContext('2d') : null;
    if (ctx && typeof ctx.drawImage === 'function') {
      ctx.drawImage(video, 0, 0, targetWidth, targetHeight);
    }

    const dataUrl = typeof canvas.toDataURL === 'function' ? canvas.toDataURL('image/jpeg', quality) : null;
    return dataUrl;
  } catch (error) {
    // Gracefully handle AbortError / NotAllowedError (user clicked cancel or denied permission)
    console.info('Screen capture was cancelled or not permitted:', error);
    return null;
  } finally {
    // Ensure all media stream tracks are closed and video is disconnected
    if (stream && typeof stream.getTracks === 'function') {
      try {
        stream.getTracks().forEach((track) => {
          if (track && typeof track.stop === 'function') {
            track.stop();
          }
        });
      } catch {
        // Ignore track stopping errors
      }
    }
    if (video) {
      try {
        video.srcObject = null;
      } catch {
        // Ignore
      }
      if (video.parentNode) {
        video.parentNode.removeChild(video);
      }
    }
  }
}

/**
 * Extract image data URL from clipboard or drag-and-drop events.
 * Supports ClipboardEvent, DragEvent, DataTransfer, File, or Blob.
 */
export async function extractImageFromClipboard(
  eventOrData: ClipboardEvent | DragEvent | DataTransfer | File | Blob | null | undefined
): Promise<string | null> {
  if (!eventOrData) return null;

  let imageFile: File | Blob | null = null;

  // Check if direct File or Blob
  if (eventOrData instanceof Blob || (typeof File !== 'undefined' && eventOrData instanceof File)) {
    if (eventOrData.type.startsWith('image/')) {
      imageFile = eventOrData;
    }
  } else if ('clipboardData' in eventOrData && eventOrData.clipboardData) {
    // ClipboardEvent
    const items = eventOrData.clipboardData.items;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          imageFile = item.getAsFile();
          if (imageFile) break;
        }
      }
    }
    if (!imageFile && eventOrData.clipboardData.files && eventOrData.clipboardData.files.length > 0) {
      for (let i = 0; i < eventOrData.clipboardData.files.length; i++) {
        const f = eventOrData.clipboardData.files[i];
        if (f.type.startsWith('image/')) {
          imageFile = f;
          break;
        }
      }
    }
  } else if ('dataTransfer' in eventOrData && eventOrData.dataTransfer) {
    // DragEvent
    const files = eventOrData.dataTransfer.files;
    if (files && files.length > 0) {
      for (let i = 0; i < files.length; i++) {
        if (files[i].type.startsWith('image/')) {
          imageFile = files[i];
          break;
        }
      }
    }
  } else if ('items' in eventOrData || 'files' in eventOrData) {
    // DataTransfer
    const dt = eventOrData as DataTransfer;
    if (dt.files && dt.files.length > 0) {
      for (let i = 0; i < dt.files.length; i++) {
        if (dt.files[i].type.startsWith('image/')) {
          imageFile = dt.files[i];
          break;
        }
      }
    }
  }

  if (!imageFile) return null;

  return new Promise<string | null>((resolve) => {
    try {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          resolve(null);
        }
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(imageFile);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Collect DOM context from the active page, including route, viewport,
 * user agent, and detected question metadata attributes from the DOM.
 */
export function collectDomContext(): CollectedDomContext {
  const route = typeof window !== 'undefined' && window.location ? window.location.pathname || '/' : '/';
  const search = typeof window !== 'undefined' && window.location ? window.location.search || '' : '';

  const viewport = {
    width: typeof window !== 'undefined' ? window.innerWidth || 0 : 0,
    height: typeof window !== 'undefined' ? window.innerHeight || 0 : 0,
  };

  const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';

  let questionMetadata: DevQuestionMetadata | undefined;
  let activeStudentName: string | undefined;
  let activeSessionId: string | undefined;

  if (typeof document !== 'undefined') {
    // Scan DOM for active question attributes
    const qEl = document.querySelector('[data-question-id]');
    if (qEl) {
      const qId = qEl.getAttribute('data-question-id') || undefined;
      const topic = qEl.getAttribute('data-question-topic') || undefined;
      const levelRaw = qEl.getAttribute('data-question-level');
      const level = levelRaw ? parseInt(levelRaw, 10) : undefined;
      const subjectRaw = qEl.getAttribute('data-question-subject');
      const subject = subjectRaw === 'math' || subjectRaw === 'english' ? subjectRaw : undefined;
      const questionText = qEl.getAttribute('data-question-text') || undefined;
      const answerRaw = qEl.getAttribute('data-question-answer');

      let correctAnswer: string | string[] | undefined;
      if (answerRaw) {
        try {
          const parsed = JSON.parse(answerRaw);
          correctAnswer = Array.isArray(parsed) || typeof parsed === 'string' ? parsed : answerRaw;
        } catch {
          correctAnswer = answerRaw;
        }
      }

      if (qId || topic || level || subject || questionText || correctAnswer) {
        questionMetadata = {
          questionId: qId,
          topic,
          level: isNaN(level as number) ? undefined : level,
          subject,
          questionText,
          correctAnswer,
        };
      }
    }

    // Check active student indicator in DOM or localStorage
    const studentEl = document.querySelector('[data-active-student]');
    if (studentEl) {
      activeStudentName = studentEl.getAttribute('data-active-student') || undefined;
    }
  }

  // Check storage for student and session if available
  try {
    if (typeof localStorage !== 'undefined') {
      if (!activeStudentName) {
        const activeStudent = localStorage.getItem('nachhilfe_active_student') || localStorage.getItem('active_student');
        if (activeStudent) {
          activeStudentName = activeStudent;
        }
      }
      const activeSession = localStorage.getItem('nachhilfe_active_session_id') || localStorage.getItem('active_session_id');
      if (activeSession) {
        activeSessionId = activeSession;
      }
    }
  } catch {
    // Ignore storage errors in restricted contexts
  }

  const context: DevClientContext = {
    userAgent,
    viewport,
    studentName: activeStudentName,
    activeSessionId,
  };

  return {
    route,
    search,
    viewport,
    userAgent,
    questionMetadata,
    context,
  };
}
