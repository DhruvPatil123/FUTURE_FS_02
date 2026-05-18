export type LeadStatus = "new" | "contacted" | "qualified" | "converted" | "lost";

export interface AIScore {
  score: number;
  priority: "Low" | "Medium" | "High";
  reasoning: string;
}

export interface Lead {
  id: string;
  name: string;
  email: string;
  phone?: string;
  status: LeadStatus;
  source: string;
  createdAt: any;
  updatedAt: any;
  ownerId: string;
  aiScore?: AIScore;
}

export interface Note {
  id: string;
  content: string;
  createdAt: any;
  authorId: string;
  authorName: string;
}

export interface Task {
  id: string;
  title: string;
  status: "pending" | "completed";
  dueDate?: any;
  createdAt: any;
}
