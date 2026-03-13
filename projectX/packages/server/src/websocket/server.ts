/**
 * WebSocket Server
 * Real-time communication for notifications, reviews, points, achievements
 */

import { WebSocketServer, WebSocket } from 'ws'
import { verifyAccessToken } from '../utils/common/auth.js'
import type { JWTPayload } from '../utils/common/auth.js'

export interface WebSocketClient {
  ws: WebSocket
  userId: string
  channels: Set<string>
  connectedAt: Date
}

export interface WebSocketMessage {
  type: string
  payload: any
}

export class WebSocketManager {
  private wss: WebSocketServer | null = null
  private clients: Map<string, WebSocketClient> = new Map()
  private channels: Map<string, Set<string>> = new Map() // channel -> Set of client IDs

  /**
   * Initialize WebSocket server
   */
  initialize(server: any, path: string = '/ws'): void {
    this.wss = new WebSocketServer({ server, path })

    this.wss.on('connection', (ws: WebSocket, req) => {
      this.handleConnection(ws, req)
    })

    console.log(`WebSocket server initialized on path: ${path}`)
  }

  /**
   * Handle new WebSocket connection
   */
  private async handleConnection(ws: WebSocket, req: any): Promise<void> {
    let clientId: string | null = null
    let userId: string | null = null

    try {
      // Extract token from query string or Authorization header
      const url = new URL(req.url || '', `http://${req.headers.host}`)
      const token = url.searchParams.get('token') || req.headers.authorization?.replace('Bearer ', '')

      if (!token) {
        ws.close(1008, 'Authentication required')
        return
      }

      // Verify JWT token
      const payload = verifyAccessToken(token) as JWTPayload
      userId = payload.userId
      clientId = `${userId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

      // Create client
      const client: WebSocketClient = {
        ws,
        userId,
        channels: new Set(),
        connectedAt: new Date(),
      }

      this.clients.set(clientId, client)

      // Send welcome message
      this.sendToClient(clientId, {
        type: 'connected',
        payload: { clientId, userId },
      })

      // Handle messages
      ws.on('message', (data: Buffer) => {
        try {
          const message: WebSocketMessage = JSON.parse(data.toString())
          this.handleMessage(clientId!, message)
        } catch (error) {
          console.error('Error parsing WebSocket message:', error)
          this.sendToClient(clientId!, {
            type: 'error',
            payload: { message: 'Invalid message format' },
          })
        }
      })

      // Handle disconnect
      ws.on('close', () => {
        this.handleDisconnect(clientId!)
      })

      // Handle errors
      ws.on('error', (error) => {
        console.error('WebSocket error:', error)
        this.handleDisconnect(clientId!)
      })
    } catch (error) {
      console.error('WebSocket connection error:', error)
      ws.close(1008, 'Authentication failed')
    }
  }

  /**
   * Handle incoming message from client
   */
  private handleMessage(clientId: string, message: WebSocketMessage): void {
    const client = this.clients.get(clientId)
    if (!client) {
      return
    }

    switch (message.type) {
      case 'subscribe':
        this.handleSubscribe(clientId, message.payload.channel)
        break

      case 'unsubscribe':
        this.handleUnsubscribe(clientId, message.payload.channel)
        break

      default:
        this.sendToClient(clientId, {
          type: 'error',
          payload: { message: `Unknown message type: ${message.type}` },
        })
    }
  }

  /**
   * Subscribe client to a channel
   */
  private handleSubscribe(clientId: string, channel: string): void {
    const client = this.clients.get(clientId)
    if (!client) {
      return
    }

    client.channels.add(channel)

    if (!this.channels.has(channel)) {
      this.channels.set(channel, new Set())
    }
    this.channels.get(channel)!.add(clientId)

    this.sendToClient(clientId, {
      type: 'subscribed',
      payload: { channel },
    })
  }

  /**
   * Unsubscribe client from a channel
   */
  private handleUnsubscribe(clientId: string, channel: string): void {
    const client = this.clients.get(clientId)
    if (!client) {
      return
    }

    client.channels.delete(channel)
    this.channels.get(channel)?.delete(clientId)

    this.sendToClient(clientId, {
      type: 'unsubscribed',
      payload: { channel },
    })
  }

  /**
   * Handle client disconnect
   */
  private handleDisconnect(clientId: string): void {
    const client = this.clients.get(clientId)
    if (!client) {
      return
    }

    // Remove from all channels
    for (const channel of client.channels) {
      this.channels.get(channel)?.delete(clientId)
    }

    this.clients.delete(clientId)
  }

  /**
   * Send message to a specific client
   */
  private sendToClient(clientId: string, message: WebSocketMessage): void {
    const client = this.clients.get(clientId)
    if (!client || client.ws.readyState !== WebSocket.OPEN) {
      return
    }

    try {
      client.ws.send(JSON.stringify(message))
    } catch (error) {
      console.error('Error sending message to client:', error)
    }
  }

  /**
   * Broadcast message to all clients in a channel
   */
  broadcast(channel: string, message: WebSocketMessage): void {
    const channelClients = this.channels.get(channel)
    if (!channelClients) {
      return
    }

    for (const clientId of channelClients) {
      this.sendToClient(clientId, message)
    }
  }

  /**
   * Send message to a specific user (all their connections)
   */
  sendToUser(userId: string, message: WebSocketMessage): void {
    for (const [clientId, client] of this.clients.entries()) {
      if (client.userId === userId) {
        this.sendToClient(clientId, message)
      }
    }
  }

  /**
   * Get connected clients count
   */
  getConnectedCount(): number {
    return this.clients.size
  }

  /**
   * Get clients in a channel
   */
  getChannelClients(channel: string): number {
    return this.channels.get(channel)?.size || 0
  }
}

// Singleton instance
export const wsManager = new WebSocketManager()
