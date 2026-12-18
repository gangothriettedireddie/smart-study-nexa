import { AvailabilityConfig, StudentProfile, Subject } from '../types/planner';

export function getTodayLocalISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseISO: string, days: number): string {
  const [y, m, d] = baseISO.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export interface PlannerPreset {
  id: string;
  label: string;
  description: string;
  profile: StudentProfile;
  availability: AvailabilityConfig;
  subjects: Subject[];
}

export function createEngineeringPreset(baseDate = getTodayLocalISO()): PlannerPreset {
  return {
    id: 'engineering',
    label: 'B.Tech Finals',
    description: '4 core engineering subjects with staggered exams over 14 days',
    profile: {
      name: 'Aarav Mehta',
      program: 'B.Tech Computer Science · Semester 5',
      goal: 'Clear all pending high-weightage modules with 24h buffer before each exam.',
      planStartDate: baseDate,
    },
    availability: {
      dailyHours: {
        mon: 4,
        tue: 4,
        wed: 4.5,
        thu: 4,
        fri: 4.5,
        sat: 6.5,
        sun: 6,
      },
      preferredStartTime: '16:30',
      sessionDurationMinutes: 60,
      breakMinutes: 15,
      reserveExamEveRevision: true,
      interleaveSubjects: true,
    },
    subjects: [
      {
        id: 'subj-algo',
        name: 'Design & Analysis of Algorithms',
        code: 'CS301',
        examDate: addDaysISO(baseDate, 5),
        difficulty: 5,
        color: 'blue',
        topics: [
          {
            id: 'top-dp',
            title: 'Dynamic Programming & Memoization',
            estimatedHours: 3,
            priority: 'critical',
            status: 'pending',
            notes: 'Focus on knapsack, LCS, and matrix chain multiplication.',
          },
          {
            id: 'top-graph',
            title: 'Shortest Paths & Minimum Spanning Trees',
            estimatedHours: 2.5,
            priority: 'high',
            status: 'in_progress',
            notes: 'Dijkstra, Bellman-Ford, Kruskal proof sketches.',
          },
          {
            id: 'top-np',
            title: 'NP-Completeness & Reductions',
            estimatedHours: 2,
            priority: 'medium',
            status: 'pending',
          },
          {
            id: 'top-greedy',
            title: 'Greedy Interval & Huffman Coding',
            estimatedHours: 1.5,
            priority: 'low',
            status: 'completed',
          },
        ],
      },
      {
        id: 'subj-os',
        name: 'Operating Systems',
        code: 'CS304',
        examDate: addDaysISO(baseDate, 8),
        difficulty: 4,
        color: 'emerald',
        topics: [
          {
            id: 'top-deadlock',
            title: 'Deadlocks & Banker’s Algorithm',
            estimatedHours: 2,
            priority: 'critical',
            status: 'pending',
          },
          {
            id: 'top-paging',
            title: 'Virtual Memory, Paging & Page Replacement',
            estimatedHours: 3,
            priority: 'high',
            status: 'pending',
          },
          {
            id: 'top-sched',
            title: 'CPU Scheduling & Process Synchronization',
            estimatedHours: 2,
            priority: 'medium',
            status: 'in_progress',
          },
        ],
      },
      {
        id: 'subj-dbms',
        name: 'Database Management Systems',
        code: 'CS307',
        examDate: addDaysISO(baseDate, 11),
        difficulty: 3,
        color: 'amber',
        topics: [
          {
            id: 'top-norm',
            title: 'Normalization (3NF, BCNF) & Functional Dependencies',
            estimatedHours: 2.5,
            priority: 'high',
            status: 'pending',
          },
          {
            id: 'top-tx',
            title: 'Transactions, Serializability & 2PL Locking',
            estimatedHours: 2.5,
            priority: 'critical',
            status: 'pending',
          },
          {
            id: 'top-btree',
            title: 'B+ Tree Indexing & Query Optimization',
            estimatedHours: 2,
            priority: 'medium',
            status: 'pending',
          },
        ],
      },
      {
        id: 'subj-cn',
        name: 'Computer Networks',
        code: 'CS312',
        examDate: addDaysISO(baseDate, 14),
        difficulty: 3,
        color: 'violet',
        topics: [
          {
            id: 'top-tcp',
            title: 'TCP Congestion Control & Flow Control',
            estimatedHours: 2.5,
            priority: 'high',
            status: 'pending',
          },
          {
            id: 'top-subnet',
            title: 'IPv4 Subnetting, CIDR & Routing Protocols',
            estimatedHours: 2,
            priority: 'critical',
            status: 'pending',
          },
          {
            id: 'top-dns',
            title: 'Application Layer: HTTP/3, DNS & TLS',
            estimatedHours: 1.5,
            priority: 'low',
            status: 'pending',
          },
        ],
      },
    ],
  };
}

export function createPreMedPreset(baseDate = getTodayLocalISO()): PlannerPreset {
  return {
    id: 'premed',
    label: 'Science & Boards',
    description: 'Biology, Organic Chemistry, Physics & Calculus intensive week',
    profile: {
      name: 'Diya Nair',
      program: 'Senior Pre-Med & Board Exam Track',
      goal: 'Master high-yield reaction mechanisms and problem sets before mocks.',
      planStartDate: baseDate,
    },
    availability: {
      dailyHours: {
        mon: 5,
        tue: 5,
        wed: 4.5,
        thu: 5,
        fri: 5,
        sat: 7,
        sun: 6,
      },
      preferredStartTime: '08:30',
      sessionDurationMinutes: 90,
      breakMinutes: 15,
      reserveExamEveRevision: true,
      interleaveSubjects: true,
    },
    subjects: [
      {
        id: 'subj-chem',
        name: 'Organic Chemistry',
        code: 'CHM202',
        examDate: addDaysISO(baseDate, 4),
        difficulty: 5,
        color: 'rose',
        topics: [
          {
            id: 'top-carbonyl',
            title: 'Carbonyl Reactions & Aldol Condensations',
            estimatedHours: 3.5,
            priority: 'critical',
            status: 'pending',
          },
          {
            id: 'top-stereo',
            title: 'Stereochemistry & R/S Configuration',
            estimatedHours: 2,
            priority: 'high',
            status: 'in_progress',
          },
        ],
      },
      {
        id: 'subj-bio',
        name: 'Molecular & Cell Biology',
        code: 'BIO210',
        examDate: addDaysISO(baseDate, 7),
        difficulty: 3,
        color: 'emerald',
        topics: [
          {
            id: 'top-genetics',
            title: 'Gene Regulation & Lac/Trp Operons',
            estimatedHours: 2.5,
            priority: 'high',
            status: 'pending',
          },
          {
            id: 'top-metab',
            title: 'Cellular Respiration & Oxidative Phosphorylation',
            estimatedHours: 2,
            priority: 'medium',
            status: 'pending',
          },
        ],
      },
      {
        id: 'subj-phys',
        name: 'Electromagnetism & Optics',
        code: 'PHY204',
        examDate: addDaysISO(baseDate, 10),
        difficulty: 4,
        color: 'blue',
        topics: [
          {
            id: 'top-gauss',
            title: 'Gauss’s Law & Electric Potential',
            estimatedHours: 3,
            priority: 'critical',
            status: 'pending',
          },
          {
            id: 'top-optics',
            title: 'Wave Interference & Diffraction',
            estimatedHours: 2,
            priority: 'medium',
            status: 'pending',
          },
        ],
      },
    ],
  };
}
