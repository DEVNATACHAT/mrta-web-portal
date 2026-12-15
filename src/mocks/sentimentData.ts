export type SentimentType = 'positive' | 'neutral' | 'negative';
export type ConfidenceLevel = 'สูง' | 'ปานกลาง' | 'ควรตรวจทาน';

export interface PublicPostSample {
  id: string;
  text: string;
  date: string;
  platform: 'X (Twitter)' | 'Facebook' | 'Pantip' | 'TikTok' | 'YouTube';
  line: 'สายสีน้ำเงิน' | 'สายสีม่วง' | 'สายสีเหลือง' | 'สายสีชมพู' | 'ทุกสาย';
  sentiment: SentimentType;
  matchedKeywords: string[];
}

export interface SentimentTopic {
  id: string;
  name: string;
  categoryGroup: string;
  postCount: number;
  positivePct: number;
  neutralPct: number;
  negativePct: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  netSentiment: number; // %positive - %negative (-100 to +100)
  sampleQuote: string;
  summary: string;
  detectedKeywords: string[];
  classificationReason: string;
  confidence: ConfidenceLevel;
  confidenceNote: string;
  posts: PublicPostSample[];
}

export const SENTIMENT_PERIODS = [
  { id: '7d', label: '7 วันล่าสุด', scale: 0.26 },
  { id: '30d', label: '30 วันล่าสุด', scale: 1.0 },
  { id: '90d', label: '90 วันล่าสุด', scale: 2.85 },
  { id: 'fy2569', label: 'ปีงบประมาณ 2569', scale: 8.4 },
] as const;

export const SENTIMENT_LINES = [
  { id: 'all', label: 'ทั้งหมด', scale: 1.0 },
  { id: 'สายสีน้ำเงิน', label: 'สายสีน้ำเงิน', scale: 0.48 },
  { id: 'สายสีม่วง', label: 'สายสีม่วง', scale: 0.21 },
  { id: 'สายสีเหลือง', label: 'สายสีเหลือง', scale: 0.16 },
  { id: 'สายสีชมพู', label: 'สายสีชมพู', scale: 0.15 },
] as const;

/**
 * Default baseline KPI for "30 วันล่าสุด" + "ทั้งหมด" + "ทั้งหมด"
 * Matches MRTA wireframe specification exactly.
 */
export const BASELINE_SUMMARY = {
  totalPosts: 1240,
  positivePct: 42,
  neutralPct: 31,
  negativePct: 27,
  positiveCount: 521,
  neutralCount: 384,
  negativeCount: 335,
};

