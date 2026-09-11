package permission

func ToResponse(p *Permission) *PermissionResponse {
	if p == nil {
		return nil
	}
	return &PermissionResponse{
		ID:      p.ID,
		Role:    p.Role,
		Module:  p.Module,
		Actions: CloneActions(p.Actions),
	}
}

func ToResponseList(items []*Permission) []*PermissionResponse {
	out := make([]*PermissionResponse, 0, len(items))
	for _, p := range items {
		out = append(out, ToResponse(p))
	}
	return out
}
