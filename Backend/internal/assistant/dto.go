package assistant

type CreateThreadRequest struct {
	Title string `json:"title" validate:"omitempty,max=120"`
}

type SendMessageRequest struct {
	Content string `json:"content" validate:"required,min=1,max=4000"`
}

type ThreadResponse struct {
	ID        string `json:"id"`
	Title     string `json:"title"`
	CreatedAt string `json:"createdAt"`
	UpdatedAt string `json:"updatedAt"`
}

type CitationResponse struct {
	EntityType string `json:"entityType"`
	EntityID   string `json:"entityId"`
	Label      string `json:"label"`
	Href       string `json:"href"`
}

type ToolCallResponse struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	Arguments string `json:"arguments"`
}

type ActionFieldResponse struct {
	Label string `json:"label"`
	Value string `json:"value"`
}

type ActionProposalResponse struct {
	ID         string                `json:"id"`
	ThreadID   string                `json:"threadId"`
	MessageID  string                `json:"messageId"`
	ToolName   string                `json:"toolName"`
	Operation  string                `json:"operation"`
	EntityType string                `json:"entityType"`
	EntityID   string                `json:"entityId,omitempty"`
	Title      string                `json:"title"`
	Summary    string                `json:"summary"`
	Fields     []ActionFieldResponse `json:"fields,omitempty"`
	Status     string                `json:"status"`
	Error      string                `json:"error,omitempty"`
	Citation   *CitationResponse     `json:"citation,omitempty"`
	CreatedAt  string                `json:"createdAt"`
	UpdatedAt  string                `json:"updatedAt"`
}

type MessageResponse struct {
	ID        string                   `json:"id"`
	ThreadID  string                   `json:"threadId"`
	Role      string                   `json:"role"`
	Content   string                   `json:"content"`
	Citations []CitationResponse       `json:"citations,omitempty"`
	ToolCalls []ToolCallResponse       `json:"toolCalls,omitempty"`
	Actions   []ActionProposalResponse `json:"actions,omitempty"`
	Model     string                   `json:"model,omitempty"`
	CreatedAt string                   `json:"createdAt"`
}

type SendMessageResponse struct {
	UserMessage      *MessageResponse `json:"userMessage"`
	AssistantMessage *MessageResponse `json:"assistantMessage"`
}

type ThreadListResponse struct {
	Data []*ThreadResponse `json:"data"`
}

type MessageListResponse struct {
	Data []*MessageResponse `json:"data"`
}

func toThreadResponse(t *Thread) *ThreadResponse {
	if t == nil {
		return nil
	}
	return &ThreadResponse{
		ID:        t.ID,
		Title:     t.Title,
		CreatedAt: t.CreatedAt.UTC().Format(timeRFC3339),
		UpdatedAt: t.UpdatedAt.UTC().Format(timeRFC3339),
	}
}

func toMessageResponse(m *Message) *MessageResponse {
	if m == nil {
		return nil
	}
	out := &MessageResponse{
		ID:        m.ID,
		ThreadID:  m.ThreadID,
		Role:      m.Role,
		Content:   m.Content,
		Model:     m.Model,
		CreatedAt: m.CreatedAt.UTC().Format(timeRFC3339),
	}
	if len(m.Citations) > 0 {
		out.Citations = make([]CitationResponse, 0, len(m.Citations))
		for _, c := range m.Citations {
			out.Citations = append(out.Citations, CitationResponse{
				EntityType: c.EntityType,
				EntityID:   c.EntityID,
				Label:      c.Label,
				Href:       c.Href,
			})
		}
	}
	if len(m.ToolCalls) > 0 {
		out.ToolCalls = make([]ToolCallResponse, 0, len(m.ToolCalls))
		for _, tc := range m.ToolCalls {
			out.ToolCalls = append(out.ToolCalls, ToolCallResponse{
				ID:        tc.ID,
				Name:      tc.Name,
				Arguments: tc.Arguments,
			})
		}
	}
	if len(m.Actions) > 0 {
		out.Actions = make([]ActionProposalResponse, 0, len(m.Actions))
		for i := range m.Actions {
			if resp := toActionProposalResponse(&m.Actions[i]); resp != nil {
				out.Actions = append(out.Actions, *resp)
			}
		}
	}
	return out
}

func toActionProposalResponse(a *ActionProposal) *ActionProposalResponse {
	if a == nil {
		return nil
	}
	var fields []ActionFieldResponse
	for _, f := range a.Fields {
		fields = append(fields, ActionFieldResponse{Label: f.Label, Value: f.Value})
	}
	var cite *CitationResponse
	if a.Citation != nil {
		cite = &CitationResponse{
			EntityType: a.Citation.EntityType,
			EntityID:   a.Citation.EntityID,
			Label:      a.Citation.Label,
			Href:       a.Citation.Href,
		}
	}
	return &ActionProposalResponse{
		ID:         a.ID,
		ThreadID:   a.ThreadID,
		MessageID:  a.MessageID,
		ToolName:   a.ToolName,
		Operation:  a.Operation,
		EntityType: a.EntityType,
		EntityID:   a.EntityID,
		Title:      a.Title,
		Summary:    a.Summary,
		Fields:     fields,
		Status:     a.Status,
		Error:      a.Error,
		Citation:   cite,
		CreatedAt:  a.CreatedAt.UTC().Format(timeRFC3339),
		UpdatedAt:  a.UpdatedAt.UTC().Format(timeRFC3339),
	}
}

const timeRFC3339 = "2006-01-02T15:04:05Z07:00"
