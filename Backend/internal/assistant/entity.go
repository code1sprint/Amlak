package assistant

import "time"

const (
	threadsCollection  = "assistant_threads"
	messagesCollection = "assistant_messages"
	actionsCollection  = "assistant_actions"

	RoleUser      = "user"
	RoleAssistant = "assistant"
	RoleTool      = "tool"
	RoleSystem    = "system"

	ActionStatusPending   = "PENDING"
	ActionStatusExecuted  = "EXECUTED"
	ActionStatusCancelled = "CANCELLED"
	ActionStatusFailed    = "FAILED"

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
	Actions    []ActionProposal
	Model      string
	CreatedAt  time.Time
}

// ActionField is a human-readable key/value pair shown in an action confirmation card.
type ActionField struct {
	Label string `json:"label" bson:"label"`
	Value string `json:"value" bson:"value"`
}

// ActionProposal represents a pending or completed Human-in-the-Loop CRM mutation.
type ActionProposal struct {
	ID         string         `json:"id" bson:"-"`
	ThreadID   string         `json:"threadId" bson:"threadId"`
	MessageID  string         `json:"messageId" bson:"messageId"`
	UserID     string         `json:"userId" bson:"userId"`
	ToolName   string         `json:"toolName" bson:"toolName"`
	Operation  string         `json:"operation" bson:"operation"`
	EntityType string         `json:"entityType" bson:"entityType"`
	EntityID   string         `json:"entityId,omitempty" bson:"entityId,omitempty"`
	Title      string         `json:"title" bson:"title"`
	Summary    string         `json:"summary" bson:"summary"`
	Fields     []ActionField  `json:"fields,omitempty" bson:"fields,omitempty"`
	Payload    map[string]any `json:"-" bson:"payload,omitempty"`
	Status     string         `json:"status" bson:"status"`
	Error      string         `json:"error,omitempty" bson:"error,omitempty"`
	Citation   *Citation      `json:"citation,omitempty" bson:"citation,omitempty"`
	CreatedAt  time.Time      `json:"createdAt" bson:"createdAt"`
	UpdatedAt  time.Time      `json:"updatedAt" bson:"updatedAt"`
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
