import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Dev proxy: /api -> backend on :8000, so phones on the LAN only need
// the Vite URL (http://<laptop-ip>:5173).
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // listen on 0.0.0.0 so phones can reach it
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
      },
    },
  },
});
