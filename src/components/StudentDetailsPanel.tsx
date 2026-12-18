import React from 'react';
import { Calendar, Clock, GraduationCap, Target } from 'lucide-react';
import { AvailabilityConfig, StudentProfile, Subject } from '../types/planner';
import { diffDaysISO, formatReadableDate } from '../utils/scheduler';

interface StudentDetailsPanelProps {
  profile: StudentProfile;
  onChangeProfile: (next: StudentProfile) => void;
  subjects: Subject[];
  availability: AvailabilityConfig;
  compact?: boolean;
}

export const StudentDetailsPanel: React.FC<StudentDetailsPanelProps> = ({
  profile,
  onChangeProfile,
  subjects,
  availability,
  compact = false,
}) => {
  const weeklyHours = Number(
    Object.values(availability.dailyHours)
      .reduce((acc, h) => acc + h, 0)
      .toFixed(1)
  );

  const allTopics = subjects.flatMap((s) => s.topics);
  const pendingTopicsCount = allTopics.filter((t) => t.status !== 'completed').length;
  const completedTopicsCount = allTopics.filter((t) => t.status === 'completed').length;
  const totalPendingHours = Number(
    allTopics
      .filter((t) => t.status !== 'completed')
      .reduce((acc, t) => acc + t.estimatedHours, 0)
      .toFixed(1)
  );

  const upcomingExams = [...subjects]
    .filter((s) => Boolean(s.examDate))
    .sort((a, b) => a.examDate.localeCompare(b.examDate));

  const nearestExam = upcomingExams.find(
    (s) => diffDaysISO(profile.planStartDate, s.examDate) >= 0
  );
  const nearestDaysLeft = nearestExam
    ? diffDaysISO(profile.planStartDate, nearestExam.examDate)
    : null;

  if (compact) {
    return (
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
              <span>Student Profile</span>
              <span aria-hidden="true">·</span>
              <span>Plan starts {formatReadableDate(profile.planStartDate)}</span>
              {nearestExam && nearestDaysLeft !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className={nearestDaysLeft <= 3 ? 'text-red-700 font-medium' : 'text-amber-700 font-medium'}>
                    Next exam: {nearestExam.code || nearestExam.name} in{' '}
                    <span className="tabular-nums">{nearestDaysLeft}</span>{' '}
                    {nearestDaysLeft === 1 ? 'day' : 'days'}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-xl font-semibold text-slate-900 tracking-tight truncate">
              {profile.name || 'Unnamed Student'}
            </h2>
            <p className="text-sm text-slate-600">
              {profile.program || 'Academic Program'}
              {profile.goal ? ` — ${profile.goal}` : ''}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-slate-200 lg:pl-8 shrink-0">
            <div>
              <p className="text-xs text-slate-500">Subjects</p>
              <p className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                {subjects.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Pending Topics</p>
              <p className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                {pendingTopicsCount}
                <span className="text-xs font-sans font-normal text-slate-400 ml-1">
                  / {allTopics.length}
                </span>
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Study Needed</p>
              <p className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                {totalPendingHours}h
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Weekly Capacity</p>
              <p className="text-lg font-semibold text-blue-700 font-mono tabular-nums mt-0.5">
                {weeklyHours}h/wk
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Student Academic Profile</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Entered student details displayed alongside your generated personalized timetable.
          </p>
        </div>
        <div className="text-xs text-slate-500 tabular-nums">
          {completedTopicsCount} of {allTopics.length} topics completed
        </div>
      </div>

      <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <div>
          <label
            htmlFor="student-name"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5"
          >
            <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
            Student Name
          </label>
          <input
            id="student-name"
            type="text"
            value={profile.name}
            onChange={(e) => onChangeProfile({ ...profile, name: e.target.value })}
            placeholder="e.g., Aarav Mehta"
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div>
          <label
            htmlFor="student-program"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5"
          >
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            Course / Grade / Term
          </label>
          <input
            id="student-program"
            type="text"
            value={profile.program}
            onChange={(e) => onChangeProfile({ ...profile, program: e.target.value })}
            placeholder="e.g., B.Tech Computer Science · Sem 5"
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div>
          <label
            htmlFor="plan-start-date"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5"
          >
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            Schedule Start Date
          </label>
          <input
            id="plan-start-date"
            type="date"
            value={profile.planStartDate}
            onChange={(e) =>
              onChangeProfile({ ...profile, planStartDate: e.target.value || profile.planStartDate })
            }
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div>
          <label
            htmlFor="student-goal"
            className="flex items-center gap-1.5 text-xs font-medium text-slate-700 mb-1.5"
          >
            <Target className="w-3.5 h-3.5 text-slate-400" />
            Study Objective
          </label>
          <input
            id="student-goal"
            type="text"
            value={profile.goal}
            onChange={(e) => onChangeProfile({ ...profile, goal: e.target.value })}
            placeholder="e.g., Finish all critical topics 24h before exams"
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>
      </div>

      {/* Exam Dates Strip */}
      <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
          <span className="font-medium text-slate-800">Upcoming Examination Dates:</span>
          {upcomingExams.length === 0 ? (
            <span className="text-slate-400">No subjects added yet.</span>
          ) : (
            upcomingExams.map((subj) => {
              const daysLeft = diffDaysISO(profile.planStartDate, subj.examDate);
              return (
                <span key={subj.id} className="inline-flex items-center gap-1.5">
                  <span className="font-medium text-slate-800">{subj.code || subj.name}</span>
                  <span aria-hidden="true" className="text-slate-300">
                    /
                  </span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {formatReadableDate(subj.examDate)}
                  </span>
                  <span
                    className={`font-mono tabular-nums ${
                      daysLeft < 0
                        ? 'text-slate-400'
                        : daysLeft <= 4
                        ? 'text-red-700 font-semibold'
                        : 'text-slate-500'
                    }`}
                  >
                    ({daysLeft < 0 ? 'Passed' : daysLeft === 0 ? 'Today' : `${daysLeft}d left`})
                  </span>
                </span>
              );
            })
          )}
        </div>
        <div className="text-xs text-slate-600 font-mono tabular-nums">
          Capacity: <span className="font-semibold text-slate-900">{weeklyHours}h / week</span>
          <span aria-hidden="true" className="mx-2 text-slate-300">
            ·
          </span>
          Workload: <span className="font-semibold text-slate-900">{totalPendingHours}h pending</span>
        </div>
      </div>
    </section>
  );
};
