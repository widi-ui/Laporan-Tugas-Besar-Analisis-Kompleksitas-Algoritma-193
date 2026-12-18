/**
 * Identitas kelompok dan mata kuliah yang tampil di top bar, header, dan footer.
 * Ganti isi file ini saja untuk memperbarui nama anggota, semester, atau topik.
 */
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

/** Gambar opsional di public/images/. Bila file belum ada, tampilan otomatis memakai cadangan vektor. */
export const SITE_IMAGES = {
  logo: `${import.meta.env.BASE_URL}images/logo-telu.png`,
  campus: `${import.meta.env.BASE_URL}images/kampus-telu.jpg`,
} as const;
