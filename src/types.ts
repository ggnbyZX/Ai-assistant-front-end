export type SubjectId = "math" | "physics" | "georgian" | "history";
export type GradeId = "7" | "8" | "9" | "10" | "11" | "12";
export type AppTab = "tutor" | "quiz" | "teacher" | "progress";
export type TutorLoadingAction = "start" | "next_hint" | "check_attempt" | "full_explanation" | null;

export interface SubjectMeta {
  id: SubjectId;
  label: string;
  shortLabel: string;
  sampleGrade: GradeId;
  imageUrl: string;
  tagline: string;
  samples: string[];
}

export const HERO_COVER_IMAGE = "/src/assets/images/nabiji_hero_cover_1797430756179.jpg";

export const SUBJECTS: SubjectMeta[] = [
  {
    id: "math",
    label: "მათემატიკა",
    shortLabel: "მათემატიკა",
    sampleGrade: "9",
    imageUrl: "/src/assets/images/subject_math_visual_1797430756975.jpg",
    tagline: "განტოლებები, ფუნქციები და გეომეტრიული ლოგიკა",
    samples: [
      "როგორ ამოვხსნა x² - 5x + 6 = 0?",
      "იპოვეთ მართკუთხა სამკუთხედის ჰიპოტენუზა, თუ კათეტებია 6 სმ და 8 სმ.",
      "გაამარტივეთ გამოსახულება: (a + b)² - (a - b)²",
    ],
  },
  {
    id: "physics",
    label: "ფიზიკა",
    shortLabel: "ფიზიკა",
    sampleGrade: "9",
    imageUrl: "/src/assets/images/subject_physics_visual_1797430757182.jpg",
    tagline: "მოძრაობა, ძალები, ენერგია და ოპტიკა",
    samples: [
      "ავტომობილი მოძრაობს 72 კმ/სთ სიჩქარით. რა მანძილს გაივლის ის 15 წამში?",
      "4 კგ მასის სხეულზე მოქმედებს 12 ნ ძალა. რისი ტოლია სხეულის აჩქარება?",
      "რატომ ცურავს ყინული წყლის ზედაპირზე არქიმედეს კანონის მიხედვით?",
    ],
  },
  {
    id: "georgian",
    label: "ქართული",
    shortLabel: "ქართული",
    sampleGrade: "10",
    imageUrl: "/src/assets/images/subject_humanities_visual_1797430759834.jpg",
    tagline: "ტექსტის ანალიზი, გრამატიკა და ესეს აგება",
    samples: [
      "რა მხატვრულ-იდეური დატვირთვა აქვს ქაჯეთის ციხის აღებას „ვეფხისტყაოსანში“?",
      "როდის იწერება მძიმე რთულ ქვეწყობილ წინადადებაში კავშირის „რომ“ წინ?",
      "როგორ ავაგო არგუმენტირებული ესეს შესავალი აბზაცი?",
    ],
  },
  {
    id: "history",
    label: "ისტორია",
    shortLabel: "ისტორია",
    sampleGrade: "11",
    imageUrl: "/src/assets/images/subject_humanities_visual_1797430759834.jpg",
    tagline: "მიზეზ-შედეგობრივი კავშირები და ეპოქების ანალიზი",
    samples: [
      "რა სტრატეგიული მიზეზები განაპირობებდა დიდგორის ბრძოლაში გამარჯვებას?",
      "რატომ გატარდა რუის-ურბნისის საეკლესიო კრება და რა შედეგი მოიტანა?",
      "რა იყო სამრეწველო რევოლუციის მთავარი სოციალური შედეგები XIX საუკუნეში?",
    ],
  },
];

export const GRADES: GradeId[] = ["7", "8", "9", "10", "11", "12"];

export interface TutorStepItem {
  title: string;
  explanation: string;
}

export interface VisualGraphConfig {
  enabled: boolean;
  kind: "quadratic" | "linear" | "none";
  a: number;
  b: number;
  c: number;
  title: string;
  xLabel: string;
  yLabel: string;
}

export interface TutorApiResponse {
  headline: string;
  guidance: string;
  guidingQuestion: string;
  isCorrect: boolean;
  strengths: string;
  specificError: string;
  steps: TutorStepItem[];
  finalAnswer: string;
  keyTakeaway: string;
  visualGraph?: VisualGraphConfig;
}

export interface ConversationTurn {
  id: string;
  sender: "student" | "ai";
  kind: "problem" | "hint" | "attempt" | "feedback" | "explanation";
  headline?: string;
  text: string;
  imagePreview?: string;
  guidingQuestion?: string;
  strengths?: string;
  specificError?: string;
  isCorrect?: boolean;
  steps?: TutorStepItem[];
  finalAnswer?: string;
  keyTakeaway?: string;
  visualGraph?: VisualGraphConfig;
  createdAtMs: number;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  hint: string;
  explanation: string;
}

export interface QuizData {
  quizTitle: string;
  questions: QuizQuestion[];
}

export interface TeacherExercise {
  tier: "საბაზისო" | "საშუალო" | "გაღრმავებული";
  question: string;
  firstHint: string;
  solutionOutline: string;
}

export interface TeacherMistakeItem {
  mistake: string;
  whyItHappens: string;
  teacherTip: string;
}

export interface TeacherPackage {
  worksheetTitle: string;
  conspectus: {
    coreIdea: string;
    keyRules: string[];
    formulaOrDates: string[];
  };
  exercises: TeacherExercise[];
  commonMistakes: TeacherMistakeItem[];
}

export interface BrainTeaserData {
  title: string;
  riddle: string;
  hint: string;
  answer: string;
  funFact: string;
}

export interface CheerState {
  id: string;
  variant: "toast" | "celebration";
  title: string;
  message: string;
  badgeText?: string;
  points?: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  role: "student" | "teacher";
  grade: GradeId;
  totalPoints: number;
  completedSessions: number;
  quizzesPassed: number;
}

export interface LearningSessionRecord {
  id: string;
  ownerId: string;
  subject: SubjectId;
  grade: GradeId;
  problemText: string;
  personalNote?: string;
  hintLevel: number;
  attemptsCount: number;
  status: "in_progress" | "solved";
  lastHeadline: string;
  lastGuidance: string;
  turns?: ConversationTurn[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface QuizResultRecord {
  id: string;
  ownerId: string;
  subject: SubjectId;
  grade: GradeId;
  quizTitle: string;
  score: number;
  totalQuestions: number;
  createdAtMs: number;
}

export interface TeacherMaterialRecord {
  id: string;
  ownerId: string;
  subject: SubjectId;
  grade: GradeId;
  topic: string;
  worksheetTitle: string;
  coreIdea: string;
  exercisesCount: number;
  notes?: string;
  createdAtMs: number;
}
