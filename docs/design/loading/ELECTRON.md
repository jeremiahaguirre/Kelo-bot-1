# Windows app (Electron) loading brief — 2026-12-01

Read in the repo: desktop/main.js uses win.loadFile (file://), contextIsolation true, nodeIntegration false, sandbox true, backgroundColor set; no backgroundThrottling, no switches, no custom protocol. package.json: Electron 44.11.2, electron-builder 26.17.0 (NSIS + portable), artifactName has ${version}, no electron-updater.

Recommended order (verified against Electron docs on GitHub unless marked [search]):
1. Every file local (the published build already compiles Tailwind and bundles icons; confirm desktop packages _site).
2. Serve from a privileged custom scheme instead of file://: registerSchemesAsPrivileged([{scheme:'app', privileges:{standard:true, secure:true, supportFetchAPI:true, codeCache:true, stream:true}}]) + protocol.handle('app', req => net.fetch(pathToFileURL(...))) with a path-traversal check. Gives a real origin, relative URLs, storage, V8 code cache (code cache applies to http(s)/custom schemes, not file:// by default [search]). webPreferences.v8CacheOptions: 'bypassHeatCheck'. Then drop file: from the CSP; set CSP as a response header from the handler. Turn off the grantFileProtocolExtraPrivileges fuse.
3. app.commandLine.appendSwitch('force_high_performance_gpu') before ready, powerPreference 'high-performance' too; verify with app.getGPUInfo('basic'). backgroundThrottling: false. Keep ANGLE D3D11 default; --use-angle=… only as a troubleshooting option. Handle webglcontextlost (preventDefault) and child-process-gone; app.disableDomainBlockingFor3DAPIs().
4. Workers: OffscreenCanvas/createImageBitmap in workers, transferable ArrayBuffers; keep sandbox (no nodeIntegrationInWorker). SharedArrayBuffer only with COOP/COEP headers from protocol.handle (check self.crossOriginIsolated).
5. Delta updates: add electron-updater; nsis.differentialPackage 'store-asar' + asar.contentAlignment 512 (on electron-builder master; may need v27) so a small change downloads ~0.2% instead of the whole asar. Large binary assets in asarUnpack/extraResources if profiling shows asar overhead.
6. Startup: show:false + ready-to-show (or show immediately with matching backgroundColor); load only the core first. V8 startup snapshots not worth it.
7. Differences vs web: expose an isElectron flag via contextBridge; skip the service worker; relative URLs.
8. Tests: Playwright _electron.launch; record frame times, app.getAppMetrics (incl. GPU process), process.getProcessMemoryInfo; contentTracing.

Sources: electron/electron docs (protocol.md, custom-scheme.md, web-preferences.md, command-line-switches.md, app.md, process.md, browser-window.md, tutorial/security.md, fuses.md, asar-archives.md, multithreading.md, performance.md, automated-testing.md), v8.dev/blog/code-caching-for-devs, electron-builder scheme.json, MDN (WebGL best practices, OffscreenCanvas, createImageBitmap, SharedArrayBuffer, measureUserAgentSpecificMemory, webglcontextlost).
