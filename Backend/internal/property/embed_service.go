package property

import (
	"context"
	"strings"
	"time"

	"github.com/soheil/amlak/backend/internal/user"
	"github.com/soheil/amlak/backend/pkg/errormap"
	"github.com/soheil/amlak/backend/pkg/requestctx"
)

// BackfillEmbeddingsRequest controls admin embedding recompute.
type BackfillEmbeddingsRequest struct {
	Limit int  `json:"limit"`
	Force bool `json:"force"`
}

// BackfillEmbeddingsResponse summarizes a backfill run.
type BackfillEmbeddingsResponse struct {
	Attempted int    `json:"attempted"`
	Updated   int    `json:"updated"`
	Skipped   int    `json:"skipped"`
	Model     string `json:"model"`
	Error     string `json:"error,omitempty"`
}

func (s *service) SetEmbedder(e Embedder) {
	s.embedder = e
}

func (s *service) maybeRefreshEmbedding(p *Property) {
	if s == nil || s.embedder == nil || p == nil || strings.TrimSpace(p.ID) == "" {
		return
	}
	id := p.ID
	text := BuildEmbedText(p)
	if strings.TrimSpace(text) == "" {
		return
	}
	go func() {
		ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
		defer cancel()
		vecs, model, err := s.embedder.Embed(ctx, []string{text})
		if err != nil || len(vecs) != 1 || len(vecs[0]) == 0 {
			return
		}
		if model == "" {
			model = DefaultEmbeddingModel
		}
		_ = s.repo.UpdateEmbedding(ctx, id, vecs[0], model, time.Now().UTC())
	}()
}

// BackfillEmbeddings recomputes embeddings for a batch of properties (admin).
func (s *service) BackfillEmbeddings(ctx context.Context, req BackfillEmbeddingsRequest) (*BackfillEmbeddingsResponse, error) {
	role := requestctx.UserRole(ctx)
	if role != user.RoleSuperAdmin && role != user.RoleManager {
		return nil, errormap.New(403, "embedding backfill requires manager", errormap.ErrForbidden)
	}
	if s.embedder == nil {
		return nil, errormap.New(503, "AI embedder not configured (set AI_SERVICE_URL)", errormap.ErrInternal)
	}
	limit := req.Limit
	if limit < 1 {
		limit = 50
	}
	items, err := s.repo.ListForEmbeddingBackfill(ctx, limit, req.Force)
	if err != nil {
		return nil, err
	}
	out := &BackfillEmbeddingsResponse{
		Attempted: len(items),
		Model:     DefaultEmbeddingModel,
	}
	if len(items) == 0 {
		return out, nil
	}

	texts := make([]string, len(items))
	for i, p := range items {
		texts[i] = BuildEmbedText(p)
	}
	// Batch in chunks of 16 to keep sidecar payloads small.
	const chunk = 16
	for start := 0; start < len(items); start += chunk {
		end := start + chunk
		if end > len(items) {
			end = len(items)
		}
		batchItems := items[start:end]
		batchTexts := texts[start:end]
		// Skip empty texts.
		var idxs []int
		var send []string
		for i, t := range batchTexts {
			if strings.TrimSpace(t) == "" {
				out.Skipped++
				continue
			}
			idxs = append(idxs, i)
			send = append(send, t)
		}
		if len(send) == 0 {
			continue
		}
		vecs, model, err := s.embedder.Embed(ctx, send)
		if err != nil {
			out.Error = err.Error()
			return out, nil
		}
		if model != "" {
			out.Model = model
		}
		for j, localIdx := range idxs {
			p := batchItems[localIdx]
			if j >= len(vecs) || len(vecs[j]) == 0 {
				out.Skipped++
				continue
			}
			if err := s.repo.UpdateEmbedding(ctx, p.ID, vecs[j], out.Model, time.Now().UTC()); err != nil {
				out.Skipped++
				continue
			}
			out.Updated++
		}
	}
	return out, nil
}
