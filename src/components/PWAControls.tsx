import React, {useState} from 'react';
import {Download, WifiOff} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';
import {AnimatedButton, AnimatedModal} from './motion';

export const PWAInstallButton: React.FC<{label?: string}> = ({label = 'Install App'}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <AnimatedButton variant="glass" size="sm" onClick={install}>
        <Download className="h-3.5 w-3.5" />
        <span>{label}</span>
      </AnimatedButton>
    );
  }

  if (isIOS) {
    return (
      <>
        <AnimatedButton variant="glass" size="sm" onClick={() => setShowIOSGuide(true)}>
          <Download className="h-3.5 w-3.5" />
          <span>{label}</span>
        </AnimatedButton>
        <AnimatedModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} title="Install SHIKDER SHOP on iOS">
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            1. Tap the <strong>Share</strong> button in your Safari toolbar.
            <br />
            2. Scroll down and select <strong>Add to Home Screen</strong>.
          </p>
          <div className="mt-5 flex justify-end">
            <AnimatedButton variant="primary" size="sm" onClick={() => setShowIOSGuide(false)}>
              Got it
            </AnimatedButton>
          </div>
        </AnimatedModal>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-[74px] md:bottom-4 left-3 sm:left-4 right-3 sm:right-auto z-50 glass-panel-strong px-3.5 py-2 flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-200 border border-amber-500/35"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>Offline — Showing saved catalog data</span>
    </div>
  );
};