export const INITIAL_SENTIMENT_TOPICS: SentimentTopic[] = [
  {
    id: 'fare',
    name: 'ค่าโดยสาร',
    categoryGroup: 'ราคาและโปรโมชัน',
    postCount: 320,
    positivePct: 20,
    neutralPct: 25,
    negativePct: 55,
    positiveCount: 64,
    neutralCount: 80,
    negativeCount: 176,
    netSentiment: -35,
    sampleQuote:
      'ค่าเดินทางแต่ละวันค่อนข้างสูง อยากให้มีโปรรายเดือน หรือแพ็กเกจเหมาเที่ยวสำหรับคนทำงานที่ต้องต่อสายทุกวัน',
    summary:
      'ผู้โพสต์ส่วนใหญ่พูดถึงภาระค่าเดินทางประจำวันเมื่อมีการเชื่อมต่อข้ามสาย และเสนอให้พิจารณาแพ็กเกจบัตรโดยสารรายเดือนหรือโปรโมชันลดค่าแรกเข้าซ้ำซ้อน รวมถึงชื่นชมสิทธิส่วนลดผู้สูงอายุ 50%',
    detectedKeywords: ['แพง', 'ค่าเดินทางสูง', 'โปรรายเดือน', 'ค่าแรกเข้า', 'เหมาเที่ยว', 'ส่วนลดผู้สูงอายุ'],
    classificationReason:
      'ระบบตรวจพบกลุ่มคำเกี่ยวกับอัตราค่าโดยสารและข้อเสนอโปรโมชัน เช่น “แพง”, “ค่าเดินทางสูง”, “โปรรายเดือน”, “บัตรโดยสาร” ในข้อความสาธารณะ',
    confidence: 'สูง',
    confidenceNote: 'คำสำคัญชัดเจนและตรงหมวดหมู่ 93% จากการตรวจสอบตัวอย่าง',
    posts: [
      {
        id: 'p-fare-1',
        text: 'ค่าเดินทางแต่ละวันค่อนข้างสูง อยากให้มีโปรรายเดือน หรือแพ็กเกจเหมาเที่ยวสำหรับคนทำงานที่ต้องนั่งไปกลับทุกวัน',
        date: '14 ธ.ค. 2569',
        platform: 'X (Twitter)',
        line: 'สายสีน้ำเงิน',
        sentiment: 'negative',
        matchedKeywords: ['ค่าเดินทางสูง', 'โปรรายเดือน'],
      },
      {
        id: 'p-fare-2',
        text: 'ต่อสายจากสีม่วงเข้าสีน้ำเงินถ้ามีระบบยกเว้นค่าแรกเข้าถาวรจะช่วยลดภาระค่าใช้จ่ายได้เยอะมากเลยครับ',
        date: '13 ธ.ค. 2569',
        platform: 'Facebook',
        line: 'สายสีม่วง',
        sentiment: 'negative',
        matchedKeywords: ['ค่าแรกเข้า', 'ลดภาระ'],
      },
      {
        id: 'p-fare-3',
        text: 'สอบถามครับ บัตร EMV แตะจ่ายสายสีชมพูกับสายสีน้ำเงินคิดค่าโดยสารรวมกันหรือแยกกันครับ',
        date: '12 ธ.ค. 2569',
        platform: 'Pantip',
        line: 'สายสีชมพู',
        sentiment: 'neutral',
        matchedKeywords: ['ค่าโดยสาร', 'บัตร EMV'],
      },
      {
        id: 'p-fare-4',
        text: 'พาคุณแม่ไปหาหมอใช้บัตรผู้สูงอายุลด 50% สะดวกและคุ้มมากครับ เจ้าหน้าที่ช่วยออกบัตรเร็วด้วย',
        date: '11 ธ.ค. 2569',
        platform: 'Facebook',
        line: 'สายสีน้ำเงิน',
        sentiment: 'positive',
        matchedKeywords: ['ส่วนลดผู้สูงอายุ', 'คุ้มมาก'],
      },
      {
        id: 'p-fare-5',
        text: 'สายสีเหลืองนั่งสั้น ๆ 3 สถานีราคาค่อนข้างแรงถ้าเทียบกับรถเมล์ แต่ยอมจ่ายเพราะไม่ต้องติดถนนลาดพร้าว',
        date: '10 ธ.ค. 2569',
        platform: 'TikTok',
        line: 'สายสีเหลือง',
        sentiment: 'negative',
        matchedKeywords: ['ราคาค่อนข้างแรง', 'แพง'],
      },
    ],
  },
  {
    id: 'frequency',
    name: 'ความถี่และความตรงเวลา',
    categoryGroup: 'การเดินรถและปฏิบัติการ',
    postCount: 285,
    positivePct: 30,
    neutralPct: 40,
    negativePct: 30,
    positiveCount: 86,
    neutralCount: 114,
    negativeCount: 85,
    netSentiment: 0,
    sampleQuote:
      'ช่วงเย็นรอรถนานกว่าปกติ วันนี้มีเหตุขัดข้องไหม อยากให้แจ้งเวลาขบวนถัดไปบนแอปให้ตรงกับหน้าชานชาลา',
    summary:
      'ความคิดเห็นอยู่ในระดับสมดุล (อารมณ์สุทธิ 0) โดยเสียงเชิงบวกชื่นชมความตรงเวลาในชั่วโมงปกติและช่วงเช้า ขณะที่เสียงเชิงลบกระจุกตัวในช่วงเย็นวันศุกร์หรือวันฝนตกที่ผู้โดยสารหนาแน่นและต้องการการแจ้งเตือนสถานะเดินรถที่รวดเร็วขึ้น',
    detectedKeywords: ['รอนาน', 'ตรงเวลา', 'ขบวนถัดไป', 'เหตุขัดข้อง', 'ชั่วโมงเร่งด่วน', 'ความถี่'],
    classificationReason:
      'ระบบตรวจพบคำเกี่ยวกับระยะเวลารอคอย ตารางเดินรถ และความถี่ขบวน เช่น “รอนาน”, “เหตุขัดข้อง”, “ตรงเวลา”, “ช่วงเย็น”',
    confidence: 'ปานกลาง',
    confidenceNote: 'บางโพสต์เป็นการสอบถามสถานะเดินรถแบบไม่ระบุอารมณ์ชัดเจน (40% เป็นกลาง)',
    posts: [
      {
        id: 'p-freq-1',
        text: 'ช่วงเย็นรอรถนานกว่าปกติ วันนี้มีเหตุขัดข้องไหมครับ ที่สถานีเพชรบุรีคนค่อนข้างแน่น',
        date: '14 ธ.ค. 2569',
        platform: 'X (Twitter)',
        line: 'สายสีน้ำเงิน',
        sentiment: 'negative',
        matchedKeywords: ['รอนาน', 'เหตุขัดข้อง'],
      },
      {
        id: 'p-freq-2',
        text: 'เช้านี้สายสีน้ำเงินมาถี่มาก รอไม่ถึง 3 นาทีก็ได้ขึ้นแล้ว กะเวลาเข้าประชุมได้เป๊ะเลย',
        date: '13 ธ.ค. 2569',
        platform: 'X (Twitter)',
        line: 'สายสีน้ำเงิน',
        sentiment: 'positive',
        matchedKeywords: ['มาถี่มาก', 'ตรงเวลา'],
      },
      {
        id: 'p-freq-3',
        text: 'สายสีเหลืองวันเสาร์-อาทิตย์ปล่อยขบวนรถทุกกี่นาทีครับ จะได้เผื่อเวลาไปต่อรถ',
        date: '12 ธ.ค. 2569',
        platform: 'Facebook',
        line: 'สายสีเหลือง',
        sentiment: 'neutral',
        matchedKeywords: ['ความถี่', 'ขบวนรถ'],
      },
      {
        id: 'p-freq-4',
        text: 'สายสีม่วงหลัง 20:00 น. ช่วงห่างขบวนค่อนข้างนาน อยากให้เพิ่มความถี่อีกนิดช่วงวันธรรมดา',
        date: '9 ธ.ค. 2569',
        platform: 'Pantip',
        line: 'สายสีม่วง',
        sentiment: 'negative',
        matchedKeywords: ['รอนาน', 'เพิ่มความถี่'],
      },
    ],
  },
  {
    id: 'cleanliness',
    name: 'ความสะอาดและความปลอดภัย',
    categoryGroup: 'คุณภาพสถานีและบริการ',
    postCount: 190,
    positivePct: 65,
    neutralPct: 20,
    negativePct: 15,
    positiveCount: 124,
    neutralCount: 38,
    negativeCount: 28,
    netSentiment: 50,
    sampleQuote:
      'สถานีสะอาด เจ้าหน้าที่ช่วยแนะนำทางได้ดี แอร์ในขบวนเย็นสบาย มี รปภ. ดูแลประจำจุดตรวจตลอด',
    summary:
      'เป็นประเด็นที่มีเสียงตอบรับเชิงบวกสูงสุด (+50) ผู้โดยสารชื่นชมความสะอาดภายในสถานีและขบวนรถ รวมถึงความสุภาพและการช่วยเหลือของเจ้าหน้าที่และ รปภ. มีข้อเสนอเล็กน้อยเรื่องแสงสว่างทางเดินเชื่อมบางจุดในเวลากลางคืน',
    detectedKeywords: ['สะอาด', 'ปลอดภัย', 'เจ้าหน้าที่', 'แนะนำทาง', 'รปภ.', 'แสงสว่าง'],
    classificationReason:
      'ระบบตรวจพบคำชื่นชมและข้อสังเกตด้านสุขอนามัยและความปลอดภัย เช่น “สะอาด”, “เจ้าหน้าที่ช่วยแนะนำทาง”, “ปลอดภัย”, “รปภ.”',
    confidence: 'สูง',
    confidenceNote: 'รูปประโยคแสดงความพึงพอใจชัดเจน ความแม่นยำในการจัดกลุ่มสูง',
    posts: [
      {
        id: 'p-clean-1',
        text: 'สถานีสะอาด เจ้าหน้าที่ช่วยแนะนำทางได้ดีมากครับ โดยเฉพาะสถานีศูนย์วัฒนธรรมฯ ช่วงจัดงาน',
        date: '14 ธ.ค. 2569',
        platform: 'Facebook',
        line: 'สายสีน้ำเงิน',
        sentiment: 'positive',
        matchedKeywords: ['สะอาด', 'เจ้าหน้าที่ช่วยแนะนำทาง'],
      },
      {
        id: 'p-clean-2',
        text: 'ขึ้นสายสีชมพูครั้งแรก ประทับใจความใหม่และความสะอาดของชานชาลา มีประตูกั้นทุกสถานีรู้สึกปลอดภัยดีค่ะ',
        date: '13 ธ.ค. 2569',
        platform: 'TikTok',
        line: 'สายสีชมพู',
        sentiment: 'positive',
        matchedKeywords: ['สะอาด', 'ปลอดภัย'],
      },
      {
        id: 'p-clean-3',
        text: 'ทางออก 2 ช่วงค่ำไฟส่องสว่างบางดวงดับ อยากให้เจ้าหน้าที่ช่วยตรวจสอบเพื่อความปลอดภัยคนเดินกลับบ้านครับ',
        date: '11 ธ.ค. 2569',
        platform: 'X (Twitter)',
        line: 'สายสีม่วง',
        sentiment: 'negative',
        matchedKeywords: ['แสงสว่าง', 'ปลอดภัย'],
      },
      {
        id: 'p-clean-4',
        text: 'สอบถามว่าในสถานีมีจุดบริการห้องน้ำหรือตู้น้ำดื่มตรงบริเวณไหนบ้างครับ',
        date: '10 ธ.ค. 2569',
        platform: 'Pantip',
        line: 'ทุกสาย',
        sentiment: 'neutral',
        matchedKeywords: ['สถานี', 'สิ่งอำนวยความสะดวก'],
      },
    ],
  },
  {
    id: 'parking',
    name: 'ที่จอดรถ',
    categoryGroup: 'อาคารจอดแล้วจร (Park & Ride)',
    postCount: 145,
    positivePct: 25,
    neutralPct: 35,
    negativePct: 40,
    positiveCount: 36,
    neutralCount: 51,
    negativeCount: 58,
    netSentiment: -15,
    sampleQuote:
      'อยากให้แจ้งจำนวนช่องจอดว่างแบบเรียลไทม์ก่อนขับเข้ามาจอด โดยเฉพาะอาคารจอดแล้วจรลาดพร้าวและคลองบางไผ่ช่วง 8 โมงเช้า',
    summary:
      'ผู้ใช้บริการอาคารจอดแล้วจรต้องการข้อมูลจำนวนช่องจอดว่างแบบเรียลไทม์ผ่านแอปและป้ายหน้าทางเข้า เนื่องจากช่วง 07:30–08:30 น. มักเต็มเร็ว ขณะที่กลุ่มที่ชื่นชมระบุว่าค่าจอดสำหรับผู้ใช้รถไฟฟ้ามีราคาเหมาะสมและปลอดภัย',
    detectedKeywords: ['ที่จอดรถ', 'ช่องจอดว่าง', 'เรียลไทม์', 'จอดแล้วจร', 'เต็มเร็ว', 'ค่าจอด'],
    classificationReason:
      'ระบบตรวจพบคำเฉพาะเกี่ยวกับอาคารจอดรถ เช่น “ช่องจอดว่าง”, “เรียลไทม์”, “จอดแล้วจร”, “ที่จอดรถเต็ม”',
    confidence: 'ควรตรวจทาน',
    confidenceNote: 'มีหลายโพสต์เป็นข้อเสนอแนะเชิงสร้างสรรค์กึ่งเป็นกลาง/กึ่งลบ แนะนำให้เจ้าหน้าที่ตรวจทานหมวดอารมณ์ซ้ำ',
    posts: [
      {
        id: 'p-park-1',
        text: 'อยากให้แจ้งจำนวนช่องจอดว่างแบบเรียลไทม์ในแอปครับ ขับวนเข้าอาคารลาดพร้าวตอน 8 โมงเช้าแล้วเต็มหลายวันเลย',
        date: '14 ธ.ค. 2569',
        platform: 'Facebook',
        line: 'สายสีน้ำเงิน',
        sentiment: 'negative',
        matchedKeywords: ['ช่องจอดว่าง', 'เรียลไทม์', 'เต็ม'],
      },
      {
        id: 'p-park-2',
        text: 'อาคารจอดแล้วจรคลองบางไผ่จอดสะดวก ปลอดภัย ค่าจอดไม่แพงเลยถ้าแตะบัตรต่อรถไฟฟ้าสายสีม่วง',
        date: '12 ธ.ค. 2569',
        platform: 'YouTube',
        line: 'สายสีม่วง',
        sentiment: 'positive',
        matchedKeywords: ['จอดแล้วจร', 'สะดวก', 'ค่าจอดไม่แพง'],
      },
      {
        id: 'p-park-3',
        text: 'อาคารจอดรถสถานีแยกนนทบุรี 1 เปิดให้เข้าจอดได้ตั้งแต่กี่โมง และมีจุดชาร์จรถ EV กี่ช่องครับ',
        date: '11 ธ.ค. 2569',
        platform: 'Pantip',
        line: 'สายสีม่วง',
        sentiment: 'neutral',
        matchedKeywords: ['อาคารจอดรถ', 'จุดชาร์จ'],
      },
      {
        id: 'p-park-4',
        text: 'ทางออกลานจอดรถช่วงเย็นรถติดคิวสแกนจ่ายเงินนิดหน่อย ถ้าเพิ่มช่องจ่ายอัตโนมัติจะดีมากครับ',
        date: '8 ธ.ค. 2569',
        platform: 'X (Twitter)',
        line: 'สายสีน้ำเงิน',
        sentiment: 'negative',
        matchedKeywords: ['ลานจอดรถ', 'รอนาน'],
      },
    ],
  },
];

export const TOPIC_RECLASSIFY_OPTIONS = [
  'ค่าโดยสาร',
  'ความถี่และความตรงเวลา',
  'ความสะอาดและความปลอดภัย',
  'ที่จอดรถ',
  'การเชื่อมต่อและป้ายบอกทาง',
  'บริการเจ้าหน้าที่และ Call Center',
];
