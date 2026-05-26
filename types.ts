export interface ResourceFormData {
  resourceType: string;
  subject: string;
  yearGroup: string;
  level: string;
  topic: string;
  subtopics: string;
  learningObjectives: string;
  priorKnowledge: string;
  difficulty: string;
  differentiation: string;
  questionTypes: string[];
  numQuestions: number;
  markingPreference: string;
  additionalNotes: string;
  ealEnabled: boolean;
  ealLanguages: string[];
  uploadedContent: string; // extracted text from uploaded files
  remixContent: string; // uploaded worksheet to remix
  remixMode: boolean; // whether to generate a similar worksheet
  sourceIds: string[]; // backend source IDs from /ingest
}

export interface Question {
  id: number;
  type: string;
  text: string;
  marks: number;
  hint?: string;
  sentenceStarter?: string;
  wordBank?: string[];
  options?: string[];
  answer: string;
  acceptableAlternatives?: string[];
  exampleAnswers?: string[];
  markSchemeNotes?: string;
  commonErrors?: string[];
  rationale?: string;
  section: string;
  difficulty: 'support' | 'core' | 'stretch';
}

export interface Section {
  title: string;
  instructions: string;
  questions: Question[];
}

export interface VocabularyItem {
  term: string;
  definition: string;
  ealTranslations?: Record<string, string>;
}

export interface ExternalResource {
  name: string;
  url: string;
  description: string;
}

export interface TeacherOverview {
  intendedUse: string;
  timeEstimate: string;
  equipmentNeeded: string[];
  differentiationNotes: {
    support: string;
    stretch: string;
  };
  misconceptions: string[];
  assumptions: string[];
  ealNotes?: string;
  externalResources: ExternalResource[];
  optionalChallenge: string;
  challengeAnswer: string;
}

export interface GeneratedWorksheet {
  title: string;
  topic: string;
  subject: string;
  yearGroup: string;
  level: string;
  teacherOverview: TeacherOverview;
  vocabularyBox: VocabularyItem[];
  sections: Section[];
  extensionTask: string;
  totalMarks: number;
  ealWords: EALWord[];
}

export interface EALWord {
  english: string;
  translations: Record<string, string>;
  context: string;
}

export const RESOURCE_TYPES = [
  'Worksheet', 'Quiz', 'Exit Ticket', 'Retrieval Practice',
  'Exam-Style Questions', 'Inquiry Task', 'Revision Pack', 'Homework', 'Cover Work',
];

export const SUBJECTS = [
  'Science', 'Biology', 'Chemistry', 'Physics', 'Mathematics', 'English',
  'History', 'Geography', 'Computer Science', 'French', 'Spanish', 'German',
  'Art', 'Music', 'PE', 'Design & Technology', 'Business Studies', 'Economics',
  'Psychology', 'Sociology', 'Religious Studies', 'Drama', 'Media Studies',
];

export const YEAR_GROUPS = [
  'Year 1', 'Year 2', 'Year 3', 'Year 4', 'Year 5', 'Year 6',
  'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13',
];

export const LEVELS = [
  'Foundation', 'Standard', 'Higher', 'GCSE Foundation', 'GCSE Higher',
  'IGCSE', 'A-Level', 'IB MYP', 'IB DP', 'BTEC',
];

export const DIFFICULTIES = ['Low', 'Medium', 'High', 'Mixed'];

export const DIFFERENTIATION_OPTIONS = [
  'Mixed Ability', '3-Tier (Support / Core / Stretch)', 'Support + Stretch',
  'EAL Support', 'SEND Support', 'No Specific Differentiation',
];

export const QUESTION_TYPE_OPTIONS = [
  'Multiple Choice', 'Short Answer', 'Extended Response', 'Calculations',
  'Matching', 'Fill in the Blanks', 'True/False', 'Data Analysis', 'Reasoning',
];

export const MARKING_PREFERENCES = [
  'Mark Scheme with Points', 'Answers Only', 'Detailed Mark Scheme', 'No Answers',
];

export const EAL_LANGUAGES = [
  'Polish', 'Romanian', 'Urdu', 'Punjabi', 'Bengali', 'Arabic', 'Somali',
  'Portuguese', 'Spanish', 'French', 'Turkish', 'Chinese (Simplified)', 'Chinese (Traditional)',
  'Lithuanian', 'Hindi', 'Tamil', 'Pashto',
];

export const DEFAULT_FORM_DATA: ResourceFormData = {
  resourceType: 'Worksheet',
  subject: 'Science',
  yearGroup: 'Year 9',
  level: 'Standard',
  topic: '',
  subtopics: '',
  learningObjectives: '',
  priorKnowledge: '',
  difficulty: 'Medium',
  differentiation: 'Mixed Ability',
  questionTypes: ['Short Answer', 'Multiple Choice'],
  numQuestions: 8,
  markingPreference: 'Mark Scheme with Points',
  additionalNotes: '',
  ealEnabled: false,
  ealLanguages: [],
  uploadedContent: '',
  remixContent: '',
  remixMode: false,
  sourceIds: [],
};
