
// This file is used to securely expose Node.js and Electron APIs
// to the renderer process (your web app).
// For now, it can be empty, but it's a crucial part of the security model.

// Example:
//
// import { contextBridge, ipcRenderer } from 'electron';
//
// contextBridge.exposeInMainWorld('electronAPI', {
//   send: (channel, data) => ipcRenderer.send(channel, data),
//   receive: (channel, func) => {
//     ipcRenderer.on(channel, (event, ...args) => func(...args));
//   }
// });
