'use strict';

const { contextBridge, ipcRenderer } = require('electron');

const ALLOWED_CHANNELS = new Set([
  'gitPensive:getAuthStatus',
  'gitPensive:saveToken',
  'gitPensive:deleteToken',
  'gitPensive:listGitHubRepos',
  'gitPensive:listRepos',
  'gitPensive:addRepo',
  'gitPensive:syncRepo',
  'gitPensive:deleteRepo',
  'gitPensive:getGraph',
  'gitPensive:getInsights',
  'gitPensive:compare',
  'gitPensive:createDeployment',
  'gitPensive:deleteDeployment',
  'gitPensive:setTitleBarTheme',
  'gitPensive:checkForUpdates',
  'gitPensive:downloadUpdate',
]);

contextBridge.exposeInMainWorld('gitPensive', {
  isDesktop: true,
  platform: process.platform,
  invoke(channel, ...args) {
    if (!ALLOWED_CHANNELS.has(channel)) {
      return Promise.resolve({
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: `Blocked IPC channel: ${channel}`,
          statusCode: 403,
        },
      });
    }
    return ipcRenderer.invoke(channel, ...args);
  },
});

