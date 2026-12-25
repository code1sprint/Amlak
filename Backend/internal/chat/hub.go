package chat

import (
	"context"
	"encoding/json"
	"sync"
	"time"

	"github.com/gorilla/websocket"
	"github.com/redis/go-redis/v9"
	"github.com/soheil/amlak/backend/pkg/database"
	"go.uber.org/zap"
)

const (
	redisChatChannel = "amlak:chat:events"
	presenceKeyTTL   = 60 * time.Second
	writeWait        = 10 * time.Second
	pongWait         = 60 * time.Second
	pingPeriod       = 25 * time.Second
	maxMessageSize   = 65536
)

type EventType string

const (
	EventNewMessage          EventType = "new_message"
	EventUserTyping          EventType = "user_typing"
	EventMessagesRead        EventType = "messages_read"
	EventUserPresence        EventType = "user_presence"
	EventMessageEdited       EventType = "message_edited"
	EventMessageDeleted      EventType = "message_deleted"
	EventMessageReaction     EventType = "message_reaction"
	EventConversationUpdated EventType = "conversation_updated"
	EventConversationDeleted EventType = "conversation_deleted"
)

type WSEvent struct {
	Type           EventType   `json:"type"`
	ConversationID string      `json:"conversationId,omitempty"`
	TargetUserIDs  []string    `json:"targetUserIds,omitempty"` // If empty, broadcast to participants
	Payload        interface{} `json:"payload"`
}

type Client struct {
	Hub      *Hub
	Conn     *websocket.Conn
	UserID   string
	Role     string
	Send     chan []byte
	isClosed bool
	mu       sync.Mutex
}

type Hub struct {
	clients    map[string]map[*Client]bool // userID -> set of clients
	register   chan *Client
	unregister chan *Client
	broadcast  chan *WSEvent
	redis      *redis.Client
	log        *zap.Logger
	mu         sync.RWMutex
	stop       chan struct{}
}

func NewHub(redisDB *database.Redis, log *zap.Logger) *Hub {
	var rc *redis.Client
	if redisDB != nil {
		rc = redisDB.Client
	}
	return &Hub{
		clients:    make(map[string]map[*Client]bool),
		register:   make(chan *Client),
		unregister: make(chan *Client),
		broadcast:  make(chan *WSEvent, 256),
		redis:      rc,
		log:        log,
		stop:       make(chan struct{}),
	}
}

func (h *Hub) Run() {
	if h.redis != nil {
		go h.subscribeRedis()
	}

	for {
		select {
		case <-h.stop:
			return
		case client := <-h.register:
			h.mu.Lock()
			if _, ok := h.clients[client.UserID]; !ok {
				h.clients[client.UserID] = make(map[*Client]bool)
			}
			h.clients[client.UserID][client] = true
			isFirst := len(h.clients[client.UserID]) == 1
			h.mu.Unlock()

			if isFirst {
				h.setPresence(client.UserID, true)
				h.BroadcastPresence(client.UserID, true)
			}

		case client := <-h.unregister:
			h.mu.Lock()
			if conns, ok := h.clients[client.UserID]; ok {
				if _, exists := conns[client]; exists {
					delete(conns, client)
					client.close()
				}
				if len(conns) == 0 {
					delete(h.clients, client.UserID)
					h.mu.Unlock()
					h.setPresence(client.UserID, false)
					h.BroadcastPresence(client.UserID, false)
					continue
				}
			}
			h.mu.Unlock()

		case event := <-h.broadcast:
			h.publishEvent(event)
		}
	}
}

func (h *Hub) Stop() {
	close(h.stop)
	h.mu.Lock()
	defer h.mu.Unlock()
	for _, conns := range h.clients {
		for client := range conns {
			client.close()
		}
	}
}

func (h *Hub) setPresence(userID string, online bool) {
	if h.redis == nil {
		return
	}
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	key := "amlak:presence:" + userID
	if online {
		_ = h.redis.Set(ctx, key, "1", presenceKeyTTL).Err()
	} else {
		_ = h.redis.Del(ctx, key).Err()
	}
}

func (h *Hub) KeepPresenceAlive(userID string) {
	if h.redis == nil {
		return
	}
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	_ = h.redis.Expire(ctx, "amlak:presence:"+userID, presenceKeyTTL).Err()
}

