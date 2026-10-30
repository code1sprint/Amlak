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

type MessageResponse struct {
	ID        string             `json:"id"`
	ThreadID  string             `json:"threadId"`
	Role      string             `json:"role"`
	Content   string             `json:"content"`
	Citations []CitationResponse `json:"citations,omitempty"`
	ToolCalls []ToolCallResponse `json:"toolCalls,omitempty"`
	Model     string             `json:"model,omitempty"`
	CreatedAt string             `json:"createdAt"`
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
	return out
}

const timeRFC3339 = "2006-01-02T15:04:05Z07:00"

type TranscribeAudioRequest struct {
	AudioBase64 string `json:"audioBase64" validate:"required"`
	Format      string `json:"format" validate:"omitempty,max=20"`
	Prompt      string `json:"prompt" validate:"omitempty,max=1000"`
}

type TranscribeAudioResponse struct {
	Text string `json:"text"`
}

type SynthesizeSpeechRequest struct {
	Text  string `json:"text" validate:"required,min=1,max=4000"`
	Voice string `json:"voice" validate:"omitempty,max=50"`
}

type SynthesizeSpeechResponse struct {
	AudioBase64 string `json:"audioBase64"`
	Format      string `json:"format"`
}
