export interface User {
  id: string;
  username: string;
  interests: string[];
  contactType: string;
  contactValue: string;
  agreedToShareInChat: string[];
  createdAt: string;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  timestamp: string;
}

export interface MatchRating {
  user: User;
  overlapCount: number;
  overlappingInterests: string[];
  rating: 'Strong' | 'Normal'; // Strong = 3+ overlaps, Normal = 1-2 overlaps
}
