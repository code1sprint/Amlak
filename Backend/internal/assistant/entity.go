package assistant

import "time"

const (
	threadsCollection  = "assistant_threads"
	messagesCollection = "assistant_messages"

	RoleUser      = "user"
	RoleAssistant = "assistant"
	RoleTool      = "tool"
	RoleSystem    = "system"

	MaxToolRounds     = 4
	MaxToolResultRows = 10
	MaxUserMessageLen = 4000
	MaxHistoryMsgs    = 40
)

// Thread is a per-user chat conversation.
type Thread struct {
	ID        string
	UserID    string
	Title     string
	CreatedAt time.Time
	UpdatedAt time.Time
}

// Message is one stored turn (user / assistant / tool).
type Message struct {
	ID         string
	ThreadID   string
	UserID     string
	Role       string
	Content    string
	ToolCallID string
	Name       string
	ToolCalls  []StoredToolCall
	Citations  []Citation
	Model      string
	CreatedAt  time.Time
}

// StoredToolCall mirrors OpenAI tool_calls for history replay.
type StoredToolCall struct {
	ID        string `json:"id" bson:"id"`
	Name      string `json:"name" bson:"name"`
	Arguments string `json:"arguments" bson:"arguments"`
}

// Citation links an answer to a CRM record.
type Citation struct {
	EntityType string `json:"entityType"`
	EntityID   string `json:"entityId"`
	Label      string `json:"label"`
	Href       string `json:"href"`
}
