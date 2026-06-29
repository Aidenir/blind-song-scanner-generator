import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5174,
    // Fail loudly instead of drifting to another port — the Spotify OAuth
    // redirect URI is pinned to this port and any drift breaks the callback.
    strictPort: true,
  },
});
