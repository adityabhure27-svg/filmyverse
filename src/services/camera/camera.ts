export type Facing = 'user' | 'environment';

export class CameraError extends Error {
  constructor(
    message: string,
    readonly kind: 'denied' | 'notfound' | 'insecure' | 'unsupported' | 'busy' | 'unknown',
  ) {
    super(message);
    this.name = 'CameraError';
  }
}

export function cameraSupported(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;
}

export async function openCamera(facing: Facing): Promise<MediaStream> {
  if (!window.isSecureContext) {
    throw new CameraError('The camera only works over a secure (https) connection. You can upload a photo instead.', 'insecure');
  }
  if (!cameraSupported()) {
    throw new CameraError('This browser does not support camera capture. You can upload a photo instead.', 'unsupported');
  }
  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1920 } },
    });
  } catch (e) {
    const name = e instanceof DOMException ? e.name : '';
    if (name === 'NotAllowedError' || name === 'SecurityError') {
      throw new CameraError('Camera access was blocked. You can allow it in your browser settings, or upload a photo instead.', 'denied');
    }
    if (name === 'NotFoundError' || name === 'OverconstrainedError') {
      throw new CameraError('No camera was found on this device. You can upload a photo instead.', 'notfound');
    }
    if (name === 'NotReadableError' || name === 'AbortError') {
      throw new CameraError('The camera is being used by another app. Close it and try again, or upload a photo.', 'busy');
    }
    throw new CameraError('The camera could not be started. You can upload a photo instead.', 'unknown');
  }
}

export function stopStream(stream: MediaStream | null | undefined): void {
  stream?.getTracks().forEach((t) => t.stop());
}

export async function hasMultipleCameras(): Promise<boolean> {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === 'videoinput').length > 1;
  } catch {
    return false;
  }
}
