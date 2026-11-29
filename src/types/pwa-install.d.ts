interface PwaInstallSnapshot {
  readonly ready: boolean;
  readonly standalone: boolean;
  readonly installed: boolean;
  readonly dismissed: boolean;
  readonly status: 'idle' | 'prompting' | 'accepted' | 'dismissed' | 'error' | 'installed';
}

interface Window {
  providenceInstall?: {
    getSnapshot(): PwaInstallSnapshot;
    subscribe(listener: () => void): () => void;
    dismiss(): void;
    request(): Promise<void>;
  };
}
