import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Activity, Home, BarChart3, User, HeartPulse, BookOpen, Sparkles, Play,
  Calendar, TrendingUp, Scale, LineChart as LineChartIcon, Settings, LogOut,
  Menu, X, ArrowRight, ChevronRight, Zap, Dumbbell, Award, Flame, Target,
  Clock, CheckCircle2, Search, ShieldCheck, AlertTriangle, Plus, Trash2,
  Pause, RotateCcw, Upload, Eye, Info, Lock, Check, Video, Camera,
  Volume2, VolumeX, SlidersHorizontal
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';

// ==========================================
// 1. 系統預設連線與運動科學靜態資料庫
// ==========================================
const readEnv = (key, fallback = '') => {
  try {
    return (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) || fallback;
  } catch {
    return fallback;
  }
};
const DEFAULT_SUPABASE_URL = readEnv('VITE_SUPABASE_URL', 'https://ztteqixdgouxxhhkafze.supabase.co');
const DEFAULT_SUPABASE_ANON_KEY = readEnv('VITE_SUPABASE_ANON_KEY', '');
const ADJUST_STORAGE_KEY = 'fs_exercise_adjust_v1';
const SOUND_STORAGE_KEY = 'fs_sound_enabled_v1';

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

const ADJUST_REASONS = [
  { id: 'fatigue', label: '太累／體力不足', desc: '下次減少 1 組並延長休息 15 秒' },
  { id: 'too_hard', label: '動作太難／控制不穩', desc: '下次改用簡化版並減少 1 組' },
  { id: 'time', label: '時間不夠／提早結束', desc: '下次縮短休息 15 秒、組數降至 2 組' },
  { id: 'discomfort', label: '關節微不適／代償', desc: '下次強制簡化版、減 1 組並延長休息 20 秒' }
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

const HeroWellnessIllustration = () => (
  <svg viewBox="0 0 260 175" className="w-full h-auto" fill="none" aria-hidden="true">
    <circle cx="204" cy="44" r="24" fill="#FEF3C7" />
    <circle cx="204" cy="44" r="16" fill="#FDE68A" />
    <path d="M36 52 H78 C84 52 88 47 86 42 C84 37 78 36 74 38 C71 31 61 30 56 36 C50 34 43 38 43 44 C38 44 36 48 36 52 Z" fill="#FFFFFF" fillOpacity="0.9" />
    <ellipse cx="130" cy="148" rx="108" ry="12" fill="#CCFBF1" fillOpacity="0.7" />
    <rect x="64" y="138" width="128" height="10" rx="5" fill="#14B8A6" />
    <path d="M44 142 C44 126 30 120 26 110 C38 112 46 122 48 134" fill="#86EFAC" />
    <path d="M48 142 C48 122 60 112 66 104 C62 118 54 128 50 142" fill="#4ADE80" />
    <rect x="38" y="138" width="18" height="12" rx="3" fill="#FDBA74" />
    <circle cx="128" cy="64" r="13" fill="#FDE68A" stroke="#334155" strokeWidth="2.5" />
    <path d="M116 58 Q128 52 140 58" stroke="#0EA5E9" strokeWidth="4" strokeLinecap="round" />
    <path d="M124 67 Q128 71 132 67" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
    <path d="M118 82 C122 78 134 78 138 82 L144 114 H112 Z" fill="#38BDF8" stroke="#334155" strokeWidth="2.5" strokeLinejoin="round" />
    <path d="M118 84 L94 60 L102 44" stroke="#334155" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M138 84 L162 60 L154 44" stroke="#334155" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M116 114 L94 134 L126 134" stroke="#1E293B" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M140 114 L162 134 L130 134" stroke="#1E293B" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="196" y="114" width="16" height="30" rx="5" fill="#FFFFFF" stroke="#0EA5E9" strokeWidth="2" />
    <rect x="200" y="108" width="8" height="6" rx="2" fill="#0EA5E9" />
  </svg>
);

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
              <line x1="175" y1="94" x2="115" y2="70" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
              <line x1="115" y1="70" x2="68" y2="52" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
              <circle cx="52" cy="46" r="10" fill="#e2e8f0" />
              <line x1="175" y1="94" x2="64" y2="50" stroke="#34d399" strokeWidth="1" strokeDasharray="3 3" opacity="0.5" />
            </g>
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
            <line x1="100" y1="102" x2="114" y2="102" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
            <g style={{ transformOrigin: '104px 102px', animation: `fsSquatHip ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="104" y1="102" x2="112" y2="74" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
            </g>
            <g style={{ animation: `fsSquatBody ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <line x1="112" y1="74" x2="88" y2="56" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
              <line x1="88" y1="56" x2="104" y2="26" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
              <line x1="101" y1="30" x2="132" y2="34" stroke="#94a3b8" strokeWidth="4.5" strokeLinecap="round" />
              <circle cx="108" cy="15" r="9" fill="#e2e8f0" />
            </g>
            <text x="110" y="116" textAnchor="middle" fill="#64748b" fontSize="9">臀部向後坐，膝蓋對齊腳尖</text>
          </svg>
        );
      default:
        return (
          <svg viewBox="0 0 220 120" className="w-full h-full">
            <line x1="40" y1="104" x2="180" y2="104" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
            <g style={{ transformOrigin: '110px 102px', animation: `fsBalance ${duration} ease-in-out infinite`, animationPlayState: playState }}>
              <circle cx="110" cy="22" r="9" fill="#e2e8f0" />
              <line x1="110" y1="31" x2="110" y2="62" stroke="#34d399" strokeWidth="7" strokeLinecap="round" />
              <line x1="110" y1="38" x2="80" y2="48" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
              <line x1="110" y1="38" x2="140" y2="48" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
              <line x1="110" y1="62" x2="110" y2="102" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" />
              <line x1="110" y1="62" x2="132" y2="70" stroke="#818cf8" strokeWidth="5" strokeLinecap="round" />
            </g>
            <text x="110" y="116" textAnchor="middle" fill="#64748b" fontSize="9">維持核心穩定與自然呼吸節奏</text>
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
  const [currentPage, setCurrentPage] = useState('landing');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const [supabaseConfig] = useState(() => {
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
  const [cloudStatus, setCloudStatus] = useState('disconnected');
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ email: '', password: '' });
  const [authLoading, setAuthLoading] = useState(false);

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

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('全部');
  const [activeExerciseModal, setActiveExerciseModal] = useState(null);

  const [workoutPlan, setWorkoutPlan] = useState(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);

  const [geminiApiKey] = useState(() => (
    typeof window !== 'undefined' ? (window.localStorage.getItem('fs_gemini_key') || '') : ''
  ));
  const [aiAnalysisResult, setAiAnalysisResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [formCheckExerciseId, setFormCheckExerciseId] = useState('squat');
  const [formVideoUrl, setFormVideoUrl] = useState(null);
  const [extractedFrames, setExtractedFrames] = useState([]);
  const [isExtractingFrames, setIsExtractingFrames] = useState(false);
  const [isCheckingForm, setIsCheckingForm] = useState(false);
  const [formCheckResult, setFormCheckResult] = useState(null);

  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [completedExercises, setCompletedExercises] = useState({});
  const [useEasyVersion, setUseEasyVersion] = useState(false);
  const [restSeconds, setRestSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [workoutLogForm, setWorkoutLogForm] = useState({
    rpe: 6, fatigue: 4, soreness: 3, recovery: 7, notes: ''
  });

  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      const saved = typeof window !== 'undefined' ? window.localStorage.getItem(SOUND_STORAGE_KEY) : null;
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const audioCtxRef = useRef(null);

  const [exerciseAdjustments, setExerciseAdjustments] = useState(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(ADJUST_STORAGE_KEY) : null;
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [adjustModalTarget, setAdjustModalTarget] = useState(null);
  const [selectedAdjustReason, setSelectedAdjustReason] = useState('fatigue');

  const [workoutHistory, setWorkoutHistory] = useState(DEMO_HISTORY);
  const [bodyRecords, setBodyRecords] = useState(DEMO_BODY_RECORDS);
  const [bodyForm, setBodyForm] = useState({
    weight: '', bodyFat: '', waist: '', hip: '', arm: '', thigh: ''
  });
  const [privatePhotos, setPrivatePhotos] = useState([]);
  const [skillProgress, setSkillProgress] = useState({
    pushup_skill: 1, squat_skill: 1, core_skill: 1
  });

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(prev => (prev && prev.message === message ? null : prev));
    }, 3800);
  };

  const playBeep = (freq = 880, durationMs = 140, gainValue = 0.14) => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioContextClass();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(gainValue, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + durationMs / 1000);
    } catch {
      // 忽略音效限制
    }
  };

  const triggerTimerCompleteAlert = () => {
    playBeep(1046, 180, 0.18);
    setTimeout(() => playBeep(1318, 260, 0.18), 210);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate([180, 90, 240]); } catch {}
    }
    showToast('休息時間結束，可以開始下一組囉！', 'success');
  };

  const persistAdjustments = (nextMap) => {
    setExerciseAdjustments(nextMap);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(ADJUST_STORAGE_KEY, JSON.stringify(nextMap));
      }
    } catch {}
  };

  const applyExerciseAdjustment = () => {
    if (!adjustModalTarget) return;
    const { exercise } = adjustModalTarget;
    const reasonObj = ADJUST_REASONS.find(r => r.id === selectedAdjustReason) || ADJUST_REASONS[0];
    const currentSets = Number(exercise.sets) || 3;
    const currentRest = Number(exercise.restSec) || 45;
    let nextSets = Math.max(1, currentSets - 1);
    let nextRest = currentRest + 15;
    let forceEasy = false;

    if (reasonObj.id === 'too_hard') {
      forceEasy = true;
      nextRest = currentRest + 15;
    } else if (reasonObj.id === 'time') {
      nextSets = Math.min(2, currentSets);
      nextRest = Math.max(20, currentRest - 15);
    } else if (reasonObj.id === 'discomfort') {
      forceEasy = true;
      nextRest = currentRest + 20;
    }

    const nextMap = {
      ...exerciseAdjustments,
      [exercise.name]: {
        reasonId: reasonObj.id,
        reasonLabel: reasonObj.label,
        sets: nextSets,
        restSec: nextRest,
        forceEasy,
        updatedAt: new Date().toLocaleDateString('zh-TW')
      }
    };
    persistAdjustments(nextMap);
    setAdjustModalTarget(null);
    showToast(`已記錄「${exercise.name}」未完成（${reasonObj.label}），下次自動調整為 ${nextSets} 組 / 休 ${nextRest}s`, 'info');
  };

  const resetExerciseAdjustment = (exerciseName) => {
    const nextMap = { ...exerciseAdjustments };
    delete nextMap[exerciseName];
    persistAdjustments(nextMap);
    showToast(`已恢復「${exerciseName}」原始課表目標`, 'success');
  };

  const isSupabaseConfigured = Boolean(supabaseConfig.url.trim() && supabaseConfig.anonKey.trim());

  const getSbHeaders = (accessToken = supabaseSession?.access_token) => ({
    'Content-Type': 'application/json',
    apikey: supabaseConfig.anonKey.trim(),
    ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {})
  });

  const sbFetch = async (path, options = {}) => {
    if (!isSupabaseConfigured) throw new Error('尚未設定 Supabase Project URL 與 Anon Key');
    const baseUrl = supabaseConfig.url.trim().replace(/\/$/, '');
    const res = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers: { ...getSbHeaders(options.token), ...(options.headers || {}) }
    });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    if (!res.ok) throw new Error(data?.msg || data?.error_description || data?.message || `HTTP ${res.status}`);
    return data;
  };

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
          name: p.name || session.user.email, age: p.age ?? '', height: p.height ?? '', weight: p.weight ?? '',
          sex: p.sex || '不提供', experience: p.experience || '初學者', dailyActivity: p.daily_activity || '中等（久坐＋日常步行）',
          daysPerWeek: p.days_per_week || 3, minutesPerSession: p.minutes_per_session || 30,
          primaryGoal: p.primary_goal || 'strength', secondaryGoals: p.secondary_goals || [], injuries: p.injuries || ''
        });
      }
      if (assessments?.[0]) {
        const a = assessments[0];
        setAssessment({
          cardioSteps: a.cardio_steps, squats: a.squats, pushups: a.pushups, plankSec: a.plank_sec,
          flexibilityCm: a.flexibility_cm, balanceSec: a.balance_sec,
          updatedAt: new Date(a.recorded_at).toLocaleDateString('zh-TW'), isDemo: false
        });
      }
      if (Array.isArray(sessions) && sessions.length > 0) {
        setWorkoutHistory(sessions.map(s => ({
          id: s.id, date: s.session_date, title: s.title, durationMin: s.duration_min,
          completedSets: s.completed_sets, plannedSets: s.planned_sets,
          rpe: s.rpe, fatigue: s.fatigue, soreness: s.soreness, recovery: s.recovery, notes: s.notes, isDemo: false
        })));
      }
      if (Array.isArray(body) && body.length > 0) {
        setBodyRecords(body.map(b => ({
          id: b.id, date: b.record_date, weight: b.weight, bodyFat: b.body_fat,
          waist: b.waist, hip: b.hip, arm: b.arm, thigh: b.thigh, isDemo: false
        })));
      }
      if (Array.isArray(skills) && skills.length > 0) {
        const nextSkills = { pushup_skill: 0, squat_skill: 0, core_skill: 0 };
        skills.forEach(sk => { nextSkills[sk.skill_id] = sk.current_stage; });
        setSkillProgress(nextSkills);
      }
      if (Array.isArray(plans) && plans[0]?.plan_data) {
        setWorkoutPlan({ ...plans[0].plan_data, id: plans[0].id });
      }
      showToast('已從 Supabase 同步您的雲端資料', 'success');
    } catch (err) {
      showToast(`雲端資料載入失敗：${err.message}`, 'error');
    }
  };

  const handleSupabaseAuth = async (e) => {
    e.preventDefault();
    if (!isSupabaseConfigured) {
      showToast('雲端服務尚未設定完成，請先以訪客模式體驗', 'error');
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
      }
    } catch (err) {
      showToast(`驗證失敗：${err.message}`, 'error');
    } finally {
      setAuthLoading(false);
    }
  };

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

  const clearDemoData = () => {
    setWorkoutHistory(prev => prev.filter(w => !w.isDemo));
    setBodyRecords(prev => prev.filter(b => !b.isDemo));
    setAssessment(prev => (prev.isDemo ? {
      cardioSteps: null, squats: null, pushups: null, plankSec: null, flexibilityCm: null, balanceSec: null,
      updatedAt: '尚未測驗', isDemo: false
    } : prev));
    showToast('已清除所有預載示範資料', 'info');
  };

  useEffect(() => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentPage]);

  useEffect(() => {
    if (!isTimerRunning) return;
    if (restSeconds <= 0) {
      setIsTimerRunning(false);
      triggerTimerCompleteAlert();
      return;
    }
    const timer = setInterval(() => {
      setRestSeconds(prev => {
        const next = prev > 0 ? prev - 1 : 0;
        if (next > 0 && next <= 3) playBeep(740, 110, 0.12);
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isTimerRunning, restSeconds, soundEnabled]);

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

  const radarData = useMemo(() => [
    { metric: '心肺耐力', score: assessment.cardioSteps != null ? Math.min(100, Math.round((assessment.cardioSteps / 60) * 100)) : 0, raw: assessment.cardioSteps != null ? `${assessment.cardioSteps} 步/分` : '尚未測驗' },
    { metric: '下肢肌力', score: assessment.squats != null ? Math.min(100, Math.round((assessment.squats / 30) * 100)) : 0, raw: assessment.squats != null ? `${assessment.squats} 次` : '尚未測驗' },
    { metric: '上肢肌耐力', score: assessment.pushups != null ? Math.min(100, Math.round((assessment.pushups / 25) * 100)) : 0, raw: assessment.pushups != null ? `${assessment.pushups} 次` : '尚未測驗' },
    { metric: '核心穩定', score: assessment.plankSec != null ? Math.min(100, Math.round((assessment.plankSec / 90) * 100)) : 0, raw: assessment.plankSec != null ? `${assessment.plankSec} 秒` : '尚未測驗' },
    { metric: '柔軟度', score: assessment.flexibilityCm != null ? Math.min(100, Math.max(10, Math.round(((assessment.flexibilityCm + 15) / 35) * 100))) : 0, raw: assessment.flexibilityCm != null ? `${assessment.flexibilityCm} cm` : '尚未測驗' },
    { metric: '平衡能力', score: assessment.balanceSec != null ? Math.min(100, Math.round((assessment.balanceSec / 45) * 100)) : 0, raw: assessment.balanceSec != null ? `${assessment.balanceSec} 秒` : '尚未測驗' }
  ], [assessment]);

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

  const callGeminiAPI = async (promptText) => {
    const cleanKey = geminiApiKey.trim();
    const proxyRes = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
    }).catch(() => null);
    if (proxyRes) {
      const proxyData = await proxyRes.json().catch(() => ({}));
      if (proxyRes.ok && proxyData?.text) return proxyData.text;
      if (!cleanKey && proxyRes.status !== 404) throw new Error(proxyData?.error || `Gemini 代理 HTTP ${proxyRes.status}`);
    }
    if (!cleanKey) throw new Error('尚未設定 Gemini API Key');
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cleanKey)}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] }) }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  };

  const callGeminiVisionAPI = async (promptText, frames) => {
    const cleanKey = geminiApiKey.trim();
    const parts = [
      { text: promptText },
      ...frames.map(f => ({
        inline_data: { mime_type: 'image/jpeg', data: f.dataUrl.replace(/^data:image\/jpeg;base64,/, '') }
      }))
    ];
    const proxyRes = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts }] })
    }).catch(() => null);
    if (proxyRes) {
      const proxyData = await proxyRes.json().catch(() => ({}));
      if (proxyRes.ok && proxyData?.text) return proxyData.text;
      if (!cleanKey && proxyRes.status !== 404) throw new Error(proxyData?.error || `Gemini 代理 HTTP ${proxyRes.status}`);
    }
    if (!cleanKey) throw new Error('尚未設定 Gemini API Key');
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(cleanKey)}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts }] }) }
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `Gemini HTTP ${res.status}`);
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  };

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
          await new Promise((resSeek) => { video.currentTime = targetTime; video.onseeked = () => resSeek(); });
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          frames.push({ time: `${targetTime.toFixed(1)}s`, dataUrl: canvas.toDataURL('image/jpeg', 0.72) });
        }
        resolve({ url, frames });
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('影片格式不支援或檔案損毀。'));
    };
  });

  // ==========================================
  // 第三階段個人化規則引擎 v2
  // ==========================================
  const analyzeRecoveryAndProgression = (historyList = []) => {
    const valid = (historyList || [])
      .filter(w => w && (typeof w.fatigue === 'number' || typeof w.recovery === 'number' || typeof w.rpe === 'number'))
      .slice()
      .sort((a, b) => new Date(b.date || b.session_date || 0) - new Date(a.date || a.session_date || 0))
      .slice(0, 3);
    if (valid.length < 3) {
      return {
        isDeload: false,
        allowBonus: valid.length === 0,
        summary: valid.length === 0
          ? '尚無歷史訓練紀錄，採保守基準強度開始。'
          : `目前僅有 ${valid.length} 筆紀錄（未滿 3 筆），採保守策略暫不自動提高負荷。`
      };
    }
    const avgFatigue = valid.reduce((s, w) => s + (Number(w.fatigue) || 5), 0) / valid.length;
    const avgRecovery = valid.reduce((s, w) => s + (Number(w.recovery) || 6), 0) / valid.length;
    const avgSoreness = valid.reduce((s, w) => s + (Number(w.soreness) || 4), 0) / valid.length;
    const avgRpe = valid.reduce((s, w) => s + (Number(w.rpe) || 6), 0) / valid.length;
    const avgCompletionRate = valid.reduce((s, w) => {
      const done = Number(w.completedSets ?? w.completed_sets ?? 0);
      const plan = Number(w.plannedSets ?? w.planned_sets ?? 1) || 1;
      return s + Math.min(1, done / plan);
    }, 0) / valid.length;
    const isDeload = avgFatigue >= 7 || avgRecovery <= 4 || avgSoreness >= 7.5;
    const isProgress = !isDeload && avgCompletionRate >= 0.9 && avgRpe <= 7.5 && avgRecovery >= 7;
    return {
      isDeload,
      allowBonus: !isDeload,
      summary: isDeload
        ? `近 3 次平均疲勞 ${avgFatigue.toFixed(1)}／恢復 ${avgRecovery.toFixed(1)}，自動進入減量恢復模式。`
        : isProgress
          ? `近 3 次完成率 ${Math.round(avgCompletionRate * 100)}%、RPE ${avgRpe.toFixed(1)}，狀態良好可維持或微幅進階。`
          : `近 3 次平均疲勞 ${avgFatigue.toFixed(1)}／恢復 ${avgRecovery.toFixed(1)}，建議維持目前強度並穩定動作品質。`
    };
  };

  const resolveEffectiveLevel = () => {
    const expMap = { '初學者': 0, '中階': 1, '進階': 2 };
    const claimed = expMap[profile.experience] ?? 0;
    const squatScore = (assessment.squats || 0) >= 25 ? 2 : (assessment.squats || 0) >= 12 ? 1 : 0;
    const pushupScore = (assessment.pushups || 0) >= 20 ? 2 : (assessment.pushups || 0) >= 8 ? 1 : 0;
    const plankScore = (assessment.plankSec || 0) >= 60 ? 2 : (assessment.plankSec || 0) >= 30 ? 1 : 0;
    const assessedAvg = (squatScore + pushupScore + plankScore) / 3;
    const assessedLevel = assessedAvg >= 1.55 ? 2 : assessedAvg >= 0.8 ? 1 : 0;
    const finalLevel = Math.min(claimed, assessedLevel);
    return finalLevel === 2 ? 'hard' : finalLevel === 1 ? 'mid' : 'easy';
  };

  const detectWeakestAreas = () => {
    const scores = [
      { label: '心肺耐力', category: '心肺', ratio: (assessment.cardioSteps || 0) / 60 },
      { label: '下肢肌力', category: '下肢', ratio: (assessment.squats || 0) / 30 },
      { label: '上肢肌耐力', category: '上肢推', ratio: (assessment.pushups || 0) / 25 },
      { label: '核心穩定', category: '核心', ratio: (assessment.plankSec || 0) / 90 },
      { label: '平衡能力', category: '平衡', ratio: (assessment.balanceSec || 0) / 45 }
    ];
    return scores.sort((a, b) => a.ratio - b.ratio).slice(0, 2);
  };

  const isExerciseUnsafe = (ex, injuryText) => {
    if (!injuryText) return false;
    const text = injuryText.toLowerCase();
    const safetyMap = {
      pushup: ['手腕', '腕', '肩'],
      squat: ['膝'],
      lunge: ['膝', '踝'],
      jumping_jack: ['膝', '踝'],
      burpee: ['手腕', '腕', '膝', '腰', '下背'],
      mountain_climber: ['手腕', '腕', '肩', '腰'],
      plank: ['肩', '腰', '下背'],
      cat_cow: ['手腕', '膝'],
      bird_dog: ['手腕', '膝', '腰'],
      prone_ytw: ['肩', '腰', '下背'],
      single_leg_balance: ['踝']
    };
    return (safetyMap[ex.id] || []).some(k => text.includes(k));
  };

  const getRoleByCategory = (cat) => {
    if (cat === '活動度') return 'mobility';
    if (cat === '平衡') return 'balance';
    if (cat === '核心') return 'core';
    if (cat === '背部啟動' || cat === '心肺') return 'accessory';
    return 'main';
  };

  const getSetsForRole = (role, mins, isRecoveryDay, isDeload) => {
    if (isRecoveryDay || role === 'mobility' || role === 'balance') return 2;
    let base = mins <= 25 ? 2 : mins >= 55 ? 4 : 3;
    if (role === 'core' || role === 'accessory') base = Math.min(base, 3);
    if (isDeload) base = Math.max(2, base - 1);
    return base;
  };

  const getIntensityForRole = (role, isRecoveryDay, isDeload) => {
    if (isRecoveryDay) return 'RPE 3–5（主動恢復）';
    if (isDeload) return 'RPE 5（減量恢復）';
    if (role === 'mobility') return '溫和伸展・無痛幅度';
    if (role === 'balance') return '控制穩定優先';
    if (role === 'core') return 'RPE 5–7';
    return 'RPE 6–8';
  };

  const generateRuleBasedPlan = async () => {
    setIsGeneratingPlan(true);
    const goalObj = TRAINING_GOALS.find(g => g.id === profile.primaryGoal) || TRAINING_GOALS[0];
    const mins = Number(profile.minutesPerSession) || 30;
    const daysCount = Math.max(2, Math.min(5, Number(profile.daysPerWeek) || 3));
    const injuryText = (profile.injuries || '').trim();
    const effectiveLevel = resolveEffectiveLevel();
    const weakestAreas = detectWeakestAreas();
    const recovery = analyzeRecoveryAndProgression(workoutHistory);
    const isDeload = recovery.isDeload;

    const splitTemplates = {
      2: [
        { day: 'Day 1', theme: '全身推蹲與核心啟動', isRecoveryDay: false, warmup: '貓牛式 8 次 + 原地輕踏步 2 分鐘', cooldown: '全身伸展與腹式呼吸 3 分鐘', categories: ['上肢推', '下肢', '核心'] },
        { day: 'Day 2', theme: '髖主導、心肺與平衡', isRecoveryDay: false, warmup: '開合跳 30 秒 + 肩髖繞環 2 分鐘', cooldown: '腿後側與髖屈肌伸展 3 分鐘', categories: ['下肢', '心肺', '平衡'] }
      ],
      3: [
        { day: 'Day 1', theme: '全身啟動與基礎控制', isRecoveryDay: false, warmup: '貓牛式 8 次 + 原地輕踏步 2 分鐘', cooldown: '全身伸展 3 分鐘', categories: ['上肢推', '下肢', '背部啟動', '核心'] },
        { day: 'Day 2', theme: '心肺耐力、核心穩定與平衡', isRecoveryDay: false, warmup: '開合跳 30 秒 + 肩髖繞環 2 分鐘', cooldown: '腿後側伸展 3 分鐘', categories: ['心肺', '下肢', '背部啟動', '平衡'] },
        { day: 'Day 3', theme: '下肢控制、全身整合與活動度', isRecoveryDay: false, warmup: '貓牛式 8 次 + 深蹲熱身 8 次', cooldown: '背部與臀部伸展 4 分鐘', categories: ['下肢', '核心', '心肺', '活動度'] }
      ],
      4: [
        { day: 'Day 1', theme: '上肢推力與背部啟動', isRecoveryDay: false, warmup: '肩髖繞環 2 分鐘 + 貓牛式 8 次', cooldown: '胸肩伸展 3 分鐘', categories: ['上肢推', '背部啟動', '核心'] },
        { day: 'Day 2', theme: '下肢膝／髖主導與平衡', isRecoveryDay: false, warmup: '原地踏步 2 分鐘 + 徒手深蹲 8 次', cooldown: '腿後與臀部伸展 3 分鐘', categories: ['下肢', '下肢', '平衡'] },
        { day: 'Day 3', theme: '核心代謝與心肺耐力', isRecoveryDay: false, warmup: '低衝擊開合 30 秒', cooldown: '腹式呼吸與貓牛式 3 分鐘', categories: ['心肺', '核心', '活動度'] },
        { day: 'Day 4', theme: '全身動作整合訓練', isRecoveryDay: false, warmup: '貓牛式 8 次 + 輕踏步 2 分鐘', cooldown: '全身伸展 4 分鐘', categories: ['上肢推', '下肢', '背部啟動', '核心'] }
      ],
      5: [
        { day: 'Day 1', theme: '上肢推力與背部啟動', isRecoveryDay: false, warmup: '肩繞環 2 分鐘 + 靠牆伏地挺身 6 次', cooldown: '胸肩伸展 4 分鐘', categories: ['上肢推', '背部啟動', '核心', '活動度'] },
        { day: 'Day 2', theme: '下肢肌力與單邊控制', isRecoveryDay: false, warmup: '原地踏步 2 分鐘 + 深蹲熱身', cooldown: '腿後與臀部伸展 4 分鐘', categories: ['下肢', '下肢', '平衡', '核心'] },
        { day: 'Day 3', theme: '主動恢復與活動度', isRecoveryDay: true, warmup: '溫和深呼吸與肩頸放鬆 2 分鐘', cooldown: '全身靜態伸展 5 分鐘', categories: ['活動度', '背部啟動', '平衡', '心肺'] },
        { day: 'Day 4', theme: '後鏈啟動與核心穩定', isRecoveryDay: false, warmup: '貓牛式 8 次 + 臀橋熱身', cooldown: '下背與髖屈肌伸展 4 分鐘', categories: ['下肢', '背部啟動', '核心', '心肺'] },
        { day: 'Day 5', theme: '全身技巧整合訓練', isRecoveryDay: false, warmup: '開合跳 30 秒 + 深蹲熱身', cooldown: '全身伸展與放鬆 4 分鐘', categories: ['上肢推', '下肢', '核心', '心肺'] }
      ]
    };

    const chosenSplit = splitTemplates[daysCount] || splitTemplates[3];
    const warmupMin = mins <= 25 ? 3 : mins >= 55 ? 5 : 4;
    const cooldownMin = mins <= 25 ? 2 : mins >= 55 ? 5 : 3;

    const selectedDays = chosenSplit.map((tpl) => {
      const usedIds = new Set();
      const skippedWarnings = [];
      const exercises = [];

      const pickSafe = (category) => {
        const sameCat = EXERCISES.filter(e => e.category === category && !usedIds.has(e.id) && !isExerciseUnsafe(e, injuryText));
        if (sameCat.length > 0) return sameCat[0];
        const anySafe = EXERCISES.filter(e => !usedIds.has(e.id) && !isExerciseUnsafe(e, injuryText));
        if (anySafe.length > 0) return anySafe[0];
        return null;
      };

      tpl.categories.forEach((cat) => {
        const ex = pickSafe(cat);
        if (!ex) {
          skippedWarnings.push(`因傷病限制（「${injuryText}」），已安全取消「${cat}」項目。`);
          return;
        }
        usedIds.add(ex.id);
        const role = getRoleByCategory(ex.category);
        const adj = exerciseAdjustments[ex.name];
        const baseSets = getSetsForRole(role, mins, tpl.isRecoveryDay, isDeload);
        const restSec = adj?.restSec || (tpl.isRecoveryDay ? 30 : role === 'mobility' || role === 'balance' ? 30 : 60);
        exercises.push({
          name: effectiveLevel === 'easy' ? ex.progression.easy : effectiveLevel === 'hard' && !tpl.isRecoveryDay && !isDeload ? ex.progression.hard : ex.name,
          rawName: ex.name,
          easy: ex.progression.easy,
          sets: adj?.sets || baseSets,
          reps: role === 'mobility' ? '8–10 次' : role === 'balance' ? '每側 30 秒' : effectiveLevel === 'hard' ? '10–15 次' : '8–12 次',
          restSec,
          rpe: getIntensityForRole(role, tpl.isRecoveryDay, isDeload),
          adjustedFrom: adj?.reasonLabel || null,
          isBonus: false
        });
      });

      if (mins >= 55 && !tpl.isRecoveryDay && recovery.allowBonus && !isDeload && exercises.length < 5) {
        const weakCats = weakestAreas.map(w => w.category);
        const bonus = EXERCISES.find(e => weakCats.includes(e.category) && !usedIds.has(e.id) && !isExerciseUnsafe(e, injuryText));
        if (bonus) {
          const role = getRoleByCategory(bonus.category);
          exercises.push({
            name: effectiveLevel === 'easy' ? bonus.progression.easy : bonus.name,
            rawName: bonus.name,
            easy: bonus.progression.easy,
            sets: 2,
            reps: '10–12 次',
            restSec: 45,
            rpe: getIntensityForRole(role, false, false),
            adjustedFrom: null,
            isBonus: true
          });
        }
      }

      const mainSec = exercises.reduce((sum, ex) => sum + ex.sets * (40 + ex.restSec) + 30, 0);
      const estimatedMin = Math.round(warmupMin + cooldownMin + mainSec / 60);

      return {
        ...tpl,
        estimatedMin,
        rpeText: tpl.isRecoveryDay ? 'RPE 3–5（低強度恢復）' : isDeload ? 'RPE 5（減量恢復）' : effectiveLevel === 'hard' ? 'RPE 6–8' : 'RPE 5.5–7.5',
        skippedWarnings,
        exercises
      };
    });

    const levelLabel = effectiveLevel === 'hard' ? '進階控制' : effectiveLevel === 'mid' ? '中階穩定' : '初階基礎';
    const planObj = {
      generatedAt: new Date().toLocaleString('zh-TW'),
      sourceLabel: `FitScience AI 個人化規則引擎 v2（${levelLabel}）`,
      primaryGoalName: goalObj.title,
      minutesPerSession: mins,
      levelLabel,
      weakestText: weakestAreas.map(w => w.label).join('、'),
      recoverySummary: recovery.summary,
      injuryNote: injuryText ? `已偵測舊傷/限制紀錄：「${injuryText}」，已自動排除衝突動作。` : null,
      days: selectedDays
    };
    setWorkoutPlan(planObj);
    setActiveDayIndex(0);
    setCompletedExercises({});
    await savePlanToSupabase(planObj);
    setIsGeneratingPlan(false);
    showToast(`已依您的條件產生 ${daysCount} 天個人化純徒手課表（${levelLabel}）！`, 'success');
  };

  const navGroups = [
    { title: '個人首頁', items: [{ id: 'landing', label: '首頁', icon: Home }, { id: 'dashboard', label: '個人成長中心', icon: BarChart3 }] },
    { title: '個人評估', items: [{ id: 'profile', label: '個人資料設定', icon: User }, { id: 'assessment', label: '體適能評估', icon: HeartPulse }] },
    { title: '訓練中心', items: [{ id: 'exercises', label: '徒手動作資料庫', icon: BookOpen }, { id: 'planner', label: 'AI 個人化課表', icon: Sparkles }, { id: 'workout', label: '訓練執行頁面', icon: Play }] },
    { title: '成長追蹤', items: [{ id: 'history', label: '訓練歷史紀錄', icon: Calendar }, { id: 'progress', label: '進步與技巧追蹤', icon: TrendingUp }, { id: 'body', label: '體態與身體組成', icon: Scale }] },
    { title: 'AI 分析', items: [{ id: 'analysis', label: 'AI 訓練分析', icon: LineChartIcon }, { id: 'formcheck', label: 'AI 動作分析', icon: Video }] }
  ];

  // ==========================================
  // 3. 各頁面渲染函式
  // ==========================================
  const renderLandingPage = () => (
    <div className="space-y-8 pb-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-sky-50 via-white to-emerald-50 border border-sky-200/80 shadow-sm p-5 sm:p-7 lg:p-9">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-100/80 border border-emerald-200 text-emerald-700 text-xs font-medium">
              <Zap className="w-3.5 h-3.5" /> 純徒手訓練 × 運動科學 × AI 個人化
            </div>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight text-slate-900">
              FitScience AI
              <span className="block text-transparent bg-clip-text bg-gradient-to-r from-sky-600 to-emerald-600 mt-1 text-xl sm:text-3xl">
                Train Better. Move Better. Become Better.
              </span>
            </h1>
            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              結合六大體適能評估、純徒手動作庫、自動負荷調節與組間倒數音效提醒，打造安全且可持續成長的訓練系統。
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <button onClick={() => setCurrentPage('dashboard')} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-white font-bold text-sm flex items-center gap-2 shadow-md">
                開始使用成長中心 <ArrowRight className="w-4 h-4" />
              </button>
              <button onClick={() => setCurrentPage('planner')} className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold text-sm shadow-sm">
                產生本週課表
              </button>
            </div>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-white/90 border border-sky-100 shadow-sm space-y-1">
              <div className="text-2xl font-extrabold text-slate-900">6 大</div>
              <div className="text-[11px] text-slate-500">體適能基準評估</div>
            </div>
            <div className="p-4 rounded-2xl bg-white/90 border border-emerald-100 shadow-sm space-y-1">
              <div className="text-2xl font-extrabold text-slate-900">0 器材</div>
              <div className="text-[11px] text-slate-500">100% 純徒手動作</div>
            </div>
            <div className="col-span-2 p-4 rounded-2xl bg-white/90 border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <div className="text-[11px] text-slate-500">您的目前訓練紀錄</div>
                <div className="text-lg font-bold text-slate-900">{weeklyStats.count} 次 · {weeklyStats.totalMin} 分鐘</div>
              </div>
              <span className="text-xs font-bold text-emerald-600">達成率 {weeklyStats.completionRate}%</span>
            </div>
          </div>
        </div>
      </section>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {TRAINING_GOALS.map(goal => (
          <div key={goal.id} className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-2">
            <h3 className="font-bold text-base text-slate-900">{goal.title}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">{goal.desc}</p>
            <button onClick={() => { setProfile(prev => ({ ...prev, primaryGoal: goal.id })); setCurrentPage('profile'); }} className="text-xs font-bold text-sky-600 flex items-center gap-1 pt-1">
              設為主要目標 <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );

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
              <button onClick={clearDemoData} className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center gap-1.5">
                <Trash2 className="w-3.5 h-3.5" /> 清除示範資料
              </button>
            )}
            <button onClick={() => setCurrentPage('planner')} className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> 產生本週課表
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800"><div className="text-xs text-slate-400">紀錄訓練次數</div><div className="text-2xl font-extrabold text-white">{weeklyStats.count} 次</div></div>
          <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800"><div className="text-xs text-slate-400">累積訓練時間</div><div className="text-2xl font-extrabold text-white">{weeklyStats.totalMin} 分</div></div>
          <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800"><div className="text-xs text-slate-400">課表組數達成率</div><div className="text-2xl font-extrabold text-white">{weeklyStats.completionRate}%</div></div>
          <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800"><div className="text-xs text-slate-400">平均 RPE 自覺強度</div><div className="text-2xl font-extrabold text-white">{weeklyStats.avgRpe || '—'}</div></div>
        </div>
        <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
          <h2 className="font-bold text-white text-sm">六大體適能概況</h2>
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
        </div>
      </div>
    );
  };

  const renderProfilePage = () => (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-extrabold text-white">個人資料設定</h1>
      <div className="p-5 sm:p-6 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1.5 text-slate-300">
            <span>稱呼</span>
            <input value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm" />
          </label>
          <label className="space-y-1.5 text-slate-300">
            <span>運動經驗</span>
            <select value={profile.experience} onChange={e => setProfile({ ...profile, experience: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm">
              <option value="初學者">初學者</option>
              <option value="中階">中階</option>
              <option value="進階">進階</option>
            </select>
          </label>
          <label className="space-y-1.5 text-slate-300">
            <span>每週可訓練天數：{profile.daysPerWeek} 天</span>
            <input type="range" min="2" max="5" value={profile.daysPerWeek} onChange={e => setProfile({ ...profile, daysPerWeek: Number(e.target.value) })} className="w-full accent-emerald-400" />
          </label>
          <label className="space-y-1.5 text-slate-300">
            <span>每次可訓練時間：{profile.minutesPerSession} 分鐘</span>
            <input type="range" min="15" max="60" step="5" value={profile.minutesPerSession} onChange={e => setProfile({ ...profile, minutesPerSession: Number(e.target.value) })} className="w-full accent-sky-400" />
          </label>
          <label className="space-y-1.5 text-slate-300 sm:col-span-2">
            <span>舊傷或限制（選填，如：手腕、膝、腰）</span>
            <input value={profile.injuries} onChange={e => setProfile({ ...profile, injuries: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm" />
          </label>
        </div>
        <button onClick={() => showToast('已更新個人資料設定', 'success')} className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-sm">
          儲存個人資料
        </button>
      </div>
    </div>
  );

  const renderAssessmentPage = () => (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-extrabold text-white">六大體適能評估</h1>
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {[
            { key: 'cardioSteps', label: '心肺耐力（步/分）' },
            { key: 'squats', label: '下肢肌力（次）' },
            { key: 'pushups', label: '上肢肌耐力（次）' },
            { key: 'plankSec', label: '核心穩定（秒）' },
            { key: 'flexibilityCm', label: '柔軟度（cm）' },
            { key: 'balanceSec', label: '平衡能力（秒）' }
          ].map(f => (
            <label key={f.key} className="space-y-1 text-slate-300">
              <span>{f.label}</span>
              <input
                type="number"
                value={assessment[f.key] ?? ''}
                onChange={e => setAssessment(prev => ({ ...prev, [f.key]: e.target.value === '' ? null : Number(e.target.value), isDemo: false }))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm"
              />
            </label>
          ))}
        </div>
        <button onClick={() => { setAssessment(prev => ({ ...prev, updatedAt: new Date().toISOString().slice(0, 10), isDemo: false })); showToast('已儲存體適能評估基準！', 'success'); }} className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-sm">
          儲存評估結果
        </button>
      </div>
    </div>
  );

  const renderExercisesPage = () => {
    const filtered = EXERCISES.filter(ex => {
      const matchCat = selectedCategory === '全部' || ex.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      return matchCat && (!q || ex.name.toLowerCase().includes(q) || ex.muscles.toLowerCase().includes(q));
    });
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-extrabold text-white">純徒手動作資料庫</h1>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="搜尋動作或肌群..." className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0F172A] border border-slate-700 text-white text-sm" />
          </div>
          <div className="flex gap-1.5 overflow-x-auto">
            {EXERCISE_CATEGORIES.map(cat => (
              <button key={cat} onClick={() => setSelectedCategory(cat)} className={`px-3 py-2 rounded-xl text-xs font-bold shrink-0 border ${selectedCategory === cat ? 'bg-sky-500/20 border-sky-400 text-sky-300' : 'bg-[#0F172A] border-slate-800 text-slate-400'}`}>
                {cat}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map(ex => (
            <div key={ex.id} onClick={() => setActiveExerciseModal(ex)} className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 cursor-pointer space-y-3">
              <ExerciseDemoVisual exerciseId={ex.id} compact />
              <div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-300">{ex.category}</span>
                <h3 className="font-bold text-white text-base mt-1">{ex.name}</h3>
                <p className="text-xs text-slate-400">{ex.setsReps}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderPlannerPage = () => (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-white">AI 個人化課表</h1>
          <p className="text-sm text-slate-400">整合個人條件、體適能實測與自動負荷調節產生純徒手課表。</p>
        </div>
        <button onClick={generateRuleBasedPlan} disabled={isGeneratingPlan} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-sm flex items-center gap-2">
          <Sparkles className="w-4 h-4" /> {isGeneratingPlan ? '編排中...' : workoutPlan ? '重新產生課表' : '立即產生每週課表'}
        </button>
      </div>
      {!workoutPlan ? (
        <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center space-y-3">
          <div className="w-40 mx-auto"><HeroWellnessIllustration /></div>
          <div className="font-bold text-slate-800">尚未產生課表</div>
        </div>
      ) : (
        <div className="space-y-4">
          {(workoutPlan.levelLabel || workoutPlan.recoverySummary || workoutPlan.injuryNote) && (
            <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-slate-700 space-y-1">
              {workoutPlan.levelLabel && <div className="font-bold text-sky-800">判定等級：{workoutPlan.levelLabel} · 優先加強：{workoutPlan.weakestText}</div>}
              {workoutPlan.recoverySummary && <div><strong>恢復分析：</strong>{workoutPlan.recoverySummary}</div>}
              {workoutPlan.injuryNote && <div className="text-amber-700"><strong>傷病保護：</strong>{workoutPlan.injuryNote}</div>}
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {workoutPlan.days.map((day, idx) => (
              <div key={day.day} className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold ${day.isRecoveryDay ? 'text-emerald-400' : 'text-sky-400'}`}>{day.day} {day.isRecoveryDay ? '· 主動恢復日' : ''}</span>
                    {day.estimatedMin && <span className="text-[11px] text-slate-400">預估 {day.estimatedMin} 分鐘</span>}
                  </div>
                  <h3 className="font-bold text-base text-white">{day.theme}</h3>
                  {day.rpeText && <div className="text-[11px] text-slate-400">當日強度：{day.rpeText}</div>}
                  {day.skippedWarnings?.length > 0 && (
                    <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300">{day.skippedWarnings.join(' ')}</div>
                  )}
                  <div className="space-y-2">
                    {day.exercises.map((ex, eIdx) => (
                      <div key={eIdx} className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs">
                        <div className="font-semibold text-white flex items-center gap-1.5">
                          <span>{ex.name}</span>
                          {ex.isBonus && <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[10px]">弱項補強</span>}
                        </div>
                        <div className="text-slate-400">{ex.sets} 組 × {ex.reps} · 休 {ex.restSec}s · {ex.rpe}</div>
                        {ex.adjustedFrom && <div className="text-[10px] text-amber-400 mt-0.5">已依「{ex.adjustedFrom}」調整</div>}
                      </div>
                    ))}
                  </div>
                </div>
                <button onClick={() => { setActiveDayIndex(idx); setCompletedExercises({}); setCurrentPage('workout'); }} className="w-full py-2.5 rounded-xl bg-sky-500/20 text-sky-300 text-xs font-bold flex items-center justify-center gap-1.5">
                  <Play className="w-3.5 h-3.5" /> 開始執行此課表
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderWorkoutPage = () => {
    if (!workoutPlan || !workoutPlan.days?.length) {
      return (
        <div className="p-8 rounded-2xl bg-[#0F172A] border border-slate-800 text-center space-y-3 max-w-xl mx-auto">
          <Play className="w-10 h-10 text-sky-400 mx-auto" />
          <h1 className="text-xl font-bold text-white">尚未選擇可執行的課表</h1>
          <button onClick={() => setCurrentPage('planner')} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-xs">前往 AI 個人化課表</button>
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
          await sbFetch('/rest/v1/workout_sessions', {
            method: 'POST',
            body: JSON.stringify({
              user_id: supabaseSession.user.id, session_date: record.date, title: record.title,
              duration_min: record.durationMin, completed_sets: record.completedSets, planned_sets: record.plannedSets,
              rpe: record.rpe, fatigue: record.fatigue, soreness: record.soreness, recovery: record.recovery, notes: record.notes
            })
          });
          showToast('訓練已完成打卡並儲存至 Supabase 雲端！', 'success');
        } catch (err) {
          showToast(`雲端寫入失敗，僅暫存本機：${err.message}`, 'error');
        }
      } else {
        showToast('已完成訓練打卡（本機暫存）！', 'success');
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
          <button onClick={() => setUseEasyVersion(!useEasyVersion)} className={`px-3.5 py-2 rounded-xl border text-xs font-bold ${useEasyVersion ? 'bg-amber-500/20 border-amber-500/50 text-amber-300' : 'bg-slate-800 border-slate-700 text-slate-300'}`}>
            {useEasyVersion ? '目前：簡化友善版' : '切換為簡化版'}
          </button>
        </div>
        <div className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Clock className="w-5 h-5 text-sky-400" />
            <div>
              <div className="text-[11px] text-slate-400">組間休息倒數（完成動作自動啟動）</div>
              <div className="text-2xl font-mono font-extrabold text-white">{restSeconds}s</div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              try { window.localStorage.setItem(SOUND_STORAGE_KEY, String(next)); } catch {}
              if (next) playBeep(880, 120, 0.14);
              showToast(next ? '已開啟倒數音效提醒' : '已切換為靜音模式', 'info');
            }} className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1 ${soundEnabled ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-slate-800 border-slate-700 text-slate-400'}`}>
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />} {soundEnabled ? '音效開' : '靜音'}
            </button>
            <button onClick={() => { setRestSeconds(45); setIsTimerRunning(true); }} className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-white">45s</button>
            <button onClick={() => { setRestSeconds(60); setIsTimerRunning(true); }} className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs text-white">60s</button>
            <button onClick={() => setIsTimerRunning(!isTimerRunning)} className="px-3 py-1.5 rounded-lg bg-sky-500/20 text-sky-300 text-xs font-bold flex items-center gap-1">
              {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />} {isTimerRunning ? '暫停' : '繼續'}
            </button>
            <button onClick={() => { setIsTimerRunning(false); setRestSeconds(0); }} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs"><RotateCcw className="w-3.5 h-3.5" /></button>
          </div>
        </div>
        <div className="space-y-3">
          {activeDay.exercises.map((ex, idx) => {
            const done = Boolean(completedExercises[idx]);
            const adj = exerciseAdjustments[ex.name];
            const effectiveSets = adj ? adj.sets : ex.sets;
            const effectiveRest = adj ? adj.restSec : ex.restSec;
            const showEasy = useEasyVersion || Boolean(adj?.forceEasy);
            const matchedEx = EXERCISES.find(item => ex.name.includes(item.name) || item.name.includes(ex.name));
            return (
              <div key={idx} className={`p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${done ? 'bg-emerald-950/30 border-emerald-500/40' : 'bg-[#0F172A] border-slate-800'}`}>
                <div className="space-y-1">
                  <div className="font-bold text-white text-sm">{showEasy ? ex.easy : ex.name}</div>
                  <div className="text-xs text-slate-400">{effectiveSets} 組 × {ex.reps} · 休息 {effectiveRest}s · {ex.rpe}</div>
                  {adj && (
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-amber-300">
                      <span>已依「{adj.reasonLabel}」自動調整下次強度</span>
                      <button type="button" onClick={() => resetExerciseAdjustment(ex.name)} className="underline text-sky-300">恢復原目標</button>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {matchedEx && (
                    <button onClick={() => setActiveExerciseModal(matchedEx)} className="px-3 py-2 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-300 text-xs font-bold flex items-center gap-1"><Eye className="w-3.5 h-3.5" /> 看示範</button>
                  )}
                  <button type="button" onClick={() => { setAdjustModalTarget({ index: idx, exercise: ex }); setSelectedAdjustReason(adj?.reasonId || 'fatigue'); }} className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1">
                    <SlidersHorizontal className="w-3.5 h-3.5" /> 未完成／調整
                  </button>
                  <button type="button" onClick={() => { setCompletedExercises(prev => ({ ...prev, [idx]: !prev[idx] })); if (!done) { setRestSeconds(effectiveRest); setIsTimerRunning(true); } }} className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 ${done ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-white'}`}>
                    <Check className="w-3.5 h-3.5" /> {done ? '已完成' : '標記完成'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
          <div className="font-bold text-white text-sm">訓練後身體回饋</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {[{ key: 'rpe', label: 'RPE 強度' }, { key: 'fatigue', label: '疲勞程度' }, { key: 'soreness', label: '肌肉痠痛' }, { key: 'recovery', label: '恢復狀態' }].map(f => (
              <label key={f.key} className="space-y-1">
                <span className="text-slate-400">{f.label}: <strong className="text-white">{workoutLogForm[f.key]}</strong>/10</span>
                <input type="range" min="1" max="10" value={workoutLogForm[f.key]} onChange={e => setWorkoutLogForm({ ...workoutLogForm, [f.key]: Number(e.target.value) })} className="w-full accent-emerald-400" />
              </label>
            ))}
          </div>
          <button onClick={handleCompleteWorkout} className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-sm">
            完成打卡並儲存紀錄（已完成 {doneSets}/{plannedSets} 組）
          </button>
        </div>
      </div>
    );
  };

  const renderHistoryPage = () => (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-white">訓練歷史紀錄</h1>
      <div className="space-y-3">
        {workoutHistory.map(item => (
          <div key={item.id} className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-white text-sm">{item.title}</div>
              <div className="text-xs text-slate-400">{item.date} · {item.durationMin} 分鐘 · 組數 {item.completedSets}/{item.plannedSets} · RPE {item.rpe}</div>
            </div>
            <button onClick={() => setWorkoutHistory(prev => prev.filter(w => w.id !== item.id))} className="p-2 rounded-lg bg-slate-800 text-slate-400"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
      </div>
    </div>
  );

  const renderProgressPage = () => (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-white">進步與徒手技巧追蹤</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {SKILL_LADDERS.map(skill => {
          const currentLv = skillProgress[skill.id] || 0;
          return (
            <div key={skill.id} className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
              <h2 className="font-bold text-base text-white">{skill.name}</h2>
              {skill.stages.map((st, idx) => (
                <button key={st.label} onClick={() => { setSkillProgress(prev => ({ ...prev, [skill.id]: idx })); showToast(`已更新為 ${st.label}`, 'success'); }} className={`w-full text-left p-3 rounded-xl border text-xs ${idx <= currentLv ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300' : 'bg-slate-900 border-slate-800 text-slate-400'}`}>
                  <div className="font-bold">{st.label}</div>
                  <div className="text-[11px] opacity-80 mt-0.5">{st.criteria}</div>
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderBodyPage = () => (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-white">體態與身體組成追蹤</h1>
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
        <div className="grid grid-cols-3 gap-3 text-xs">
          <input type="number" step="0.1" placeholder="體重 (kg)" value={bodyForm.weight} onChange={e => setBodyForm({ ...bodyForm, weight: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white" />
          <input type="number" step="0.1" placeholder="體脂 (%)" value={bodyForm.bodyFat} onChange={e => setBodyForm({ ...bodyForm, bodyFat: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white" />
          <input type="number" step="0.1" placeholder="腰圍 (cm)" value={bodyForm.waist} onChange={e => setBodyForm({ ...bodyForm, waist: e.target.value })} className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-white" />
        </div>
        <button onClick={() => {
          if (!bodyForm.weight && !bodyForm.waist) return;
          setBodyRecords(prev => [...prev, { id: `b-${Date.now()}`, date: new Date().toISOString().slice(0, 10), weight: Number(bodyForm.weight) || null, waist: Number(bodyForm.waist) || null, isDemo: false }]);
          setBodyForm({ weight: '', bodyFat: '', waist: '', hip: '', arm: '', thigh: '' });
          showToast('已新增身體組成紀錄', 'success');
        }} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> 新增紀錄
        </button>
      </div>
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-sm text-white flex items-center gap-2"><Lock className="w-4 h-4 text-emerald-400" /> 私人體態照片（僅本機預覽）</h2>
          <label className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-sky-300 cursor-pointer flex items-center gap-1.5">
            <Upload className="w-3.5 h-3.5" /> 選擇照片
            <input type="file" accept="image/*" onChange={e => { const file = e.target.files?.[0]; if (file) setPrivatePhotos(prev => [{ id: `p-${Date.now()}`, url: URL.createObjectURL(file), date: new Date().toLocaleDateString('zh-TW') }, ...prev]); }} className="hidden" />
          </label>
        </div>
        {privatePhotos.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {privatePhotos.map(p => <img key={p.id} src={p.url} alt="體態紀錄" className="w-full h-36 object-cover rounded-xl border border-slate-700" />)}
          </div>
        )}
      </div>
    </div>
  );

  const renderAnalysisPage = () => {
    const runGeminiAnalysis = async () => {
      setIsAnalyzing(true);
      try {
        const summary = workoutHistory.slice(0, 10).map(w => `${w.date} ${w.title} (${w.completedSets}/${w.plannedSets}組, RPE:${w.rpe}, 疲勞:${w.fatigue}, 恢復:${w.recovery})`).join('\n');
        const reply = await callGeminiAPI(`請用繁體中文分析以下真實訓練紀錄並給出下週建議：\n${summary}`);
        setAiAnalysisResult({ text: reply, createdAt: new Date().toLocaleString('zh-TW') });
        showToast('已完成 AI 深度分析！', 'success');
      } catch (err) {
        showToast(`AI 分析失敗：${err.message}`, 'error');
      } finally {
        setIsAnalyzing(false);
      }
    };
    return (
      <div className="space-y-6 max-w-4xl">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl font-extrabold text-white">AI 訓練分析</h1>
          <button onClick={runGeminiAnalysis} disabled={isAnalyzing} className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-xs flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> {isAnalyzing ? '分析中...' : '使用 AI 深度分析'}
          </button>
        </div>
        {aiAnalysisResult && <div className="p-5 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 text-sm text-slate-200 whitespace-pre-wrap">{aiAnalysisResult.text}</div>}
      </div>
    );
  };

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
        showToast('已擷取 4 張關鍵動作畫面！', 'success');
      } catch (err) {
        showToast(err.message || '影片處理失敗', 'error');
      } finally {
        setIsExtractingFrames(false);
      }
    };
    const runFormCheckAI = async () => {
      if (!extractedFrames.length) return;
      setIsCheckingForm(true);
      try {
        const reply = await callGeminiVisionAPI(`請分析這 4 張「${targetExercise.name}」關鍵影格並給出動作修正口訣。`, extractedFrames);
        setFormCheckResult({ text: reply, exerciseName: targetExercise.name });
        showToast('已完成 AI 動作校正分析！', 'success');
      } catch (err) {
        showToast(`分析失敗：${err.message}`, 'error');
      } finally {
        setIsCheckingForm(false);
      }
    };
    return (
      <div className="space-y-6 max-w-4xl">
        <h1 className="text-2xl font-extrabold text-white">AI 影片動作分析</h1>
        <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
          <div className="flex flex-wrap gap-3">
            <select value={formCheckExerciseId} onChange={e => setFormCheckExerciseId(e.target.value)} className="px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm">
              {EXERCISES.map(ex => <option key={ex.id} value={ex.id}>{ex.name}</option>)}
            </select>
            <label className="px-4 py-2.5 rounded-xl bg-sky-500/15 border border-sky-500/40 text-sky-300 text-xs font-bold cursor-pointer flex items-center gap-1.5">
              <Camera className="w-4 h-4" /> 錄影
              <input type="file" accept="video/*" capture="environment" onChange={handleVideoSelect} className="hidden" />
            </label>
            <label className="px-4 py-2.5 rounded-xl bg-slate-800 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5">
              <Upload className="w-4 h-4" /> 上傳影片
              <input type="file" accept="video/*" onChange={handleVideoSelect} className="hidden" />
            </label>
          </div>
          {isExtractingFrames && <div className="text-xs text-slate-400">正在擷取關鍵畫面...</div>}
          {extractedFrames.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {extractedFrames.map((f, i) => <img key={i} src={f.dataUrl} alt={`影格 ${i + 1}`} className="w-full h-28 object-cover rounded-xl border border-slate-700" />)}
            </div>
          )}
          <button onClick={runFormCheckAI} disabled={isCheckingForm || !extractedFrames.length} className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-xs disabled:opacity-50">
            {isCheckingForm ? '分析中...' : '開始 AI 動作校正分析'}
          </button>
        </div>
        {formCheckResult && <div className="p-5 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 text-sm text-slate-200 whitespace-pre-wrap">{formCheckResult.text}</div>}
      </div>
    );
  };

  const renderAuthPage = () => (
    <div className="max-w-md mx-auto py-8">
      <div className="p-6 rounded-3xl bg-[#0F172A] border border-slate-800 space-y-5">
        <div className="text-center space-y-1">
          <Activity className="w-8 h-8 text-emerald-400 mx-auto" />
          <h1 className="text-2xl font-extrabold text-white">歡迎回到 FitScience AI</h1>
        </div>
        {isSupabaseConfigured ? (
          <form onSubmit={handleSupabaseAuth} className="space-y-3">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs">
              <button type="button" onClick={() => setAuthMode('login')} className={`py-2 rounded-lg font-bold ${authMode === 'login' ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400'}`}>登入</button>
              <button type="button" onClick={() => setAuthMode('signup')} className={`py-2 rounded-lg font-bold ${authMode === 'signup' ? 'bg-emerald-500/20 text-emerald-300' : 'text-slate-400'}`}>註冊帳號</button>
            </div>
            <input type="email" placeholder="電子郵件" value={authForm.email} onChange={e => setAuthForm({ ...authForm, email: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm" />
            <input type="password" placeholder="密碼" value={authForm.password} onChange={e => setAuthForm({ ...authForm, password: e.target.value })} className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-sm" />
            <button type="submit" disabled={authLoading} className="w-full py-3 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-sm">
              {authLoading ? '處理中...' : authMode === 'signup' ? '建立帳號' : '登入'}
            </button>
          </form>
        ) : (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200">目前為本機體驗模式，可直接以訪客身分開始訓練。</div>
        )}
        <button onClick={() => { setUser({ name: profile.name || '訪客運動者', isCloud: false }); setCurrentPage('dashboard'); }} className="w-full py-2.5 rounded-xl bg-slate-800 text-slate-200 font-semibold text-xs">
          以訪客身分體驗
        </button>
      </div>
    </div>
  );

  const renderSettingsPage = () => (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-extrabold text-white">個人設定與隱私</h1>
        <p className="text-sm text-slate-400">管理您的訓練提醒偏好、資料隱私原則與示範紀錄。</p>
      </div>
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
        <h2 className="font-bold text-sm text-white">訓練提醒偏好</h2>
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
          <div className="space-y-0.5">
            <div className="text-sm font-bold text-white flex items-center gap-2">
              {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-slate-400" />} 組間休息倒數音效／震動提醒
            </div>
            <div className="text-xs text-slate-400">倒數剩 3、2、1 秒發出提示音，時間到時雙響並震動提醒。</div>
          </div>
          <button type="button" onClick={() => {
            const next = !soundEnabled;
            setSoundEnabled(next);
            try { window.localStorage.setItem(SOUND_STORAGE_KEY, String(next)); } catch {}
            if (next) playBeep(880, 120, 0.14);
            showToast(next ? '已開啟倒數音效提醒' : '已切換為靜音模式', 'info');
          }} className={`px-4 py-2 rounded-xl text-xs font-bold border shrink-0 ${soundEnabled ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-slate-800 border-slate-700 text-slate-400'}`}>
            {soundEnabled ? '已開啟' : '已靜音'}
          </button>
        </div>
      </div>
      <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
        <div className="flex items-start gap-3 text-xs text-slate-300 leading-relaxed">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div><strong className="text-white block mb-1">安全與專業原則</strong>本平台不提供醫療診斷、不承諾特定減重或體態成果。訓練過程若有疼痛或不適請立即停止並尋求專業評估。</div>
        </div>
        <div className="flex items-start gap-3 text-xs text-slate-300 leading-relaxed">
          <Lock className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
          <div><strong className="text-white block mb-1">資料與影音隱私保護</strong>您的個人體態照片與 AI 動作分析影片皆<strong>不會上傳至資料庫</strong>，僅於裝置本機瀏覽器處理與預覽。</div>
        </div>
        <button onClick={clearDemoData} className="px-4 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-bold">清除所有預載示範資料</button>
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

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-sky-50 via-white to-emerald-50 text-slate-800 flex flex-col lg:flex-row overflow-x-hidden">
      <header className="lg:hidden sticky top-0 z-40 h-14 px-4 bg-white/90 backdrop-blur border-b border-slate-200 flex items-center justify-between">
        <button onClick={() => setCurrentPage('landing')} className="flex items-center gap-2 font-extrabold text-lg text-slate-900">
          <Activity className="w-5 h-5 text-emerald-500" /> FitScience <span className="text-sky-600">AI</span>
        </button>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 rounded-xl bg-slate-100 text-slate-700" aria-label="切換選單">
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-30 bg-slate-900/30 pt-14" onClick={() => setMobileMenuOpen(false)}>
          <div className="bg-white border-b border-slate-200 p-4 space-y-4 max-h-[82vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {navGroups.map(group => (
              <div key={group.title} className="space-y-1">
                <div className="px-3 text-[11px] font-bold text-slate-400 uppercase">{group.title}</div>
                {group.items.map(item => (
                  <button key={item.id} onClick={() => { setCurrentPage(item.id); setMobileMenuOpen(false); }} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm ${currentPage === item.id ? 'bg-sky-100 text-sky-700 font-bold' : 'text-slate-600'}`}>
                    <item.icon className="w-4 h-4" /> {item.label}
                  </button>
                ))}
              </div>
            ))}
            <button onClick={() => { setCurrentPage('settings'); setMobileMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-600">
              <Settings className="w-4 h-4" /> 個人設定與隱私
            </button>
          </div>
        </div>
      )}

      <aside className="hidden lg:flex flex-col w-64 shrink-0 bg-white/85 backdrop-blur border-r border-slate-200/80 p-4 sticky top-0 h-screen">
        <button onClick={() => setCurrentPage('landing')} className="flex items-center gap-2 px-2 py-3 mb-3 font-extrabold text-xl text-slate-900">
          <Activity className="w-6 h-6 text-emerald-500" /> FitScience <span className="text-sky-600">AI</span>
        </button>
        <nav className="flex-1 space-y-4 overflow-y-auto pr-1">
          {navGroups.map(group => (
            <div key={group.title} className="space-y-1">
              <div className="px-3 text-[11px] font-bold text-slate-400 uppercase">{group.title}</div>
              {group.items.map(item => (
                <button key={item.id} onClick={() => setCurrentPage(item.id)} className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition ${currentPage === item.id ? 'bg-sky-100 text-sky-700 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}>
                  <item.icon className="w-4 h-4 shrink-0" /> {item.label}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="pt-3 mt-2 border-t border-slate-200 space-y-2">
          <button onClick={() => setCurrentPage('settings')} className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs ${currentPage === 'settings' ? 'bg-sky-100 text-sky-700 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}>
            <Settings className="w-4 h-4" /> 個人設定與隱私
          </button>
          {user ? (
            <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-slate-100 text-xs text-slate-700">
              <LogOut className="w-3.5 h-3.5" /> 登出
            </button>
          ) : (
            <button onClick={() => setCurrentPage('auth')} className="w-full py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-white font-bold text-xs">
              登入 / 註冊帳號
            </button>
          )}
        </div>
      </aside>

      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24 lg:pb-10">
        {renderContent()}
      </main>

      {adjustModalTarget && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setAdjustModalTarget(null)}>
          <div className="bg-[#0F172A] border border-slate-700 rounded-2xl max-w-md w-full p-5 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-2">
              <div><h2 className="text-lg font-bold text-white">記錄未完成並自動調整</h2><p className="text-xs text-slate-400">動作：{adjustModalTarget.exercise.name}</p></div>
              <button onClick={() => setAdjustModalTarget(null)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-2">
              {ADJUST_REASONS.map(r => (
                <button key={r.id} type="button" onClick={() => setSelectedAdjustReason(r.id)} className={`w-full text-left p-3 rounded-xl border text-xs transition ${selectedAdjustReason === r.id ? 'bg-amber-500/20 border-amber-400 text-white' : 'bg-slate-900 border-slate-800 text-slate-300'}`}>
                  <div className="font-bold">{r.label}</div><div className="text-[11px] text-slate-400 mt-0.5">{r.desc}</div>
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setAdjustModalTarget(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">取消</button>
              <button onClick={applyExerciseAdjustment} className="px-4 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-slate-950 font-bold text-xs">套用自動調整</button>
            </div>
          </div>
        </div>
      )}

      {activeExerciseModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4" onClick={() => setActiveExerciseModal(null)}>
          <div className="bg-[#0F172A] border border-slate-700 rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="text-xl font-bold text-white">{activeExerciseModal.name}</h2><p className="text-xs text-slate-400">{activeExerciseModal.en} · {activeExerciseModal.setsReps}</p></div>
              <button onClick={() => setActiveExerciseModal(null)} className="p-1 text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <ExerciseDemoVisual exerciseId={activeExerciseModal.id} />
            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-emerald-400">執行步驟</div>
              <ol className="list-decimal list-inside space-y-1 text-slate-300">{activeExerciseModal.steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
            </div>
            <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs text-sky-200"><strong>安全與注意事項：</strong>{activeExerciseModal.safety}</div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 max-w-sm">
          <div className={`px-4 py-3 rounded-xl shadow-2xl border text-xs sm:text-sm font-medium flex items-center justify-between gap-3 ${
            toast.type === 'success' ? 'bg-emerald-950/95 border-emerald-500 text-emerald-200'
            : toast.type === 'error' ? 'bg-red-950/95 border-red-500 text-red-200'
            : 'bg-slate-900/95 border-sky-500 text-sky-200'
          }`}>
            <div className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 shrink-0" /><span>{toast.message}</span></div>
            <button onClick={() => setToast(null)}><X className="w-4 h-4" /></button>
          </div>
        </div>
      )}

      <style>{`
        main section[class*="rounded-3xl"] { background: linear-gradient(135deg, #e0f2fe 0%, #f0fdfa 55%, #fef9c3 100%) !important; border-color: #bae6fd !important; }
        main .bg-\\[\\#0F172A\\] { background-color: rgba(255, 255, 255, 0.96) !important; border-color: #cbd5e1 !important; }
        main .bg-slate-900, main .bg-slate-900\\/70, main .bg-slate-900\\/80 { background-color: #f8fafc !important; border-color: #e2e8f0 !important; }
        main .text-white { color: #0f172a !important; }
        main .text-slate-200, main .text-slate-300 { color: #1e293b !important; }
        main .text-slate-400 { color: #475569 !important; }
        main .text-sky-200, main .text-sky-300, main .text-sky-400 { color: #0369a1 !important; }
        main .text-emerald-200, main .text-emerald-300, main .text-emerald-400 { color: #047857 !important; }
        main .text-amber-200, main .text-amber-300, main .text-amber-400 { color: #b45309 !important; }
        main input, main select, main textarea { background-color: #ffffff !important; color: #0f172a !important; border-color: #cbd5e1 !important; }
        main .bg-gradient-to-r.from-sky-500.to-emerald-500 { color: #ffffff !important; }
        @keyframes fsPushup { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-16deg); } }
        @keyframes fsPushupArm { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(20px); } }
        @keyframes fsSquatHip { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-12deg); } }
        @keyframes fsSquatBody { 0%, 100% { transform: translate(0px, 0px); } 50% { transform: translate(-10px, 24px); } }
        @keyframes fsBalance { 0%, 100% { transform: rotate(0deg); } 33% { transform: rotate(1.5deg); } 66% { transform: rotate(-1.5deg); } }
      `}</style>
    </div>
  );
}
