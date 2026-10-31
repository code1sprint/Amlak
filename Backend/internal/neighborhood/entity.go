package neighborhood

import (
	"time"

	"go.mongodb.org/mongo-driver/bson/primitive"
)

type Neighborhood struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	City      string    `json:"city"`
	CreatedBy string    `json:"createdBy,omitempty"`
	CreatedAt time.Time `json:"createdAt"`
}

type neighborhoodDoc struct {
	ID        primitive.ObjectID `bson:"_id,omitempty"`
	Name      string             `bson:"name"`
	City      string             `bson:"city"`
	CreatedBy string             `bson:"createdBy,omitempty"`
	CreatedAt time.Time          `bson:"createdAt"`
}
