import { create } from 'zustand'

interface WebSocketState {
  isConnected: boolean
  connectionStatus:
    | 'connecting'
    | 'connected'
    | 'disconnected'
    | 'error'
  reconnectAttempts: number
  lastError: string | null

  setIsConnected: (connected: boolean) => void
  setConnectionStatus: (
    status: WebSocketState['connectionStatus']
  ) => void
  incrementReconnectAttempts: () => void
  resetReconnectAttempts: () => void
  setLastError: (error: string | null) => void
}

export const useWebSocketStore = create<WebSocketState>((set) => ({
  isConnected: false,
  connectionStatus: 'disconnected',
  reconnectAttempts: 0,
  lastError: null,

  setIsConnected: (isConnected) => set({ isConnected }),
  setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
  incrementReconnectAttempts: () =>
    set((state) => ({
      reconnectAttempts: state.reconnectAttempts + 1,
    })),
  resetReconnectAttempts: () => set({ reconnectAttempts: 0 }),
  setLastError: (lastError) => set({ lastError }),
}))

