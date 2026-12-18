import React from 'react';
import { AvailabilityConfig, DayOfWeek } from '../types/planner';

interface AvailabilityManagerProps {
  availability: AvailabilityConfig;
  onChangeAvailability: (next: AvailabilityConfig) => void;
}

const WEEKDAYS: { key: DayOfWeek; label: string; full: string }[] = [
  { key: 'mon', label: 'Mon', full: 'Monday' },
  { key: 'tue', label: 'Tue', full: 'Tuesday' },
  { key: 'wed', label: 'Wed', full: 'Wednesday' },
  { key: 'thu', label: 'Thu', full: 'Thursday' },
  { key: 'fri', label: 'Fri', full: 'Friday' },
  { key: 'sat', label: 'Sat', full: 'Saturday' },
  { key: 'sun', label: 'Sun', full: 'Sunday' },
];

export const AvailabilityManager: React.FC<AvailabilityManagerProps> = ({
  availability,
  onChangeAvailability,
}) => {
  const totalWeeklyHours = Number(
    Object.values(availability.dailyHours)
      .reduce((acc, val) => acc + val, 0)
      .toFixed(1)
  );

  const setDayHours = (day: DayOfWeek, hours: number) => {
    const clamped = Math.max(0, Math.min(14, isNaN(hours) ? 0 : hours));
    onChangeAvailability({
      ...availability,
      dailyHours: {
        ...availability.dailyHours,
        [day]: clamped,
      },
    });
  };

  const applyQuickSchedule = (weekdayHours: number, weekendHours: number) => {
    onChangeAvailability({
      ...availability,
      dailyHours: {
        mon: weekdayHours,
        tue: weekdayHours,
        wed: weekdayHours,
        thu: weekdayHours,
        fri: weekdayHours,
        sat: weekendHours,
        sun: weekendHours,
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Daily Hours Grid */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Available Daily Study Hours
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Set how many hours you can dedicate on each day of the week. Set 0h to mark a rest day.
            </p>
          </div>
          <div className="text-sm font-mono tabular-nums text-slate-700 shrink-0">
            Total: <span className="font-semibold text-blue-700">{totalWeeklyHours} hrs / week</span>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 mr-1">Quick fill:</span>
            <button
              type="button"
              onClick={() => applyQuickSchedule(2.5, 4)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Light (2.5h / 4h wknd)
            </button>
            <button
              type="button"
              onClick={() => applyQuickSchedule(4, 6)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Balanced (4h / 6h wknd)
            </button>
            <button
              type="button"
              onClick={() => applyQuickSchedule(6, 8)}
              className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Exam Sprint (6h / 8h wknd)
            </button>
          </div>

          {/* 7-Day Inputs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
            {WEEKDAYS.map((d) => {
              const val = availability.dailyHours[d.key];
              return (
                <div
                  key={d.key}
                  className="p-4 bg-slate-50/80 border border-slate-200 rounded-lg space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-800">{d.label}</span>
                    <span className="text-xs font-mono tabular-nums text-slate-500">
                      {val}h
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={12}
                    step={0.5}
                    value={val}
                    aria-label={`${d.full} study hours slider`}
                    onChange={(e) => setDayHours(d.key, parseFloat(e.target.value))}
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                  <input
                    type="number"
                    min={0}
                    max={14}
                    step={0.5}
                    value={val}
                    aria-label={`${d.full} study hours`}
                    onChange={(e) => setDayHours(d.key, parseFloat(e.target.value))}
                    className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Session & Prioritization Preferences */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Session Structure & Scheduling Preferences
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Customize study block length, break cadence, and automated exam-eve revision rules.
          </p>
        </div>

        <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <label
              htmlFor="pref-start-time"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Daily Study Start Time
            </label>
            <input
              id="pref-start-time"
              type="time"
              value={availability.preferredStartTime}
              onChange={(e) =>
                onChangeAvailability({
                  ...availability,
                  preferredStartTime: e.target.value || '16:00',
                })
              }
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="pref-session-len"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Study Block Duration
            </label>
            <select
              id="pref-session-len"
              value={availability.sessionDurationMinutes}
              onChange={(e) =>
                onChangeAvailability({
                  ...availability,
                  sessionDurationMinutes: Number(e.target.value) as 45 | 60 | 90 | 120,
                })
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            >
              <option value={45}>45 minutes (Focused sprint)</option>
              <option value={60}>60 minutes (Standard block)</option>
              <option value={90}>90 minutes (Deep study)</option>
              <option value={120}>120 minutes (Extended mock/lab)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="pref-break-len"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Break Between Sessions
            </label>
            <select
              id="pref-break-len"
              value={availability.breakMinutes}
              onChange={(e) =>
                onChangeAvailability({
                  ...availability,
                  breakMinutes: Number(e.target.value) as 0 | 10 | 15 | 20,
                })
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
            >
              <option value={0}>No break</option>
              <option value={10}>10 minutes</option>
              <option value={15}>15 minutes</option>
              <option value={20}>20 minutes</option>
            </select>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={availability.reserveExamEveRevision}
              onChange={(e) =>
                onChangeAvailability({
                  ...availability,
                  reserveExamEveRevision: e.target.checked,
                })
              }
              className="mt-1 w-4 h-4 rounded-sm border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <div>
              <span className="block text-sm font-medium text-slate-900">
                Reserve Exam-Eve Revision Block
              </span>
              <span className="block text-xs text-slate-500">
                Automatically schedules a rapid recall session on the day before each exam.
              </span>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={availability.interleaveSubjects}
              onChange={(e) =>
                onChangeAvailability({
                  ...availability,
                  interleaveSubjects: e.target.checked,
                })
              }
              className="mt-1 w-4 h-4 rounded-sm border-slate-300 text-blue-700 focus:ring-blue-600"
            />
            <div>
              <span className="block text-sm font-medium text-slate-900">
                Interleave Subjects Across the Day
              </span>
              <span className="block text-xs text-slate-500">
                Rotates subjects between consecutive study blocks to prevent topic fatigue.
              </span>
            </div>
          </label>
        </div>
      </section>
    </div>
  );
};
