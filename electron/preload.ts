
import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  getLiveKitToken: (args: { room: string, username: string }) => ipcRenderer.invoke('get-livekit-token', args)
});
