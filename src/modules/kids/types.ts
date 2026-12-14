export interface KidChild {
  id: number;
  name: string;
  photo_url?: string;
  level: string;
  section: string;
}

export type KidsLevel = 1 | 2 | 3 | 4 | 5 | 6;

export interface KidsGameQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface KidsGame {
  id: string;
  level: KidsLevel;
  title: string;
  skill: string;
  questions: KidsGameQuestion[];
}

export interface KidsStoryQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface KidsStory {
  id: string;
  level: KidsLevel;
  title: string;
  theme: string;
  text: string;
  questions: KidsStoryQuestion[];
}
