import type { Lang } from "./api";

const strings = {
  tagline: { th: "ตรวจเช็กอาการเบื้องต้นด้วย AI", en: "AI-assisted symptom checker" },
  navCheck: { th: "ตรวจอาการ", en: "Check symptoms" },
  navModel: { th: "เกี่ยวกับโมเดล", en: "About the model" },
  heroTitle: { th: "สุขภาพดี\nดูแลอย่างมั่นใจ", en: "Healthy Life,\nTrusted Care" },
  heroBody: {
    th: "เล่าอาการเป็นภาษาพูดได้เลย Medora จะบอกโรคที่เป็นไปได้ พร้อมเหตุผล ระดับความเร่งด่วน และคำแนะนำในการดูแลตัวเอง",
    en: "Describe how you feel in your own words. Medora shows likely conditions, why, how urgent they are, and how to look after yourself.",
  },
  getStarted: { th: "เริ่มตรวจอาการ", en: "Get Started" },
  learnMore: { th: "เกี่ยวกับโมเดล", en: "Learn More" },
  commonTitle: { th: "โรคที่พบบ่อย", en: "Common Conditions" },
    close: { th: "ปิด", en: "Close" },
  formTitle: { th: "ตรวจเช็กอาการ", en: "Check your symptoms" },
  formSubtitle: {
    th: "พิมพ์เล่าอาการ หรือค้นหาแล้วเลือกจากรายการ เลือกได้หลายอาการ",
    en: "Describe how you feel, or search and pick from the list. Add as many as you have.",
  },
  orSearch: { th: "หรือค้นหาจากรายการ", en: "Or search the list" },
  statDiseases: { th: "โรค", en: "conditions" },
  statSymptoms: { th: "อาการ", en: "symptoms" },
  statLanguages: { th: "ภาษา ไทย / อังกฤษ", en: "languages, Thai / English" },
  commonSubtitle: {
    th: "ข้อมูลเบื้องต้น ข้อควรปฏิบัติ และแผนกที่ควรไปพบแพทย์",
    en: "Quick facts, precautions and which department to visit",
  },
  viewDetails: { th: "ดูรายละเอียด", en: "View details" },
  freeTextLabel: { th: "เล่าอาการของคุณ", en: "Describe your symptoms" },
  freeTextPlaceholder: {
    th: "เช่น ปวดหัว ตัวร้อน คลื่นไส้ มา 2 วัน",
    en: "e.g. headache, fever and nausea for 2 days",
  },
  extract: { th: "ดึงอาการจากข้อความ", en: "Find symptoms in text" },
  extracting: { th: "กำลังวิเคราะห์…", en: "Analysing…" },
  noneFound: {
    th: "ไม่พบอาการที่ตรงกับรายการ ลองใช้คำอื่น หรือค้นหาจากรายการด้านล่าง",
    en: "No matching symptoms found. Try other words or search the list below.",
  },
  foundVia: { th: "พบ {n} อาการ", en: "Found {n} symptoms" },
  viaClaude: { th: "(วิเคราะห์โดย Claude)", en: "(analysed by Claude)" },
  searchLabel: { th: "ค้นหาอาการ", en: "Search symptoms" },
  searchPlaceholder: { th: "พิมพ์ชื่ออาการ เช่น ไอ, คัน, ปวดข้อ", en: "Type a symptom, e.g. cough, itching" },
  selected: { th: "อาการที่เลือก", en: "Selected symptoms" },
  selectedEmpty: { th: "ยังไม่ได้เลือกอาการ", en: "No symptoms selected yet" },
  clear: { th: "ล้างทั้งหมด", en: "Clear all" },
  analyse: { th: "วิเคราะห์อาการ", en: "Analyse symptoms" },
  analysing: { th: "กำลังวิเคราะห์…", en: "Analysing…" },
  tipMore: {
    th: "เลือกอย่างน้อย 3 อาการจะได้ผลที่แม่นยำขึ้น",
    en: "Select at least 3 symptoms for a more reliable result",
  },
  resultsTitle: { th: "ผลการวิเคราะห์", en: "Model Results" },
  lowConfidence: {
    th: "ข้อมูลยังไม่พอให้ระบบมั่นใจ ลองเพิ่มอาการอื่นที่มี หรือปรึกษาแพทย์",
    en: "The model isn't confident with these symptoms. Add more symptoms or consult a doctor.",
  },
  scoreExplain: {
    th: "เปอร์เซ็นต์คือสัดส่วนความเป็นไปได้เมื่อเทียบกันระหว่าง 3 อันดับแรก ไม่ใช่โอกาสที่จะเป็นโรคนั้นจริง",
    en: "Percentages compare the top three against each other; they are not the chance that you have the condition.",
  },
  redFlagTitle: { th: "อาการที่ต้องระวัง", en: "Warning signs" },
  emergencyTitle: { th: "อาจเป็นภาวะฉุกเฉิน", en: "This may be an emergency" },
  emergencyBody: {
    th: "หากมีอาการรุนแรง โทร 1669 (สายด่วนการแพทย์ฉุกเฉิน) หรือไปห้องฉุกเฉินที่ใกล้ที่สุดทันที",
    en: "If symptoms are severe, call 1669 (Thailand emergency) or go to the nearest emergency room now.",
  },
  urgency_emergency: { th: "ฉุกเฉิน", en: "Emergency" },
  urgency_urgent: { th: "ควรพบแพทย์เร็ว", en: "See a doctor soon" },
  urgency_routine: { th: "ดูแลตัวเองได้ / พบแพทย์หากไม่ดีขึ้น", en: "Self-care / see a doctor if not improving" },
  department: { th: "แผนกที่แนะนำ", en: "Suggested department" },
  why: { th: "ทำไมระบบถึงคิดแบบนี้", en: "Why the model thinks so" },
  whyHint: {
    th: "แถบยาวแปลว่าอาการนั้นสนับสนุนโรคนี้มาก แถบสีเทาแปลว่าไม่ค่อยเกี่ยวข้อง",
    en: "Longer bars mean the symptom points strongly to this condition; grey bars mean it doesn't.",
  },
  precautions: { th: "ข้อควรปฏิบัติ", en: "Precautions" },
  diet: { th: "อาหารที่แนะนำ", en: "Diet" },
  lifestyle: { th: "การใช้ชีวิต", en: "Lifestyle" },
  disclaimerTitle: { th: "ข้อควรทราบ", en: "Important" },
  startOver: { th: "เริ่มใหม่", en: "Start over" },
  error: { th: "เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง", en: "Something went wrong. Please try again." },
  modelTitle: { th: "โมเดลทำงานอย่างไร", en: "How the model works" },
  modelIntro: {
    th: "Medora ใช้ Logistic Regression ที่เทรนจากชุดข้อมูลอาการ 41 โรค ทุกตัวเลขด้านล่างวัดด้วย 5-fold cross-validation หลังลบข้อมูลซ้ำแล้ว",
    en: "Medora uses logistic regression trained on a 41-disease symptom dataset. All numbers below come from 5-fold cross-validation after removing duplicate rows.",
  },
  dataset: { th: "ชุดข้อมูล", en: "Dataset" },
  rawRows: { th: "แถวในไฟล์ดิบ", en: "Raw rows" },
  uniqueRows: { th: "แถวที่ไม่ซ้ำ", en: "Unique rows" },
  symptomsCount: { th: "อาการ", en: "Symptoms" },
  diseasesCount: { th: "โรค", en: "Diseases" },
  comparison: { th: "เปรียบเทียบโมเดล", en: "Model comparison" },
  model: { th: "โมเดล", en: "Model" },
  fullCol: { th: "อาการครบ (Top-1)", en: "All symptoms (top-1)" },
  partialCol: { th: "อาการครึ่งเดียว (Top-1)", en: "Half the symptoms (top-1)" },
  partialTop3Col: { th: "อาการครึ่งเดียว (Top-3)", en: "Half the symptoms (top-3)" },
  inUse: { th: "ใช้งานจริง", en: "in use" },
  partialExplain: {
    th: "\"อาการครึ่งเดียว\" คือการสุ่มซ่อนอาการไปครึ่งหนึ่งก่อนทดสอบ เพื่อจำลองผู้ใช้จริงที่มักบอกอาการไม่ครบ",
    en: "\"Half the symptoms\" randomly hides half of each test case's symptoms, which is closer to how real users report them.",
  },
  limitations: { th: "ข้อจำกัด", en: "Limitations" },
  limitationsBody: {
    th: [
      "ไฟล์ข้อมูลดิบมีแถวซ้ำประมาณ 16 เท่า ความแม่นยำ 100% ในเวอร์ชันเดิมจึงมาจากการทดสอบด้วยข้อมูลที่โมเดลเคยเห็นแล้ว",
      "ชุดข้อมูลเป็นข้อมูลสังเคราะห์จาก Kaggle ไม่ใช่ข้อมูลผู้ป่วยจริง ผลลัพธ์กับคนจริงจึงอาจแม่นยำน้อยกว่าตัวเลขด้านบน",
      "ระบบไม่แนะนำยา เพราะการใช้ยาควรอยู่ภายใต้คำแนะนำของแพทย์หรือเภสัชกร",
    ],
    en: [
      "The raw file repeats each row about 16 times, so the original 100% accuracy came from testing on rows the model had already seen.",
      "The dataset is synthetic (Kaggle), not real patient records, so real-world accuracy will be lower than the numbers above.",
      "Medora deliberately does not recommend medication; that should come from a doctor or pharmacist.",
    ],
  },
  followTitle: { th: "ตอบเพิ่มอีกนิด เพื่อผลที่แม่นขึ้น", en: "A few more questions for a sharper result" },
  followBody: {
    th: "คำถามเหล่านี้ช่วยแยกโรคที่เป็นไปได้ออกจากกัน ตอบเท่าที่รู้ก็พอ",
    en: "These help tell the likely conditions apart. Answer the ones you're sure about.",
  },
  followQuestion: { th: "มีอาการ “{s}” ไหม?", en: "Do you have “{s}”?" },
  followHint: { th: "มักพบใน{d}", en: "Common in {d}" },
  yes: { th: "มี", en: "Yes" },
  no: { th: "ไม่มี", en: "No" },
  updating: { th: "กำลังอัปเดตผล…", en: "Updating…" },
  printSummary: { th: "พิมพ์ / บันทึกสรุปผลให้แพทย์", en: "Print / save summary for your doctor" },
  findHospital: { th: "หาโรงพยาบาลใกล้ฉัน", en: "Find a hospital nearby" },
  findEmergency: { th: "หาห้องฉุกเฉินใกล้ฉัน", en: "Find an emergency room nearby" },
  summaryTitle: { th: "สรุปผลการตรวจเช็กอาการเบื้องต้น", en: "Symptom check summary" },
  summaryDate: { th: "วันที่", en: "Date" },
  summarySymptoms: { th: "อาการที่แจ้ง", en: "Reported symptoms" },
  summaryDenied: { th: "อาการที่ไม่มี", en: "Symptoms ruled out" },
  summaryResults: { th: "โรคที่เป็นไปได้ (จากระบบ)", en: "Possible conditions (from the model)" },
  summaryUrgency: { th: "ความเร่งด่วน", en: "Urgency" },
  summaryNotes: { th: "บันทึกเพิ่มเติม (ระยะเวลา ยาที่ใช้อยู่ โรคประจำตัว)", en: "Notes (duration, current medication, conditions)" },
  summaryFooter: {
    th: "เอกสารนี้สร้างโดย Medora เพื่อใช้ประกอบการพบแพทย์เท่านั้น ไม่ใช่ผลการวินิจฉัยทางการแพทย์",
    en: "Generated by Medora to support a medical visit. This is not a medical diagnosis.",
  },
  footerAbout: { th: "เกี่ยวกับ Medora", en: "About Medora" },
  footerHowItWorks: { th: "โมเดลทำงานอย่างไร", en: "How the model works" },
  footerLimitations: { th: "ข้อจำกัดของระบบ", en: "Limitations" },
  footerEmergency: { th: "สายด่วนฉุกเฉิน", en: "Emergency hotlines" },
  hotline1669: { th: "1669 การแพทย์ฉุกเฉิน", en: "1669 Medical emergency" },
  hotline1422: { th: "1422 กรมควบคุมโรค", en: "1422 Disease control" },
  hotline1323: { th: "1323 สายด่วนสุขภาพจิต", en: "1323 Mental health" },
  footerNote: { th: "ข้อควรทราบ", en: "Important" },
  footerNoteBody: {
    th: "Medora เป็นเครื่องมือเพื่อการเรียนรู้ ไม่ใช่การวินิจฉัยทางการแพทย์ ควรปรึกษาแพทย์หรือเภสัชกรก่อนใช้ยาทุกครั้ง",
    en: "Medora is an educational tool, not a medical diagnosis. Always consult a doctor or pharmacist before taking medication.",
  },
  footerBar: { th: "Website Final Project · Healthy Life, Trusted Care", en: "Website Final Project · Healthy Life, Trusted Care" },
} as const;

type Key = keyof typeof strings;

export function t(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s = strings[key][lang] as string;
  for (const [k, v] of Object.entries(vars ?? {})) s = s.replace(`{${k}}`, String(v));
  return s;
}

export function tList(lang: Lang, key: "limitationsBody"): readonly string[] {
  return strings[key][lang];
}
