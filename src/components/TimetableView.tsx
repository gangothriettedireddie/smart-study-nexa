import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ScheduleReport, StudySession, Subject } from '../types/planner';
import {
  PRIORITY_LABEL,
  PRIORITY_TEXT_CLASS,
  STATUS_LABEL,
  STATUS_TEXT_CLASS,
  SUBJECT_COLOR_STYLES,
} from '../utils/colors';
import { formatReadableDate } from '../utils/scheduler';

interface TimetableViewProps {
  report: ScheduleReport;
  subjects: Subject[];
  onToggleSessionComplete: (date: string, sessionId: string) => void;
  onMoveSessionDay: (fromDate: string, sessionId: string, deltaDays: -1 | 1) => void;
  onDeleteSession: (date: string, sessionId: string) => void;
  onAddCustomSession: (
    date: string,
    subjectId: string,
    topicTitle: string,
    startTime: string,
    durationHours: number
  ) => void;
}

type TimetableMode = 'weekly' | 'daily' | 'queue';

export const TimetableView: React.FC<TimetableViewProps> = ({
  report,
  subjects,
  onToggleSessionComplete,
  onMoveSessionDay,
  onDeleteSession,
  onAddCustomSession,
}) => {
  const [mode, setMode] = useState<TimetableMode>('weekly');
  const [weekIndex, setWeekIndex] = useState(0);
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Custom session quick-add form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [customDate, setCustomDate] = useState(report.days[0]?.date || '');
  const [customSubjectId, setCustomSubjectId] = useState(subjects[0]?.id || '');
  const [customTopicTitle, setCustomTopicTitle] = useState('');
  const [customStartTime, setCustomStartTime] = useState('18:00');
  const [customDuration, setCustomDuration] = useState('1');

  const totalWeeks = Math.max(1, Math.ceil(report.days.length / 7));
  const safeWeekIndex = Math.min(weekIndex, totalWeeks - 1);
  const weekDays = report.days.slice(safeWeekIndex * 7, safeWeekIndex * 7 + 7);

  const safeDayIndex = Math.min(selectedDayIndex, Math.max(0, report.days.length - 1));
  const activeDay = report.days[safeDayIndex];

  const allSessions = useMemo(
    () => report.days.flatMap((d) => d.sessions),
    [report.days]
  );
  const completedSessionsCount = allSessions.filter((s) => s.completed).length;

  const matchesFilter = (session: StudySession) => {
    if (subjectFilter !== 'all' && session.subjectId !== subjectFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        session.topicTitle.toLowerCase().includes(q) ||
        session.subjectName.toLowerCase().includes(q)
      );
    }
    return true;
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetDate = customDate || report.days[0]?.date;
    const targetSubj = customSubjectId || subjects[0]?.id;
    if (!targetDate || !targetSubj || !customTopicTitle.trim()) return;
    const dur = Math.max(0.5, Math.min(6, parseFloat(customDuration) || 1));
    onAddCustomSession(
      targetDate,
      targetSubj,
      customTopicTitle.trim(),
      customStartTime || '18:00',
      dur
    );
    setCustomTopicTitle('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-5">
      {/* Capacity / Unscheduled Warnings */}
      {(report.unscheduledTopics.length > 0 || report.subjectCapacityWarnings.length > 0) && (
        <div
          role="alert"
          className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm text-amber-900">
            <p className="font-semibold">
              Capacity notice: {report.unscheduledTopics.length} pending topic
              {report.unscheduledTopics.length === 1 ? '' : 's'} could not fully fit before exam dates
            </p>
            <p className="text-xs text-amber-800">
              {report.subjectCapacityWarnings
                .map(
                  (w) =>
                    `${w.subjectName} needs ${w.deficitHours}h more before ${formatReadableDate(
                      w.examDate
                    )}`
                )
                .join(' · ')}
              {report.subjectCapacityWarnings.length > 0 ? '. ' : ''}
              Increase daily available hours or trim lower-priority topics to close the gap.
            </p>
          </div>
        </div>
      )}

      {/* Toolbar: View Switcher + Filters + Actions */}
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 no-print">
        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented View Toggle */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setMode('weekly')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'weekly'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Weekly Timetable
            </button>
            <button
              type="button"
              onClick={() => setMode('daily')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'daily'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Daily Agenda
            </button>
            <button
              type="button"
              onClick={() => setMode('queue')}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'queue'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Prioritized Topics ({report.prioritizedQueue.length})
            </button>
          </div>

          <div className="text-xs text-slate-500 font-mono tabular-nums hidden sm:block">
            {completedSessionsCount}/{allSessions.length} blocks done
            <span aria-hidden="true" className="mx-2 text-slate-300">
              ·
            </span>
            {report.totalScheduledHours}h scheduled
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {mode !== 'queue' && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter topics..."
                  aria-label="Filter scheduled topics"
                  className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 w-40"
                />
              </div>

              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                aria-label="Filter by subject"
                className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600"
              >
                <option value="all">All Subjects</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code ? `${s.code} · ${s.name}` : s.name}
                  </option>
                ))}
              </select>

              {subjects.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomDate(activeDay?.date || report.days[0]?.date || '');
                    setCustomSubjectId(subjects[0]?.id || '');
                    setShowAddForm((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Block
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Optional Custom Study Block Form */}
      {showAddForm && subjects.length > 0 && (
        <form
          onSubmit={handleCustomSubmit}
          className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end no-print"
        >
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
            <select
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900"
            >
              {report.days.map((d) => (
                <option key={d.date} value={d.date}>
                  {d.dayLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">Subject</label>
            <select
              value={customSubjectId}
              onChange={(e) => setCustomSubjectId(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">Topic / Task</label>
            <input
              type="text"
              required
              value={customTopicTitle}
              onChange={(e) => setCustomTopicTitle(e.target.value)}
              placeholder="e.g., Past Paper Mock 2025"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
            />
          </div>

          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-700 mb-1">Start & Hrs</label>
            <div className="flex items-center gap-1.5">
              <input
                type="time"
                value={customStartTime}
                onChange={(e) => setCustomStartTime(e.target.value)}
                className="w-full px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900"
              />
              <input
                type="number"
                min={0.5}
                max={6}
                step={0.5}
                value={customDuration}
                onChange={(e) => setCustomDuration(e.target.value)}
                className="w-16 px-2 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-lg text-slate-900"
              />
            </div>
          </div>

          <div className="lg:col-span-2 flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap cursor-pointer"
            >
              Insert
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* WEEKLY TIMETABLE VIEW */}
      {mode === 'weekly' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Weekly Study Timetable
                <span className="text-xs font-normal text-slate-500 font-mono tabular-nums ml-2">
                  {weekDays[0]?.shortDateLabel} – {weekDays[weekDays.length - 1]?.shortDateLabel}
                </span>
              </h3>
            </div>

            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                disabled={safeWeekIndex === 0}
                onClick={() => setWeekIndex((w) => Math.max(0, w - 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <span className="text-xs font-mono tabular-nums text-slate-600 px-1">
                Week {safeWeekIndex + 1}/{totalWeeks}
              </span>
              <button
                type="button"
                disabled={safeWeekIndex >= totalWeeks - 1}
                onClick={() => setWeekIndex((w) => Math.min(totalWeeks - 1, w + 1))}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-slate-200">
            {weekDays.map((day, idx) => {
              const filteredSessions = day.sessions.filter(matchesFilter);
              const absoluteDayIndex = safeWeekIndex * 7 + idx;

              return (
                <div key={day.date} className="flex flex-col min-h-[260px]">
                  {/* Day Column Header */}
                  <div className="px-3.5 py-3 bg-slate-50/80 border-b border-slate-200 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDayIndex(absoluteDayIndex);
                        setMode('daily');
                      }}
                      className="text-left hover:text-blue-700 transition-colors cursor-pointer"
                    >
                      <span className="block text-xs font-semibold text-slate-900">
                        {day.dayLabel}
                      </span>
                    </button>
                    <span className="text-[11px] font-mono tabular-nums text-slate-500">
                      {day.scheduledHours}h / {day.availableHours}h
                    </span>
                  </div>

                  {/* Exam Marker */}
                  {day.examsOnThisDay.length > 0 && (
                    <div className="px-3 py-2 bg-red-50 border-b border-red-200 text-[11px] font-medium text-red-800">
                      {day.examsOnThisDay.map((ex) => (
                        <div key={ex.subjectId} className="flex items-center gap-1.5">
                          <Calendar className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            Exam: {ex.subjectCode || ex.subjectName}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Sessions List */}
                  <div className="p-2.5 space-y-2 flex-1">
                    {filteredSessions.length === 0 ? (
                      <div className="h-full flex items-center justify-center py-8 text-center">
                        <p className="text-xs text-slate-400">
                          {day.availableHours === 0
                            ? 'Rest day (0h)'
                            : day.sessions.length === 0
                            ? 'No pending blocks'
                            : 'Filtered out'}
                        </p>
                      </div>
                    ) : (
                      filteredSessions.map((session) => {
                        const style = SUBJECT_COLOR_STYLES[session.subjectColor];
                        return (
                          <div
                            key={session.id}
                            className={`p-2.5 rounded-lg border transition-colors print-break-inside-avoid ${
                              session.completed
                                ? 'bg-slate-50 border-slate-200 opacity-65'
                                : `${style.tintBg} ${style.border}`
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5 mb-1">
                              <span className="text-[11px] font-mono tabular-nums text-slate-600">
                                {session.startTime}–{session.endTime}
                              </span>
                              <button
                                type="button"
                                onClick={() => onToggleSessionComplete(day.date, session.id)}
                                aria-label={`Mark ${session.topicTitle} ${
                                  session.completed ? 'pending' : 'completed'
                                }`}
                                className={`w-4 h-4 rounded-xs border flex items-center justify-center shrink-0 cursor-pointer ${
                                  session.completed
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'bg-white border-slate-300 hover:border-blue-600'
                                }`}
                              >
                                {session.completed && <Check className="w-3 h-3" />}
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-700">
                              <span
                                className={`w-2 h-2 rounded-xs shrink-0 ${style.swatch}`}
                                aria-hidden="true"
                              />
                              <span className="truncate">{session.subjectName}</span>
                            </div>

                            <p
                              className={`text-xs font-medium mt-1 leading-snug ${
                                session.completed
                                  ? 'line-through text-slate-500'
                                  : 'text-slate-900'
                              }`}
                            >
                              {session.topicTitle}
                              {session.partLabel ? ` (${session.partLabel})` : ''}
                            </p>

                            <div className="flex items-center justify-between gap-1 mt-2 pt-1.5 border-t border-slate-900/5">
                              <span
                                className={`text-[11px] ${PRIORITY_TEXT_CLASS[session.priority]}`}
                              >
                                {session.isRevision
                                  ? 'Revision'
                                  : PRIORITY_LABEL[session.priority]}
                              </span>

                              <div className="flex items-center gap-0.5 no-print">
                                <button
                                  type="button"
                                  title="Move 1 day earlier"
                                  disabled={absoluteDayIndex === 0}
                                  onClick={() => onMoveSessionDay(day.date, session.id, -1)}
                                  className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowLeft className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  title="Move 1 day later"
                                  disabled={absoluteDayIndex >= report.days.length - 1}
                                  onClick={() => onMoveSessionDay(day.date, session.id, 1)}
                                  className="p-1 text-slate-400 hover:text-slate-800 disabled:opacity-30 cursor-pointer"
                                >
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  title="Remove session"
                                  onClick={() => onDeleteSession(day.date, session.id)}
                                  className="p-1 text-slate-400 hover:text-red-700 cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* DAILY AGENDA VIEW */}
      {mode === 'daily' && activeDay && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Day Strip */}
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto no-print">
            {report.days.map((d, idx) => (
              <button
                key={d.date}
                type="button"
                onClick={() => setSelectedDayIndex(idx)}
                className={`px-3 py-2 rounded-lg text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  idx === safeDayIndex
                    ? 'bg-white border-blue-600 text-slate-900'
                    : 'bg-transparent border-transparent hover:bg-white/70 text-slate-600'
                }`}
              >
                <span className="block text-xs font-semibold">{d.dayLabel}</span>
                <span className="block text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                  {d.scheduledHours}h · {d.sessions.length} blocks
                  {d.examsOnThisDay.length > 0 ? ' · EXAM' : ''}
                </span>
              </button>
            ))}
          </div>

          <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Daily Study Plan — {activeDay.dayLabel}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                Scheduled {activeDay.scheduledHours}h of {activeDay.availableHours}h available
              </p>
            </div>
            {activeDay.examsOnThisDay.length > 0 && (
              <div className="text-xs font-semibold text-red-700">
                Exam Day: {activeDay.examsOnThisDay.map((e) => e.subjectName).join(', ')}
              </div>
            )}
          </div>

          {activeDay.sessions.filter(matchesFilter).length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900">No study sessions scheduled for this day</p>
              <p className="text-sm text-slate-500 mt-1">
                {activeDay.availableHours === 0
                  ? 'Marked as a 0-hour rest day in Availability Settings.'
                  : 'All eligible topics before upcoming exams are already scheduled.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeDay.sessions.filter(matchesFilter).map((session) => {
                const style = SUBJECT_COLOR_STYLES[session.subjectColor];
                return (
                  <div
                    key={session.id}
                    className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors ${
                      session.completed ? 'opacity-65' : ''
                    }`}
                  >
                    <div className="flex items-start gap-4 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleSessionComplete(activeDay.date, session.id)}
                        aria-label={`Toggle completion for ${session.topicTitle}`}
                        className={`mt-1 w-5 h-5 rounded-sm border flex items-center justify-center shrink-0 cursor-pointer ${
                          session.completed
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-slate-300 hover:border-blue-600'
                        }`}
                      >
                        {session.completed && <Check className="w-3.5 h-3.5" />}
                      </button>

                      <div className="w-28 shrink-0 font-mono tabular-nums">
                        <div className="text-sm font-medium text-slate-900">
                          {session.startTime} – {session.endTime}
                        </div>
                        <div className="text-xs text-slate-500">
                          {Math.round(session.durationHours * 60)} min
                        </div>
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          <span
                            className={`w-2.5 h-2.5 rounded-xs shrink-0 ${style.swatch}`}
                            aria-hidden="true"
                          />
                          <span className="font-medium text-slate-800">{session.subjectName}</span>
                          <span aria-hidden="true">·</span>
                          <span className={PRIORITY_TEXT_CLASS[session.priority]}>
                            {PRIORITY_LABEL[session.priority]} Priority
                          </span>
                        </div>
                        <p
                          className={`text-sm font-semibold mt-1 ${
                            session.completed
                              ? 'line-through text-slate-500'
                              : 'text-slate-900'
                          }`}
                        >
                          {session.topicTitle}
                          {session.partLabel ? ` (${session.partLabel})` : ''}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">{session.reason}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pl-9 sm:pl-0 no-print">
                      <button
                        type="button"
                        disabled={safeDayIndex === 0}
                        onClick={() => onMoveSessionDay(activeDay.date, session.id, -1)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md disabled:opacity-40 whitespace-nowrap cursor-pointer"
                      >
                        -1 Day
                      </button>
                      <button
                        type="button"
                        disabled={safeDayIndex >= report.days.length - 1}
                        onClick={() => onMoveSessionDay(activeDay.date, session.id, 1)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md disabled:opacity-40 whitespace-nowrap cursor-pointer"
                      >
                        +1 Day
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteSession(activeDay.date, session.id)}
                        aria-label={`Delete ${session.topicTitle}`}
                        className="p-1.5 text-slate-400 hover:text-red-700 rounded-md cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* PRIORITIZED QUEUE VIEW */}
      {mode === 'queue' && (
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-200">
            <h3 className="text-base font-semibold text-slate-900">
              Prioritized Topic Queue
            </h3>
            <p className="text-sm text-slate-500 mt-0.5">
              Topics ranked automatically by examination proximity, topic priority, pending status, and subject difficulty.
            </p>
          </div>

          {report.prioritizedQueue.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              All topics are completed or no pending topics exist.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                    <th className="py-3 pl-6 pr-3 w-14">Rank</th>
                    <th className="py-3 px-3">Subject</th>
                    <th className="py-3 px-3">Topic</th>
                    <th className="py-3 px-3">Exam Date</th>
                    <th className="py-3 px-3">Priority</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Est. Hours</th>
                    <th className="py-3 pl-3 pr-6 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {report.prioritizedQueue.map((item, idx) => {
                    const style = SUBJECT_COLOR_STYLES[item.subjectColor];
                    return (
                      <tr key={item.topicId} className="hover:bg-slate-50/80">
                        <td className="py-3 pl-6 pr-3 font-mono tabular-nums text-xs text-slate-500">
                          {String(idx + 1).padStart(2, '0')}
                        </td>
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2.5 h-2.5 rounded-xs shrink-0 ${style.swatch}`}
                              aria-hidden="true"
                            />
                            <span className="font-medium text-slate-800">
                              {item.subjectName}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-medium text-slate-900">
                          {item.topicTitle}
                        </td>
                        <td className="py-3 px-3 font-mono tabular-nums text-xs text-slate-600">
                          {formatReadableDate(item.examDate)}{' '}
                          <span
                            className={
                              item.daysUntilExam <= 4
                                ? 'text-red-700 font-semibold'
                                : 'text-slate-400'
                            }
                          >
                            ({item.daysUntilExam}d)
                          </span>
                        </td>
                        <td className={`py-3 px-3 text-xs ${PRIORITY_TEXT_CLASS[item.priority]}`}>
                          {PRIORITY_LABEL[item.priority]}
                        </td>
                        <td className={`py-3 px-3 text-xs ${STATUS_TEXT_CLASS[item.status]}`}>
                          {STATUS_LABEL[item.status]}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-700">
                          {item.estimatedHours}h
                        </td>
                        <td className="py-3 pl-3 pr-6 text-right font-mono tabular-nums text-xs font-semibold text-blue-700">
                          {item.score}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
