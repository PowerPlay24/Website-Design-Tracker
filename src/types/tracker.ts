export interface UserItem {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "STAF" | "PEMESAN";
}

export interface TaskLogItem {
  id: string;
  round: number;
  action: string;
  note: string | null;
  createdAt: string;
  user?: {
    id: string;
    name: string;
    role: string;
  };
}

export interface TaskItem {
  id: string;
  title: string;
  brief: string;
  deadline: string;
  status: string;
  currentRound: number;
  linkDesign: string | null;
  assigneeId: string | null;
  adminReviewed: boolean;
  pemesanReviewed: boolean;
  adminApproved: boolean;
  pemesanApproved: boolean;
  assigner?: {
    id: string;
    name: string;
  };
  pemesan?: {
    id: string;
    name: string;
  };
  assignee?: {
    id: string;
    name: string;
  } | null;
  logs?: TaskLogItem[];
}
