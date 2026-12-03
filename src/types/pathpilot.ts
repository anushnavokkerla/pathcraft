export type AppStep = 1 | 2 | 3;

export interface QuizQuestion {
  id: string;
  emoji: string;
  dimension:
    | 'Maths & Logic'
    | 'Science & Inquiry'
    | 'Creativity & Design'
    | 'People & Leadership'
    | 'Hands-On & Practical'
    | 'Learning Style'
    | 'Problem Solving'
    | 'Future Impact';
  prompt: string;
  helperText: string;
  options: {
    id: string;
    emoji: string;
    label: string;
    detail: string;
  }[];
}

export interface QuizAnswer {
  questionId: string;
  dimension: string;
  question: string;
  selectedOption: string;
  selectedDetail: string;
}

export interface StreamRecommendation {
  id: string;
  emoji: string;
  shortCode: string;
  streamName: string;
  tagline: string;
  fitScore: number;
  whyItFits: string;
  emergingCareer: {
    emoji: string;
    title: string;
    summary: string;
  };
  keySubjects: string[];
}

export interface DayInLifeItem {
  emoji: string;
  label: string;
}

export interface EntranceExam {
  name: string;
  monthChip: string;
  difficulty: number;
  detail: string;
}

export interface DegreeOption {
  degree: string;
  collegeName: string;
  yearsChip: string;
  detail: string;
}

export interface CertificationItem {
  name: string;
  provider: string;
}

export type MilestoneHorizon = 'Now' | '1 Year' | '3 Years' | '5 Years';

export interface RoadmapMilestone {
  id: string;
  horizon: MilestoneHorizon;
  emoji: string;
  title: string;
  nextStep: string;
  detail: string;
}

export interface CareerRoadmap {
  careerTitle: string;
  careerEmoji: string;
  dayInTheLife: DayInLifeItem[];
  intermediateStream: {
    title: string;
    subjects: string[];
    advice: string;
  };
  entranceExams: EntranceExam[];
  degreeOptions: DegreeOption[];
  skillsToLearn: string[];
  certifications: CertificationItem[];
  milestones: RoadmapMilestone[];
}

export type TaskStatus = 'pending' | 'accepted' | 'skipped';

export interface WeeklyTask {
  id: string;
  emoji: string;
  title: string;
  category: 'Free Course' | 'Mini Project' | 'Olympiad / Hackathon' | 'Skill Sprint';
  minutesChip: string;
  description: string;
  resourceHint: string;
  status: TaskStatus;
  completed: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface StreamComparisonSide {
  name: string;
  shortCode: string;
  emoji: string;
  bestFor: string;
  coreSubjects: string[];
  keyExams: string[];
  topCareers: string[];
  timeToJob: string;
  difficultyNote: string;
}

export interface StreamComparisonDifference {
  topic: string;
  sideA: string;
  sideB: string;
}

export interface StreamComparison {
  streamA: StreamComparisonSide;
  streamB: StreamComparisonSide;
  keyDifferences: StreamComparisonDifference[];
  verdict: string;
}

