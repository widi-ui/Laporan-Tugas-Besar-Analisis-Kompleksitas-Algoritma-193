export const SITE_INFO = {
  university: "Telkom University",
  faculty: "Fakultas Informatika",
  facultyName: "Fakultas Informatika",
  facultyEnglish: "School of Computing",
  courseCode: "",
  courseName: "Analisis Kompleksitas Algoritma",
  course: "Analisis Kompleksitas Algoritma",
  semester: "Semester Ganjil 2026/2027",
  topicNumber: 193,
  topic: "Topik 193 — Urutan Presentasi Kelompok (Faktorial)",

  members: [
    "Gede Yogi Yogesvara Dita Diasta 109082500037",
    "Hananto Widi Utomo 109082500108",
    "Agung Tri Utomo 109082500048",
  ],
  dataset: {
    name: "Students Performance in Exams",
    source: "Kaggle",
    url: "https://www.kaggle.com/datasets/spscientist/students-performance-in-exams",
  },
} as const;

export const SITE_IMAGES = {
  logo: `${import.meta.env.BASE_URL}images/logo-telu.png`,
  campus: `${import.meta.env.BASE_URL}images/kampus-telu.jpg`,
} as const;
