import {
  AvailabilityConfig,
  DayOfWeek,
  DaySchedule,
  PrioritizedTopicItem,
  ScheduleReport,
  StudentProfile,
  StudySession,
  Subject,
  SubjectCapacityWarning,
  TopicPriority,
  UnscheduledTopicWarning,
} from '../types/planner';
import { addDaysISO } from '../data/presets';

const DAY_KEYS: DayOfWeek[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

const PRIORITY_WEIGHTS: Record<TopicPriority, number> = {
  critical: 42,
  high: 28,
  medium: 16,
  low: 8,
};

export function parseLocalDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function diffDaysISO(fromISO: string, toISO: string): number {
  const a = parseLocalDate(fromISO);
  const b = parseLocalDate(toISO);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

export function getDayOfWeekISO(iso: string): DayOfWeek {
  const dt = parseLocalDate(iso);
  return DAY_KEYS[dt.getDay()];
}

export function formatDayHeader(iso: string): { dayLabel: string; shortDateLabel: string } {
  const dt = parseLocalDate(iso);
  const dayLabel = dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  const shortDateLabel = dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
  return { dayLabel, shortDateLabel };
}

export function formatReadableDate(iso: string): string {
  if (!iso) return 'Not set';
  const dt = parseLocalDate(iso);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function parseTimeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (isNaN(h) ? 9 : h) * 60 + (isNaN(m) ? 0 : m);
}

function minutesToHHMM(totalMinutes: number): string {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function computeTopicPriorityScore(
  subject: Subject,
  estimatedHours: number,
  priority: TopicPriority,
  status: 'pending' | 'in_progress' | 'completed',
  startDate: string
): { score: number; daysUntilExam: number } {
  const daysUntilExam = diffDaysISO(startDate, subject.examDate);

  if (status === 'completed') {
    return { score: 0, daysUntilExam };
  }

  const basePriority = PRIORITY_WEIGHTS[priority];
  const statusBonus = status === 'pending' ? 12 : 8;
  const effectiveDays = Math.max(1, daysUntilExam);
  const examUrgency = Math.min(48, Math.round(48 / Math.sqrt(effectiveDays)));
  const difficultyBonus = subject.difficulty * 3;
  // Slightly favor quick-win or standard topics if everything else is equal
  const sizeAdjustment = estimatedHours <= 2 ? 2 : 0;

  return {
    score: basePriority + statusBonus + examUrgency + difficultyBonus + sizeAdjustment,
    daysUntilExam,
  };
}

interface InternalTopicWork {
  topicId: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  subjectColor: Subject['color'];
  topicTitle: string;
  examDate: string;
  priority: TopicPriority;
  status: 'pending' | 'in_progress' | 'completed';
  totalHours: number;
  remainingHours: number;
  score: number;
  daysUntilExam: number;
  partCount: number;
  totalParts: number;
}

export function generatePersonalizedSchedule(
  profile: StudentProfile,
  subjects: Subject[],
  availability: AvailabilityConfig
): ScheduleReport {
  const startDate = profile.planStartDate;
  const sessionLengthHours = availability.sessionDurationMinutes / 60;

  // Build prioritized queue of all non-completed topics
  const prioritizedQueue: PrioritizedTopicItem[] = [];
  const workItems: InternalTopicWork[] = [];

  for (const subject of subjects) {
    for (const topic of subject.topics) {
      if (topic.status === 'completed' || topic.estimatedHours <= 0) {
        continue;
      }
      const { score, daysUntilExam } = computeTopicPriorityScore(
        subject,
        topic.estimatedHours,
        topic.priority,
        topic.status,
        startDate
      );

      prioritizedQueue.push({
        topicId: topic.id,
        subjectId: subject.id,
        subjectName: subject.name,
        subjectCode: subject.code,
        subjectColor: subject.color,
        topicTitle: topic.title,
        examDate: subject.examDate,
        daysUntilExam,
        priority: topic.priority,
        status: topic.status,
        estimatedHours: topic.estimatedHours,
        score,
      });

      const estimatedParts = Math.max(1, Math.ceil(topic.estimatedHours / sessionLengthHours));
      workItems.push({
        topicId: topic.id,
        subjectId: subject.id,
        subjectName: subject.name,
        subjectCode: subject.code,
        subjectColor: subject.color,
        topicTitle: topic.title,
        examDate: subject.examDate,
        priority: topic.priority,
        status: topic.status,
        totalHours: topic.estimatedHours,
        remainingHours: topic.estimatedHours,
        score,
        daysUntilExam,
        partCount: 0,
        totalParts: estimatedParts,
      });
    }
  }

  prioritizedQueue.sort((a, b) => b.score - a.score || a.daysUntilExam - b.daysUntilExam);
  workItems.sort((a, b) => b.score - a.score || a.daysUntilExam - b.daysUntilExam);

  // Determine schedule horizon (from startDate to latest examDate or at least 7 days)
  const futureExamDates = subjects
    .map((s) => s.examDate)
    .filter((d) => Boolean(d) && diffDaysISO(startDate, d) >= 0)
    .sort();

  const latestExamDate =
    futureExamDates.length > 0 ? futureExamDates[futureExamDates.length - 1] : addDaysISO(startDate, 6);

  const horizonDays = Math.min(45, Math.max(7, diffDaysISO(startDate, latestExamDate) + 1));
  const endDate = addDaysISO(startDate, horizonDays - 1);

  const days: DaySchedule[] = [];
  let totalAvailableHours = 0;
  let totalScheduledHours = 0;

  // Map subjects needing exam-eve revision
  const revisionBooked = new Set<string>();

  for (let offset = 0; offset < horizonDays; offset++) {
    const dateISO = addDaysISO(startDate, offset);
    const dow = getDayOfWeekISO(dateISO);
    const dayCapacity = Math.max(0, availability.dailyHours[dow] ?? 0);
    const { dayLabel, shortDateLabel } = formatDayHeader(dateISO);

    const examsOnThisDay = subjects
      .filter((s) => s.examDate === dateISO)
      .map((s) => ({
        subjectId: s.id,
        subjectName: s.name,
        subjectCode: s.code,
        color: s.color,
      }));

    totalAvailableHours += dayCapacity;

    let remainingDayHours = dayCapacity;
    let cursorMinutes = parseTimeToMinutes(availability.preferredStartTime);
    const sessions: StudySession[] = [];
    let lastSubjectId: string | null = null;

    // 1. Check if tomorrow is an exam date and reserve an exam-eve revision block
    if (availability.reserveExamEveRevision && remainingDayHours >= 0.75) {
      const tomorrowISO = addDaysISO(dateISO, 1);
      const tomorrowExams = subjects.filter(
        (s) =>
          s.examDate === tomorrowISO &&
          !revisionBooked.has(s.id) &&
          s.topics.some((t) => t.status !== 'completed')
      );

      for (const examSubj of tomorrowExams) {
        if (remainingDayHours < 0.75) break;
        const revDuration = Math.min(1, remainingDayHours, sessionLengthHours);
        const startStr = minutesToHHMM(cursorMinutes);
        const durMins = Math.round(revDuration * 60);
        const endStr = minutesToHHMM(cursorMinutes + durMins);

        sessions.push({
          id: `rev-${dateISO}-${examSubj.id}`,
          date: dateISO,
          startTime: startStr,
          endTime: endStr,
          durationHours: Number(revDuration.toFixed(2)),
          subjectId: examSubj.id,
          subjectName: examSubj.name,
          subjectColor: examSubj.color,
          topicId: `revision-${examSubj.id}`,
          topicTitle: `Exam-Eve Rapid Revision & Practice`,
          priority: 'critical',
          priorityScore: 100,
          reason: `Exam tomorrow (${formatDayHeader(examSubj.examDate).shortDateLabel}) · Dedicated recall block`,
          isRevision: true,
          completed: false,
          examDate: examSubj.examDate,
        });

        revisionBooked.add(examSubj.id);
        remainingDayHours = Number((remainingDayHours - revDuration).toFixed(2));
        totalScheduledHours = Number((totalScheduledHours + revDuration).toFixed(2));
        cursorMinutes += durMins + availability.breakMinutes;
        lastSubjectId = examSubj.id;
      }
    }

    // 2. Fill remaining day capacity with highest-priority pending/in-progress topics
    let guard = 0;
    while (remainingDayHours >= 0.5 && guard < 24) {
      guard++;

      // Eligible items: remainingHours > 0 and exam hasn't passed (if exam is today and offset === 0, allow cramming; otherwise strictly before examDate)
      const eligible = workItems.filter((item) => {
        if (item.remainingHours <= 0.01) return false;
        const daysToExamFromCurrentDay = diffDaysISO(dateISO, item.examDate);
        if (daysToExamFromCurrentDay > 0) return true;
        if (daysToExamFromCurrentDay === 0 && offset === 0) return true;
        return false;
      });

      if (eligible.length === 0) break;

      // Recalculate dynamic urgency relative to current day + pick best candidate
      let chosen = eligible[0];
      if (availability.interleaveSubjects && lastSubjectId && eligible.length > 1) {
        const differentSubjectCandidate = eligible.find(
          (c) => c.subjectId !== lastSubjectId && c.score >= eligible[0].score * 0.65
        );
        if (differentSubjectCandidate) {
          chosen = differentSubjectCandidate;
        }
      }

      const chunkHours = Number(
        Math.min(chosen.remainingHours, sessionLengthHours, remainingDayHours).toFixed(2)
      );
      if (chunkHours < 0.25) break;

      chosen.partCount += 1;
      chosen.remainingHours = Number((chosen.remainingHours - chunkHours).toFixed(2));
      const daysLeftAtSlot = diffDaysISO(dateISO, chosen.examDate);

      const startStr = minutesToHHMM(cursorMinutes);
      const durMins = Math.round(chunkHours * 60);
      const endStr = minutesToHHMM(cursorMinutes + durMins);

      const priorityLabel =
        chosen.priority.charAt(0).toUpperCase() + chosen.priority.slice(1);
      const statusLabel = chosen.status === 'pending' ? 'Pending' : 'In Progress';
      const examTimingText =
        daysLeftAtSlot === 0
          ? 'Exam today'
          : daysLeftAtSlot === 1
          ? 'Exam tomorrow'
          : `Exam in ${daysLeftAtSlot} days`;

      sessions.push({
        id: `sess-${dateISO}-${chosen.topicId}-${chosen.partCount}`,
        date: dateISO,
        startTime: startStr,
        endTime: endStr,
        durationHours: chunkHours,
        subjectId: chosen.subjectId,
        subjectName: chosen.subjectName,
        subjectColor: chosen.subjectColor,
        topicId: chosen.topicId,
        topicTitle: chosen.topicTitle,
        partLabel:
          chosen.totalParts > 1 || chosen.remainingHours > 0
            ? `Part ${chosen.partCount}`
            : undefined,
        priority: chosen.priority,
        priorityScore: chosen.score,
        reason: `${examTimingText} · ${priorityLabel} priority · ${statusLabel}`,
        completed: false,
        examDate: chosen.examDate,
      });

      remainingDayHours = Number((remainingDayHours - chunkHours).toFixed(2));
      totalScheduledHours = Number((totalScheduledHours + chunkHours).toFixed(2));
      cursorMinutes += durMins + availability.breakMinutes;
      lastSubjectId = chosen.subjectId;
    }

    const scheduledForDay = Number(
      sessions.reduce((acc, s) => acc + s.durationHours, 0).toFixed(2)
    );

    days.push({
      date: dateISO,
      dayOfWeek: dow,
      dayLabel,
      shortDateLabel,
      availableHours: dayCapacity,
      scheduledHours: scheduledForDay,
      examsOnThisDay,
      sessions,
    });
  }

  // Gather unscheduled topic warnings
  const unscheduledTopics: UnscheduledTopicWarning[] = workItems
    .filter((w) => w.remainingHours > 0.2)
    .map((w) => {
      const daysUntilExam = diffDaysISO(startDate, w.examDate);
      let reason = 'Insufficient study hours before examination date.';
      if (daysUntilExam < 0) {
        reason = 'Examination date is in the past; reschedule exam date to include.';
      } else if (daysUntilExam === 0) {
        reason = 'Exam is today with limited remaining hours.';
      }
      return {
        subjectName: w.subjectName,
        topicTitle: w.topicTitle,
        remainingHours: Number(w.remainingHours.toFixed(1)),
        reason,
      };
    });

  // Per-subject capacity breakdown
  const subjectCapacityWarnings: SubjectCapacityWarning[] = [];
  for (const subject of subjects) {
    const neededHours = Number(
      subject.topics
        .filter((t) => t.status !== 'completed')
        .reduce((acc, t) => acc + t.estimatedHours, 0)
        .toFixed(1)
    );
    const scheduledSubjHours = Number(
      days
        .flatMap((d) => d.sessions)
        .filter((s) => s.subjectId === subject.id && !s.isRevision)
        .reduce((acc, s) => acc + s.durationHours, 0)
        .toFixed(1)
    );
    if (neededHours - scheduledSubjHours > 0.25) {
      subjectCapacityWarnings.push({
        subjectName: subject.name,
        examDate: subject.examDate,
        neededHours,
        scheduledHours: scheduledSubjHours,
        deficitHours: Number((neededHours - scheduledSubjHours).toFixed(1)),
      });
    }
  }

  const totalNeededHours = Number(
    workItems.reduce((acc, w) => acc + w.totalHours, 0).toFixed(1)
  );

  return {
    generatedAt: new Date().toISOString(),
    startDate,
    endDate,
    totalAvailableHours: Number(totalAvailableHours.toFixed(1)),
    totalNeededHours,
    totalScheduledHours: Number(totalScheduledHours.toFixed(1)),
    days,
    prioritizedQueue,
    unscheduledTopics,
    subjectCapacityWarnings,
  };
}
