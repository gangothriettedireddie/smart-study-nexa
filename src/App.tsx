import { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Clock,
  Download,
  LayoutDashboard,
  Menu,
  Printer,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  ActiveTab,
  AvailabilityConfig,
  ScheduleReport,
  StudentProfile,
  StudySession,
  Subject,
} from './types/planner';
import {
  createEngineeringPreset,
  createPreMedPreset,
  getTodayLocalISO,
} from './data/presets';
import {
  formatDayHeader,
  generatePersonalizedSchedule,
  getDayOfWeekISO,
} from './utils/scheduler';
import { StudentDetailsPanel } from './components/StudentDetailsPanel';
import { SubjectsManager } from './components/SubjectsManager';
import { AvailabilityManager } from './components/AvailabilityManager';
import { TimetableView } from './components/TimetableView';

const STORAGE_KEY = 'cadence_study_planner_v1';

interface PersistedState {
  profile: StudentProfile;
  subjects: Subject[];
  availability: AvailabilityConfig;
  report: ScheduleReport;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && parsed.profile && Array.isArray(parsed.subjects) && parsed.availability) {
        return {
          ...parsed,
          report:
            parsed.report ||
            generatePersonalizedSchedule(
              parsed.profile,
              parsed.subjects,
              parsed.availability
            ),
        };
      }
    }
  } catch {
    // Fall back to default preset if localStorage is unavailable or malformed
  }

  const preset = createEngineeringPreset();
  return {
    profile: preset.profile,
    subjects: preset.subjects,
    availability: preset.availability,
    report: generatePersonalizedSchedule(
      preset.profile,
      preset.subjects,
      preset.availability
    ),
  };
}

function recalcDayHours(sessions: StudySession[]): number {
  return Number(sessions.reduce((acc, s) => acc + s.durationHours, 0).toFixed(2));
}

