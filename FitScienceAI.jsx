import React, { useState, useEffect, useMemo } from 'react';
import {
  Activity, Home, BarChart3, User, HeartPulse, BookOpen, Sparkles, Play,
  Calendar, TrendingUp, Scale, LineChart as LineChartIcon, Settings, LogOut,
  Menu, X, ArrowRight, ChevronRight, Zap, Dumbbell, Award, Flame, Target,
  Clock, CheckCircle2, Search, ShieldCheck, AlertTriangle, Plus, Trash2,
  Pause, RotateCcw, Upload, Eye, Info, Lock, Check, Video, Camera
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, BarChart, Bar
} from 'recharts';

// ==========================================
// 1. 系統預設連線與運動科學靜態資料庫
// ==========================================
// 同時相容 Gemini 預覽環境與 Vite / Vercel 環境變數
const readEnv = (key, fallback = '') => {
  try {
    return (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) || fallback;
  } catch {
    return fallback;
  }
};
const DEFAULT_SUPABASE_URL = readEnv('VITE_SUPABASE_URL', 'https://ztteqixdgouxxhhkafze.supabase.co');
const DEFAULT_SUPABASE_ANON_KEY = readEnv('VITE_SUPABASE_ANON_KEY', '');

const TRAINING_GOALS = [
  { id: 'strength', title: '基礎肌力與控制', en: 'Strength & Control', desc: '建立純徒手推、拉、蹲、核心穩定等基礎動作模式與肌力。', color: '#38bdf8' },
  { id: 'calisthenics', title: '徒手技巧進階', en: 'Calisthenics Skill', desc: '以動作品質為核心，循序解鎖高難度自身體重控制技巧。', color: '#34d399' },
  { id: 'physique', title: '健康體態雕塑', en: 'Body Recomposition', desc: '結合全身性肌耐力與心肺訓練，維持規律活動量與身體線條。', color: '#818cf8' },
  { id: 'total', title: '全面體適能平衡', en: 'Total Fitness', desc: '均衡提升心肺耐力、肌力、核心穩定、柔軟度與平衡協調。', color: '#fbbf24' }
];

const EXERCISE_CATEGORIES = ['全部', '上肢推', '下肢', '背部啟動', '核心', '心肺', '活動度', '平衡'];

const EXERCISES = [
  {
    id: 'pushup',
    name: '徒手伏地挺身',
    en: 'Push-Up',
    category: '上肢推',
    muscles: '胸大肌、三角肌前束、肱三頭肌、核心',
    difficulty: '初階–高階',
    setsReps: '3 組 × 6–12 次',
    steps: ['雙手略寬於肩，撐地保持頭肩髖踝一直線。', '吸氣慢速屈肘下降至胸口接近地面，手肘約呈 45 度。', '吐氣推地回到起始位置，全程不塌腰或聳肩。'],
    mistakes: ['腰部下塌導致下背壓迫。', '手肘外開接近 90 度增加肩膀負擔。'],
    safety: '手腕不適時可改用拳眼支撐或靠牆/跪姿降低負荷。',
    progression: { easy: '靠牆或跪姿伏地挺身', mid: '標準徒手伏地挺身', hard: '慢速離心（4 秒下）伏地挺身' }
  },
  {
    id: 'squat',
    name: '徒手深蹲',
    en: 'Bodyweight Squat',
    category: '下肢',
    muscles: '股四頭肌、臀大肌、腿後側、核心',
    difficulty: '初階–中階',
    setsReps: '3 組 × 10–15 次',
    steps: ['雙腳與肩同寬或略寬，腳尖微朝外。', '吸氣臀部向後下方坐，膝蓋對齊腳尖方向。', '蹲至大腿接近平行地面後，吐氣踩穩腳跟站起。'],
    mistakes: ['膝蓋內夾（Valgus）。', '腳跟離地或背部過度圓弧彎曲。'],
    safety: '若膝蓋有不適感，先減小下蹲幅度至無痛範圍。',
    progression: { easy: '半蹲控制幅度', mid: '標準徒手深蹲', hard: '底部停頓 2 秒深蹲' }
  },
  {
    id: 'prone_ytw',
    name: '俯臥 Y-T-W 背部啟動',
    en: 'Prone Y-T-W Raise',
    category: '背部啟動',
    muscles: '斜方肌中下束、菱形肌、旋轉肌袖',
    difficulty: '初階',
    setsReps: '3 組 × 每姿勢 6–8 次',
    steps: ['俯臥於地面，額頭輕貼毛巾或維持頸椎中立。', '肩胛骨後收下壓，雙臂依序擺出 Y、T、W 字型抬離地面。', '頂端停留 1–2 秒後慢速放回。'],
    mistakes: ['聳肩借力或仰頭代償。', '下背過度反弓抬高胸口。'],
    safety: '純徒手環境缺乏垂直與水平大重量拉力器材，此動作主要用於背部肌群啟動與姿勢控制。',
    progression: { easy: '短槓桿 W 字抬舉', mid: '完整 Y-T-W 循環', hard: '頂端等長停頓 3 秒' }
  },
  {
    id: 'plank',
    name: '前臂棒式',
    en: 'Forearm Plank',
    category: '核心',
    muscles: '腹橫肌、腹直肌、臀肌、肩帶穩定肌群',
    difficulty: '初階–中階',
    setsReps: '3 組 × 20–45 秒',
    steps: ['手肘位於肩膀正下方，前臂平貼地面。', '雙腿向後伸直，收緊腹部與臀部使身體呈一直線。', '維持穩定自然呼吸，避免憋氣。'],
    mistakes: ['臀部翹太高或腰部明顯下塌。', '抬頭看前方造成頸椎壓力。'],
    safety: '一旦核心疲乏出現腰痠或塌腰，立即休息結束該組。',
    progression: { easy: '跪姿前臂棒式', mid: '標準前臂棒式', hard: '單腳微抬棒式' }
  },
  {
    id: 'glute_bridge',
    name: '臀橋',
    en: 'Glute Bridge',
    category: '下肢',
    muscles: '臀大肌、腿後側肌群、下背穩定肌',
    difficulty: '初階',
    setsReps: '3 組 × 12–15 次',
    steps: ['仰臥屈膝，雙腳踩地與髖同寬。', '吐氣由臀部發力將骨盆推高，使肩、髖、膝呈一直線。', '頂端夾臀停留 1–2 秒後，慢速吸氣放回。'],
    mistakes: ['用下背過度反弓取代臀部發力。', '膝蓋向內塌陷或腳尖過度外八。'],
    safety: '腿後抽筋時可微調腳跟與臀部的距離。',
    progression: { easy: '短程雙腳臀橋', mid: '標準臀橋（頂峰停 2 秒）', hard: '單腳臀橋' }
  },
  {
    id: 'march_in_place',
    name: '高抬腿低衝擊踏步',
    en: 'High-Knee March',
    category: '心肺',
    muscles: '髖屈肌、下肢肌群、核心、心肺系統',
    difficulty: '初階',
    setsReps: '3 組 × 40–60 秒',
    steps: ['站姿挺胸，雙手自然擺動。', '交替將膝蓋抬高至接近腰部高度，落地輕盈無聲。', '配合節奏保持順暢呼吸。'],
    mistakes: ['身體明顯後仰借力。', '跺腳落地增加關節衝擊。'],
    safety: '屬於低衝擊心肺選項，對膝蓋與踝關節較為友善。',
    progression: { easy: '慢節奏踏步', mid: '穩定抬膝踏步', hard: '加快節奏並加強擺臂' }
  },
  {
    id: 'cat_cow',
    name: '貓牛式脊椎活動',
    en: 'Cat-Cow Stretch',
    category: '活動度',
    muscles: '豎脊肌、腹肌、脊椎周邊軟組織',
    difficulty: '初階',
    setsReps: '2 組 × 8–10 次',
    steps: ['四足跪姿，手腕在肩下、膝蓋在髖下。', '吸氣時骨盆前傾、溫和塌背並微抬胸口（牛式）。', '吐氣時雙手推地、骨盆後傾並拱背低頭（貓式）。'],
    mistakes: ['動作過快未配合呼吸。', '只移動頭部而忽略胸椎與腰椎活動。'],
    safety: '全程以溫和、無痛的活動幅度進行。',
    progression: { easy: '小幅度脊椎流動', mid: '完整節奏貓牛式', hard: '搭配肩胛前引後收控制' }
  },
  {
    id: 'single_leg_balance',
    name: '單腳站立平衡',
    en: 'Single-Leg Balance',
    category: '平衡',
    muscles: '踝關節穩定肌、臀中肌、核心',
    difficulty: '初階',
    setsReps: '2 組 × 每側 25–30 秒',
    steps: ['站姿直立，視線固定於前方定點。', '緩慢將一腳抬離地面，保持骨盆水平不歪斜。', '支撐腳膝蓋微彎不鎖死，穩定維持時間後換邊。'],
    mistakes: ['骨盆明顯向懸空側掉落。', '憋氣或身體大幅度晃動。'],
    safety: '初學者可站在牆邊或穩定物旁以便隨時輕扶保護。',
    progression: { easy: '單手輕扶牆面輔助', mid: '徒手睜眼單腳站立', hard: '搭配緩慢轉頭挑戰本體感覺' }
  },
  {
    id: 'running',
    name: '輕鬆慢跑 / 戶外跑步',
    en: 'Easy Run / Jogging',
    category: '心肺',
    muscles: '心肺系統、股四頭肌、腿後側、臀大肌、小腿肌群',
    difficulty: '初階–高階',
    setsReps: '1 次 × 15–30 分鐘（可對話配速）',
    steps: ['保持身體微前傾、視線平視前方，雙肩放鬆下沉。', '手臂自然彎曲約 90 度，前後規律擺動帶動步頻。', '以中前足或全腳掌輕盈落地，維持順暢鼻吸口吐。'],
    mistakes: ['跨大步導致腳跟重重煞車衝擊膝蓋。', '聳肩駝背或雙手橫向甩過身體中線。'],
    safety: '新手建議從「快走 2 分鐘＋慢跑 1 分鐘」間歇開始，逐步適應關節負荷。',
    progression: { easy: '快走與慢跑交替（15 分鐘）', mid: '連續輕鬆慢跑（20–30 分鐘）', hard: '搭配間歇快慢跑訓練' }
  },
  {
    id: 'jumping_jack',
    name: '開合跳',
    en: 'Jumping Jack',
    category: '心肺',
    muscles: '全身心肺、三角肌、臀中肌、小腿肌群',
    difficulty: '初階',
    setsReps: '3 組 × 30–45 秒',
    steps: ['站姿雙腳併攏，雙手垂放於大腿兩側。', '輕跳將雙腳向兩側打開，同時雙手向上揮過頭頂。', '再次輕跳回到起始併攏姿勢，保持呼吸節奏。'],
    mistakes: ['落地僵硬沒有微彎膝蓋吸收衝擊。', '肩頸過度緊繃聳肩。'],
    safety: '膝蓋不適或怕吵到鄰居時，可改用「無跳躍交替跨步開合」版本。',
    progression: { easy: '低衝擊交替側跨步開合', mid: '標準節奏開合跳', hard: '加快節奏連續 60 秒' }
  },
  {
    id: 'lunge',
    name: '徒手交替弓箭步',
    en: 'Alternating Lunge',
    category: '下肢',
    muscles: '股四頭肌、臀大肌、腿後側、骨盆穩定肌',
    difficulty: '初階–中階',
    setsReps: '3 組 × 每側 8–12 次',
    steps: ['站姿挺胸，雙手叉腰或放胸前保持平衡。', '一腳向前跨出，緩慢下蹲至前後膝蓋皆約呈 90 度。', '前腳踩穩推地回到站姿，再換另一側重複。'],
    mistakes: ['前膝明顯內夾或超過腳尖過多。', '軀幹過度前傾或左右搖晃。'],
    safety: '若膝蓋壓力較大，可改為「向後跨步弓箭步（Reverse Lunge）」。',
    progression: { easy: '扶牆輔助後跨步弓箭步', mid: '標準交替弓箭步', hard: '行進間弓箭步或底部停頓 2 秒' }
  },
  {
    id: 'mountain_climber',
    name: '登山者核心跑',
    en: 'Mountain Climber',
    category: '核心',
    muscles: '腹直肌、腹橫肌、髖屈肌、肩帶穩定肌、心肺',
    difficulty: '中階',
    setsReps: '3 組 × 30–40 秒',
    steps: ['雙手撐地呈高棒式，手腕位於肩膀正下方。', '核心收緊，交替將左、右膝蓋快速拉向胸口方向。', '維持骨盆穩定不上下劇烈晃動，保持呼吸順暢。'],
    mistakes: ['臀部越抬越高變成倒 V 字型。', '圓背聳肩或憋氣。'],
    safety: '手腕不適時可縮短單組時間，或改採慢速控制版。',
    progression: { easy: '慢速控制版登山者', mid: '穩定節奏登山者', hard: '交叉提膝（Cross-body）登山者' }
  },
  {
    id: 'burpee',
    name: '徒手波比跳',
    en: 'Bodyweight Burpee',
    category: '心肺',
    muscles: '全身肌群、心肺耐力、核心爆發力',
    difficulty: '中階–高階',
    setsReps: '3 組 × 6–10 次',
    steps: ['站姿下蹲將雙手撐於腳前地面。', '雙腳向後跳（或跨步退後）進入高棒式穩定姿勢。', '雙腳收回至雙手旁，起身輕跳並雙手向上伸展。'],
    mistakes: ['後跳時腰部下塌撞擊下背。', '疲勞時未蹲穩直接彎腰撐地。'],
    safety: '初學者強烈建議使用「無跳躍跨步版（Step-back Burpee）」，兼顧安全與心肺刺激。',
    progression: { easy: '無跳躍跨步版波比', mid: '標準無伏地挺身波比跳', hard: '完整伏地挺身波比跳' }
  },
  {
    id: 'bird_dog',
    name: '鳥狗式核心穩定',
    en: 'Bird-Dog',
    category: '背部啟動',
    muscles: '豎脊肌、多裂肌、臀大肌、肩袖穩定肌',
    difficulty: '初階',
    setsReps: '3 組 × 每側 8–10 次（停 2 秒）',
    steps: ['四足跪姿，手腕在肩下、膝蓋在髖下，脊椎保持中立。', '吐氣同時緩慢伸直右手與左腳，使身體呈水平一直線。', '頂端停留 2 秒後慢慢收回，換左手與右腳交替。'],
    mistakes: ['腿抬太高導致下背過度反弓塌陷。', '骨盆明顯左右歪斜翻轉。'],
    safety: '非常適合作為久坐族群的背部啟動與下背保健動作。',
    progression: { easy: '僅單獨抬腿或單獨舉手', mid: '標準對側手腳延伸', hard: '頂端停留 4 秒並畫小圓' }
  }
];

const DEMO_HISTORY = [
  { id: 'demo-1', date: '2026-12-16', title: 'Day 1：全身啟動與基礎控制', durationMin: 30, completedSets: 12, plannedSets: 12, rpe: 6, fatigue: 4, soreness: 3, recovery: 8, notes: '示範紀錄：深蹲與伏地挺身控制穩定。', isDemo: true },
  { id: 'demo-2', date: '2026-12-18', title: 'Day 2：心肺耐力、核心穩定與單腳平衡', durationMin: 25, completedSets: 8, plannedSets: 8, rpe: 5, fatigue: 3, soreness: 2, recovery: 8, notes: '示範紀錄：呼吸節奏流暢，核心無腰痠。', isDemo: true }
];

const DEMO_BODY_RECORDS = [
  { id: 'db-1', date: '2026-12-01', weight: 71.2, bodyFat: 21.5, waist: 82.0, hip: 96.0, arm: 31.0, thigh: 55.0, isDemo: true },
  { id: 'db-2', date: '2026-12-15', weight: 70.5, bodyFat: 21.0, waist: 81.2, hip: 95.8, arm: 31.2, thigh: 55.0, isDemo: true }
];

const SKILL_LADDERS = [
  {
    id: 'pushup_skill',
    name: '徒手伏地挺身階梯',
    stages: [
      { label: 'Lv.1 靠牆伏地挺身', criteria: '3 組 × 12 次，身體直線穩定' },
      { label: 'Lv.2 跪姿伏地挺身', criteria: '3 組 × 10 次，核心不塌腰' },
      { label: 'Lv.3 標準伏地挺身', criteria: '3 組 × 8–12 次，慢速離心控制' }
    ]
  },
  {
    id: 'squat_skill',
    name: '下肢深蹲控制階梯',
    stages: [
      { label: 'Lv.1 控制幅度半蹲', criteria: '3 組 × 12 次，膝蓋對齊腳尖' },
      { label: 'Lv.2 標準徒手深蹲', criteria: '3 組 × 15 次，重心踩穩全腳掌' },
      { label: 'Lv.3 底部停頓深蹲', criteria: '3 組 × 10 次，底部停頓 2 秒' }
    ]
  },
  {
    id: 'core_skill',
    name: '核心棒式穩定階梯',
    stages: [
      { label: 'Lv.1 跪姿前臂棒式', criteria: '3 組 × 30 秒，自然呼吸' },
      { label: 'Lv.2 標準前臂棒式', criteria: '3 組 × 45 秒，不塌腰不聳肩' },
      { label: 'Lv.3 單腳微抬棒式', criteria: '3 組 × 每側 20 秒，骨盆水平' }
    ]
  }
];

