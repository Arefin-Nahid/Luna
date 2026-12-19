const { contextBridge } = require('electron')
contextBridge.exposeInMainWorld('luna', { isDesktop: true, platform: process.platform })
