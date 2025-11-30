
export interface LessonDef {
  id: string;
  topic: string;
  label: string;
  icon: string;
}

export interface UnitDef {
  level: string;
  title: string;
  description: string;
  color: string;
  lessons: LessonDef[];
}

export const COURSE_UNITS: UnitDef[] = [
  {
    level: 'A0',
    title: 'بنیادی تعارف', // Basic Intro
    description: 'اطالوی زبان کی بنیادیں',
    color: 'bg-green-500',
    lessons: [
      { id: 'a0-l1', topic: 'Greetings', label: 'سلام دعا', icon: '👋' },
      { id: 'a0-l2', topic: 'Alphabet', label: 'حروف تہجی', icon: 'abc' },
      { id: 'a0-l3', topic: 'Numbers 1-10', label: 'گنتی 1-10', icon: '🔢' },
      { id: 'a0-l4', topic: 'Yes/No', label: 'ہاں / نہیں', icon: '👍' },
      { id: 'a0-l5', topic: 'Common Phrases', label: 'عام جملے', icon: '💬' },
    ]
  },
  {
    level: 'A1',
    title: 'ابتدائی گفتگو', // Beginner
    description: 'اپنے بارے میں بتانا سیکھیں',
    color: 'bg-blue-500',
    lessons: [
      { id: 'a1-l1', topic: 'Family', label: 'خاندان', icon: '👨‍👩‍👧‍👦' },
      { id: 'a1-l2', topic: 'Food', label: 'کھانا', icon: '🍕' },
      { id: 'a1-l3', topic: 'Colors', label: 'رنگ', icon: '🎨' },
      { id: 'a1-l4', topic: 'Animals', label: 'جانور', icon: '🐕' },
      { id: 'a1-l5', topic: 'My Home', label: 'میرا گھر', icon: '🏠' },
      { id: 'a1-l6', topic: 'Verbs: To Be', label: 'فعل: ہونا', icon: '🏃' },
    ]
  },
  {
    level: 'A2',
    title: 'روزمرہ زندگی', // Daily Life (Intermediate)
    description: 'شہر میں گھومنا اور خریداری',
    color: 'bg-purple-500',
    lessons: [
      { id: 'a2-l1', topic: 'Travel', label: 'سفر', icon: '✈️' },
      { id: 'a2-l2', topic: 'Weather', label: 'موسم', icon: '☀️' },
      { id: 'a2-l3', topic: 'Shopping', label: 'خریداری', icon: '🛍️' },
      { id: 'a2-l4', topic: 'Directions', label: 'راستہ پوچھنا', icon: '🗺️' },
      { id: 'a2-l5', topic: 'Time', label: 'وقت', icon: '⌚' },
      { id: 'a2-l6', topic: 'Past Tense', label: 'ماضی', icon: '🔙' },
    ]
  },
  {
    level: 'B1',
    title: 'کام اور مشاغل', // Work & Hobbies
    description: 'پیچیدہ جملے اور کام کی باتیں',
    color: 'bg-yellow-500',
    lessons: [
      { id: 'b1-l1', topic: 'Professions', label: 'پیشے', icon: '💼' },
      { id: 'b1-l2', topic: 'Hobbies', label: 'مشاغل', icon: '🎸' },
      { id: 'b1-l3', topic: 'Health', label: 'صحت', icon: '🏥' },
      { id: 'b1-l4', topic: 'Future Tense', label: 'مستقبل', icon: '🔮' },
      { id: 'b1-l5', topic: 'Opinions', label: 'رائے دینا', icon: '🗣️' },
    ]
  },
  {
    level: 'B2',
    title: 'ثقافت اور میڈیا', // Culture & Media
    description: 'مکمل روانی کی طرف',
    color: 'bg-orange-500',
    lessons: [
      { id: 'b2-l1', topic: 'Cinema', label: 'سینما', icon: '🎬' },
      { id: 'b2-l2', topic: 'Environment', label: 'ماحول', icon: '🌍' },
      { id: 'b2-l3', topic: 'Technology', label: 'ٹیکنالوجی', icon: '💻' },
      { id: 'b2-l4', topic: 'Subjunctive', label: 'پیچیدہ گرائمر', icon: '📚' },
    ]
  },
  {
    level: 'C1',
    title: 'ماہرانہ سطح', // Expert
    description: 'ادب، سیاست اور بحث',
    color: 'bg-red-500',
    lessons: [
      { id: 'c1-l1', topic: 'Politics', label: 'سیاست', icon: '🏛️' },
      { id: 'c1-l2', topic: 'Literature', label: 'ادب', icon: '📖' },
      { id: 'c1-l3', topic: 'Economy', label: 'معیشت', icon: '📈' },
      { id: 'c1-l4', topic: 'Debates', label: 'مباحثہ', icon: '🤝' },
    ]
  }
];