// ==========================================
// 1.2 溫潤手繪風運動小插圖（降低 AI 感，增添生活與健康氛圍）
// ==========================================
const HeroWellnessIllustration = () => (
  <svg viewBox="0 0 260 175" className="w-full h-auto" fill="none" aria-hidden="true">
    {/* 柔和太陽與雲朵 */}
    <circle cx="204" cy="44" r="24" fill="#FEF3C7" />
    <circle cx="204" cy="44" r="16" fill="#FDE68A" />
    <path d="M36 52 H78 C84 52 88 47 86 42 C84 37 78 36 74 38 C71 31 61 30 56 36 C50 34 43 38 43 44 C38 44 36 48 36 52 Z" fill="#FFFFFF" fillOpacity="0.9" />
    {/* 地面與瑜伽墊 */}
    <ellipse cx="130" cy="148" rx="108" ry="12" fill="#CCFBF1" fillOpacity="0.7" />
    <rect x="64" y="138" width="128" height="10" rx="5" fill="#14B8A6" />
    {/* 背景小植栽 */}
    <path d="M44 142 C44 126 30 120 26 110 C38 112 46 122 48 134" fill="#86EFAC" />
    <path d="M48 142 C48 122 60 112 66 104 C62 118 54 128 50 142" fill="#4ADE80" />
    <rect x="38" y="138" width="18" height="12" rx="3" fill="#FDBA74" />
    {/* 正在伸展微笑的運動人物 */}
    <circle cx="128" cy="64" r="13" fill="#FDE68A" stroke="#334155" strokeWidth="2.5" />
    {/* 髮帶 */}
    <path d="M116 58 Q128 52 140 58" stroke="#0EA5E9" strokeWidth="4" strokeLinecap="round" />
    {/* 微笑 */}
    <path d="M124 67 Q128 71 132 67" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
    {/* 身體與衣服 */}
    <path d="M118 82 C122 78 134 78 138 82 L144 114 H112 Z" fill="#38BDF8" stroke="#334155" strokeWidth="2.5" strokeLinejoin="round" />
    {/* 雙臂向上開展 */}
    <path d="M118 84 L94 60 L102 44" stroke="#334155" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M138 84 L162 60 L154 44" stroke="#334155" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    {/* 雙腿盤坐 */}
    <path d="M116 114 L94 134 L126 134" stroke="#1E293B" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M140 114 L162 134 L130 134" stroke="#1E293B" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    {/* 水壺 */}
    <rect x="196" y="114" width="16" height="30" rx="5" fill="#FFFFFF" stroke="#0EA5E9" strokeWidth="2" />
    <rect x="200" y="108" width="8" height="6" rx="2" fill="#0EA5E9" />
  </svg>
);

