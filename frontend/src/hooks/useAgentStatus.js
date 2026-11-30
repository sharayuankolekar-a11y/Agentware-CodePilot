import { useEffect, useRef, useState } from "react";

export const WS_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(/^http/, "ws") + "/ws";

export function useAgentStatus(onEvent) {
  const [connected, setConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState(null);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    let ws = null;
    let reconnectTimer = null;
    let attempt = 0;
    let unmounted = false;

    const connect = () => {
      if (unmounted) return;
      try {
        ws = new WebSocket(WS_URL);
      } catch {
        setConnected(false);
        scheduleReconnect();
        return;
      }

      ws.onopen = () => {
        if (unmounted) return;
        attempt = 0;
        setConnected(true);
      };

      ws.onclose = () => {
        if (unmounted) return;
        setConnected(false);
        scheduleReconnect();
      };

      ws.onerror = () => {
        if (unmounted) return;
        setConnected(false);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setLastEvent({ ...data, receivedAt: Date.now() });
          if (onEventRef.current) onEventRef.current(data);
        } catch (err) {
          console.error("WS parse error", err);
        }
      };
    };

    const scheduleReconnect = () => {
      if (unmounted) return;
      const delay = Math.min(1000 * Math.pow(1.6, attempt), 10000);
      attempt += 1;
      reconnectTimer = setTimeout(connect, delay);
    };

    connect();

    return () => {
      unmounted = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, []);

  return { connected, lastEvent };
}
