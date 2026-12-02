import React, { useEffect, useState } from 'react';
import { connectLiveSync } from './api';
import { CanvasViewport } from './components/CanvasViewport';
import { InspectorDrawer } from './components/InspectorDrawer';
import { LeftSidebar } from './components/LeftSidebar';
import { NewDiagramModal } from './components/NewDiagramModal';
import { TopToolbar } from './components/TopToolbar';
import { useEditorStore } from './store';

export const App: React.FC = () => {
  const init = useEditorStore((s) => s.init);
  const setWsStatus = useEditorStore((s) => s.setWsStatus);
  const handleExternalFileChange = useEditorStore((s) => s.handleExternalFileChange);
  const toast = useEditorStore((s) => s.toast);
  const clearToast = useEditorStore((s) => s.clearToast);
  const error = useEditorStore((s) => s.error);
  const leftSidebarOpen = useEditorStore((s) => s.leftSidebarOpen);
  const rightSidebarOpen = useEditorStore((s) => s.rightSidebarOpen);

  const [newModalOpen, setNewModalOpen] = useState(false);

  useEffect(() => {
    void init();
    const disconnect = connectLiveSync(
      (ev) => {
        if (ev.type === 'diagram:changed' && ev.path) {
          void handleExternalFileChange(ev.path, ev.absolutePath);
        }
      },
      (status) => setWsStatus(status),
    );
    return disconnect;
  }, [init, handleExternalFileChange, setWsStatus]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#fbfaf8] text-[#1f2328]">
      <TopToolbar />

      {error && (
        <div className="flex items-center justify-between border-b border-red-200 bg-red-50 px-4 py-1.5 text-xs text-red-700">
          <span>{error}</span>
          <button
            className="font-medium underline"
            onClick={() => void init()}
          >
            Retry
          </button>
        </div>
      )}

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {leftSidebarOpen && <LeftSidebar onOpenNewModal={() => setNewModalOpen(true)} />}
        <CanvasViewport />
        {rightSidebarOpen && <InspectorDrawer />}
      </div>

      <NewDiagramModal open={newModalOpen} onClose={() => setNewModalOpen(false)} />

      {toast && (
        <div
          key={toast.id}
          onClick={clearToast}
          className={`toast-in fixed bottom-5 left-1/2 z-50 -translate-x-1/2 cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-medium shadow-lg ${
            toast.kind === 'error'
              ? 'bg-red-700 text-white'
              : toast.kind === 'success'
                ? 'bg-[#1f2328] text-white'
                : 'border border-[#e7e5e0] bg-white text-[#1f2328]'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
};