const GoalMiniIllustration = ({ goalId }) => {
  if (goalId === 'strength') {
    return (
      <svg viewBox="0 0 80 44" className="w-16 h-9 shrink-0" fill="none" aria-hidden="true">
        <line x1="8" y1="36" x2="72" y2="36" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
        <circle cx="22" cy="14" r="5" fill="#FDE68A" stroke="#334155" strokeWidth="1.5" />
        <path d="M26 18 L54 28" stroke="#0EA5E9" strokeWidth="4" strokeLinecap="round" />
        <path d="M28 19 L28 35" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
        <path d="M54 28 L66 35" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (goalId === 'calisthenics') {
    return (
      <svg viewBox="0 0 80 44" className="w-16 h-9 shrink-0" fill="none" aria-hidden="true">
        <line x1="8" y1="38" x2="72" y2="38" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
        <circle cx="40" cy="10" r="5" fill="#FDE68A" stroke="#334155" strokeWidth="1.5" />
        <path d="M40 16 V28" stroke="#10B981" strokeWidth="4" strokeLinecap="round" />
        <path d="M28 20 H52" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M40 28 L34 38" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
        <path d="M40 28 L52 28 L52 34" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (goalId === 'physique') {
    return (
      <svg viewBox="0 0 80 44" className="w-16 h-9 shrink-0" fill="none" aria-hidden="true">
        <line x1="8" y1="38" x2="72" y2="38" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
        <circle cx="42" cy="10" r="5" fill="#FDE68A" stroke="#334155" strokeWidth="1.5" />
        <path d="M41 15 L36 26" stroke="#6366F1" strokeWidth="4" strokeLinecap="round" />
        <path d="M39 18 L50 20" stroke="#334155" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M36 26 L46 31 L42 38" stroke="#334155" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M36 26 L26 32 L22 38" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 44" className="w-16 h-9 shrink-0" fill="none" aria-hidden="true">
      <circle cx="40" cy="22" r="16" fill="#FEF3C7" />
      <path d="M28 24 C32 14 48 14 52 24" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="40" cy="22" r="4" fill="#F59E0B" />
      <path d="M40 6 V11 M40 33 V38 M24 22 H29 M51 22 H56" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
};

// ==========================================
// 1.5 內建純徒手動作示範動畫元件（SVG + CSS Keyframes）
// ==========================================
const ExerciseDemoVisual = ({ exerciseId, compact = false }) => {
  const [isPlaying, setIsPlaying] = useState(true);
  const [slowMode, setSlowMode] = useState(false);

  const duration = slowMode ? '4.8s' : '2.4s';
  const playState = isPlaying ? 'running' : 'paused';

  const getVisual = () => {
    switch (exerciseId) {
      case 'pushup':
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="15" y1="98" x2="205" y2="98" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            <g style={{ transformOrigin: '175px 96px', animation: `fsPushup ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              {/* 腳與腿、軀幹呈一直線 */}
              <line x1="175" y1="94" x2="115" y2="70" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
              <line x1="115" y1="70" x2="68" y2="52" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
              <circle cx="52" cy="46" r="10" fill="#e2e8f0" />
              {/* 參考脊椎直線 */}
              <line x1="175" y1="94" x2="64" y2="50" stroke="#34d399" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
            </g>
            {/* 支撐手臂 */}
            <g style={{ animation: `fsPushupArm ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="68" y1="54" x2="68" y2="96" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
            </g>
            <circle cx="68" cy="96" r="3.5" fill="#cbd5e1" />
            <circle cx="175" cy="96" r="3.5" fill="#cbd5e1" />
            <text x="110" y="18" textAnchor="middle" fill="#64748b" fontSize="9">身體呈一直線，核心收緊慢速下降</text>
          </svg>
        );
      case 'squat':
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="30" y1="104" x2="190" y2="104" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            {/* 雙腳 */}
            <line x1="100" y1="102" x2="114" y2="102" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
            <g style={{ transformOrigin: '104px 102px', animation: `fsSquatHip ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              {/* 小腿 */}
              <line x1="104" y1="102" x2="112" y2="74" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
            </g>
            <g style={{ animation: `fsSquatBody ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              {/* 大腿 */}
              <line x1="112" y1="74" x2="88" y2="56" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
              {/* 軀幹 */}
              <line x1="88" y1="56" x2="104" y2="26" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
              {/* 手臂前平舉保持平衡 */}
              <line x1="101" y1="30" x2="132" y2="34" stroke="#94a3b8" strokeWidth="4.5" strokeLinecap="round" />
              <circle cx="108" cy="15" r="9" fill="#e2e8f0" />
            </g>
            <text x="110" y="116" textAnchor="middle" fill="#64748b" fontSize="9">臀部向後坐，膝蓋對齊腳尖</text>
          </svg>
        );
      case 'prone_ytw':
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="20" y1="92" x2="200" y2="92" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            {/* 俯臥腿與身體 */}
            <line x1="180" y1="86" x2="120" y2="85" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
            <line x1="120" y1="85" x2="66" y2="84" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
            <circle cx="50" cy="80" r="9" fill="#e2e8f0" />
            {/* 手臂向後上方啟動 */}
            <g style={{ transformOrigin: '72px 82px', animation: `fsRaiseArm ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="72" y1="82" x2="40" y2="56" stroke="#fbbf24" strokeWidth="5" strokeLinecap="round" />
              <circle cx="40" cy="56" r="3" fill="#fbbf24" />
            </g>
            <text x="110" y="20" textAnchor="middle" fill="#64748b" fontSize="9">肩胛後收下壓，手臂呈 Y / T / W 抬起</text>
          </svg>
        );
      case 'plank':
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="15" y1="96" x2="205" y2="96" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            {/* 前臂支撐 */}
            <line x1="68" y1="68" x2="68" y2="93" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
            <line x1="68" y1="93" x2="46" y2="93" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
            {/* 穩定核心軀幹（微呼吸脈動） */}
            <g style={{ animation: `fsPlankBreath ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="178" y1="92" x2="120" y2="78" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
              <line x1="120" y1="78" x2="68" y2="66" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
              <circle cx="52" cy="60" r="9" fill="#e2e8f0" />
            </g>
            {/* 直線輔助線 */}
            <line x1="178" y1="92" x2="66" y2="64" stroke="#34d399" strokeWidth="1" strokeDasharray="4 3" opacity="0.6" />
            <circle cx="120" cy="78" r="7" fill="#34d399" opacity="0.2" style={{ animation: `fsPulseDot ${duration} ease-in-out infinite`, animationPlayState: playState }} />
            <text x="110" y="20" textAnchor="middle" fill="#64748b" fontSize="9">收緊腹部與臀部，自然呼吸維持直線</text>
          </svg>
        );
      case 'glute_bridge':
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="15" y1="96" x2="205" y2="96" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            {/* 頭與上背穩定貼地 */}
            <circle cx="48" cy="84" r="9" fill="#e2e8f0" />
            {/* 小腿固定 */}
            <line x1="146" y1="62" x2="164" y2="94" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
            <line x1="158" y1="94" x2="174" y2="94" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
            {/* 骨盆抬起動畫 */}
            <g style={{ transformOrigin: '64px 88px', animation: `fsBridge ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="64" y1="88" x2="112" y2="86" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
              <line x1="112" y1="86" x2="146" y2="62" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
            </g>
            <text x="110" y="20" textAnchor="middle" fill="#64748b" fontSize="9">吐氣推臀向上，頂端肩髖膝呈一直線</text>
          </svg>
        );
      case 'march_in_place':
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="40" y1="104" x2="180" y2="104" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            {/* 軀幹 */}
            <circle cx="110" cy="20" r="9" fill="#e2e8f0" />
            <line x1="110" y1="29" x2="110" y2="62" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
            {/* 左腿交替 */}
            <g style={{ transformOrigin: '110px 62px', animation: `fsMarchLeft ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="110" y1="62" x2="104" y2="82" stroke="#38bdf8" strokeWidth="5.5" strokeLinecap="round" />
              <line x1="104" y1="82" x2="104" y2="102" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
            </g>
            {/* 右腿交替 */}
            <g style={{ transformOrigin: '110px 62px', animation: `fsMarchRight ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="110" y1="62" x2="118" y2="82" stroke="#818cf8" strokeWidth="5.5" strokeLinecap="round" />
              <line x1="118" y1="82" x2="118" y2="102" stroke="#818cf8" strokeWidth="5" strokeLinecap="round" />
            </g>
            <text x="110" y="116" textAnchor="middle" fill="#64748b" fontSize="9">雙腿交替抬膝，保持輕盈節奏與呼吸</text>
          </svg>
        );
      case 'cat_cow':
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="25" y1="98" x2="195" y2="98" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            {/* 四足支撐手臂與大腿 */}
            <line x1="76" y1="62" x2="76" y2="96" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
            <line x1="146" y1="62" x2="146" y2="96" stroke="#38bdf8" strokeWidth="5.5" strokeLinecap="round" />
            <line x1="146" y1="96" x2="168" y2="96" stroke="#38bdf8" strokeWidth="4.5" strokeLinecap="round" />
            {/* 脊椎弧度變化 */}
            <path
              fill="none"
              stroke="#34d399"
              strokeWidth="7"
              strokeLinecap="round"
              d="M76 62 Q111 62 146 62"
              style={{ animation: `fsCatCow ${duration} ease-in-out infinite`, animationPlayState: playState }}
            />
            <circle cx="58" cy="56" r="8.5" fill="#e2e8f0" />
            <text x="110" y="20" textAnchor="middle" fill="#64748b" fontSize="9">吸氣溫和塌背抬頭，吐氣推地圓背</text>
          </svg>
        );
      case 'running':
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="20" y1="102" x2="200" y2="102" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            <g style={{ animation: `fsRunBob ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <circle cx="114" cy="22" r="9" fill="#e2e8f0" />
              {/* 微前傾軀幹 */}
              <line x1="112" y1="31" x2="104" y2="62" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
              {/* 前後擺臂 */}
              <g style={{ transformOrigin: '110px 38px', animation: `fsRunArmA ${duration} ease-in-out infinite`, animationPlayState: playState }}>
                <line x1="110" y1="38" x2="128" y2="52" stroke="#94a3b8" strokeWidth="4.5" strokeLinecap="round" />
              </g>
              {/* 前後交替腿 */}
              <g style={{ transformOrigin: '104px 62px', animation: `fsRunLegA ${duration} ease-in-out infinite`, animationPlayState: playState }}>
                <line x1="104" y1="62" x2="124" y2="80" stroke="#38bdf8" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="124" y1="80" x2="112" y2="98" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
              </g>
              <g style={{ transformOrigin: '104px 62px', animation: `fsRunLegB ${duration} ease-in-out infinite`, animationPlayState: playState }}>
                <line x1="104" y1="62" x2="88" y2="80" stroke="#818cf8" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="88" y1="80" x2="78" y2="98" stroke="#818cf8" strokeWidth="5" strokeLinecap="round" />
              </g>
            </g>
            <text x="110" y="116" textAnchor="middle" fill="#64748b" fontSize="9">身體微前傾、自然擺臂、輕盈落地</text>
          </svg>
        );
      case 'jumping_jack':
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="35" y1="104" x2="185" y2="104" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            <circle cx="110" cy="24" r="9" fill="#e2e8f0" />
            <line x1="110" y1="33" x2="110" y2="66" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
            <g style={{ transformOrigin: '110px 38px', animation: `fsJackArmL ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="110" y1="38" x2="84" y2="62" stroke="#94a3b8" strokeWidth="4.5" strokeLinecap="round" />
            </g>
            <g style={{ transformOrigin: '110px 38px', animation: `fsJackArmR ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="110" y1="38" x2="136" y2="62" stroke="#94a3b8" strokeWidth="4.5" strokeLinecap="round" />
            </g>
            <g style={{ transformOrigin: '110px 66px', animation: `fsJackLegL ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="110" y1="66" x2="102" y2="102" stroke="#38bdf8" strokeWidth="5.5" strokeLinecap="round" />
            </g>
            <g style={{ transformOrigin: '110px 66px', animation: `fsJackLegR ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="110" y1="66" x2="118" y2="102" stroke="#38bdf8" strokeWidth="5.5" strokeLinecap="round" />
            </g>
            <text x="110" y="116" textAnchor="middle" fill="#64748b" fontSize="9">手腳同步開合，膝蓋微彎輕盈緩衝</text>
          </svg>
        );
      case 'lunge':
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="20" y1="102" x2="200" y2="102" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            {/* 90 度輔助參考線 */}
            <path d="M138 68 L138 80 L126 80" fill="none" stroke="#38bdf8" strokeWidth="1" strokeDasharray="2 2" opacity="0.5" />
            <g style={{ animation: `fsLungeHip ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              {/* 軀幹與頭 */}
              <circle cx="104" cy="18" r="8.5" fill="#e2e8f0" />
              <line x1="104" y1="27" x2="104" y2="58" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
              {/* 雙手叉腰 */}
              <line x1="104" y1="36" x2="94" y2="48" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
              <line x1="94" y1="48" x2="104" y2="54" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
              {/* 前腿大腿：從髖連到固定前膝附近 */}
              <line x1="104" y1="58" x2="138" y2="68" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
              {/* 後腿大腿：從髖往下沉 */}
              <line x1="104" y1="58" x2="86" y2="86" stroke="#818cf8" strokeWidth="5.5" strokeLinecap="round" />
            </g>
            {/* 前腳掌與小腿（踩穩地面） */}
            <line x1="138" y1="68" x2="138" y2="100" stroke="#38bdf8" strokeWidth="5.5" strokeLinecap="round" style={{ animation: `fsLungeFrontShin ${duration} ease-in-out infinite`, animationPlayState: playState }} />
            <line x1="135" y1="100" x2="152" y2="100" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
            {/* 後腳小腿與腳尖 */}
            <line x1="86" y1="86" x2="62" y2="100" stroke="#818cf8" strokeWidth="5" strokeLinecap="round" style={{ animation: `fsLungeBackShin ${duration} ease-in-out infinite`, animationPlayState: playState }} />
            <circle cx="62" cy="99" r="3" fill="#cbd5e1" />
            <text x="148" y="64" fill="#38bdf8" fontSize="8">90°</text>
            <text x="110" y="116" textAnchor="middle" fill="#64748b" fontSize="9">身體垂直下沉，前後膝蓋皆約呈 90 度</text>
          </svg>
        );
      case 'mountain_climber':
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="15" y1="98" x2="205" y2="98" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            {/* 穩定高棒式上半身 */}
            <line x1="72" y1="54" x2="72" y2="96" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
            <circle cx="72" cy="96" r="3" fill="#cbd5e1" />
            <line x1="132" y1="70" x2="72" y2="54" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
            <circle cx="56" cy="47" r="8.5" fill="#e2e8f0" />
            {/* 左腿：從伸直拉到胸口 */}
            <g style={{ animation: `fsClimbA ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="132" y1="70" x2="178" y2="94" stroke="#38bdf8" strokeWidth="5.5" strokeLinecap="round" />
            </g>
            {/* 右腿：反向交替 */}
            <g style={{ animation: `fsClimbB ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="132" y1="70" x2="104" y2="86" stroke="#818cf8" strokeWidth="5.5" strokeLinecap="round" />
            </g>
            {/* 指示箭頭 */}
            <path d="M126 88 L104 82" fill="none" stroke="#fbbf24" strokeWidth="1.5" strokeDasharray="3 2" />
            <text x="110" y="20" textAnchor="middle" fill="#64748b" fontSize="9">高棒式不翹臀，左右膝交替水平拉向胸口</text>
          </svg>
        );
      case 'burpee':
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="15" y1="98" x2="205" y2="98" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            {/* 步驟 1：下蹲撐地 */}
            <g style={{ animation: `fsBurpeePhase1 ${duration} steps(1) infinite`, animationPlayState: playState }}>
              <text x="110" y="18" textAnchor="middle" fill="#38bdf8" fontSize="9.5" fontWeight="bold">① 下蹲雙手撐地</text>
              <circle cx="94" cy="48" r="8" fill="#e2e8f0" />
              <line x1="94" y1="56" x2="114" y2="74" stroke="#34d399" strokeWidth="6.5" strokeLinecap="round" />
              <line x1="114" y1="74" x2="104" y2="96" stroke="#38bdf8" strokeWidth="5.5" strokeLinecap="round" />
              <line x1="94" y1="60" x2="88" y2="96" stroke="#94a3b8" strokeWidth="4.5" strokeLinecap="round" />
            </g>
            {/* 步驟 2：後跳成高棒式 */}
            <g style={{ animation: `fsBurpeePhase2 ${duration} steps(1) infinite`, animationPlayState: playState }}>
              <text x="110" y="18" textAnchor="middle" fill="#fbbf24" fontSize="9.5" fontWeight="bold">② 後跳/後跨成棒式</text>
              <circle cx="56" cy="48" r="8" fill="#e2e8f0" />
              <line x1="70" y1="56" x2="70" y2="96" stroke="#94a3b8" strokeWidth="4.5" strokeLinecap="round" />
              <line x1="70" y1="56" x2="128" y2="74" stroke="#34d399" strokeWidth="6.5" strokeLinecap="round" />
              <line x1="128" y1="74" x2="178" y2="95" stroke="#38bdf8" strokeWidth="5.5" strokeLinecap="round" />
            </g>
            {/* 步驟 3：收腳起身向上跳 */}
            <g style={{ animation: `fsBurpeePhase3 ${duration} steps(1) infinite`, animationPlayState: playState }}>
              <text x="110" y="18" textAnchor="middle" fill="#34d399" fontSize="9.5" fontWeight="bold">③ 收腳起身向上輕跳</text>
              <circle cx="110" cy="28" r="8" fill="#e2e8f0" />
              <line x1="110" y1="36" x2="110" y2="66" stroke="#34d399" strokeWidth="6.5" strokeLinecap="round" />
              <line x1="110" y1="66" x2="110" y2="90" stroke="#38bdf8" strokeWidth="5.5" strokeLinecap="round" />
              <line x1="110" y1="40" x2="96" y2="20" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
              <line x1="110" y1="40" x2="124" y2="20" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
            </g>
            <text x="110" y="114" textAnchor="middle" fill="#64748b" fontSize="8.5">初學者建議用「跨步退後」取代後跳，減少衝擊</text>
          </svg>
        );
      case 'bird_dog':
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="20" y1="98" x2="200" y2="98" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            {/* 支撐手與膝 */}
            <line x1="82" y1="60" x2="82" y2="96" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
            <line x1="140" y1="60" x2="140" y2="96" stroke="#38bdf8" strokeWidth="5.5" strokeLinecap="round" />
            <line x1="82" y1="60" x2="140" y2="60" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
            <circle cx="64" cy="54" r="8.5" fill="#e2e8f0" />
            {/* 對側手腳水平延伸 */}
            <g style={{ transformOrigin: '82px 60px', animation: `fsBirdArm ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="82" y1="60" x2="40" y2="56" stroke="#fbbf24" strokeWidth="4.5" strokeLinecap="round" />
            </g>
            <g style={{ transformOrigin: '140px 60px', animation: `fsBirdLeg ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="140" y1="60" x2="184" y2="58" stroke="#818cf8" strokeWidth="5" strokeLinecap="round" />
            </g>
            <text x="110" y="20" textAnchor="middle" fill="#64748b" fontSize="9">對側手腳延伸成一直線，保持核心穩定</text>
          </svg>
        );
      case 'single_leg_balance':
      default:
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="40" y1="104" x2="180" y2="104" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            {/* 支撐中線 */}
            <line x1="110" y1="14" x2="110" y2="104" stroke="#34d399" strokeWidth="1" strokeDasharray="3 3" opacity="0.45" />
            <g style={{ transformOrigin: '110px 102px', animation: `fsBalance ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <circle cx="110" cy="22" r="9" fill="#e2e8f0" />
              <line x1="110" y1="31" x2="110" y2="62" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
              {/* 雙臂微張穩定 */}
              <line x1="110" y1="38" x2="80" y2="48" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
              <line x1="110" y1="38" x2="140" y2="48" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
              {/* 支撐腿 */}
              <line x1="110" y1="62" x2="110" y2="102" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
              {/* 抬起腿 */}
              <line x1="110" y1="62" x2="132" y2="70" stroke="#818cf8" strokeWidth="5" strokeLinecap="round" />
              <line x1="132" y1="70" x2="128" y2="88" stroke="#818cf8" strokeWidth="4.5" strokeLinecap="round" />
            </g>
            <text x="110" y="116" textAnchor="middle" fill="#64748b" fontSize="9">視線固定前方，保持骨盆水平穩定</text>
          </svg>
        );
    }
  };

  return (
    <div className={`relative rounded-xl bg-slate-950/90 border border-slate-800 overflow-hidden ${compact ? 'h-28' : 'h-44'}`}>
      {getVisual()}
      {!compact && (
        <div className="absolute top-2 right-2 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSlowMode(!slowMode)}
            className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition ${
              slowMode ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' : 'bg-slate-900/90 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            {slowMode ? '0.5x 慢動作' : '1.0x 正常'}
          </button>
          <button
            type="button"
            onClick={() => setIsPlaying(!isPlaying)}
            className="p-1.5 rounded-lg bg-slate-900/90 border border-slate-700 text-sky-300 hover:text-white transition"
            aria-label={isPlaying ? '暫停示範' : '播放示範'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}
    </div>
  );
};

// ==========================================
// 2. 主應用程式元件
// ==========================================
export default function App() {
  // 導覽與介面狀態
  const [currentPage, setCurrentPage] = useState('landing');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Supabase 連線設定（僅接受 Anon/Public Key，絕不儲存 Service Role Key）
  const [supabaseConfig, setSupabaseConfig] = useState(() => {
    try {
      return {
        url: typeof window !== 'undefined' ? (window.localStorage.getItem('fs_sb_url') || DEFAULT_SUPABASE_URL) : DEFAULT_SUPABASE_URL,
        anonKey: typeof window !== 'undefined' ? (window.localStorage.getItem('fs_sb_anon') || DEFAULT_SUPABASE_ANON_KEY) : DEFAULT_SUPABASE_ANON_KEY
      };
    } catch {
      return { url: DEFAULT_SUPABASE_URL, anonKey: DEFAULT_SUPABASE_ANON_KEY };
    }
  });
  const [supabaseSession, setSupabaseSession] = useState(null);
  const [cloudStatus, setCloudStatus] = useState('disconnected'); // disconnected | testing | connected | error
  const [cloudError, setCloudError] = useState('');
  const [authMode, setAuthMode] = useState('login'); // login | signup
  const [authForm, setAuthForm] = useState({ email: '', password: '' });
  const [authLoading, setAuthLoading] = useState(false);

  // 使用者與個人資料
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({
    name: '訪客運動者',
    age: '29',
    height: '172',
    weight: '70.5',
    sex: '不提供',
    experience: '初學者',
    dailyActivity: '中等（久坐＋日常步行）',
    daysPerWeek: 3,
    minutesPerSession: 30,
    primaryGoal: 'strength',
    secondaryGoals: ['total'],
    injuries: ''
  });

  // 六大體適能評估（未填寫項目誠實儲存為 null，不使用假分數）
  const [assessment, setAssessment] = useState({
    cardioSteps: 48,
    squats: 18,
    pushups: 10,
    plankSec: 40,
    flexibilityCm: null,
    balanceSec: 28,
    updatedAt: '示範基準值（可重新測驗覆蓋）',
    isDemo: true
  });
  // 定期檢測歷史紀錄與提醒週期（每 2 / 4 / 8 週）
  const [assessmentHistory, setAssessmentHistory] = useState([
    {
      id: 'demo-assess-1',
      recordedAt: new Date(Date.now() - 28 * 86400000).toISOString().slice(0, 10),
      cardioSteps: 42,
      squats: 15,
      pushups: 8,
      plankSec: 32,
      flexibilityCm: null,
      balanceSec: 22,
      isDemo: true
    }
  ]);
  const [retestIntervalWeeks, setRetestIntervalWeeks] = useState(4);

  // 動作資料庫篩選
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('全部');
  const [activeExerciseModal, setActiveExerciseModal] = useState(null);

  // AI 課表狀態（依使用者條件動態產生，誠實標示規則模板來源）
  const [workoutPlan, setWorkoutPlan] = useState(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);

  // Gemini API 設定與 AI 分析結果
  const [geminiApiKey, setGeminiApiKey] = useState(() => (
    typeof window !== 'undefined' ? (window.localStorage.getItem('fs_gemini_key') || '') : ''
  ));
  const [aiAnalysisResult, setAiAnalysisResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // AI 影片動作校正狀態
  const [formCheckExerciseId, setFormCheckExerciseId] = useState('squat');
  const [formVideoUrl, setFormVideoUrl] = useState(null);
  const [extractedFrames, setExtractedFrames] = useState([]); // [{ time, dataUrl }]
  const [isExtractingFrames, setIsExtractingFrames] = useState(false);
  const [isCheckingForm, setIsCheckingForm] = useState(false);
  const [formCheckResult, setFormCheckResult] = useState(null);

  // 訓練執行播放器狀態
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [completedExercises, setCompletedExercises] = useState({});
  const [useEasyVersion, setUseEasyVersion] = useState(false);
  const [restSeconds, setRestSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [workoutLogForm, setWorkoutLogForm] = useState({
    rpe: 6,
    fatigue: 4,
    soreness: 3,
    recovery: 7,
    notes: ''
  });

  // 訓練歷史紀錄
  const [workoutHistory, setWorkoutHistory] = useState(DEMO_HISTORY);

  // 身體組成紀錄與私人本機照片
  const [bodyRecords, setBodyRecords] = useState(DEMO_BODY_RECORDS);
  const [bodyForm, setBodyForm] = useState({
    weight: '', bodyFat: '', waist: '', hip: '', arm: '', thigh: ''
  });
  const [privatePhotos, setPrivatePhotos] = useState([]);

  // 徒手技巧進階目前階段
  const [skillProgress, setSkillProgress] = useState({
    pushup_skill: 1,
    squat_skill: 1,
    core_skill: 1
  });

  // 顯示 Toast 通知
  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => (prev && prev.message === message ? null : prev));
    }, 3800);
  };

  // ==========================================
  // Supabase REST API 輕量連線輔助函式
  // ==========================================
  const isSupabaseConfigured = Boolean(supabaseConfig.url.trim() && supabaseConfig.anonKey.trim());

  const getSbHeaders = (accessToken = supabaseSession?.access_token) => ({
    'Content-Type': 'application/json',
    apikey: supabaseConfig.anonKey.trim(),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {})
  });

  const sbFetch = async (path, options = {}) => {
    if (!isSupabaseConfigured) {
      throw new Error('尚未設定 Supabase Project URL 與 Anon Key');
    }
    const baseUrl = supabaseConfig.url.trim().replace(/\/$/, '');
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: {
        ...getSbHeaders(options.token),
        ...(options.headers || {})
      }
    });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!res.ok) {
      const msg = data?.msg || data?.error_description || data?.message || `HTTP ${res.status}`;
      throw new Error(msg);
    }
    return data;
  };

  // 測試 Supabase 連線
  const testSupabaseConnection = async () => {
    const cleanUrl = supabaseConfig.url
      .trim()
      .replace(/^NEXT_PUBLIC_SUPABASE_URL=/i, '')
      .replace(/^['"]|['"]$/g, '')
      .replace(/\/$/, '');
    const cleanKey = supabaseConfig.anonKey
      .trim()
      .replace(/^NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=/i, '')
      .replace(/^NEXT_PUBLIC_SUPABASE_ANON_KEY=/i, '')
      .replace(/^['"]|['"]$/g, '');

    if (!cleanUrl || !cleanKey) {
      setCloudStatus('disconnected');
      setCloudError('請先填入 Supabase Project URL 與 Anon / Publishable Key');
      showToast('請先填入 Supabase Project URL 與 Anon Public Key', 'error');
      return;
    }

    setSupabaseConfig({ url: cleanUrl, anonKey: cleanKey });
    setCloudStatus('testing');
    setCloudError('');

    try {
      const res = await fetch(`${cleanUrl}/rest/v1/exercises?select=id&limit=1`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          apikey: cleanKey
        }
      });
      const text = await res.text();
      let data = null;
      try { data = text ? JSON.parse(text) : null; } catch { data = text; }

      if (!res.ok) {
        const msg = data?.message || data?.error_description || data?.msg || data?.hint || `HTTP ${res.status}`;
        throw new Error(msg);
      }

      setCloudStatus('connected');
      setCloudError('');
      window.localStorage.setItem('fs_sb_url', cleanUrl);
      window.localStorage.setItem('fs_sb_anon', cleanKey);
      showToast('Supabase 連線測試成功！', 'success');
    } catch (err) {
      const msg = err?.message || '無法連線至 Supabase 伺服器';
      setCloudStatus('error');
      setCloudError(msg);
      showToast(`連線失敗：${msg}`, 'error');
    }
  };

  // 從 Supabase 載入目前登入使用者的所有私人資料
  const loadUserDataFromSupabase = async (session) => {
    if (!session?.access_token || !session?.user?.id) return;
    const uid = session.user.id;
    const token = session.access_token;
    try {
      const [profiles, assessments, sessions, body, skills, plans] = await Promise.all([
        sbFetch(`/rest/v1/profiles?id=eq.${uid}&select=*`, { token }).catch(() => []),
        sbFetch(`/rest/v1/fitness_assessments?user_id=eq.${uid}&order=recorded_at.desc&limit=10`, { token }).catch(() => []),
        sbFetch(`/rest/v1/workout_sessions?user_id=eq.${uid}&order=session_date.desc`, { token }).catch(() => []),
        sbFetch(`/rest/v1/body_metrics?user_id=eq.${uid}&order=record_date.asc`, { token }).catch(() => []),
        sbFetch(`/rest/v1/skill_progress?user_id=eq.${uid}`, { token }).catch(() => []),
        sbFetch(`/rest/v1/workout_plans?user_id=eq.${uid}&order=created_at.desc&limit=1`, { token }).catch(() => [])
      ]);
      if (profiles?.[0]) {
        const p = profiles[0];
        setProfile({
          name: p.name || session.user.email,
          age: p.age ?? '',
          height: p.height ?? '',
          weight: p.weight ?? '',
          sex: p.sex || '不提供',
          experience: p.experience || '初學者',
          dailyActivity: p.daily_activity || '中等（久坐＋日常步行）',
          daysPerWeek: p.days_per_week || 3,
          minutesPerSession: p.minutes_per_session || 30,
          primaryGoal: p.primary_goal || 'strength',
          secondaryGoals: p.secondary_goals || [],
          injuries: p.injuries || ''
        });
      }
      if (assessments?.[0]) {
        const a = assessments[0];
        setAssessment({
          cardioSteps: a.cardio_steps,
          squats: a.squats,
          pushups: a.pushups,
          plankSec: a.plank_sec,
          flexibilityCm: a.flexibility_cm,
          balanceSec: a.balance_sec,
          updatedAt: new Date(a.recorded_at).toLocaleDateString('zh-TW'),
          isDemo: false
        });
        setAssessmentHistory(assessments.map(item => ({
          id: item.id,
          recordedAt: new Date(item.recorded_at).toISOString().slice(0, 10),
          cardioSteps: item.cardio_steps,
          squats: item.squats,
          pushups: item.pushups,
          plankSec: item.plank_sec,
          flexibilityCm: item.flexibility_cm,
          balanceSec: item.balance_sec,
          isDemo: false
        })));
      }
      if (Array.isArray(sessions) && sessions.length > 0) {
        setWorkoutHistory(sessions.map(s => ({
          id: s.id,
          date: s.session_date,
          title: s.title,
          durationMin: s.duration_min,
          completedSets: s.completed_sets,
          plannedSets: s.planned_sets,
          rpe: s.rpe,
          fatigue: s.fatigue,
          soreness: s.soreness,
          recovery: s.recovery,
          notes: s.notes,
          isDemo: false
        })));
      } else {
        setWorkoutHistory([]);
      }
      if (Array.isArray(body) && body.length > 0) {
        setBodyRecords(body.map(b => ({
          id: b.id,
          date: b.record_date,
          weight: b.weight,
          bodyFat: b.body_fat,
          waist: b.waist,
          hip: b.hip,
          arm: b.arm,
          thigh: b.thigh,
          isDemo: false
        })));
      } else {
        setBodyRecords([]);
      }
      if (Array.isArray(skills) && skills.length > 0) {
        const nextSkills = { pushup_skill: 0, squat_skill: 0, core_skill: 0 };
        skills.forEach(sk => { nextSkills[sk.skill_id] = sk.current_stage; });
        setSkillProgress(nextSkills);
      }
      if (Array.isArray(plans) && plans[0]?.plan_data) {
        setWorkoutPlan({
          ...plans[0].plan_data,
          id: plans[0].id
        });
      }
      showToast('已從 Supabase 同步您的雲端資料', 'success');
    } catch (err) {
      showToast(`雲端資料載入失敗：${err.message}`, 'error');
    }
  };

  // 註冊 / 登入
  const handleSupabaseAuth = async (e) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      showToast('請先至「個人設定與隱私」設定 Supabase URL 與 Anon Key', 'error');
      return;
    }
    if (!authForm.email || !authForm.password) {
      showToast('請輸入電子郵件與密碼', 'error');
      return;
    }
    setAuthLoading(true);
    try {
      const endpoint = authMode === 'signup' ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password';
      const data = await sbFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify({ email: authForm.email, password: authForm.password })
      });
      if (authMode === 'signup' && !data?.access_token) {
        showToast('註冊請求已送出，請至信箱確認驗證連結後登入。', 'success');
        setAuthMode('login');
      } else if (data?.access_token && data?.user) {
        setSupabaseSession(data);
        setUser({ id: data.user.id, name: data.user.email, email: data.user.email, isCloud: true });
        setCloudStatus('connected');
        await loadUserDataFromSupabase(data);
        showToast('登入成功！已同步雲端資料', 'success');
        setCurrentPage('dashboard');
      } else {
        throw new Error('未取得有效的登入權杖');
      }
    } catch (err) {
      showToast(`驗證失敗：${err.message}`, 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  // 登出並清除私人狀態
  const handleLogout = async () => {
    try {
      if (supabaseSession?.access_token && isSupabaseConfigured) {
        await sbFetch('/auth/v1/logout', { method: 'POST' }).catch(() => {});
      }
    } finally {
      setSupabaseSession(null);
      setUser(null);
      setWorkoutHistory([]);
      setBodyRecords([]);
      setPrivatePhotos([]);
      setWorkoutPlan(null);
      setAiAnalysisResult(null);
      showToast('已登出並清除目前畫面上的私人資料', 'info');
      setCurrentPage('landing');
    }
  };

  // 清除所有預載示範資料（誠實歸零，不回填假數據）
  const clearDemoData = () => {
    setWorkoutHistory(prev => prev.filter(w => !w.isDemo));
    setBodyRecords(prev => prev.filter(b => !b.isDemo));
    setAssessment(prev => (prev.isDemo ? {
      cardioSteps: null,
      squats: null,
      pushups: null,
      plankSec: null,
      flexibilityCm: null,
      balanceSec: null,
      updatedAt: '尚未測驗',
      isDemo: false
    } : prev));
    showToast('已清除所有預載示範資料', 'info');
  };

  // 切換頁面時自動捲動至頂部
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [currentPage]);

  // 啟動時若已有網址與金鑰，自動驗證 Supabase 連線狀態
  useEffect(() => {
    if (supabaseConfig.url.trim() && supabaseConfig.anonKey.trim() && cloudStatus === 'disconnected') {
      testSupabaseConnection();
    }
  }, []);

  // 組間休息倒數計時器
  useEffect(() => {
    if (!isTimerRunning || restSeconds <= 0) {
      if (restSeconds === 0 && isTimerRunning) setIsTimerRunning(false);
      return;
    }
    const timer = setInterval(() => {
      setRestSeconds(prev => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isTimerRunning, restSeconds]);

  // 由實際紀錄計算每週統計數據
  const weeklyStats = useMemo(() => {
    const count = workoutHistory.length;
    const totalMin = workoutHistory.reduce((sum, w) => sum + (Number(w.durationMin) || 0), 0);
    const totalCompleted = workoutHistory.reduce((sum, w) => sum + (Number(w.completedSets) || 0), 0);
    const totalPlanned = workoutHistory.reduce((sum, w) => sum + (Number(w.plannedSets) || 0), 0);
    const completionRate = totalPlanned > 0 ? Math.round((totalCompleted / totalPlanned) * 100) : 0;
    const avgRpe = count > 0
      ? Math.round((workoutHistory.reduce((sum, w) => sum + (Number(w.rpe) || 0), 0) / count) * 10) / 10
      : 0;
    return { count, totalMin, totalCompleted, totalPlanned, completionRate, avgRpe };
  }, [workoutHistory]);

  // 六大體適能雷達圖資料（未測驗項目以 0 分呈現並誠實標示）
  const radarData = useMemo(() => [
    {
      metric: '心肺耐力',
      score: assessment.cardioSteps != null ? Math.min(100, Math.round((assessment.cardioSteps / 60) * 100)) : 0,
      raw: assessment.cardioSteps != null ? `${assessment.cardioSteps} 步/分` : '尚未測驗'
    },
    {
      metric: '下肢肌力',
      score: assessment.squats != null ? Math.min(100, Math.round((assessment.squats / 30) * 100)) : 0,
      raw: assessment.squats != null ? `${assessment.squats} 次` : '尚未測驗'
    },
    {
      metric: '上肢肌耐力',
      score: assessment.pushups != null ? Math.min(100, Math.round((assessment.pushups / 25) * 100)) : 0,
      raw: assessment.pushups != null ? `${assessment.pushups} 次` : '尚未測驗'
    },
    {
      metric: '核心穩定',
      score: assessment.plankSec != null ? Math.min(100, Math.round((assessment.plankSec / 90) * 100)) : 0,
      raw: assessment.plankSec != null ? `${assessment.plankSec} 秒` : '尚未測驗'
    },
    {
      metric: '柔軟度',
      score: assessment.flexibilityCm != null ? Math.min(100, Math.max(10, Math.round(((assessment.flexibilityCm + 15) / 35) * 100))) : 0,
      raw: assessment.flexibilityCm != null ? `${assessment.flexibilityCm} cm` : '尚未測驗'
    },
    {
      metric: '平衡能力',
      score: assessment.balanceSec != null ? Math.min(100, Math.round((assessment.balanceSec / 45) * 100)) : 0,
      raw: assessment.balanceSec != null ? `${assessment.balanceSec} 秒` : '尚未測驗'
    }
  ], [assessment]);

  // 將產生的課表同步儲存至 Supabase（若未登入雲端則自動略過）
  const savePlanToSupabase = async (plan) => {
    if (!supabaseSession?.user?.id || !isSupabaseConfigured) return;
    try {
      await sbFetch('/rest/v1/workout_plans', {
        method: 'POST',
        body: JSON.stringify({
          user_id: supabaseSession.user.id,
          primary_goal_name: plan.primaryGoalName,
          minutes_per_session: plan.minutesPerSession,
          source_label: plan.sourceLabel,
          injury_note: plan.injuryNote,
          plan_data: plan
        })
      });
    } catch (err) {
      showToast(`課表雲端同步失敗：${err.message}`, 'error');
    }
  };

  // 呼叫 Gemini API 產生 JSON 或文字內容（優先走 Vercel 後端 /api/gemini，保護金鑰）
  const callGeminiAPI = async (promptText) => {
    const cleanKey = geminiApiKey.trim();
    // 1. 優先透過後端代理（所有使用者免輸入金鑰即可使用）
    const proxyRes = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: promptText }] }]
      })
    }).catch(() => null);

    if (proxyRes) {
      const proxyData = await proxyRes.json().catch(() => ({}));
      if (proxyRes.ok && proxyData?.text) return proxyData.text;
      // 若後端已存在且回傳明確錯誤（且使用者未自備金鑰），直接拋出該錯誤
      if (!cleanKey && proxyRes.status !== 404) {
        throw new Error(proxyData?.error || `Gemini 代理 HTTP ${proxyRes.status}`);
      }
    }

    // 2. 備援：本地預覽環境或使用者有自訂金鑰時，改用瀏覽器直連
    if (!cleanKey) throw new Error('尚未設定 Gemini API Key（正式站請在 Vercel 設定 GEMINI_API_KEY）');
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cleanKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: promptText }] }]
        })
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
    }
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!text) throw new Error('Gemini 未回傳內容');
    return text;
  };

  // 呼叫 Gemini 2.5 Flash 多模態 API 分析動作關鍵影格（優先走 Vercel 後端 /api/gemini）
  const callGeminiVisionAPI = async (promptText, frames) => {
    const cleanKey = geminiApiKey.trim();
    const parts = [
      { text: promptText },
      ...frames.map(f => ({
        inline_data: {
          mime_type: 'image/jpeg',
          data: f.dataUrl.replace(/^data:image\/jpeg;base64,/, '')
        }
      }))
    ];

    // 1. 優先透過後端代理（所有使用者免輸入金鑰即可使用）
    const proxyRes = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts }] })
    }).catch(() => null);

    if (proxyRes) {
      const proxyData = await proxyRes.json().catch(() => ({}));
      if (proxyRes.ok && proxyData?.text) return proxyData.text;
      if (!cleanKey && proxyRes.status !== 404) {
        throw new Error(proxyData?.error || `Gemini 代理 HTTP ${proxyRes.status}`);
      }
    }

    // 2. 備援：本地預覽環境或使用者有自訂金鑰時，改用瀏覽器直連
    if (!cleanKey) throw new Error('尚未設定 Gemini API Key（正式站請在 Vercel 設定 GEMINI_API_KEY）');
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cleanKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }]
        })
      }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
    }
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!text) throw new Error('Gemini 未回傳分析內容');
    return text;
  };

  // 從上傳或錄製的影片自動擷取 4 張關鍵影格（本機處理不上傳影片檔）
  const extractKeyFramesFromVideo = (file) => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.src = url;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    video.onloadedmetadata = async () => {
      const duration = video.duration;
      if (!duration || !Number.isFinite(duration)) {
        URL.revokeObjectURL(url);
        reject(new Error('無法讀取影片長度，請換一段 MP4 / MOV / WebM 影片試試。'));
        return;
      }
      const ratios = [0.15, 0.4, 0.65, 0.85];
      const canvas = document.createElement('canvas');
      const maxWidth = 480;
      const scale = Math.min(1, maxWidth / (video.videoWidth || maxWidth));
      canvas.width = Math.round((video.videoWidth || 480) * scale);
      canvas.height = Math.round((video.videoHeight || 270) * scale);
      const ctx = canvas.getContext('2d');
      const frames = [];

      try {
        for (const r of ratios) {
          const targetTime = Math.min(duration - 0.1, Math.max(0, duration * r));
          await new Promise((resSeek) => {
            video.currentTime = targetTime;
            video.onseeked = () => resSeek();
          });
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          frames.push({
            time: `${targetTime.toFixed(1)}s`,
            dataUrl: canvas.toDataURL('image/jpeg', 0.72)
          });
        }
        resolve({ url, frames });
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('影片格式不支援或檔案損毀，建議使用手機 MP4 / MOV 影片。'));
    };
  });

  // 依個人條件產生純徒手每週課表（優先使用 Gemini，否則使用本地規則引擎）
  const generateRuleBasedPlan = async () => {
    setIsGeneratingPlan(true);
    const goalObj = TRAINING_GOALS.find(g => g.id === profile.primaryGoal) || TRAINING_GOALS[0];
    const mins = Number(profile.minutesPerSession) || 30;
    const daysCount = Math.max(2, Math.min(5, Number(profile.daysPerWeek) || 3));
    const hasInjury = Boolean(profile.injuries && profile.injuries.trim());

    const dayTemplates = [
      {
        day: 'Day 1',
        theme: '全身啟動與基礎控制',
        warmup: '貓牛式 8 次 + 原地輕踏步 2 分鐘',
        cooldown: '全身伸展與腹式呼吸 3 分鐘',
        exercises: [
          { name: '徒手深蹲', easy: '半蹲控制幅度', sets: 3, reps: '10–12 次', restSec: 60, rpe: 'RPE 6–7' },
          { name: '徒手伏地挺身', easy: '跪姿伏地挺身', sets: 3, reps: '6–10 次', restSec: 60, rpe: 'RPE 6–7' },
          { name: '俯臥 Y-T-W 背部啟動', easy: '短槓桿 W 字抬舉', sets: 3, reps: '每姿勢 6–8 次', restSec: 45, rpe: 'RPE 5–6' },
          { name: '前臂棒式', easy: '跪姿前臂棒式', sets: 3, reps: '25–40 秒', restSec: 45, rpe: 'RPE 6' }
        ]
      },
      {
        day: 'Day 2',
        theme: '心肺耐力、核心穩定與平衡',
        warmup: '開合跳 30 秒 + 肩髖繞環 2 分鐘',
        cooldown: '腿後側與髖屈肌伸展 3 分鐘',
        exercises: [
          { name: '高抬腿低衝擊踏步', easy: '慢節奏踏步', sets: 3, reps: '45 秒', restSec: 45, rpe: 'RPE 6' },
          { name: '臀橋', easy: '短程雙腳臀橋', sets: 3, reps: '12–15 次', restSec: 45, rpe: 'RPE 6–7' },
          { name: '鳥狗式核心穩定', easy: '僅單獨抬腿或舉手', sets: 3, reps: '每側 8 次', restSec: 45, rpe: 'RPE 5–6' },
          { name: '單腳站立平衡', easy: '單手輕扶牆面輔助', sets: 2, reps: '每側 30 秒', restSec: 30, rpe: 'RPE 5' }
        ]
      },
      {
        day: 'Day 3',
        theme: '下肢控制、全身整合與活動度',
        warmup: '貓牛式 8 次 + 徒手深蹲熱身 8 次',
        cooldown: '背部與臀部伸展 4 分鐘',
        exercises: [
          { name: '徒手交替弓箭步', easy: '扶牆輔助後跨步弓箭步', sets: 3, reps: '每側 8–10 次', restSec: 60, rpe: 'RPE 6–7' },
          { name: '登山者核心跑', easy: '慢速控制版登山者', sets: 3, reps: '30 秒', restSec: 45, rpe: 'RPE 6–7' },
          { name: '開合跳', easy: '低衝擊交替側跨步開合', sets: 3, reps: '30–40 秒', restSec: 45, rpe: 'RPE 6' },
          { name: '前臂棒式', easy: '跪姿前臂棒式', sets: 2, reps: '30–45 秒', restSec: 45, rpe: 'RPE 6' }
        ]
      }
    ];

    const selectedDays = Array.from({ length: daysCount }, (_, i) => {
      const tpl = dayTemplates[i % dayTemplates.length];
      return { ...tpl, day: `Day ${i + 1}` };
    });

    const fallbackPlan = {
      generatedAt: new Date().toLocaleString('zh-TW'),
      sourceLabel: '本地運動科學規則引擎產生（未連接 Gemini API 金鑰）',
      primaryGoalName: goalObj.title,
      minutesPerSession: mins,
      injuryNote: hasInjury ? `已偵測舊傷/限制紀錄：「${profile.injuries}」，建議全程以無痛範圍執行並優先使用簡化版。` : null,
      days: selectedDays
    };
    setWorkoutPlan(fallbackPlan);
    setActiveDayIndex(0);
    setCompletedExercises({});
    await savePlanToSupabase(fallbackPlan);
    setIsGeneratingPlan(false);
    showToast('已依您的個人條件產生純徒手週課表！', 'success');
  };

  // ==========================================
  // 導覽分組項目（五大分組）
  // ==========================================
  const navGroups = [
    {
      title: '個人首頁',
      items: [
        { id: 'landing', label: '首頁', icon: Home },
        { id: 'dashboard', label: '個人成長中心', icon: BarChart3 }
      ]
    },
    {
      title: '個人評估',
      items: [
        { id: 'profile', label: '個人資料設定', icon: User },
        { id: 'assessment', label: '體適能評估', icon: HeartPulse }
      ]
    },
    {
      title: '訓練中心',
      items: [
        { id: 'exercises', label: '徒手動作資料庫', icon: BookOpen },
        { id: 'planner', label: 'AI 個人化課表', icon: Sparkles },
        { id: 'workout', label: '訓練執行頁面', icon: Play }
      ]
    },
    {
      title: '成長追蹤',
      items: [
        { id: 'history', label: '訓練歷史紀錄', icon: Calendar },
        { id: 'progress', label: '進步與技巧追蹤', icon: TrendingUp },
        { id: 'body', label: '體態與身體組成', icon: Scale }
      ]
    },
    {
      title: 'AI 分析',
      items: [
        { id: 'analysis', label: 'AI 訓練分析', icon: LineChartIcon },
        { id: 'formcheck', label: 'AI 動作分析', icon: Video }
      ]
    }
  ];

  // ==========================================
  // 3. 各頁面渲染函式
  // ==========================================

  // 頁面 1：首頁
  const renderLandingPage = () => {
    const goalMeta = {
      strength: {
        icon: Dumbbell,
        tag: '基礎肌力',
        bg: 'from-sky-100 via-sky-50 to-white',
        border: 'border-sky-200 hover:border-sky-400',
        tagBg: 'bg-sky-200/70 border-sky-300',
        textColor: 'text-sky-700'
      },
      calisthenics: {
        icon: Award,
        tag: '動作進階',
        bg: 'from-emerald-100 via-emerald-50 to-white',
        border: 'border-emerald-200 hover:border-emerald-400',
        tagBg: 'bg-emerald-200/70 border-emerald-300',
        textColor: 'text-emerald-700'
      },
      physique: {
        icon: Flame,
        tag: '線條雕塑',
        bg: 'from-indigo-100 via-indigo-50 to-white',
        border: 'border-indigo-200 hover:border-indigo-400',
        tagBg: 'bg-indigo-200/70 border-indigo-300',
        textColor: 'text-indigo-700'
      },
      total: {
        icon: Target,
        tag: '全面平衡',
        bg: 'from-amber-100 via-amber-50 to-white',
        border: 'border-amber-200 hover:border-amber-400',
        tagBg: 'bg-amber-200/70 border-amber-300',
        textColor: 'text-amber-700'
      }
    };

    const workflowSteps = [
      { step: '01', title: '個人評估', desc: '設定目標、身體限制並完成六大體適能基準測驗。', icon: HeartPulse, page: 'assessment' },
      { step: '02', title: 'AI 課表', desc: '依運動科學原則整合多重目標，產生純徒手課表。', icon: Sparkles, page: 'planner' },
      { step: '03', title: '執行訓練', desc: '使用互動式播放器、簡化版切換與休息計時器。', icon: Play, page: 'workout' },
      { step: '04', title: '成長追蹤', desc: '透過趨勢圖表、技巧進階與 AI 分析持續優化。', icon: TrendingUp, page: 'dashboard' }
    ];

    const platformFeatures = [
      { title: '六大體適能評估', desc: '涵蓋心肺、肌力、肌耐力、核心、柔軟度與平衡，允許跳過不適合的項目。', icon: HeartPulse, accent: 'text-sky-600', page: 'assessment' },
      { title: '100% 純徒手動作庫', desc: '完全不依賴啞鈴、槓鈴或單槓，並誠實標示背部拉力訓練限制與進退階變化。', icon: BookOpen, accent: 'text-emerald-600', page: 'exercises' },
      { title: '科學化課表與播放器', desc: '內建簡化版動作切換、組間倒數計時器與 RPE 自覺用力打卡紀錄。', icon: Clock, accent: 'text-indigo-600', page: 'planner' },
      { title: '身體組成與體態追蹤', desc: '追蹤體重、體脂與圍度折線圖，私人照片僅於本機預覽保障隱私。', icon: Scale, accent: 'text-amber-600', page: 'body' },
      { title: '徒手技巧階梯系統', desc: '將伏地挺身、深蹲與核心拆分明確的完成標準，重視動作品質優先。', icon: Award, accent: 'text-cyan-600', page: 'progress' },
      { title: 'AI 訓練回饋分析', desc: '依實際儲存的紀錄分析訓練量與疲勞恢復，不捏造不存在的進步數據。', icon: LineChartIcon, accent: 'text-emerald-600', page: 'analysis' }
    ];

    return (
      <div className="space-y-8 pb-6">
        {/* Hero Section */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-50 via-white to-emerald-50 border border-sky-200/80 shadow-sm p-5 sm:p-7 lg:p-9">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100/80 border border-emerald-200 text-emerald-700 text-xs font-medium">
                <Zap className="w-3.5 h-3.5" />
                純徒手訓練 × 運動科學 × AI 個人化
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-slate-900">
                FitScience AI
                <span className="block text-transparent bg-clip-text bg-gradient-to-r from-sky-600 to-emerald-600 mt-1 text-xl sm:text-3xl">
                  Train Better. Move Better. Become Better.
                </span>
              </h1>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                「不只是追求更好的體態，而是讓自己成為更好的運動者。」結合六大體適能評估、純徒手動作庫與 AI 科學化課表，打造安全且可持續成長的訓練系統。
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  onClick={() => setCurrentPage('dashboard')}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 hover:from-sky-600 hover:to-emerald-600 text-white font-bold text-sm flex items-center gap-2 transition shadow-md shadow-sky-200/70"
                >
                  開始使用成長中心
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setCurrentPage('assessment')}
                  className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-sm transition shadow-sm"
                >
                  先做體適能評估
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              <div className="p-4 rounded-2xl bg-white/90 border border-sky-100 shadow-sm space-y-1">
                <div className="flex items-center justify-between text-sky-600">
                  <Target className="w-4 h-4" />
                  <span className="text-[10px] font-medium text-slate-500">核心面向</span>
                </div>
                <div className="text-2xl font-extrabold text-slate-900">6 大</div>
                <div className="text-[11px] text-slate-500">體適能基準評估</div>
              </div>
              <div className="p-4 rounded-2xl bg-white/90 border border-emerald-100 shadow-sm space-y-1">
                <div className="flex items-center justify-between text-emerald-600">
                  <Dumbbell className="w-4 h-4" />
                  <span className="text-[10px] font-medium text-slate-500">器材需求</span>
                </div>
                <div className="text-2xl font-extrabold text-slate-900">0 器材</div>
                <div className="text-[11px] text-slate-500">100% 純徒手動作</div>
              </div>
              <div className="col-span-2 p-4 rounded-2xl bg-white/90 border border-slate-200/80 shadow-sm flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-[11px] text-slate-500">您的目前訓練紀錄</div>
                  <div className="text-lg font-bold text-slate-900">
                    {weeklyStats.count} 次 · {weeklyStats.totalMin} 分鐘
                  </div>
                  <div className="text-[11px] text-emerald-600 font-semibold">達成率 {weeklyStats.completionRate}%</div>
                </div>
                <svg className="w-20 h-12 shrink-0 text-emerald-500" viewBox="0 0 80 48" fill="none" aria-hidden="true">
                  <path d="M2 30 H16 L24 14 L34 38 L44 8 L54 32 L62 24 H78" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M2 30 H16 L24 14 L34 38 L44 8 L54 32 L62 24 H78" stroke="#0284c7" strokeWidth="1" strokeOpacity="0.35" transform="translate(0, 4)" />
                </svg>
              </div>
            </div>
          </div>
        </section>

        {/* 使用流程 */}
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">四步驟開始你的運動科學訓練</h2>
            <p className="text-xs sm:text-sm text-slate-500">循序漸進建立動作品質、追蹤數據並持續調整課表。</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {workflowSteps.map((s, idx) => (
              <button
                key={s.step}
                onClick={() => setCurrentPage(s.page)}
                className="relative text-left p-4 rounded-2xl bg-white/90 border border-slate-200 hover:border-sky-400 shadow-sm transition group space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-100 to-emerald-100 border border-sky-200/80 flex items-center justify-center text-sky-600">
                    <s.icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-400 group-hover:text-emerald-600 transition">
                    STEP {s.step}
                  </span>
                </div>
                <div className="font-bold text-slate-900 flex items-center gap-1.5">
                  {s.title}
                  {idx < workflowSteps.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-slate-400 hidden lg:inline" />}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{s.desc}</p>
              </button>
            ))}
          </div>
        </section>

        {/* 四大訓練方向（明亮粉彩漸層） */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-900">四大訓練方向</h2>
            <p className="text-xs sm:text-sm text-slate-500">支援同時設定主要目標與次要目標，系統會整合為單一份合理的每週課表。</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TRAINING_GOALS.map(goal => {
              const meta = goalMeta[goal.id] || {
                icon: Target,
                tag: '核心目標',
                bg: 'from-sky-100 via-sky-50 to-white',
                border: 'border-sky-200 hover:border-sky-400',
                tagBg: 'bg-sky-200/70 border-sky-300',
                textColor: 'text-sky-700'
              };
              const Icon = meta.icon;
              return (
                <div key={goal.id} className={`p-5 rounded-2xl bg-gradient-to-br ${meta.bg} border ${meta.border} shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4`}>
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center border border-white bg-white/90 shadow-sm ${meta.textColor}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${meta.tagBg} ${meta.textColor}`}>
                        {meta.tag}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-slate-900">{goal.title}</h3>
                      <p className="text-[11px] text-slate-500 font-medium mt-0.5">{goal.en}</p>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{goal.desc}</p>
                  </div>
                  <button
                    onClick={() => {
                      setProfile(prev => ({ ...prev, primaryGoal: goal.id }));
                      setCurrentPage('profile');
                      showToast(`已將「${goal.title}」設為主要目標`, 'success');
                    }}
                    className={`text-xs font-bold flex items-center gap-1 pt-1 hover:opacity-80 transition ${meta.textColor}`}
                  >
                    設為主要目標 <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* 平台核心功能 */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-slate-900">平台核心功能</h2>
            <p className="text-xs sm:text-sm text-slate-500">快速了解 FitScience AI 如何協助你科學化管理每次訓練與體態變化。</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {platformFeatures.map(f => (
              <div key={f.title} className="p-5 rounded-2xl bg-white/90 border border-slate-200 hover:border-sky-300 shadow-sm transition flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <f.icon className={`w-5 h-5 ${f.accent}`} />
                  <h3 className="font-bold text-sm text-slate-900">{f.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
                <button onClick={() => setCurrentPage(f.page)} className="self-start text-xs text-sky-600 hover:text-sky-700 font-semibold flex items-center gap-1">
                  立即前往 <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  };

  // 頁面 2：個人成長中心 (Dashboard)
  const renderDashboardPage = () => {
    const hasDemo = workoutHistory.some(w => w.isDemo) || bodyRecords.some(b => b.isDemo) || assessment.isDemo;
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-white">個人成長中心</h1>
            <p className="text-sm text-slate-400">總覽你的訓練量、六大體適能概況與近期進度。</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {hasDemo && (
              <button onClick={clearDemoData} className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center gap-1.5">
                <Trash2 className="w-3.5 h-3.5" /> 清除示範資料
              </button>
            )}
            <button onClick={() => setCurrentPage('planner')} className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> 產生本週課表
            </button>
          </div>
        </div>

        {hasDemo && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
            <span>目前部分圖表與紀錄為系統預載的「示範資料」，方便您先體驗操作。您可隨時點擊上方「清除示範資料」改以真實紀錄追蹤。</span>
          </div>
        )}

        {/* 核心數據卡 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-1">
            <div className="text-xs text-slate-400">紀錄訓練次數</div>
            <div className="text-2xl font-extrabold text-white">{weeklyStats.count} 次</div>
            <div className="text-[11px] text-sky-400">每週目標 {profile.daysPerWeek} 次</div>
          </div>
          <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-1">
            <div className="text-xs text-slate-400">累積訓練時間</div>
            <div className="text-2xl font-extrabold text-white">{weeklyStats.totalMin} 分</div>
            <div className="text-[11px] text-emerald-400">單次設定 {profile.minutesPerSession} 分</div>
          </div>
          <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-1">
            <div className="text-xs text-slate-400">課表組數達成率</div>
            <div className="text-2xl font-extrabold text-white">{weeklyStats.completionRate}%</div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
              <div className="h-full bg-gradient-to-r from-sky-400 to-emerald-400" style={{ width: `${weeklyStats.completionRate}%` }} />
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-1">
            <div className="text-xs text-slate-400">平均 RPE 自覺強度</div>
            <div className="text-2xl font-extrabold text-white">{weeklyStats.avgRpe || '—'}</div>
            <div className="text-[11px] text-slate-400">滿分 10 分（重品質）</div>
          </div>
        </div>

        {/* 雷達圖與最近紀錄 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3 min-w-0">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-white text-sm">六大體適能概況</h2>
              <button onClick={() => setCurrentPage('assessment')} className="text-xs text-sky-400 hover:text-sky-300">更新測驗 →</button>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#1e293b" />
                  <PolarAngleAxis dataKey="metric" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: '#475569', fontSize: 10 }} />
                  <Radar name="能力指標" dataKey="score" stroke="#34d399" fill="#34d399" fillOpacity={0.28} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
              {radarData.map(item => (
                <div key={item.metric} className="p-2 rounded-lg bg-slate-900/80 border border-slate-800">
                  <div className="text-slate-400">{item.metric}</div>
                  <div className="font-bold text-white">{item.raw}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3 min-w-0">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-white text-sm">最近訓練紀錄</h2>
              <button onClick={() => setCurrentPage('history')} className="text-xs text-sky-400 hover:text-sky-300">查看全部 →</button>
            </div>
            {workoutHistory.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400 space-y-3">
                <p>尚無任何訓練紀錄。</p>
                <button onClick={() => setCurrentPage('planner')} className="px-4 py-2 rounded-xl bg-sky-500/20 text-sky-300 text-xs font-semibold">
                  前往建立課表並開始訓練
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {workoutHistory.slice(0, 4).map(item => (
                  <div key={item.id} className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white truncate">{item.title}</div>
                      <div className="text-[11px] text-slate-400">{item.date} · {item.durationMin} 分鐘 · RPE {item.rpe}</div>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 shrink-0">
                      {item.completedSets}/{item.plannedSets} 組
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // 頁面 3：個人資料設定
  const renderProfilePage = () => (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-extrabold text-white">個人資料設定</h1>
        <p className="text-sm text-slate-400">填寫基本條件與目標優先順序，非必要資訊皆可留白。</p>
      </div>

      <div className="p-5 sm:p-6 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="space-y-1.5 text-xs text-slate-300">
            <span>稱呼</span>
            <input value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:border-sky-500 outline-none" />
          </label>
          <label className="space-y-1.5 text-xs text-slate-300">
            <span>生理性別（選填）</span>
            <select value={profile.sex} onChange={e => setProfile({ ...profile, sex: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:border-sky-500 outline-none">
              <option>不提供</option>
              <option>男性</option>
              <option>女性</option>
              <option>其他</option>
            </select>
          </label>
          <label className="space-y-1.5 text-xs text-slate-300">
            <span>年齡</span>
            <input type="number" value={profile.age} onChange={e => setProfile({ ...profile, age: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:border-sky-500 outline-none" />
          </label>
          <label className="space-y-1.5 text-xs text-slate-300">
            <span>身高 (cm)</span>
            <input type="number" value={profile.height} onChange={e => setProfile({ ...profile, height: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:border-sky-500 outline-none" />
          </label>
          <label className="space-y-1.5 text-xs text-slate-300">
            <span>體重 (kg)</span>
            <input type="number" step="0.1" value={profile.weight} onChange={e => setProfile({ ...profile, weight: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:border-sky-500 outline-none" />
          </label>
          <label className="space-y-1.5 text-xs text-slate-300">
            <span>運動經驗</span>
            <select value={profile.experience} onChange={e => setProfile({ ...profile, experience: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:border-sky-500 outline-none">
              <option>初學者</option>
              <option>有規律運動習慣（中階）</option>
              <option>進階訓練者</option>
            </select>
          </label>
          <label className="space-y-1.5 text-xs text-slate-300">
            <span>每週可訓練天數：{profile.daysPerWeek} 天</span>
            <input type="range" min="2" max="5" value={profile.daysPerWeek} onChange={e => setProfile({ ...profile, daysPerWeek: Number(e.target.value) })} className="w-full accent-emerald-400" />
          </label>
          <label className="space-y-1.5 text-xs text-slate-300">
            <span>每次可訓練時間：{profile.minutesPerSession} 分鐘</span>
            <input type="range" min="15" max="60" step="5" value={profile.minutesPerSession} onChange={e => setProfile({ ...profile, minutesPerSession: Number(e.target.value) })} className="w-full accent-sky-400" />
          </label>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-300">主要訓練目標</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {TRAINING_GOALS.map(g => (
              <button
                key={g.id}
                type="button"
                onClick={() => setProfile({ ...profile, primaryGoal: g.id })}
                className={`p-3 rounded-xl border text-left transition text-xs ${profile.primaryGoal === g.id ? 'bg-sky-500/15 border-sky-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600'}`}
              >
                <div className="font-bold">{g.title}</div>
                <div className="text-[11px] opacity-80">{g.en}</div>
              </button>
            ))}
          </div>
        </div>

        <label className="block space-y-1.5 text-xs text-slate-300">
          <span>舊傷、疼痛或運動限制（選填）</span>
          <textarea
            rows={2}
            placeholder="例如：右膝微不適、久坐下背容易痠..."
            value={profile.injuries}
            onChange={e => setProfile({ ...profile, injuries: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm focus:border-sky-500 outline-none"
          />
        </label>

        <button
          onClick={async () => {
            if (supabaseSession?.user?.id && isSupabaseConfigured) {
              try {
                await sbFetch('/rest/v1/profiles', {
                  method: 'POST',
                  headers: { Prefer: 'resolution=merge-duplicates' },
                  body: JSON.stringify({
                    id: supabaseSession.user.id,
                    name: profile.name,
                    age: profile.age ? Number(profile.age) : null,
                    height: profile.height ? Number(profile.height) : null,
                    weight: profile.weight ? Number(profile.weight) : null,
                    sex: profile.sex,
                    experience: profile.experience,
                    daily_activity: profile.dailyActivity,
                    days_per_week: Number(profile.daysPerWeek),
                    minutes_per_session: Number(profile.minutesPerSession),
                    primary_goal: profile.primaryGoal,
                    secondary_goals: profile.secondaryGoals,
                    injuries: profile.injuries,
                    updated_at: new Date().toISOString()
                  })
                });
                showToast('個人資料已儲存至 Supabase 雲端！', 'success');
              } catch (err) {
                showToast(`雲端儲存失敗：${err.message}`, 'error');
              }
            } else {
              showToast('目前未連線雲端，個人資料僅暫存於目前頁面', 'info');
            }
          }}
          className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-sm"
        >
          儲存個人資料
        </button>
      </div>
    </div>
  );

  // 頁面 4：六大體適能評估
  const renderAssessmentPage = () => {
    const fields = [
      { key: 'cardioSteps', label: '心肺耐力（原地高抬腿 1 分鐘步數）', unit: '步', placeholder: '例如 48' },
      { key: 'squats', label: '下肢肌力（標準徒手深蹲最大次數）', unit: '次', placeholder: '例如 18' },
      { key: 'pushups', label: '上肢肌耐力（徒手伏地挺身最大次數）', unit: '次', placeholder: '例如 10' },
      { key: 'plankSec', label: '核心穩定（前臂棒式維持秒數）', unit: '秒', placeholder: '例如 40' },
      { key: 'flexibilityCm', label: '柔軟度（坐姿體前彎，可為負值）', unit: 'cm', placeholder: '例如 5' },
      { key: 'balanceSec', label: '平衡能力（睜眼單腳站立秒數）', unit: '秒', placeholder: '例如 28' }
    ];

    const handleSaveAssessment = async () => {
      const today = new Date().toISOString().slice(0, 10);
      const nextAssess = {
        ...assessment,
        updatedAt: today,
        isDemo: false
      };
      setAssessment(nextAssess);

      const newHistItem = {
        id: `assess-${Date.now()}`,
        recordedAt: today,
        cardioSteps: nextAssess.cardioSteps,
        squats: nextAssess.squats,
        pushups: nextAssess.pushups,
        plankSec: nextAssess.plankSec,
        flexibilityCm: nextAssess.flexibilityCm,
        balanceSec: nextAssess.balanceSec,
        isDemo: false
      };

      if (supabaseSession?.user?.id && isSupabaseConfigured) {
        try {
          await sbFetch('/rest/v1/fitness_assessments', {
            method: 'POST',
            body: JSON.stringify({
              user_id: supabaseSession.user.id,
              cardio_steps: nextAssess.cardioSteps,
              squats: nextAssess.squats,
              pushups: nextAssess.pushups,
              plank_sec: nextAssess.plankSec,
              flexibility_cm: nextAssess.flexibilityCm,
              balance_sec: nextAssess.balanceSec,
              recorded_at: new Date().toISOString()
            })
          });
          showToast('體適能評估已儲存至 Supabase 雲端！', 'success');
        } catch (err) {
          showToast(`雲端儲存失敗，僅暫存本機：${err.message}`, 'error');
        }
      } else {
        showToast('已更新體適能評估基準（本機暫存）！', 'success');
      }
      setAssessmentHistory(prev => [newHistItem, ...prev]);
    };

    return (
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl font-extrabold text-white">六大體適能評估</h1>
          <p className="text-sm text-slate-400">可依自身狀況填寫，不適合或尚未測驗的項目請直接留白，系統不會以假分數填補。</p>
        </div>

        <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">上次更新：{assessment.updatedAt}</span>
            <label className="flex items-center gap-2 text-slate-300">
              <span>建議重測週期：</span>
              <select
                value={retestIntervalWeeks}
                onChange={e => setRetestIntervalWeeks(Number(e.target.value))}
                className="px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs outline-none"
              >
                <option value={2}>每 2 週</option>
                <option value={4}>每 4 週</option>
                <option value={8}>每 8 週</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {fields.map(f => (
              <label key={f.key} className="space-y-1.5 text-xs text-slate-300">
                <span>{f.label}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    placeholder={f.placeholder}
                    value={assessment[f.key] ?? ''}
                    onChange={e => {
                      const val = e.target.value === '' ? null : Number(e.target.value);
                      setAssessment(prev => ({ ...prev, [f.key]: val, isDemo: false }));
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm outline-none focus:border-sky-500"
                  />
                  <span className="text-slate-400 shrink-0 w-8">{f.unit}</span>
                </div>
              </label>
            ))}
          </div>

          <button
            onClick={handleSaveAssessment}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-sm"
          >
            儲存評估結果
          </button>
        </div>

        {assessmentHistory.length > 0 && (
          <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
            <h2 className="font-bold text-sm text-white">歷史評估紀錄</h2>
            <div className="space-y-2 text-xs">
              {assessmentHistory.slice(0, 5).map(h => (
                <div key={h.id} className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white">{h.recordedAt} {h.isDemo ? '（示範）' : ''}</span>
                  <span className="text-slate-400">
                    心肺 {h.cardioSteps ?? '—'} · 深蹲 {h.squats ?? '—'} · 伏地挺身 {h.pushups ?? '—'} · 棒式 {h.plankSec ?? '—'}s · 平衡 {h.balanceSec ?? '—'}s
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  // 頁面 11.5：AI 動作分析（錄影 / 上傳影片擷取關鍵影格）
  const renderFormCheckPage = () => {
    const targetExercise = EXERCISES.find(e => e.id === formCheckExerciseId) || EXERCISES[0];

    const handleVideoSelect = async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      setFormCheckResult(null);
      setIsExtractingFrames(true);
      try {
        const { url, frames } = await extractKeyFramesFromVideo(file);
        if (formVideoUrl) URL.revokeObjectURL(formVideoUrl);
        setFormVideoUrl(url);
        setExtractedFrames(frames);
        showToast('已成功擷取 4 張關鍵動作畫面！', 'success');
      } catch (err) {
        showToast(err.message || '影片處理失敗', 'error');
      } finally {
        setIsExtractingFrames(false);
      }
    };

    const runFormCheckAI = async () => {
      if (!extractedFrames.length) {
        showToast('請先錄影或上傳一段訓練影片', 'error');
        return;
      }
      setIsCheckingForm(true);
      try {
        const prompt = `你是一位專業且親切的運動科學教練。以下 4 張圖是使用者執行「${targetExercise.name}（${targetExercise.en}）」的連續關鍵影格（依時間順序）。
該動作的標準執行步驟為：
${targetExercise.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}
常見錯誤為：
${targetExercise.mistakes.map(m => `- ${m}`).join('\n')}

請用繁體中文（台灣慣用語），嚴格根據畫面看得到的細節給出誠實回饋（看不清楚的地方請直接說明，不要瞎猜）：
1. 【整體動作觀察】
2. 【做得好的地方】
3. 【需要調整的細節與風險】
4. 【下次練習的具體修正口訣】`;
        const reply = await callGeminiVisionAPI(prompt, extractedFrames);
        setFormCheckResult({
          text: reply,
          exerciseName: targetExercise.name,
          createdAt: new Date().toLocaleString('zh-TW')
        });
        showToast('已完成 AI 動作正確性分析！', 'success');
      } catch (err) {
        showToast(`AI 分析失敗：${err.message}`, 'error');
      } finally {
        setIsCheckingForm(false);
      }
    };

    return (
      <div className="space-y-6 max-w-4xl">
        <div>
          <h1 className="text-2xl font-extrabold text-white">AI 影片動作分析</h1>
          <p className="text-sm text-slate-400">
            錄影或上傳 5–15 秒的訓練短片，系統會在本機自動擷取 4 張關鍵影格，再交由 Gemini 2.5 Flash 提供動作修正建議。
          </p>
        </div>

        <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-200 flex items-start gap-2">
          <Lock className="w-4 h-4 shrink-0 mt-0.5 text-sky-400" />
          <span>
            <strong>隱私與拍攝小提醒：</strong>影片檔案<strong>不會上傳至資料庫</strong>，僅於瀏覽器本機擷取 4 張低解析度關鍵畫面進行 AI 分析。建議從<strong>側面 45°–90°</strong>、全身入鏡拍攝效果最準確。
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <label className="space-y-1.5 text-xs text-slate-300">
              <span className="font-semibold">1. 選擇要檢查的徒手動作</span>
              <select
                value={formCheckExerciseId}
                onChange={e => {
                  setFormCheckExerciseId(e.target.value);
                  setFormCheckResult(null);
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm outline-none focus:border-sky-500"
              >
                {EXERCISES.map(ex => (
                  <option key={ex.id} value={ex.id}>{ex.name}（{ex.category}）</option>
                ))}
              </select>
            </label>

            <div className="flex flex-wrap gap-2">
              <label className="flex-1 px-4 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/40 text-sky-300 text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5">
                <Camera className="w-4 h-4" /> 立即錄影
                <input type="file" accept="video/*" capture="environment" onChange={handleVideoSelect} className="hidden" />
              </label>
              <label className="flex-1 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5">
                <Upload className="w-4 h-4" /> 上傳影片
                <input type="file" accept="video/*" onChange={handleVideoSelect} className="hidden" />
              </label>
            </div>
          </div>

          {isExtractingFrames && (
            <div className="p-4 rounded-xl bg-slate-900 text-xs text-slate-300 text-center">
              正在本機擷取關鍵動作畫面，請稍候...
            </div>
          )}

          {formVideoUrl && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-2">
              <div className="lg:col-span-5">
                <div className="text-xs font-semibold text-slate-400 mb-1.5">原始影片預覽</div>
                <video src={formVideoUrl} controls playsInline className="w-full rounded-xl border border-slate-700 bg-black max-h-64" />
              </div>
              <div className="lg:col-span-7 space-y-2">
                <div className="text-xs font-semibold text-slate-400">已自動擷取 4 張關鍵影格</div>
                <div className="grid grid-cols-2 gap-2.5">
                  {extractedFrames.map((f, idx) => (
                    <div key={idx} className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
                      <img src={f.dataUrl} alt={`關鍵畫面 ${idx + 1}`} className="w-full h-28 object-cover" />
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] text-white font-mono">
                        #{idx + 1} · {f.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="text-[11px] text-slate-400">
              {geminiApiKey.trim()
                ? '已設定本機 Gemini 金鑰，將直接協助分析。'
                : '正式站已支援後端 AI 代理，使用者免填金鑰即可直接分析。'}
            </div>
            <button
              onClick={runFormCheckAI}
              disabled={isCheckingForm || !extractedFrames.length}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              {isCheckingForm ? 'AI 視覺分析中...' : '開始 AI 動作校正分析'}
            </button>
          </div>
        </div>

        {formCheckResult && (
          <div className="p-5 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> {formCheckResult.exerciseName} — AI 動作修正建議
              </span>
              <span className="text-slate-400">{formCheckResult.createdAt}</span>
            </div>
            <div className="text-xs sm:text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
              {formCheckResult.text}
            </div>
          </div>
        )}
      </div>
    );
  };

  // 頁面 5：純徒手動作資料庫（含動態示範與詳情彈窗）
  const renderExercisesPage = () => {
    const filtered = EXERCISES.filter(ex => {
      const matchCat = selectedCategory === '全部' || ex.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchQuery = !q || ex.name.toLowerCase().includes(q) || ex.en.toLowerCase().includes(q) || ex.muscles.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-white">純徒手動作資料庫</h1>
          <p className="text-sm text-slate-400">收錄 {EXERCISES.length} 項零器材徒手動作與動態示範，支援慢動作檢視與進退階建議。</p>
        </div>

        {/* 搜尋與分類篩選 */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="搜尋動作名稱、英文或肌群..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0F172A] border border-slate-700 text-white text-sm outline-none focus:border-sky-500"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {EXERCISE_CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-2 rounded-xl text-xs font-bold shrink-0 border transition ${
                  selectedCategory === cat
                    ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                    : 'bg-[#0F172A] border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* 動作卡片清單 */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(ex => (
            <div
              key={ex.id}
              onClick={() => setActiveExerciseModal(ex)}
              className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 hover:border-sky-500/60 transition cursor-pointer flex flex-col justify-between gap-3"
            >
              <div className="space-y-3">
                <ExerciseDemoVisual exerciseId={ex.id} compact />
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-300">{ex.category}</span>
                    <span className="text-[11px] text-slate-400">{ex.difficulty}</span>
                  </div>
                  <h3 className="font-bold text-white text-base mt-1.5">{ex.name}</h3>
                  <p className="text-[11px] text-slate-400">{ex.en}</p>
                </div>
                <p className="text-xs text-slate-300 line-clamp-2">肌群：{ex.muscles}</p>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-xs">
                <span className="text-slate-400">{ex.setsReps}</span>
                <span className="text-emerald-400 font-bold flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" /> 慢動作示範
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* 動作詳情與動態示範彈窗 */}
        {activeExerciseModal && (
          <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setActiveExerciseModal(null)}>
            <div className="bg-[#0F172A] border border-slate-700 rounded-2xl max-w-lg w-full max-h-[88vh] overflow-y-auto p-6 space-y-4" onClick={e => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">{activeExerciseModal.name}</h2>
                  <p className="text-xs text-slate-400">{activeExerciseModal.en} · {activeExerciseModal.setsReps}</p>
                </div>
                <button onClick={() => setActiveExerciseModal(null)} className="p-1 text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ExerciseDemoVisual exerciseId={activeExerciseModal.id} />
              <div className="space-y-1.5 text-xs">
                <div className="font-bold text-emerald-400">執行步驟</div>
                <ol className="list-decimal list-inside space-y-1 text-slate-300">
                  {activeExerciseModal.steps.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              </div>
              <div className="space-y-1.5 text-xs">
                <div className="font-bold text-amber-400">常見錯誤</div>
                <ul className="list-disc list-inside space-y-1 text-slate-300">
                  {activeExerciseModal.mistakes.map((m, i) => <li key={i}>{m}</li>)}
                </ul>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                  <div className="text-slate-400 mb-0.5">退階 / 簡化</div>
                  <div className="text-white font-semibold">{activeExerciseModal.progression.easy}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/30">
                  <div className="text-sky-300 mb-0.5">標準版本</div>
                  <div className="text-white font-semibold">{activeExerciseModal.progression.mid}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                  <div className="text-emerald-300 mb-0.5">進階挑戰</div>
                  <div className="text-white font-semibold">{activeExerciseModal.progression.hard}</div>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-200">
                <strong>安全與注意事項：</strong>{activeExerciseModal.safety}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // 頁面 6：AI 個人化課表
  const renderPlannerPage = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white">AI 個人化課表</h1>
          <p className="text-sm text-slate-400">整合您的經驗、體適能評估、每週天數與舊傷限制產生純徒手課表。</p>
        </div>
        <button
          onClick={generateRuleBasedPlan}
          disabled={isGeneratingPlan}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-sm flex items-center gap-2 disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4" />
          {isGeneratingPlan ? '正在編排課表...' : workoutPlan ? '重新產生課表' : '立即產生每週課表'}
        </button>
      </div>

      {!workoutPlan ? (
        <div className="p-8 rounded-2xl bg-white/85 border border-slate-200 shadow-sm text-center space-y-3">
          <div className="w-40 mx-auto">
            <HeroWellnessIllustration />
          </div>
          <div className="font-bold text-slate-800">尚未產生課表</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">點擊右上角「立即產生每週課表」，系統將依據您的主要目標（{TRAINING_GOALS.find(g => g.id === profile.primaryGoal)?.title}）、每週 {profile.daysPerWeek} 天與單次 {profile.minutesPerSession} 分鐘規劃課表。</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-200 flex items-start gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-400" />
            <div>
              <strong>課表來源說明：</strong>{workoutPlan.sourceLabel}（產生時間：{workoutPlan.generatedAt}）。
              {workoutPlan.injuryNote && <div className="text-amber-300 mt-1">{workoutPlan.injuryNote}</div>}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {workoutPlan.days.map((day, idx) => (
              <div key={day.day} className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div>
                    <span className="text-xs font-bold text-emerald-400">{day.day}</span>
                    <h3 className="font-bold text-base text-white mt-0.5">{day.theme}</h3>
                  </div>
                  <div className="text-[11px] text-slate-400">暖身：{day.warmup}</div>
                  <div className="space-y-2">
                    {day.exercises.map((ex, eIdx) => (
                      <div key={eIdx} className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
                        <div className="font-semibold text-white">{ex.name}</div>
                        <div className="text-slate-400">{ex.sets} 組 × {ex.reps} · 休 {ex.restSec}s</div>
                      </div>
                    ))}
                  </div>
                  <div className="text-[11px] text-slate-400">收操：{day.cooldown}</div>
                </div>
                <button
                  onClick={() => {
                    setActiveDayIndex(idx);
                    setCompletedExercises({});
                    setCurrentPage('workout');
                  }}
                  className="w-full py-2.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" /> 開始執行此課表
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // 頁面 7：訓練執行播放器
  const renderWorkoutPage = () => {
    if (!workoutPlan || !workoutPlan.days?.length) {
      return (
        <div className="p-8 rounded-2xl bg-[#0F172A] border border-slate-800 text-center space-y-3 max-w-xl mx-auto">
          <Play className="w-10 h-10 text-sky-400 mx-auto" />
          <h1 className="text-xl font-bold text-white">尚未選擇可執行的課表</h1>
          <p className="text-xs text-slate-400">請先前往「AI 個人化課表」產生每週課表，再點擊開始執行。</p>
          <button
            onClick={() => setCurrentPage('planner')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-xs"
          >
            前往 AI 個人化課表
          </button>
        </div>
      );
    }

    const activeDay = workoutPlan.days[activeDayIndex] || workoutPlan.days[0];
    const plannedSets = activeDay.exercises.reduce((sum, ex) => sum + (Number(ex.sets) || 0), 0);
    const doneSets = activeDay.exercises.reduce((sum, ex, idx) => sum + (completedExercises[idx] ? (Number(ex.sets) || 0) : 0), 0);

    const handleCompleteWorkout = async () => {
      const record = {
        id: `real-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        title: `${activeDay.day}：${activeDay.theme}`,
        durationMin: workoutPlan.minutesPerSession,
        completedSets: doneSets,
        plannedSets,
        ...workoutLogForm,
        isDemo: false
      };
      if (supabaseSession?.user?.id && isSupabaseConfigured) {
        try {
          const inserted = await sbFetch('/rest/v1/workout_sessions', {
            method: 'POST',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify({
              user_id: supabaseSession.user.id,
              session_date: record.date,
              title: record.title,
              duration_min: record.durationMin,
              completed_sets: record.completedSets,
              planned_sets: record.plannedSets,
              rpe: record.rpe,
              fatigue: record.fatigue,
              soreness: record.soreness,
              recovery: record.recovery,
              notes: record.notes
            })
          });
          if (inserted?.[0]?.id) record.id = inserted[0].id;
          showToast('訓練已完成打卡並儲存至 Supabase 雲端！', 'success');
        } catch (err) {
          showToast(`雲端寫入失敗，僅暫存本機：${err.message}`, 'error');
        }
      } else {
        showToast('目前未連線雲端，紀錄僅暫存於目前頁面。', 'info');
      }
      setWorkoutHistory(prev => [record, ...prev]);
      setCurrentPage('history');
    };

    return (
      <div className="space-y-6 max-w-3xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-emerald-400">{activeDay.day}</div>
            <h1 className="text-2xl font-extrabold text-white">{activeDay.theme}</h1>
          </div>
          <button
            onClick={() => setUseEasyVersion(!useEasyVersion)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold ${useEasyVersion ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' : 'bg-slate-800 border-slate-700 text-slate-300'}`}
          >
            {useEasyVersion ? '目前：簡化友善版' : '切換為簡化版'}
          </button>
        </div>

        {/* 休息計時器 */}
        <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-sky-400" />
            <div>
              <div className="text-[11px] text-slate-400">組間休息倒數</div>
              <div className="text-2xl font-mono font-extrabold text-white">{restSeconds}s</div>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setRestSeconds(45); setIsTimerRunning(true); }} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white">45s</button>
            <button onClick={() => { setRestSeconds(60); setIsTimerRunning(true); }} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-white">60s</button>
            <button onClick={() => setIsTimerRunning(!isTimerRunning)} className="px-3 py-1.5 rounded-lg bg-sky-500/20 text-sky-300 text-xs font-bold flex items-center gap-1">
              {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />} {isTimerRunning ? '暫停' : '繼續'}
            </button>
            <button onClick={() => { setIsTimerRunning(false); setRestSeconds(0); }} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs">
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 動作清單 */}
        <div className="space-y-3">
          {activeDay.exercises.map((ex, idx) => {
            const done = Boolean(completedExercises[idx]);
            const matchedEx = EXERCISES.find(item => ex.name.includes(item.name) || item.name.includes(ex.name));
            return (
              <div key={idx} className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${done ? 'bg-emerald-950/30 border-emerald-500/40' : 'bg-[#0F172A] border-slate-800'}`}>
                <div>
                  <div className="font-bold text-white text-sm">{useEasyVersion ? ex.easy : ex.name}</div>
                  <div className="text-xs text-slate-400">{ex.sets} 組 × {ex.reps} · 休息 {ex.restSec}s · {ex.rpe}</div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {matchedEx && (
                    <button
                      onClick={() => setActiveExerciseModal(matchedEx)}
                      className="px-3 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-bold flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> 看示範
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setCompletedExercises(prev => ({ ...prev, [idx]: !prev[idx] }));
                      if (!done) { setRestSeconds(ex.restSec); setIsTimerRunning(true); }
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${done ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-white'}`}
                  >
                    <Check className="w-3.5 h-3.5" /> {done ? '已完成' : '標記完成'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* 結束打卡回饋 */}
        <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
          <div className="font-bold text-white text-sm">訓練後身體回饋</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {[
              { key: 'rpe', label: 'RPE 強度' },
              { key: 'fatigue', label: '疲勞程度' },
              { key: 'soreness', label: '肌肉痠痛' },
              { key: 'recovery', label: '恢復狀態' }
            ].map(f => (
              <label key={f.key} className="space-y-1">
                <span className="text-slate-400">{f.label}: <strong className="text-white">{workoutLogForm[f.key]}</strong>/10</span>
                <input type="range" min="1" max="10" value={workoutLogForm[f.key]} onChange={e => setWorkoutLogForm({ ...workoutLogForm, [f.key]: Number(e.target.value) })} className="w-full accent-emerald-400" />
              </label>
            ))}
          </div>
          <textarea
            rows={2}
            placeholder="備註今天的手感、呼吸或動作狀況..."
            value={workoutLogForm.notes}
            onChange={e => setWorkoutLogForm({ ...workoutLogForm, notes: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm outline-none"
          />
          <button onClick={handleCompleteWorkout} className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-sm">
            完成打卡並儲存紀錄（已完成 {doneSets}/{plannedSets} 組）
          </button>
        </div>
      </div>
    );
  };

  // 頁面 8：訓練歷史紀錄
  const renderHistoryPage = () => (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white">訓練歷史紀錄</h1>
          <p className="text-sm text-slate-400">檢視所有已打卡完成的訓練與身體恢復數據。</p>
        </div>
      </div>
      {workoutHistory.length === 0 ? (
        <div className="p-8 rounded-2xl bg-[#0F172A] border border-slate-800 text-center text-sm text-slate-400">目前尚無訓練紀錄。</div>
      ) : (
        <div className="space-y-3">
          {workoutHistory.map(item => (
            <div key={item.id} className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-sm">{item.title}</span>
                  {item.isDemo && <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/15 text-amber-300">示範</span>}
                </div>
                <div className="text-xs text-slate-400">{item.date} · {item.durationMin} 分鐘 · 組數 {item.completedSets}/{item.plannedSets} · RPE {item.rpe} · 恢復 {item.recovery}/10</div>
                {item.notes && <div className="text-xs text-slate-300">{item.notes}</div>}
              </div>
              <button
                onClick={async () => {
                  if (!item.isDemo && supabaseSession?.user?.id && isSupabaseConfigured) {
                    try {
                      await sbFetch(`/rest/v1/workout_sessions?id=eq.${item.id}&user_id=eq.${supabaseSession.user.id}`, {
                        method: 'DELETE'
                      });
                    } catch (err) {
                      showToast(`雲端刪除失敗：${err.message}`, 'error');
                      return;
                    }
                  }
                  setWorkoutHistory(prev => prev.filter(w => w.id !== item.id));
                  showToast('已刪除該筆訓練紀錄', 'info');
                }}
                className="self-end sm:self-center p-2 rounded-lg bg-slate-800 hover:bg-red-900/50 text-slate-400 hover:text-red-300"
                aria-label="刪除紀錄"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  // 頁面 9：進步與技巧追蹤
  const renderProgressPage = () => (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white">進步與徒手技巧追蹤</h1>
        <p className="text-sm text-slate-400">以動作品質與穩定度為進階標準，完成當前階段再往下一個等級推進。</p>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {SKILL_LADDERS.map(skill => {
          const currentLv = skillProgress[skill.id] || 0;
          return (
            <div key={skill.id} className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
              <h2 className="font-bold text-base text-white">{skill.name}</h2>
              <div className="space-y-2.5">
                {skill.stages.map((st, idx) => {
                  const unlocked = idx <= currentLv;
                  return (
                    <button
                      key={st.label}
                      onClick={async () => {
                        setSkillProgress(prev => ({ ...prev, [skill.id]: idx }));
                        if (supabaseSession?.user?.id && isSupabaseConfigured) {
                          try {
                            await sbFetch('/rest/v1/skill_progress?on_conflict=user_id,skill_id', {
                              method: 'POST',
                              headers: { Prefer: 'resolution=merge-duplicates' },
                              body: JSON.stringify({
                                user_id: supabaseSession.user.id,
                                skill_id: skill.id,
                                current_stage: idx,
                                updated_at: new Date().toISOString()
                              })
                            });
                            showToast(`已同步「${skill.name}」進度至 Supabase：${st.label}`, 'success');
                            return;
                          } catch (err) {
                            showToast(`雲端同步失敗：${err.message}`, 'error');
                            return;
                          }
                        }
                        showToast(`已更新「${skill.name}」目前階段為 ${st.label}`, 'success');
                      }}
                      className={`w-full text-left p-3 rounded-xl border transition ${unlocked ? 'bg-emerald-500/10 border-emerald-500/40' : 'bg-slate-900/70 border-slate-800 opacity-70 hover:opacity-100'}`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className={unlocked ? 'text-emerald-300' : 'text-slate-300'}>{st.label}</span>
                        {idx === currentLv && <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950">目前</span>}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">標準：{st.criteria}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  // 頁面 10：體態與身體組成追蹤
  const renderBodyPage = () => {
    const handleAddBody = async () => {
      if (!bodyForm.weight && !bodyForm.bodyFat && !bodyForm.waist) {
        showToast('請至少填寫一項數值（如體重、體脂或腰圍）', 'error');
        return;
      }
      const newRec = {
        id: `b-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        weight: bodyForm.weight ? Number(bodyForm.weight) : null,
        bodyFat: bodyForm.bodyFat ? Number(bodyForm.bodyFat) : null,
        waist: bodyForm.waist ? Number(bodyForm.waist) : null,
        hip: bodyForm.hip ? Number(bodyForm.hip) : null,
        arm: bodyForm.arm ? Number(bodyForm.arm) : null,
        thigh: bodyForm.thigh ? Number(bodyForm.thigh) : null,
        isDemo: false
      };
      if (supabaseSession?.user?.id && isSupabaseConfigured) {
        try {
          const inserted = await sbFetch('/rest/v1/body_metrics', {
            method: 'POST',
            headers: { Prefer: 'return=representation' },
            body: JSON.stringify({
              user_id: supabaseSession.user.id,
              record_date: newRec.date,
              weight: newRec.weight,
              body_fat: newRec.bodyFat,
              waist: newRec.waist,
              hip: newRec.hip,
              arm: newRec.arm,
              thigh: newRec.thigh
            })
          });
          if (inserted?.[0]?.id) newRec.id = inserted[0].id;
          showToast('身體組成紀錄已儲存至 Supabase 雲端！', 'success');
        } catch (err) {
          showToast(`雲端儲存失敗，僅暫存本機：${err.message}`, 'error');
        }
      } else {
        showToast('已新增身體組成紀錄（本機暫存）！', 'success');
      }
      setBodyRecords(prev => [...prev, newRec]);
      setBodyForm({ weight: '', bodyFat: '', waist: '', hip: '', arm: '', thigh: '' });
    };

    const handlePhotoUpload = e => {
      const file = e.target.files?.[0];
      if (!file) return;
      const url = URL.createObjectURL(file);
      setPrivatePhotos(prev => [{ id: `p-${Date.now()}`, url, date: new Date().toLocaleDateString('zh-TW') }, ...prev]);
      showToast('照片已於瀏覽器本機預覽（不會上傳至雲端）', 'info');
    };

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-extrabold text-white">體態與身體組成追蹤</h1>
          <p className="text-sm text-slate-400">切勿將體重視為唯一進步指標，亦不存在局部減脂；建議結合體能表現與圍度觀察。</p>
        </div>

        {bodyRecords.length > 0 && (
          <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
            <h2 className="font-bold text-sm text-white">體重與腰圍趨勢圖</h2>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={bodyRecords}>
                  <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} domain={['auto', 'auto']} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                  <Line type="monotone" dataKey="weight" name="體重 (kg)" stroke="#38bdf8" strokeWidth={2} />
                  <Line type="monotone" dataKey="waist" name="腰圍 (cm)" stroke="#34d399" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* 新增紀錄 */}
        <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
          <h2 className="font-bold text-sm text-white">新增身體組成紀錄</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            {[
              { key: 'weight', label: '體重 (kg)' },
              { key: 'bodyFat', label: '體脂率 (%)' },
              { key: 'waist', label: '腰圍 (cm)' },
              { key: 'hip', label: '臀圍 (cm)' },
              { key: 'arm', label: '上臂圍 (cm)' },
              { key: 'thigh', label: '大腿圍 (cm)' }
            ].map(f => (
              <label key={f.key} className="space-y-1 text-slate-300">
                <span>{f.label}</span>
                <input
                  type="number"
                  step="0.1"
                  placeholder="選填"
                  value={bodyForm[f.key]}
                  onChange={e => setBodyForm({ ...bodyForm, [f.key]: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm outline-none focus:border-sky-500"
                />
              </label>
            ))}
          </div>
          <button
            onClick={handleAddBody}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> 新增紀錄
          </button>
        </div>

        {/* 私人體態照片（本機預覽） */}
        <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-sm text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" /> 私人體態照片（僅本機預覽）
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">為保護隱私，照片僅保存在您的瀏覽器記憶體中，不會上傳至任何伺服器，重新整理後將清除。</p>
            </div>
            <label className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-sky-300 cursor-pointer flex items-center gap-1.5 shrink-0">
              <Upload className="w-3.5 h-3.5" /> 選擇照片
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>
          {privatePhotos.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {privatePhotos.map(p => (
                <div key={p.id} className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-900">
                  <img src={p.url} alt={`體態紀錄 ${p.date}`} className="w-full h-36 object-cover" />
                  <div className="p-2 flex items-center justify-between text-[10px] text-slate-300">
                    <span>{p.date}</span>
                    <button
                      onClick={() => setPrivatePhotos(prev => prev.filter(item => item.id !== p.id))}
                      className="text-red-400 hover:text-red-300"
                      aria-label="刪除照片"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  // 頁面 11：AI 訓練分析（嚴格依實際資料分析，不捏造數據）
  const renderAnalysisPage = () => {
    const hasEnoughData = workoutHistory.length > 0;
    const avgFatigue = hasEnoughData
      ? Math.round((workoutHistory.reduce((s, w) => s + (Number(w.fatigue) || 0), 0) / workoutHistory.length) * 10) / 10
      : 0;
    const avgRecovery = hasEnoughData
      ? Math.round((workoutHistory.reduce((s, w) => s + (Number(w.recovery) || 0), 0) / workoutHistory.length) * 10) / 10
      : 0;
    const missingTests = radarData.filter(d => d.raw === '尚未測驗').map(d => d.metric);
    const needDeload = hasEnoughData && (avgFatigue >= 7 || avgRecovery <= 4);

    const runGeminiAnalysis = async () => {
      setIsAnalyzing(true);
      try {
        const summary = workoutHistory.slice(0, 10).map(w =>
          `${w.date} ${w.title} (${w.completedSets}/${w.plannedSets}組, RPE:${w.rpe}, 疲勞:${w.fatigue}, 恢復:${w.recovery})`
        ).join('\n');
        const prompt = `你是一位嚴謹的運動科學教練，請用繁體中文（台灣慣用語）分析以下真實訓練紀錄，不可捏造任何未出現的數據。
請分點回答：1. 近期表現與進步 2. 訓練量是否適當 3. 恢復與疲勞狀態 4. 下週具體可執行調整建議。

訓練紀錄：
${summary}
尚未測驗項目：${missingTests.length ? missingTests.join('、') : '無'}`;
        const reply = await callGeminiAPI(prompt);
        setAiAnalysisResult({
          text: reply,
          createdAt: new Date().toLocaleString('zh-TW')
        });
        showToast('已完成 Gemini AI 深度分析！', 'success');
      } catch (err) {
        showToast(`Gemini 分析失敗：${err.message}`, 'error');
      } finally {
        setIsAnalyzing(false);
      }
    };

    return (
      <div className="space-y-6 max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-white">AI 訓練分析</h1>
            <p className="text-sm text-slate-400">依據目前實際儲存的紀錄與評估數據產出建議，絕不捏造不存在的進步指標。</p>
          </div>
          {hasEnoughData && (
            <button
              onClick={runGeminiAnalysis}
              disabled={isAnalyzing}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-60 shrink-0"
            >
              <Sparkles className="w-4 h-4" />
              {isAnalyzing ? 'AI 分析中...' : '使用 Gemini 深度分析'}
            </button>
          )}
        </div>

        <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-200 flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-400" />
          <span>{geminiApiKey.trim() ? '已設定 Gemini API 金鑰，可點擊右上角按鈕進行深度分析；下方為本地即時規則摘要。' : '正式站已支援後端 AI 代理，點擊右上角按鈕即可免費使用深度分析；下方為本地即時規則摘要。'}</span>
        </div>

        <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-200 flex items-start gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-400" />
          <span>目前為本地運動科學規則分析引擎（尚未串接外部 Gemini API）。所有結論皆直接由您的現有紀錄計算。</span>
        </div>

        {!hasEnoughData ? (
          <div className="p-8 rounded-2xl bg-[#0F172A] border border-slate-800 text-center space-y-3">
            <LineChartIcon className="w-10 h-10 text-slate-500 mx-auto" />
            <div className="font-bold text-white">資料不足，暫無法產出趨勢分析</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">請先完成至少 1 次訓練打卡紀錄，系統才能為您評估訓練量、疲勞與恢復狀態。</p>
            <button onClick={() => setCurrentPage('planner')} className="px-5 py-2.5 rounded-xl bg-sky-500/20 text-sky-300 text-xs font-bold">
              前往建立課表
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800">
                <div className="text-xs text-slate-400">分析筆數</div>
                <div className="text-2xl font-extrabold text-white">{workoutHistory.length} 次</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800">
                <div className="text-xs text-slate-400">平均達成率</div>
                <div className="text-2xl font-extrabold text-emerald-400">{weeklyStats.completionRate}%</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800">
                <div className="text-xs text-slate-400">平均疲勞</div>
                <div className="text-2xl font-extrabold text-amber-300">{avgFatigue}/10</div>
              </div>
              <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800">
                <div className="text-xs text-slate-400">平均恢復</div>
                <div className="text-2xl font-extrabold text-sky-300">{avgRecovery}/10</div>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3 text-sm text-slate-200 leading-relaxed">
              <h2 className="font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" /> 具體執行建議
              </h2>
              <ul className="list-disc list-inside space-y-2 text-xs sm:text-sm text-slate-300">
                <li>
                  <strong className="text-white">訓練量評估：</strong>
                  目前累積 {weeklyStats.count} 次訓練、共 {weeklyStats.totalMin} 分鐘，組數達成率為 {weeklyStats.completionRate}%。
                  {weeklyStats.completionRate >= 85 ? ' 執行穩定度佳，可維持目前頻率並微幅增加單組控制時間（離心 3 秒）。' : ' 達成率仍有提升空間，建議先縮短每次組數或優先使用簡化版建立習慣。'}
                </li>
                <li>
                  <strong className="text-white">疲勞與恢復建議：</strong>
                  {needDeload ? ' 偵測到平均疲勞偏高或恢復不足，下週建議安排減量週（Deload），將組數降低約 30% 並加強睡眠與伸展。' : ' 目前疲勞與恢復比例處於健康範圍，可持續依動作品質漸進調整。'}
                </li>
                {missingTests.length > 0 && (
                  <li>
                    <strong className="text-white">待補齊評估項目：</strong>
                    尚有 {missingTests.join('、')} 尚未測驗，建議於體力充沛時補齊以讓課表更精準。
                  </li>
                )}
              </ul>
            </div>

            {aiAnalysisResult && (
              <div className="p-5 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4" /> Gemini AI 個人化深度分析
                  </span>
                  <span className="text-slate-400">{aiAnalysisResult.createdAt}</span>
                </div>
                <div className="text-xs sm:text-sm text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {aiAnalysisResult.text}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  // 頁面 12：登入 / 註冊（支援 Supabase Auth 與訪客模式）
  const renderAuthPage = () => (
    <div className="max-w-md mx-auto py-8">
      <div className="p-6 rounded-3xl bg-[#0F172A] border border-slate-800 space-y-5">
        <div className="text-center space-y-1">
          <Activity className="w-8 h-8 text-emerald-400 mx-auto" />
          <h1 className="text-2xl font-extrabold text-white">歡迎回到 FitScience AI</h1>
          <p className="text-xs text-slate-400">
            雲端狀態：
            <span className={cloudStatus === 'connected' ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
              {cloudStatus === 'connected' ? '已連線 Supabase' : '尚未連線雲端'}
            </span>
          </p>
        </div>

        {isSupabaseConfigured ? (
          <form onSubmit={handleSupabaseAuth} className="space-y-3">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
              <button type="button" onClick={() => setAuthMode('login')} className={`py-2 rounded-lg font-bold ${authMode === 'login' ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400'}`}>登入</button>
              <button type="button" onClick={() => setAuthMode('signup')} className={`py-2 rounded-lg font-bold ${authMode === 'signup' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400'}`}>註冊帳號</button>
            </div>
            <input
              type="email"
              placeholder="電子郵件"
              value={authForm.email}
              onChange={e => setAuthForm({ ...authForm, email: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm outline-none focus:border-sky-500"
            />
            <input
              type="password"
              placeholder="密碼（至少 6 碼）"
              value={authForm.password}
              onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-sm disabled:opacity-60"
            >
              {authLoading ? '處理中...' : authMode === 'signup' ? '建立 Supabase 帳號' : '使用 Supabase 登入'}
            </button>
          </form>
        ) : (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-2">
            <div>尚未填入 Supabase Project URL 與 Anon Key，請先前往設定頁面完成連線。</div>
            <button onClick={() => setCurrentPage('settings')} className="text-sky-300 underline font-semibold">前往設定 Supabase 連線 →</button>
          </div>
        )}

        <div className="relative text-center text-[11px] text-slate-500">或</div>
        <button
          onClick={() => {
            setUser({ name: profile.name || '訪客運動者', isCloud: false });
            showToast('已進入本機訪客體驗模式（不會寫入雲端）', 'info');
            setCurrentPage('dashboard');
          }}
          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs"
        >
          以訪客身分體驗（本機暫存）
        </button>
      </div>
    </div>
  );

  // 頁面 13：個人設定、Supabase 連線與隱私
  const renderSettingsPage = () => (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-extrabold text-white">個人設定與隱私</h1>
        <p className="text-sm text-slate-400">設定 Supabase 雲端連線資訊，並管理資料隱私與安全原則。</p>
      </div>

      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold text-sm text-white">Supabase 雲端連線設定</h2>
          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${cloudStatus === 'connected' ? 'bg-emerald-500/20 text-emerald-300' : cloudStatus === 'error' ? 'bg-red-500/20 text-red-300' : 'bg-amber-500/20 text-amber-300'}`}>
            {cloudStatus === 'connected' ? '已連線' : cloudStatus === 'testing' ? '測試中...' : cloudStatus === 'error' ? '連線失敗' : '尚未連線'}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-[11px] text-red-200 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          <span>安全提醒：請<strong>只填入 Anon / Public Key</strong>，絕對不可在前端貼上 <code>service_role</code> 私鑰！</span>
        </div>
        <div className="space-y-3 text-xs">
          <label className="block space-y-1 text-slate-300">
            <span>Supabase Project URL</span>
            <input
              type="url"
              placeholder="https://xxxxxxxx.supabase.co"
              value={supabaseConfig.url}
              onChange={e => setSupabaseConfig({ ...supabaseConfig, url: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm outline-none focus:border-sky-500"
            />
          </label>
          <label className="block space-y-1 text-slate-300">
            <span>Supabase Anon (Public) Key</span>
            <input
              type="password"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
              value={supabaseConfig.anonKey}
              onChange={e => setSupabaseConfig({ ...supabaseConfig, anonKey: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm outline-none focus:border-sky-500"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={testSupabaseConnection} className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-xs">
            儲存並測試連線
          </button>
          <button
            onClick={() => {
              setSupabaseConfig({ url: '', anonKey: '' });
              setCloudStatus('disconnected');
              setCloudError('');
              window.localStorage.removeItem('fs_sb_url');
              window.localStorage.removeItem('fs_sb_anon');
              showToast('已清除本機 Supabase 連線設定', 'info');
            }}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
          >
            清除設定
          </button>
        </div>
        {cloudError && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 break-all">
            <strong>錯誤詳細訊息：</strong>{cloudError}
          </div>
        )}
      </div>

      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold text-sm text-white">Gemini AI API 設定</h2>
          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${geminiApiKey.trim() ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
            {geminiApiKey.trim() ? '已填入' : '未設定'}
          </span>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed">
          填入您的 Google Gemini API Key 後，「AI 個人化課表」與「AI 訓練分析」將直接呼叫 Gemini 2.5 Flash 生成建議。金鑰僅儲存在您的瀏覽器本機，不會上傳至資料庫（正式上線建議改由後端代理保護）。
        </p>
        <input
          type="password"
          placeholder="AIza..."
          value={geminiApiKey}
          onChange={e => setGeminiApiKey(e.target.value)}
          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm outline-none focus:border-emerald-500"
        />
        <div className="flex gap-2">
          <button
            onClick={() => {
              const clean = geminiApiKey.trim();
              setGeminiApiKey(clean);
              window.localStorage.setItem('fs_gemini_key', clean);
              showToast('已儲存 Gemini API Key 至本機！', 'success');
            }}
            className="px-4 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold"
          >
            儲存 Gemini 金鑰
          </button>
          {geminiApiKey && (
            <button
              onClick={() => {
                setGeminiApiKey('');
                window.localStorage.removeItem('fs_gemini_key');
                showToast('已清除 Gemini API Key', 'info');
              }}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
            >
              清除
            </button>
          )}
        </div>
      </div>

      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
        <div className="flex items-start gap-3 text-xs text-slate-300 leading-relaxed">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <strong className="text-white block mb-1">安全與專業原則</strong>
            本平台不提供醫療診斷、不承諾特定減重或體態成果、亦不宣稱可局部減脂。訓練過程若有疼痛或不適請立即停止並尋求專業評估。
          </div>
        </div>
        <button onClick={clearDemoData} className="px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold">
          清除所有預載示範資料
        </button>
      </div>
    </div>
  );

  const renderContent = () => {
    switch (currentPage) {
      case 'landing': return renderLandingPage();
      case 'dashboard': return renderDashboardPage();
      case 'profile': return renderProfilePage();
      case 'assessment': return renderAssessmentPage();
      case 'exercises': return renderExercisesPage();
      case 'planner': return renderPlannerPage();
      case 'workout': return renderWorkoutPage();
      case 'history': return renderHistoryPage();
      case 'progress': return renderProgressPage();
      case 'body': return renderBodyPage();
      case 'analysis': return renderAnalysisPage();
      case 'formcheck': return renderFormCheckPage();
      case 'auth': return renderAuthPage();
      case 'settings': return renderSettingsPage();
      default: return renderLandingPage();
    }
  };

  // ==========================================
  // 4. 整體響應式版面（手機頂部列 + 抽屜 + 桌面側邊欄）
  // ==========================================
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-sky-50 via-white to-emerald-50 text-slate-800 flex flex-col lg:flex-row overflow-x-hidden">
      {/* 手機版頂部導覽列 */}
      <header className="lg:hidden sticky top-0 z-40 h-14 px-4 bg-white/90 backdrop-blur border-b border-slate-200 flex items-center justify-between">
        <button onClick={() => setCurrentPage('landing')} className="flex items-center gap-2 font-extrabold text-lg tracking-tight text-slate-900">
          <Activity className="w-5 h-5 text-emerald-500" />
          FitScience <span className="text-sky-600">AI</span>
        </button>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 rounded-xl bg-slate-100 text-slate-700" aria-label="切換選單">
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* 手機版抽屜選單 */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-30 bg-slate-900/30 backdrop-blur-[1px] pt-14" onClick={() => setMobileMenuOpen(false)}>
          <div className="bg-white border-b border-slate-200 shadow-lg p-4 space-y-4 max-h-[82vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {navGroups.map(group => (
              <div key={group.title} className="space-y-1">
                <div className="px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase">{group.title}</div>
                {group.items.map(item => (
                  <button
                    key={item.id}
                    onClick={() => { setCurrentPage(item.id); setMobileMenuOpen(false); }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${currentPage === item.id ? 'bg-sky-100 text-sky-700 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}
                  >
                    <item.icon className="w-4 h-4 shrink-0" /> {item.label}
                  </button>
                ))}
              </div>
            ))}
            <div className="pt-2 border-t border-slate-200 space-y-1">
              <button
                onClick={() => { setCurrentPage('settings'); setMobileMenuOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm ${currentPage === 'settings' ? 'bg-sky-100 text-sky-700 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}
              >
                <Settings className="w-4 h-4 shrink-0" /> 個人設定與隱私
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 桌面版側邊欄（五大分組） */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-white/85 backdrop-blur border-r border-slate-200/80 p-4 sticky top-0 h-screen">
        <button onClick={() => setCurrentPage('landing')} className="flex items-center gap-2 px-2 py-3 mb-3 font-extrabold text-xl tracking-tight text-slate-900">
          <Activity className="w-6 h-6 text-emerald-500" />
          FitScience <span className="text-sky-600">AI</span>
        </button>

        <nav className="flex-1 space-y-4 overflow-y-auto pr-1">
          {navGroups.map(group => (
            <div key={group.title} className="space-y-1">
              <div className="px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase">{group.title}</div>
              {group.items.map(item => (
                <button
                  key={item.id}
                  onClick={() => setCurrentPage(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition ${currentPage === item.id ? 'bg-sky-100 text-sky-700 font-bold' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
                >
                  <item.icon className="w-4 h-4 shrink-0" /> {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="pt-3 mt-2 border-t border-slate-200 space-y-2">
          <button
            onClick={() => setCurrentPage('settings')}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs transition ${currentPage === 'settings' ? 'bg-sky-100 text-sky-700 font-bold' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
          >
            <Settings className="w-4 h-4 shrink-0" /> 個人設定與隱私
          </button>
          {user ? (
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs text-slate-700"
            >
              <LogOut className="w-3.5 h-3.5" /> 登出（{user.name}）
            </button>
          ) : (
            <button onClick={() => setCurrentPage('auth')} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-white font-bold text-xs shadow-sm">
              登入 / 註冊帳號
            </button>
          )}
        </div>
      </aside>

      {/* 主要內容區 */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 lg:pb-10">
        {renderContent()}
      </main>

      {/* 全域動作示範動畫樣式 */}
      <style>{`
        /* 明亮晨光主題：讓原本深色卡片與文字在淺色背景上維持舒適高對比 */
        main section[class*="rounded-3xl"] {
          background: linear-gradient(135deg, #e0f2fe 0%, #f0fdfa 55%, #fef9c3 100%) !important;
          border-color: #bae6fd !important;
          box-shadow: 0 12px 32px -12px rgba(14, 165, 233, 0.16);
        }
        main .bg-\\[\\#0F172A\\],
        main .bg-\\[\\#0F172A\\]\\/90 {
          background-color: rgba(255, 255, 255, 0.96) !important;
          border-color: #cbd5e1 !important;
          box-shadow: 0 6px 20px -10px rgba(15, 23, 42, 0.1);
        }
        main .bg-slate-900,
        main .bg-slate-900\\/70,
        main .bg-slate-900\\/80,
        main .bg-slate-950\\/60,
        main .bg-slate-950\\/70 {
          background-color: #f8fafc !important;
          border-color: #e2e8f0 !important;
        }
        main .text-white {
          color: #0f172a !important;
        }
        main .text-slate-200,
        main .text-slate-300 {
          color: #1e293b !important;
        }
        main .text-slate-400 {
          color: #475569 !important;
        }
        main .text-slate-500 {
          color: #64748b !important;
        }
        /* 提升彩色強調文字與提示框在淺色背景上的對比度 */
        main .text-sky-200,
        main .text-sky-300,
        main .text-sky-400 {
          color: #0369a1 !important;
        }
        main .text-emerald-200,
        main .text-emerald-300,
        main .text-emerald-400 {
          color: #047857 !important;
        }
        main .text-amber-200,
        main .text-amber-300,
        main .text-amber-400 {
          color: #b45309 !important;
        }
        main .text-red-200,
        main .text-red-300,
        main .text-red-400 {
          color: #b91c1c !important;
        }
        /* 提升提示框背景的辨識度 */
        main .bg-sky-500\\/10 {
          background-color: #e0f2fe !important;
          border-color: #7dd3fc !important;
        }
        main .bg-amber-500\\/10 {
          background-color: #fef3c7 !important;
          border-color: #fcd34d !important;
        }
        main .bg-emerald-950\\/30 {
          background-color: #ecfdf5 !important;
          border-color: #6ee7b7 !important;
        }
        main .bg-red-500\\/10,
        main .bg-red-950\\/60 {
          background-color: #fee2e2 !important;
          border-color: #fca5a5 !important;
        }
        /* 修正深色按鈕在淺色背景下的視覺與文字對比 */
        main button.bg-slate-800 {
          background-color: #e2e8f0 !important;
          color: #1e293b !important;
          border-color: #cbd5e1 !important;
        }
        main button.bg-slate-800:hover {
          background-color: #cbd5e1 !important;
        }
        /* 保留動作示範黑底視窗內控制按鈕的清楚對比 */
        main .bg-slate-950\\/90 button {
          color: #f8fafc !important;
          background-color: rgba(15, 23, 42, 0.9) !important;
          border-color: #475569 !important;
        }
        main input,
        main select,
        main textarea {
          background-color: #ffffff !important;
          color: #0f172a !important;
          border-color: #cbd5e1 !important;
        }
        main .bg-gradient-to-r.from-sky-500.to-emerald-500 {
          color: #ffffff !important;
          box-shadow: 0 8px 20px -8px rgba(14, 165, 233, 0.45);
        }
        @keyframes fsPushup {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(-16deg); }
        }
        @keyframes fsPushupArm {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(20px); }
        }
        @keyframes fsSquatHip {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(-12deg); }
        }
        @keyframes fsSquatBody {
          0%, 100% { transform: translate(0px, 0px); }
          50% { transform: translate(-10px, 24px); }
        }
        @keyframes fsRaiseArm {
          0%, 100% { transform: rotate(12deg); }
          50% { transform: rotate(-22deg); }
        }
        @keyframes fsPlankBreath {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(1.5px); }
        }
        @keyframes fsPulseDot {
          0%, 100% { opacity: 0.15; }
          50% { opacity: 0.45; }
        }
        @keyframes fsBridge {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(-13deg); }
        }
        @keyframes fsMarchLeft {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(-42deg); }
        }
        @keyframes fsMarchRight {
          0%, 100% { transform: rotate(-42deg); }
          50% { transform: rotate(0deg); }
        }
        @keyframes fsCatCow {
          0%, 100% { d: path("M76 62 Q111 42 146 62"); }
          50% { d: path("M76 62 Q111 78 146 62"); }
        }
        @keyframes fsBalance {
          0%, 100% { transform: rotate(0deg); }
          33% { transform: rotate(1.5deg); }
          66% { transform: rotate(-1.5deg); }
        }
        @keyframes fsRunBob {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-4px); }
        }
        @keyframes fsRunArmA {
          0%, 100% { transform: rotate(-28deg); }
          50% { transform: rotate(28deg); }
        }
        @keyframes fsRunLegA {
          0%, 100% { transform: rotate(24deg); }
          50% { transform: rotate(-30deg); }
        }
        @keyframes fsRunLegB {
          0%, 100% { transform: rotate(-30deg); }
          50% { transform: rotate(24deg); }
        }
        @keyframes fsLungeHip {
          0%, 100% { transform: translateY(-12px); }
          50% { transform: translateY(4px); }
        }
        @keyframes fsLungeFrontShin {
          0%, 100% { transform: scaleY(1.1); transform-origin: 138px 100px; }
          50% { transform: scaleY(0.95); transform-origin: 138px 100px; }
        }
        @keyframes fsLungeBackShin {
          0%, 100% { transform: translateY(-8px); }
          50% { transform: translateY(2px); }
        }
        @keyframes fsClimbA {
          0%, 100% { transform: translate(0px, 0px); }
          50% { transform: translate(-42px, -8px); }
        }
        @keyframes fsClimbB {
          0%, 100% { transform: translate(0px, 0px); }
          50% { transform: translate(42px, 8px); }
        }
        @keyframes fsBurpeePhase1 {
          0%, 32% { opacity: 1; }
          33%, 100% { opacity: 0; }
        }
        @keyframes fsBurpeePhase2 {
          0%, 32% { opacity: 0; }
          33%, 65% { opacity: 1; }
          66%, 100% { opacity: 0; }
        }
        @keyframes fsBurpeePhase3 {
          0%, 65% { opacity: 0; }
          66%, 100% { opacity: 1; }
        }
        @keyframes fsBirdArm {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(-12deg); }
        }
        @keyframes fsBirdLeg {
          0%, 100% { transform: rotate(0deg); }
          50% { transform: rotate(12deg); }
        }
      `}</style>

      {/* 全域動作示範彈窗（訓練執行頁面也能直接呼叫） */}
      {activeExerciseModal && currentPage !== 'exercises' && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setActiveExerciseModal(null)}>
          <div className="bg-[#0F172A] border border-slate-700 rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-white">{activeExerciseModal.name}</h2>
                <p className="text-xs text-slate-400">{activeExerciseModal.en} · {activeExerciseModal.setsReps}</p>
              </div>
              <button onClick={() => setActiveExerciseModal(null)} className="p-1 text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <ExerciseDemoVisual exerciseId={activeExerciseModal.id} />
            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-emerald-400">執行步驟</div>
              <ol className="list-decimal list-inside space-y-1 text-slate-300">
                {activeExerciseModal.steps.map((s, i) => <li key={i}>{s}</li>)}
              </ol>
            </div>
            <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-200">
              <strong>安全與注意事項：</strong>{activeExerciseModal.safety}
            </div>
          </div>
        </div>
      )}

      {/* 全域 Toast 通知 */}
      {toast && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50 pointer-events-none flex justify-end">
          <div className={`pointer-events-auto w-full px-4 py-3 rounded-xl shadow-2xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 transition ${
            toast.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500 text-emerald-200'
              : toast.type === 'error'
              ? 'bg-red-950/95 border-red-500 text-red-200'
              : 'bg-slate-900/95 border-sky-500 text-sky-200'
          }`}>
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="leading-snug">{toast.message}</span>
            </div>
            <button onClick={() => setToast(null)} aria-label="關閉通知" className="p-0.5 opacity-70 hover:opacity-100 shrink-0">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
