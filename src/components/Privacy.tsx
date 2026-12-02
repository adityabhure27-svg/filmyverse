import { config } from '../config';
import { Dialog } from './Dialog';

export function PrivacySummary() {
  return (
    <ul>
      <li>Your photos are processed <strong>only in this browser</strong>. Nothing is uploaded to a server.</li>
      <li>We ask for camera access only when you choose “Take a photo”. Uploading works without it.</li>
      <li>No sign-in, no name, no tracking, no face recognition.</li>
      <li>When you tap “Create another” or close this page, your photos are cleared from this browser.</li>
      <li>Only you decide whether to download or share the finished poster.</li>
    </ul>
  );
}

export function ConsentDialog({ open, onAgree, onClose }: { open: boolean; onAgree: () => void; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      labelledBy="consent-title"
      actions={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Not now
          </button>
          <button type="button" className="btn btn-primary" onClick={onAgree} autoFocus>
            I understand, let’s go
          </button>
        </>
      }
    >
      <h2 id="consent-title">Before your close-up</h2>
      <p className="muted">FILMYVERSE uses a photo of you to make your poster.</p>
      <PrivacySummary />
      <p className="small muted">By continuing you agree to use your own photo, or a photo of people who have agreed to be in it.</p>
    </Dialog>
  );
}

export function PrivacyDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      labelledBy="privacy-title"
      actions={
        <button type="button" className="btn btn-primary" onClick={onClose}>
          Close
        </button>
      }
    >
      <h2 id="privacy-title">Privacy</h2>
      <PrivacySummary />
      <p className="small muted">
        Camera: video is used only to show you a preview and take one still photo; the camera is switched off as soon as you
        leave the camera view. Uploads: files are checked, decoded and re-drawn inside your browser, which also removes hidden
        data such as location tags. Storage: this version keeps no copies on any server and shows no public gallery. Your
        browser may keep the downloaded file in your Downloads or Photos, which you control.
      </p>
      <p className="small muted">
        Questions about this experience: {config.privacyContact ? config.privacyContact : 'please ask the event organiser.'}
      </p>
    </Dialog>
  );
}
