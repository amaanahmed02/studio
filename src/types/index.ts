
export type UserRole = 'Admin' | 'Student' | 'Faculty';
export type SessionType = 'Odd' | 'Even' | '';

export interface User {
  id: string;
  name: string | null;
  email: string | null;
  role: UserRole;
  institution?: string;
  department?: string;
  academicYear?: string;
  session?: SessionType;
  semester?: string;
}

export interface Student {
  id: string;
  rollNo: string;
  name: string;
  userId?: string; // Link to User if student is also a user
  email?: string;
  institution: string;
  department?: string;
  academicYear: string;
  session: SessionType;
  semester: string;
}


export interface Project {
  id:string;
  title: string;
  description: string;
  institution: string;
  academicYear: string;
  session: SessionType;
  semester: string;
  activities: Activity[];
  allActivities: Activity[]; // Master list of all activities, including removed ones
}

export interface Activity {
  id: string;
  name: string;
  description: string;
  weightage: number;
  templateName?: string; // e.g., 'Site Analysis'
  criteria: Criteria[];
}

export const evaluationLevels = [
    { id: 'el1', name: 'Exceeds Expectation', description: 'Work is above expected standard, with no changes/improvement required', score: 5 },
    { id: 'el2', name: 'Commendable', description: 'Work meets high standards with strong clarity and minimal feedback; less than 10% corrections suggested', score: 4 },
    { id: 'el3', name: 'Satisfactory', description: 'Work is above expected standards, with only few comments and less than 25% corrections', score: 3 },
    { id: 'el4', name: 'Met Criteria', description: 'Work is upto the required standards with more than half of the expected outcomes satisfied, yet more than 50% changes are suggested', score: 2 },
    { id: 'el5', name: 'Less Satisfactory', description: 'Work showcases basic knowledge and understanding, yet more than 75% corrections are suggested', score: 1 },
    { id: 'el6', name: 'Did not meet Criteria', description: 'Work is unacceptable or was not submitted/presented', score: 0 },
] as const;


export type EvaluationLevel = (typeof evaluationLevels)[number];
export type EvaluationLevelId = EvaluationLevel['id'];

export const bloomsLevels = [
    { name: 'Remember', description: 'Recall facts, terms, and basic concepts. (e.g., list, define, identify)' },
    { name: 'Understand', description: 'Explain ideas, interpret meaning. (e.g., summarize, describe, classify)' },
    { name: 'Apply', description: 'Use knowledge in new situations. (e.g., implement, solve, use)' },
    { name: 'Analyze', description: 'Break down information, examine relationships. (e.g., compare, differentiate, organize)' },
    { name: 'Evaluate', description: 'Judge or justify decisions based on criteria. (e.g., critique, assess, recommend)' },
    { name: 'Create', description: 'Put elements together to form something new or original. (e.g., design, develop, construct)' },
    { name: 'Not applicable', description: 'This criterion does not map to a specific Bloom\'s level.' },
] as const;


export interface Criteria {
  id: string;
  text: string; // The main topic, e.g., "Clarity of Presentation"
  subText?: string; // The bullet points from the image, formatted as a single string.
  weightage: number;
  levelDescriptions: Partial<Record<EvaluationLevelId, string>>;
  bloomsLevel?: string;
}


export interface StudentEvaluation {
  id: string;
  studentId: string;
  activityId: string;
  criteriaEvaluations: CriteriaEvaluation[];
  overallComment?: string;
  evaluatorId?: string;
  totalScore?: number; // Added to store the calculated score
}

export interface ActivityStatus {
  studentId: string;
  activityId: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  evaluatorId?: string;
  totalScore?: number;
}
