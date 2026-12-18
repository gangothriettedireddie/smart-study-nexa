import { SubjectColor, TopicPriority, TopicStatus } from '../types/planner';

export const SUBJECT_COLOR_STYLES: Record<
  SubjectColor,
  {
    label: string;
    swatch: string;
    tintBg: string;
    border: string;
    text: string;
  }
> = {
  blue: {
    label: 'Cobalt',
    swatch: 'bg-blue-600',
    tintBg: 'bg-blue-50/70',
    border: 'border-blue-200',
    text: 'text-blue-800',
  },
  emerald: {
    label: 'Sage',
    swatch: 'bg-emerald-600',
    tintBg: 'bg-emerald-50/70',
    border: 'border-emerald-200',
    text: 'text-emerald-800',
  },
  amber: {
    label: 'Ochre',
    swatch: 'bg-amber-600',
    tintBg: 'bg-amber-50/70',
    border: 'border-amber-200',
    text: 'text-amber-800',
  },
  rose: {
    label: 'Crimson',
    swatch: 'bg-rose-600',
    tintBg: 'bg-rose-50/70',
    border: 'border-rose-200',
    text: 'text-rose-800',
  },
  violet: {
    label: 'Indigo',
    swatch: 'bg-violet-600',
    tintBg: 'bg-violet-50/70',
    border: 'border-violet-200',
    text: 'text-violet-800',
  },
  cyan: {
    label: 'Teal',
    swatch: 'bg-cyan-600',
    tintBg: 'bg-cyan-50/70',
    border: 'border-cyan-200',
    text: 'text-cyan-800',
  },
};

export const PRIORITY_LABEL: Record<TopicPriority, string> = {
  critical: 'Critical',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export const PRIORITY_TEXT_CLASS: Record<TopicPriority, string> = {
  critical: 'text-red-700 font-semibold',
  high: 'text-amber-700 font-semibold',
  medium: 'text-slate-700 font-medium',
  low: 'text-slate-500 font-normal',
};

export const STATUS_LABEL: Record<TopicStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
};

export const STATUS_TEXT_CLASS: Record<TopicStatus, string> = {
  pending: 'text-amber-700',
  in_progress: 'text-blue-700',
  completed: 'text-emerald-700',
};
