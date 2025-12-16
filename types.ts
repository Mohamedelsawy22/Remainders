export interface Theme {
  id: string;
  name: string;
  itemEmoji: string;
  groupEmoji: string;
  itemName: string; // plural
  groupName: string; // plural
  bgColor: string;
  accentColor: string;
}

export interface LevelConfig {
  dividend: number;
  divisor: number;
  difficulty: 'easy' | 'medium' | 'hard';
}

export interface GameState {
  score: number;
  currentLevelIndex: number;
  itemsInPool: number;
  itemsInGroups: number[]; // Array of counts per group
  isLevelComplete: boolean;
  feedback: string | null;
  feedbackType: 'success' | 'error' | 'info';
  theme: Theme;
}

export interface GeminiFeedbackResponse {
  message: string;
  isEncouraging: boolean;
}