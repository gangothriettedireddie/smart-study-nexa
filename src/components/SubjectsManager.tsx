import React, { useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import {
  StudyTopic,
  Subject,
  SubjectColor,
  TopicPriority,
  TopicStatus,
} from '../types/planner';
import {
  PRIORITY_LABEL,
  PRIORITY_TEXT_CLASS,
  STATUS_LABEL,
  STATUS_TEXT_CLASS,
  SUBJECT_COLOR_STYLES,
} from '../utils/colors';
import { computeTopicPriorityScore, formatReadableDate } from '../utils/scheduler';
import { addDaysISO } from '../data/presets';

interface SubjectsManagerProps {
  subjects: Subject[];
  planStartDate: string;
  onChangeSubjects: (next: Subject[]) => void;
}

const COLOR_OPTIONS: SubjectColor[] = ['blue', 'emerald', 'amber', 'rose', 'violet', 'cyan'];

export const SubjectsManager: React.FC<SubjectsManagerProps> = ({
  subjects,
  planStartDate,
  onChangeSubjects,
}) => {
  const [newSubjName, setNewSubjName] = useState('');
  const [newSubjCode, setNewSubjCode] = useState('');
  const [newSubjExamDate, setNewSubjExamDate] = useState(addDaysISO(planStartDate, 7));
  const [newSubjDifficulty, setNewSubjDifficulty] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [newSubjColor, setNewSubjColor] = useState<SubjectColor>('blue');

  const [topicDrafts, setTopicDrafts] = useState<
    Record<
      string,
      {
        title: string;
        estimatedHours: string;
        priority: TopicPriority;
        status: TopicStatus;
      }
    >
  >({});

  const [filterStatus, setFilterStatus] = useState<'all' | 'pending_only' | 'completed'>('all');

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSubjName.trim();
    if (!trimmed) return;

    const newSubject: Subject = {
      id: `subj-${Date.now()}`,
      name: trimmed,
      code: newSubjCode.trim().toUpperCase(),
      examDate: newSubjExamDate || addDaysISO(planStartDate, 7),
      difficulty: newSubjDifficulty,
      color: newSubjColor,
      topics: [],
    };

    onChangeSubjects([...subjects, newSubject]);
    setNewSubjName('');
    setNewSubjCode('');
    const nextColorIdx = (COLOR_OPTIONS.indexOf(newSubjColor) + 1) % COLOR_OPTIONS.length;
    setNewSubjColor(COLOR_OPTIONS[nextColorIdx]);
  };

  const handleUpdateSubject = (subjectId: string, patch: Partial<Subject>) => {
    onChangeSubjects(
      subjects.map((s) => (s.id === subjectId ? { ...s, ...patch } : s))
    );
  };

  const handleDeleteSubject = (subjectId: string) => {
    onChangeSubjects(subjects.filter((s) => s.id !== subjectId));
  };

  const getDraft = (subjectId: string) =>
    topicDrafts[subjectId] || {
      title: '',
      estimatedHours: '2',
      priority: 'high' as TopicPriority,
      status: 'pending' as TopicStatus,
    };

  const updateDraft = (
    subjectId: string,
    patch: Partial<{
      title: string;
      estimatedHours: string;
      priority: TopicPriority;
      status: TopicStatus;
    }>
  ) => {
    setTopicDrafts((prev) => ({
      ...prev,
      [subjectId]: { ...getDraft(subjectId), ...patch },
    }));
  };

  const handleAddTopic = (e: React.FormEvent, subjectId: string) => {
    e.preventDefault();
    const draft = getDraft(subjectId);
    const title = draft.title.trim();
    if (!title) return;
    const hours = Math.max(0.5, Math.min(20, parseFloat(draft.estimatedHours) || 1.5));

    const newTopic: StudyTopic = {
      id: `top-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      estimatedHours: hours,
      priority: draft.priority,
      status: draft.status,
    };

    onChangeSubjects(
      subjects.map((s) =>
        s.id === subjectId ? { ...s, topics: [...s.topics, newTopic] } : s
      )
    );
    updateDraft(subjectId, { title: '', estimatedHours: '2' });
  };

  const handleUpdateTopic = (
    subjectId: string,
    topicId: string,
    patch: Partial<StudyTopic>
  ) => {
    onChangeSubjects(
      subjects.map((s) =>
        s.id === subjectId
          ? {
              ...s,
              topics: s.topics.map((t) => (t.id === topicId ? { ...t, ...patch } : t)),
            }
          : s
      )
    );
  };

  const handleDeleteTopic = (subjectId: string, topicId: string) => {
    onChangeSubjects(
      subjects.map((s) =>
        s.id === subjectId
          ? { ...s, topics: s.topics.filter((t) => t.id !== topicId) }
          : s
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* Add Subject Form */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Add Subject & Examination Date
            </h2>
            <p className="text-sm text-slate-500">
              Enter each subject with its examination date and perceived difficulty to weight study urgency.
            </p>
          </div>
        </div>

        <form onSubmit={handleAddSubject} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-4">
            <label htmlFor="new-subj-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Subject Name
            </label>
            <input
              id="new-subj-name"
              type="text"
              required
              value={newSubjName}
              onChange={(e) => setNewSubjName(e.target.value)}
              placeholder="e.g., Linear Algebra"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="new-subj-code" className="block text-xs font-medium text-slate-700 mb-1.5">
              Course Code
            </label>
            <input
              id="new-subj-code"
              type="text"
              value={newSubjCode}
              onChange={(e) => setNewSubjCode(e.target.value)}
              placeholder="MATH201"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="new-subj-exam" className="block text-xs font-medium text-slate-700 mb-1.5">
              Exam Date
            </label>
            <input
              id="new-subj-exam"
              type="date"
              required
              value={newSubjExamDate}
              onChange={(e) => setNewSubjExamDate(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="new-subj-diff" className="block text-xs font-medium text-slate-700 mb-1.5">
              Difficulty (1–5)
            </label>
            <select
              id="new-subj-diff"
              value={newSubjDifficulty}
              onChange={(e) => setNewSubjDifficulty(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              <option value={1}>1 · Confident</option>
              <option value={2}>2 · Manageable</option>
              <option value={3}>3 · Moderate</option>
              <option value={4}>4 · Challenging</option>
              <option value={5}>5 · Intensive</option>
            </select>
          </div>

          <div className="lg:col-span-2 flex items-center gap-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Subject
            </button>
          </div>
        </form>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h3 className="text-base font-semibold text-slate-900">
          Subjects & Topics{' '}
          <span className="text-sm font-normal text-slate-500 font-mono tabular-nums ml-1">
            ({subjects.length})
          </span>
        </h3>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setFilterStatus('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterStatus === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Topics
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus('pending_only')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterStatus === 'pending_only'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pending & Active
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus('completed')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              filterStatus === 'completed'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Completed
          </button>
        </div>
      </div>

      {/* Subject List */}
      {subjects.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-900">No subjects added yet</p>
          <p className="text-sm text-slate-500 mt-1">
            Use the form above to add your first subject and examination date.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {subjects.map((subject) => {
            const colorStyle = SUBJECT_COLOR_STYLES[subject.color];
            const draft = getDraft(subject.id);
            const pendingHours = Number(
              subject.topics
                .filter((t) => t.status !== 'completed')
                .reduce((acc, t) => acc + t.estimatedHours, 0)
                .toFixed(1)
            );
            const visibleTopics = subject.topics.filter((t) => {
              if (filterStatus === 'pending_only') return t.status !== 'completed';
              if (filterStatus === 'completed') return t.status === 'completed';
              return true;
            });

            return (
              <section
                key={subject.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                {/* Subject Header */}
                <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <span
                      className={`w-3 h-3 rounded-xs shrink-0 mt-1 sm:mt-0 ${colorStyle.swatch}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                        <input
                          type="text"
                          value={subject.name}
                          aria-label={`Subject name for ${subject.name}`}
                          onChange={(e) =>
                            handleUpdateSubject(subject.id, { name: e.target.value })
                          }
                          className="text-base font-semibold text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-blue-600 focus:outline-none py-0.5"
                        />
                        {subject.code && (
                          <span className="text-xs font-mono text-slate-500">
                            {subject.code}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                        <span>{subject.topics.length} topics</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{pendingHours}h pending</span>
                        <span aria-hidden="true">·</span>
                        <span>Exam on {formatReadableDate(subject.examDate)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <label className="flex items-center gap-1.5 text-xs text-slate-600">
                      <span>Exam:</span>
                      <input
                        type="date"
                        value={subject.examDate}
                        onChange={(e) =>
                          handleUpdateSubject(subject.id, { examDate: e.target.value })
                        }
                        className="px-2.5 py-1 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
                      />
                    </label>

                    <label className="flex items-center gap-1.5 text-xs text-slate-600">
                      <span>Difficulty:</span>
                      <select
                        value={subject.difficulty}
                        onChange={(e) =>
                          handleUpdateSubject(subject.id, {
                            difficulty: Number(e.target.value) as 1 | 2 | 3 | 4 | 5,
                          })
                        }
                        className="px-2 py-1 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
                      >
                        <option value={1}>1/5</option>
                        <option value={2}>2/5</option>
                        <option value={3}>3/5</option>
                        <option value={4}>4/5</option>
                        <option value={5}>5/5</option>
                      </select>
                    </label>

                    <button
                      type="button"
                      onClick={() => handleDeleteSubject(subject.id)}
                      aria-label={`Remove ${subject.name}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>

                {/* Topics Table */}
                {visibleTopics.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                          <th className="py-2.5 pl-6 pr-3 w-10">Done</th>
                          <th className="py-2.5 px-3">Topic Name</th>
                          <th className="py-2.5 px-3 w-28">Est. Hours</th>
                          <th className="py-2.5 px-3 w-32">Priority</th>
                          <th className="py-2.5 px-3 w-32">Status</th>
                          <th className="py-2.5 px-3 w-24 text-right">Urgency</th>
                          <th className="py-2.5 pl-3 pr-6 w-14 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {visibleTopics.map((topic) => {
                          const { score } = computeTopicPriorityScore(
                            subject,
                            topic.estimatedHours,
                            topic.priority,
                            topic.status,
                            planStartDate
                          );
                          const isDone = topic.status === 'completed';

                          return (
                            <tr
                              key={topic.id}
                              className={`hover:bg-slate-50/80 transition-colors ${
                                isDone ? 'opacity-65' : ''
                              }`}
                            >
                              <td className="py-2.5 pl-6 pr-3">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleUpdateTopic(subject.id, topic.id, {
                                      status: isDone ? 'pending' : 'completed',
                                    })
                                  }
                                  aria-label={`Mark ${topic.title} as ${
                                    isDone ? 'pending' : 'completed'
                                  }`}
                                  className={`w-5 h-5 rounded-sm border flex items-center justify-center transition-colors cursor-pointer ${
                                    isDone
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : 'border-slate-300 bg-white hover:border-blue-600'
                                  }`}
                                >
                                  {isDone && <Check className="w-3.5 h-3.5" />}
                                </button>
                              </td>

                              <td className="py-2.5 px-3">
                                <input
                                  type="text"
                                  value={topic.title}
                                  onChange={(e) =>
                                    handleUpdateTopic(subject.id, topic.id, {
                                      title: e.target.value,
                                    })
                                  }
                                  className={`w-full bg-transparent focus:outline-none focus:border-b focus:border-blue-600 ${
                                    isDone
                                      ? 'line-through text-slate-500'
                                      : 'text-slate-900 font-medium'
                                  }`}
                                />
                              </td>

                              <td className="py-2.5 px-3">
                                <div className="flex items-center gap-1">
                                  <input
                                    type="number"
                                    min={0.5}
                                    max={24}
                                    step={0.5}
                                    value={topic.estimatedHours}
                                    onChange={(e) =>
                                      handleUpdateTopic(subject.id, topic.id, {
                                        estimatedHours: Math.max(
                                          0.5,
                                          parseFloat(e.target.value) || 0.5
                                        ),
                                      })
                                    }
                                    className="w-16 px-2 py-1 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-blue-600"
                                  />
                                  <span className="text-xs text-slate-400">h</span>
                                </div>
                              </td>

                              <td className="py-2.5 px-3">
                                <select
                                  value={topic.priority}
                                  onChange={(e) =>
                                    handleUpdateTopic(subject.id, topic.id, {
                                      priority: e.target.value as TopicPriority,
                                    })
                                  }
                                  className={`px-2 py-1 text-xs bg-transparent border border-slate-200 rounded-md focus:outline-none focus:border-blue-600 ${
                                    PRIORITY_TEXT_CLASS[topic.priority]
                                  }`}
                                >
                                  <option value="critical">{PRIORITY_LABEL.critical}</option>
                                  <option value="high">{PRIORITY_LABEL.high}</option>
                                  <option value="medium">{PRIORITY_LABEL.medium}</option>
                                  <option value="low">{PRIORITY_LABEL.low}</option>
                                </select>
                              </td>

                              <td className="py-2.5 px-3">
                                <select
                                  value={topic.status}
                                  onChange={(e) =>
                                    handleUpdateTopic(subject.id, topic.id, {
                                      status: e.target.value as TopicStatus,
                                    })
                                  }
                                  className={`px-2 py-1 text-xs bg-transparent border border-slate-200 rounded-md focus:outline-none focus:border-blue-600 ${
                                    STATUS_TEXT_CLASS[topic.status]
                                  }`}
                                >
                                  <option value="pending">{STATUS_LABEL.pending}</option>
                                  <option value="in_progress">{STATUS_LABEL.in_progress}</option>
                                  <option value="completed">{STATUS_LABEL.completed}</option>
                                </select>
                              </td>

                              <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-slate-600">
                                {isDone ? '—' : `${score} pts`}
                              </td>

                              <td className="py-2.5 pl-3 pr-6 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTopic(subject.id, topic.id)}
                                  aria-label={`Delete topic ${topic.title}`}
                                  className="p-1.5 text-slate-400 hover:text-red-700 rounded-md transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="px-6 py-5 text-sm text-slate-500">
                    No topics match the current filter in {subject.name}.
                  </div>
                )}

                {/* Inline Add Topic Form */}
                <form
                  onSubmit={(e) => handleAddTopic(e, subject.id)}
                  className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex flex-wrap items-center gap-3"
                >
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) => updateDraft(subject.id, { title: e.target.value })}
                    placeholder={`Add topic to ${subject.code || subject.name}...`}
                    className="flex-1 min-w-[200px] px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0.5}
                      max={20}
                      step={0.5}
                      value={draft.estimatedHours}
                      onChange={(e) =>
                        updateDraft(subject.id, { estimatedHours: e.target.value })
                      }
                      aria-label="Estimated hours"
                      className="w-20 px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
                    />
                    <span className="text-xs text-slate-500">hrs</span>
                  </div>

                  <select
                    value={draft.priority}
                    onChange={(e) =>
                      updateDraft(subject.id, {
                        priority: e.target.value as TopicPriority,
                      })
                    }
                    aria-label="Topic priority"
                    className="px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600"
                  >
                    <option value="critical">Critical Priority</option>
                    <option value="high">High Priority</option>
                    <option value="medium">Medium Priority</option>
                    <option value="low">Low Priority</option>
                  </select>

                  <select
                    value={draft.status}
                    onChange={(e) =>
                      updateDraft(subject.id, {
                        status: e.target.value as TopicStatus,
                      })
                    }
                    aria-label="Topic status"
                    className="px-2.5 py-1.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:border-blue-600"
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                  </select>

                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Topic
                  </button>
                </form>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
