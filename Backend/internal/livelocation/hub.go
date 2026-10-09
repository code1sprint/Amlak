package livelocation

import (
	"encoding/json"
	"sync"

	"github.com/gorilla/websocket"
)

// Hub manages authenticated WebSocket connections without duplicate sockets per user.
type Hub struct {
	mu      sync.RWMutex
	staff   map[string]*Client // userID -> staff producer
	managers map[string]*Client // userID -> manager subscriber
}

type Client struct {
	UserID  string
	Role    string
	Conn    *websocket.Conn
	Send    chan []byte
	IsManager bool
	hub     *Hub
}

func NewHub() *Hub {
	return &Hub{
		staff:    make(map[string]*Client),
		managers: make(map[string]*Client),
	}
}

func (h *Hub) Register(c *Client) {
	h.mu.Lock()
	c.hub = h
	var toClose []*websocket.Conn
	pushClose := func(conn *websocket.Conn) {
		if conn == nil {
			return
		}
		for _, existing := range toClose {
			if existing == conn {
				return
			}
		}
		toClose = append(toClose, conn)
	}
	// Managers also produce their own location when enabled, so keep them in
	// both maps (one socket serves presence subscribe + location publish).
	if c.IsManager {
		if old, ok := h.managers[c.UserID]; ok && old != c {
			pushClose(old.Conn)
		}
		h.managers[c.UserID] = c
	}
	if old, ok := h.staff[c.UserID]; ok && old != c {
		pushClose(old.Conn)
	}
	h.staff[c.UserID] = c
	h.mu.Unlock()
	// Close outside the lock — WritePump defer Unregister also needs this mutex.
	for _, conn := range toClose {
		_ = conn.Close()
	}
}

func (h *Hub) Unregister(c *Client) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if cur, ok := h.managers[c.UserID]; ok && cur == c {
		delete(h.managers, c.UserID)
	}
	if cur, ok := h.staff[c.UserID]; ok && cur == c {
		delete(h.staff, c.UserID)
	}
}

func (h *Hub) BroadcastPresence(p Presence) {
	msg, err := json.Marshal(map[string]any{
		"type": "presence",
		"data": p,
	})
	if err != nil {
		return
	}
	h.mu.RLock()
	defer h.mu.RUnlock()
	for _, c := range h.managers {
		select {
		case c.Send <- msg:
		default:
			// drop if slow — avoid blocking producers
		}
	}
}

func (h *Hub) HasStaffConnection(userID string) bool {
	h.mu.RLock()
	defer h.mu.RUnlock()
	_, ok := h.staff[userID]
	return ok
}

func (c *Client) WritePump() {
	defer func() {
		c.hub.Unregister(c)
		_ = c.Conn.Close()
	}()
	for msg := range c.Send {
		if err := c.Conn.WriteMessage(websocket.TextMessage, msg); err != nil {
			return
		}
	}
}
