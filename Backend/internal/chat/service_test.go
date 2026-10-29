package chat

import (
	"testing"
)

func TestCanAccessConversation(t *testing.T) {
	s := &service{}

	directConv := &Conversation{
		Type:         ConvTypeDirect,
		Participants: []string{"user1", "user2"},
	}

	if !s.canAccessConversation(directConv, "user1", "CONSULTANT") {
		t.Errorf("expected user1 to have access to directConv")
	}
	if s.canAccessConversation(directConv, "user3", "CONSULTANT") {
		t.Errorf("expected user3 to NOT have access to directConv")
	}

	channel := &Conversation{
		Type:         ConvTypeChannel,
		AllowedRoles: []string{"SUPER_ADMIN", "MANAGER"},
		Participants: []string{"creator"},
	}

	// Super Admin always allowed
	if !s.canAccessConversation(channel, "random_user", "SUPER_ADMIN") {
		t.Errorf("expected SUPER_ADMIN to have access to channel")
	}
	// Manager allowed
	if !s.canAccessConversation(channel, "mgr_user", "MANAGER") {
		t.Errorf("expected MANAGER to have access to channel")
	}
	// Consultant disallowed
	if s.canAccessConversation(channel, "cons_user", "CONSULTANT") {
		t.Errorf("expected CONSULTANT to NOT have access to channel")
	}

	// Public channel (AllowedRoles empty)
	openChannel := &Conversation{
		Type:         ConvTypeChannel,
		AllowedRoles: []string{},
	}
	if !s.canAccessConversation(openChannel, "cons_user", "CONSULTANT") {
		t.Errorf("expected CONSULTANT to have access to open channel")
	}
}

func applyToggleReaction(existing []MessageReaction, userID, emoji string) []MessageReaction {
	alreadyHadSameEmoji := false

	var updatedReactions []MessageReaction
	for _, rx := range existing {
		var newUserIDs []string
		for _, u := range rx.UserIDs {
			if u == userID {
				if rx.Emoji == emoji {
					alreadyHadSameEmoji = true
				}
			} else {
				newUserIDs = append(newUserIDs, u)
			}
		}

		if len(newUserIDs) > 0 {
			rx.UserIDs = newUserIDs
			updatedReactions = append(updatedReactions, rx)
		}
	}

	if !alreadyHadSameEmoji {
		found := false
		for i, rx := range updatedReactions {
			if rx.Emoji == emoji {
				updatedReactions[i].UserIDs = append(updatedReactions[i].UserIDs, userID)
				found = true
				break
			}
		}
		if !found {
			updatedReactions = append(updatedReactions, MessageReaction{
				Emoji:   emoji,
				UserIDs: []string{userID},
			})
		}
	}

	return updatedReactions
}

func TestToggleReactionLogic(t *testing.T) {
	var reactions []MessageReaction

	// 1. User1 reacts with 👍
	reactions = applyToggleReaction(reactions, "user1", "👍")
	if len(reactions) != 1 || reactions[0].Emoji != "👍" || len(reactions[0].UserIDs) != 1 {
		t.Fatalf("expected 1 reaction 👍, got %+v", reactions)
	}

	// 2. User1 reacts with ❤️ (should REPLACE 👍 with ❤️)
	reactions = applyToggleReaction(reactions, "user1", "❤️")
	if len(reactions) != 1 || reactions[0].Emoji != "❤️" || len(reactions[0].UserIDs) != 1 {
		t.Fatalf("expected 1 reaction ❤️ replacing 👍, got %+v", reactions)
	}

	// 3. User2 reacts with ❤️ (should add user2 to ❤️)
	reactions = applyToggleReaction(reactions, "user2", "❤️")
	if len(reactions) != 1 || reactions[0].Emoji != "❤️" || len(reactions[0].UserIDs) != 2 {
		t.Fatalf("expected 2 users on ❤️, got %+v", reactions)
	}

	// 4. User1 toggles ❤️ again (should remove user1 from ❤️, leaving user2)
	reactions = applyToggleReaction(reactions, "user1", "❤️")
	if len(reactions) != 1 || reactions[0].Emoji != "❤️" || len(reactions[0].UserIDs) != 1 || reactions[0].UserIDs[0] != "user2" {
		t.Fatalf("expected user2 only on ❤️, got %+v", reactions)
	}

	// 5. User2 toggles ❤️ again (should remove reaction completely)
	reactions = applyToggleReaction(reactions, "user2", "❤️")
	if len(reactions) != 0 {
		t.Fatalf("expected 0 reactions, got %+v", reactions)
	}
}