func (h *Hub) IsUserOnline(userID string) bool {
	h.mu.RLock()
	if conns, ok := h.clients[userID]; ok && len(conns) > 0 {
		h.mu.RUnlock()
		return true
	}
	h.mu.RUnlock()

	if h.redis != nil {
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
		defer cancel()
		exists, _ := h.redis.Exists(ctx, "amlak:presence:"+userID).Result()
		return exists > 0
	}
	return false
}

func (h *Hub) BroadcastPresence(userID string, online bool) {
	event := &WSEvent{
		Type: EventUserPresence,
		Payload: map[string]interface{}{
			"userId":   userID,
			"isOnline": online,
		},
	}
	h.publishEvent(event)
}

func (h *Hub) Broadcast(event *WSEvent) {
	h.broadcast <- event
}

func (h *Hub) publishEvent(event *WSEvent) {
	data, err := json.Marshal(event)
	if err != nil {
		h.log.Error("failed to marshal ws event", zap.Error(err))
		return
	}

	if h.redis != nil {
		ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
		defer cancel()
		_ = h.redis.Publish(ctx, redisChatChannel, data).Err()
	} else {
		h.dispatchLocal(event, data)
	}
}

func (h *Hub) subscribeRedis() {
	pubsub := h.redis.Subscribe(context.Background(), redisChatChannel)
	defer pubsub.Close()
	ch := pubsub.Channel()

	for msg := range ch {
		var event WSEvent
		if err := json.Unmarshal([]byte(msg.Payload), &event); err != nil {
			continue
		}
		h.dispatchLocal(&event, []byte(msg.Payload))
	}
}

func (h *Hub) dispatchLocal(event *WSEvent, rawJSON []byte) {
	h.mu.RLock()
	defer h.mu.RUnlock()

	// If specific targets specified
	if len(event.TargetUserIDs) > 0 {
		for _, targetID := range event.TargetUserIDs {
			if conns, ok := h.clients[targetID]; ok {
				for c := range conns {
					c.trySend(rawJSON)
				}
			}
		}
		return
	}

	// Otherwise broadcast to all connected clients
	for _, conns := range h.clients {
		for c := range conns {
			c.trySend(rawJSON)
		}
	}
}

func (c *Client) trySend(msg []byte) {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.isClosed {
		return
	}
	select {
	case c.Send <- msg:
	default:
		// Channel full, drop or close
	}
}

func (c *Client) close() {
	c.mu.Lock()
	defer c.mu.Unlock()
	if !c.isClosed {
		c.isClosed = true
		close(c.Send)
		_ = c.Conn.Close()
	}
}

func (c *Client) ReadPump() {
	defer func() {
		c.Hub.unregister <- c
	}()

	c.Conn.SetReadLimit(maxMessageSize)
	_ = c.Conn.SetReadDeadline(time.Now().Add(pongWait))
	c.Conn.SetPongHandler(func(string) error {
		_ = c.Conn.SetReadDeadline(time.Now().Add(pongWait))
		c.Hub.KeepPresenceAlive(c.UserID)
		return nil
	})

	for {
		_, message, err := c.Conn.ReadMessage()
		if err != nil {
			break
		}
		// Process incoming client action (e.g. typing)
		var action struct {
			Action         string `json:"action"`
			ConversationID string `json:"conversationId"`
		}
		if err := json.Unmarshal(message, &action); err == nil {
			if action.Action == "typing" && action.ConversationID != "" {
				c.Hub.Broadcast(&WSEvent{
					Type:           EventUserTyping,
					ConversationID: action.ConversationID,
					Payload: map[string]interface{}{
						"conversationId": action.ConversationID,
						"userId":         c.UserID,
					},
				})
			}
		}
	}
}

func (c *Client) WritePump() {
	ticker := time.NewTicker(pingPeriod)
	defer func() {
		ticker.Stop()
		c.close()
	}()

	for {
		select {
		case message, ok := <-c.Send:
			_ = c.Conn.SetWriteDeadline(time.Now().Add(writeWait))
			if !ok {
				_ = c.Conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			w, err := c.Conn.NextWriter(websocket.TextMessage)
			if err != nil {
				return
			}
			_, _ = w.Write(message)
			if err := w.Close(); err != nil {
				return
			}

		case <-ticker.C:
			_ = c.Conn.SetWriteDeadline(time.Now().Add(writeWait))
			if err := c.Conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
			c.Hub.KeepPresenceAlive(c.UserID)
		}
	}
}
