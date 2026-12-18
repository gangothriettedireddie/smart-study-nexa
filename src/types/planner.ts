export type TopicPriority = 'critical' | 'high' | 'medium' | 'low';

export type TopicStatus = 'pending' | 'in_progress' | 'completed';

export type SubjectColor = 'blue' | 'emerald' | 'amber' | 'rose' | 'violet' | 'cyan';

export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface StudyTopic {
  id: string;
  title: string;
  estimatedHours: number;
  priority: TopicPriority;
  status: TopicStatus;
  notes?: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  examDate: string; // YYYY-MM-DD
  difficulty: 1 | 2 | 3 | 4 | 5;
  color: SubjectColor;
  topics: StudyTopic[];
}

export interface StudentProfile {
  name: string;
  program: string;
  goal: string;
  planStartDate: string; // YYYY-MM-DD
}

export interface AvailabilityConfig {
  dailyHours: Record<DayOfWeek, number>;
  preferredStartTime: string; // HH:MM
  sessionDurationMinutes: 45 | 60 | 90 | 120;
  breakMinutes: 0 | 10 | 15 | 20;
  reserveExamEveRevision: boolean;
  interleaveSubjects: boolean;
}

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  durationHours: number;
  subjectId: string;
  subjectName: string;
  subjectColor: SubjectColor;
  topicId: string;
  topicTitle: string;
  partLabel?: string;
  priority: TopicPriority;
  priorityScore: number;
  reason: string;
  isRevision?: boolean;
  completed: boolean;
  examDate: string;
}

export interface DaySchedule {
  date: string; // YYYY-MM-DD
  dayOfWeek: DayOfWeek;
  dayLabel: string;
  shortDateLabel: string;
  availableHours: number;
  scheduledHours: number;
  examsOnThisDay: {
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    color: SubjectColor;
  }[];
  sessions: StudySession[];
}

export interface PrioritizedTopicItem {
  topicId: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  subjectColor: SubjectColor;
  topicTitle: string;
  examDate: string;
  daysUntilExam: number;
  priority: TopicPriority;
  status: TopicStatus;
  estimatedHours: number;
  score: number;
}

export interface UnscheduledTopicWarning {
  subjectName: string;
  topicTitle: string;
  remainingHours: number;
  reason: string;
}

export interface SubjectCapacityWarning {
  subjectName: string;
  examDate: string;
  neededHours: number;
  scheduledHours: number;
  deficitHours: number;
}

export interface ScheduleReport {
  generatedAt: string;
  startDate: string;
  endDate: string;
  totalAvailableHours: number;
  totalNeededHours: number;
  totalScheduledHours: number;
  days: DaySchedule[];
  prioritizedQueue: PrioritizedTopicItem[];
  unscheduledTopics: UnscheduledTopicWarning[];
  subjectCapacityWarnings: SubjectCapacityWarning[];
}

export type ActiveTab = 'overview' | 'subjects' | 'availability' | 'timetable';
