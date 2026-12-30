import { useCallback, useEffect, useRef, useState } from 'react';

export interface TopBarActionCallbacks {
  onCopyShareUrl: () => Promise<boolean>;
  onExportPng: () => Promise<void>;
  onExportSvg: () => void;
}

export interface TopBarActionsController {
  shared: boolean;
  exportOpen: boolean;
  setExportOpen: (open: boolean) => void;
  exportFeedback: string | null;
  exportError: string | null;
  mobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  handleShare: () => Promise<void>;
  handlePng: () => Promise<void>;
  handleSvg: () => void;
}

export function useTopBarActions({
  onCopyShareUrl,
  onExportPng,
  onExportSvg,
}: TopBarActionCallbacks): TopBarActionsController {
  const [shared, setShared] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const shareTimerRef = useRef<number | null>(null);
  const exportTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);
      if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleShare = useCallback(async () => {
    const ok = await onCopyShareUrl();
    if (!ok) return;
    setShared(true);
    if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);
    shareTimerRef.current = window.setTimeout(() => setShared(false), 1800);
  }, [onCopyShareUrl]);

  const handlePng = useCallback(async () => {
    setExportError(null);
    try {
      await onExportPng();
      setExportFeedback('PNG descargado');
      if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = window.setTimeout(() => {
        setExportFeedback(null);
        setExportOpen(false);
      }, 900);
    } catch {
      setExportError('No se pudo exportar el PNG.');
    }
  }, [onExportPng]);

  const handleSvg = useCallback(() => {
    setExportError(null);
    try {
      onExportSvg();
      setExportFeedback('SVG descargado');
      if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = window.setTimeout(() => {
        setExportFeedback(null);
        setExportOpen(false);
      }, 900);
    } catch {
      setExportError('No se pudo exportar el SVG.');
    }
  }, [onExportSvg]);

  return {
    shared,
    exportOpen,
    setExportOpen,
    exportFeedback,
    exportError,
    mobileMenuOpen,
    setMobileMenuOpen,
    handleShare,
    handlePng,
    handleSvg,
  };
}
