import { useEffect, useState } from "react";

export function useAgentStatus(onEvent) {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:5000/ws");
    ws.onopen = () => setConnected(true);
    ws.onclose = () => setConnected(false);
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (onEvent) onEvent(data);
      } catch (err) {
        console.error("WS parse error", err);
      }
    };
    return () => ws.close();
  }, [onEvent]);

  return { connected };
}