function addMinutesToHHMM(hhmm: string, minsToAdd: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = ((h || 0) * 60 + (m || 0) + minsToAdd + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [profile, setProfile] = useState<StudentProfile>(initial.profile);
  const [subjects, setSubjects] = useState<Subject[]>(initial.subjects);
  const [availability, setAvailability] = useState<AvailabilityConfig>(
    initial.availability
  );
  const [report, setReport] = useState<ScheduleReport>(initial.report);

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        profile,
        subjects,
        availability,
        report,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [profile, subjects, availability, report]);

  useEffect(() => {
    if (!feedbackMessage) return;
    const timer = window.setTimeout(() => setFeedbackMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [feedbackMessage]);

  const handleProfileChange = (next: StudentProfile) => {
    setProfile(next);
    setIsDirty(true);
  };

  const handleSubjectsChange = (next: Subject[]) => {
    setSubjects(next);
    setIsDirty(true);
  };

  const handleAvailabilityChange = (next: AvailabilityConfig) => {
    setAvailability(next);
    setIsDirty(true);
  };

  const handleGenerateTimetable = (navigateToTimetable = false) => {
    const nextReport = generatePersonalizedSchedule(profile, subjects, availability);
    setReport(nextReport);
    setIsDirty(false);
    const totalBlocks = nextReport.days.reduce((acc, d) => acc + d.sessions.length, 0);
    setFeedbackMessage(
      `Generated ${totalBlocks} study blocks (${nextReport.totalScheduledHours}h) across ${nextReport.days.length} days.`
    );
    if (navigateToTimetable && activeTab !== 'overview') {
      setActiveTab('timetable');
    }
  };

  const handleLoadPreset = (presetType: 'engineering' | 'premed' | 'blank') => {
    const today = getTodayLocalISO();
    if (presetType === 'blank') {
      const blankProfile: StudentProfile = {
        name: '',
        program: '',
        goal: '',
        planStartDate: today,
      };
      const blankAvailability: AvailabilityConfig = {
        dailyHours: { mon: 3, tue: 3, wed: 3, thu: 3, fri: 3, sat: 5, sun: 4 },
        preferredStartTime: '17:00',
        sessionDurationMinutes: 60,
        breakMinutes: 15,
        reserveExamEveRevision: true,
        interleaveSubjects: true,
      };
      const blankSubjects: Subject[] = [];
      setProfile(blankProfile);
      setSubjects(blankSubjects);
      setAvailability(blankAvailability);
      setReport(generatePersonalizedSchedule(blankProfile, blankSubjects, blankAvailability));
      setIsDirty(false);
      setActiveTab('subjects');
      setFeedbackMessage('Cleared workspace. Add your student details, subjects, and exam dates.');
      return;
    }

    const preset =
      presetType === 'engineering'
        ? createEngineeringPreset(today)
        : createPreMedPreset(today);
    setProfile(preset.profile);
    setSubjects(preset.subjects);
    setAvailability(preset.availability);
    setReport(
      generatePersonalizedSchedule(preset.profile, preset.subjects, preset.availability)
    );
    setIsDirty(false);
    setFeedbackMessage(`Loaded "${preset.label}" sample plan.`);
  };

  const handleToggleSessionComplete = (date: string, sessionId: string) => {
    setReport((prev) => ({
      ...prev,
      days: prev.days.map((day) => {
        if (day.date !== date) return day;
        return {
          ...day,
          sessions: day.sessions.map((s) =>
            s.id === sessionId ? { ...s, completed: !s.completed } : s
          ),
        };
      }),
    }));
  };

  const handleMoveSessionDay = (fromDate: string, sessionId: string, deltaDays: -1 | 1) => {
    setReport((prev) => {
      const fromIdx = prev.days.findIndex((d) => d.date === fromDate);
      if (fromIdx === -1) return prev;
      const toIdx = fromIdx + deltaDays;
      if (toIdx < 0 || toIdx >= prev.days.length) return prev;

      const movingSession = prev.days[fromIdx].sessions.find((s) => s.id === sessionId);
      if (!movingSession) return prev;

      const targetDate = prev.days[toIdx].date;
      const updatedSession: StudySession = {
        ...movingSession,
        date: targetDate,
      };

      const nextDays = prev.days.map((day, idx) => {
        if (idx === fromIdx) {
          const remaining = day.sessions.filter((s) => s.id !== sessionId);
          return {
            ...day,
            sessions: remaining,
            scheduledHours: recalcDayHours(remaining),
          };
        }
        if (idx === toIdx) {
          const added = [...day.sessions, updatedSession].sort((a, b) =>
            a.startTime.localeCompare(b.startTime)
          );
          return {
            ...day,
            sessions: added,
            scheduledHours: recalcDayHours(added),
          };
        }
        return day;
      });

      return { ...prev, days: nextDays };
    });
  };

  const handleDeleteSession = (date: string, sessionId: string) => {
    setReport((prev) => {
      const nextDays = prev.days.map((day) => {
        if (day.date !== date) return day;
        const remaining = day.sessions.filter((s) => s.id !== sessionId);
        return {
          ...day,
          sessions: remaining,
          scheduledHours: recalcDayHours(remaining),
        };
      });
      const nextTotal = Number(
        nextDays.reduce((acc, d) => acc + d.scheduledHours, 0).toFixed(1)
      );
      return {
        ...prev,
        totalScheduledHours: nextTotal,
        days: nextDays,
      };
    });
  };

  const handleAddCustomSession = (
    date: string,
    subjectId: string,
    topicTitle: string,
    startTime: string,
    durationHours: number
  ) => {
    const subj = subjects.find((s) => s.id === subjectId);
    if (!subj) return;

    const endTime = addMinutesToHHMM(startTime, Math.round(durationHours * 60));
    const newSession: StudySession = {
      id: `custom-${Date.now()}`,
      date,
      startTime,
      endTime,
      durationHours,
      subjectId: subj.id,
      subjectName: subj.name,
      subjectColor: subj.color,
      topicId: `custom-topic-${Date.now()}`,
      topicTitle,
      priority: 'high',
      priorityScore: 75,
      reason: 'Manually added study session',
      completed: false,
      examDate: subj.examDate,
    };

    setReport((prev) => {
      const exists = prev.days.some((d) => d.date === date);
      let nextDays = prev.days;
      if (exists) {
        nextDays = prev.days.map((day) => {
          if (day.date !== date) return day;
          const merged = [...day.sessions, newSession].sort((a, b) =>
            a.startTime.localeCompare(b.startTime)
          );
          return {
            ...day,
            sessions: merged,
            scheduledHours: recalcDayHours(merged),
          };
        });
      } else {
        const { dayLabel, shortDateLabel } = formatDayHeader(date);
        const dow = getDayOfWeekISO(date);
        nextDays = [
          ...prev.days,
          {
            date,
            dayOfWeek: dow,
            dayLabel,
            shortDateLabel,
            availableHours: availability.dailyHours[dow] ?? 0,
            scheduledHours: durationHours,
            examsOnThisDay: [],
            sessions: [newSession],
          },
        ].sort((a, b) => a.date.localeCompare(b.date));
      }

      const nextTotal = Number(
        nextDays.reduce((acc, d) => acc + d.scheduledHours, 0).toFixed(1)
      );
      return {
        ...prev,
        totalScheduledHours: nextTotal,
        days: nextDays,
      };
    });
  };

  const handleExportCSV = () => {
    const header = [
      'Date',
      'Day',
      'Start Time',
      'End Time',
      'Duration (hrs)',
      'Subject',
      'Topic',
      'Priority',
      'Exam Date',
      'Status',
      'Scheduling Reason',
    ];

    const rows = report.days.flatMap((day) =>
      day.sessions.map((s) => [
        day.date,
        day.dayLabel,
        s.startTime,
        s.endTime,
        String(s.durationHours),
        `"${s.subjectName.replace(/"/g, '""')}"`,
        `"${s.topicTitle.replace(/"/g, '""')}"`,
        s.priority,
        s.examDate,
        s.completed ? 'Completed' : 'Pending',
        `"${s.reason.replace(/"/g, '""')}"`,
      ])
    );

    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = (profile.name || 'student')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    link.download = `${safeName}-study-timetable.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setFeedbackMessage('Downloaded personalized timetable CSV.');
  };

  const navItems: { id: ActiveTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview & Plan', icon: LayoutDashboard },
    { id: 'subjects', label: 'Subjects & Exams', icon: BookOpen },
    { id: 'availability', label: 'Study Hours', icon: Clock },
    { id: 'timetable', label: 'Timetable', icon: CalendarDays },
  ];

  const tabTitle: Record<ActiveTab, string> = {
    overview: 'Student Details & Personalized Timetable',
    subjects: 'Subjects, Topics & Examination Dates',
    availability: 'Available Study Hours & Rules',
    timetable: 'Personalized Study Timetable',
  };

  const totalPendingTopics = subjects.reduce(
    (acc, s) => acc + s.topics.filter((t) => t.status !== 'completed').length,
    0
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 no-print">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Cadence
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Workspace Summary & Demo Presets */}
        <div className="p-4 border-t border-slate-200 space-y-4">
          <div className="space-y-1.5 text-xs">
            <p className="font-semibold text-slate-800">Plan Snapshot</p>
            <div className="flex justify-between text-slate-500">
              <span>Subjects</span>
              <span className="font-mono tabular-nums text-slate-800">{subjects.length}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Pending Topics</span>
              <span className="font-mono tabular-nums text-slate-800">{totalPendingTopics}</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Scheduled</span>
              <span className="font-mono tabular-nums text-slate-800">
                {report.totalScheduledHours}h
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 space-y-2">
            <p className="text-xs font-semibold text-slate-800">Quick Templates</p>
            <div className="grid grid-cols-1 gap-1.5">
              <button
                type="button"
                onClick={() => handleLoadPreset('engineering')}
                className="text-left px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
              >
                Load B.Tech Finals Sample
              </button>
              <button
                type="button"
                onClick={() => handleLoadPreset('premed')}
                className="text-left px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
              >
                Load Science & Boards Sample
              </button>
              <button
                type="button"
                onClick={() => handleLoadPreset('blank')}
                className="flex items-center gap-1.5 text-left px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Start Blank Plan
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-full bg-white h-full border-r border-slate-200 flex flex-col z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-display text-lg font-bold text-slate-900">Cadence</span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="p-2 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="p-4 space-y-1 flex-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg ${
                      active ? 'bg-blue-50 text-blue-800' : 'text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200 space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  handleLoadPreset('engineering');
                  setMobileNavOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md"
              >
                Load B.Tech Finals Sample
              </button>
              <button
                type="button"
                onClick={() => {
                  handleLoadPreset('premed');
                  setMobileNavOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md"
              >
                Load Science & Boards Sample
              </button>
              <button
                type="button"
                onClick={() => {
                  handleLoadPreset('blank');
                  setMobileNavOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 rounded-md"
              >
                Start Blank Plan
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold text-slate-900 truncate">
              {tabTitle[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExportCSV}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Plan
            </button>
            <button
              type="button"
              onClick={() => handleGenerateTimetable(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {isDirty ? 'Regenerate Timetable' : 'Generate Timetable'}
            </button>
          </div>
        </header>

        {/* Feedback / Dirty Notice Banner */}
        {(feedbackMessage || isDirty) && (
          <div className="px-4 sm:px-8 pt-4 no-print">
            {feedbackMessage ? (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-2.5 rounded-lg text-xs font-medium flex items-center justify-between gap-4">
                <span>{feedbackMessage}</span>
                <button
                  type="button"
                  onClick={() => setFeedbackMessage(null)}
                  className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            ) : (
              <div className="bg-blue-50 border border-blue-200 text-blue-900 px-4 py-2.5 rounded-lg text-xs flex flex-wrap items-center justify-between gap-3">
                <span>
                  You updated student details, subjects, or study hours. Click{' '}
                  <strong>Regenerate Timetable</strong> to apply your changes to the schedule.
                </span>
                <button
                  type="button"
                  onClick={() => handleGenerateTimetable(false)}
                  className="px-3 py-1 font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap cursor-pointer"
                >
                  Update Schedule Now
                </button>
              </div>
            )}
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-8 max-w-[1400px] w-full mx-auto space-y-6">
          {activeTab === 'overview' && (
            <>
              <StudentDetailsPanel
                profile={profile}
                onChangeProfile={handleProfileChange}
                subjects={subjects}
                availability={availability}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1 no-print">
                <p className="text-xs text-slate-500">
                  Showing generated schedule from{' '}
                  <span className="font-mono tabular-nums text-slate-700">
                    {report.startDate}
                  </span>{' '}
                  to{' '}
                  <span className="font-mono tabular-nums text-slate-700">
                    {report.endDate}
                  </span>
                  . Edit subjects, exam dates, or daily hours from the left navigation anytime.
                </p>
                <div className="flex items-center gap-3 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setActiveTab('subjects')}
                    className="text-blue-700 hover:underline cursor-pointer"
                  >
                    Edit Subjects & Exams
                  </button>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('availability')}
                    className="text-blue-700 hover:underline cursor-pointer"
                  >
                    Adjust Study Hours
                  </button>
                </div>
              </div>

              <TimetableView
                report={report}
                subjects={subjects}
                onToggleSessionComplete={handleToggleSessionComplete}
                onMoveSessionDay={handleMoveSessionDay}
                onDeleteSession={handleDeleteSession}
                onAddCustomSession={handleAddCustomSession}
              />
            </>
          )}

          {activeTab === 'subjects' && (
            <>
              <StudentDetailsPanel
                profile={profile}
                onChangeProfile={handleProfileChange}
                subjects={subjects}
                availability={availability}
                compact
              />
              <SubjectsManager
                subjects={subjects}
                planStartDate={profile.planStartDate}
                onChangeSubjects={handleSubjectsChange}
              />
            </>
          )}

          {activeTab === 'availability' && (
            <>
              <StudentDetailsPanel
                profile={profile}
                onChangeProfile={handleProfileChange}
                subjects={subjects}
                availability={availability}
                compact
              />
              <AvailabilityManager
                availability={availability}
                onChangeAvailability={handleAvailabilityChange}
              />
            </>
          )}

          {activeTab === 'timetable' && (
            <>
              <StudentDetailsPanel
                profile={profile}
                onChangeProfile={handleProfileChange}
                subjects={subjects}
                availability={availability}
                compact
              />
              <TimetableView
                report={report}
                subjects={subjects}
                onToggleSessionComplete={handleToggleSessionComplete}
                onMoveSessionDay={handleMoveSessionDay}
                onDeleteSession={handleDeleteSession}
                onAddCustomSession={handleAddCustomSession}
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
}
