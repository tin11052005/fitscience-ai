import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity, Sparkles, Play, Clock, Check, Pause, RotateCcw,
  Volume2, VolumeX, AlertTriangle, ShieldCheck, CheckCircle2,
  X, SlidersHorizontal, RefreshCw, Cloud, LogIn, LogOut,
  Loader2, Save, History, User
} from 'lucide-react';

// =============================
// Supabase REST 環境變數與工具
// =============================
const readEnv = (key, fallback = '') => {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
      return import.meta.env[key];
    }
  } catch {
    // ignore in non-vite environments
  }
  return fallback;
};

const DEFAULT_SUPABASE_URL = readEnv('VITE_SUPABASE_URL', 'https://ztteqixdgouxxhhkafze.supabase.co');
const DEFAULT_SUPABASE_ANON_KEY = readEnv('VITE_SUPABASE_ANON_KEY', '');
const SESSION_STORAGE_KEY = 'fs_supabase_session_v1';

const sbFetch = async (path, options = {}, token = null) => {
  const baseUrl = (DEFAULT_SUPABASE_URL || '').replace(/\/$/, '');
  if (!baseUrl || !DEFAULT_SUPABASE_ANON_KEY) {
    throw new Error('尚未設定 VITE_SUPABASE_URL 或 VITE_SUPABASE_ANON_KEY 環境變數');
  }
  const headers = {
    apikey: DEFAULT_SUPABASE_ANON_KEY,
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetch(`${baseUrl}${path}`, { ...options, headers });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = new Error(data?.msg || data?.error_description || data?.message || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
};

// =============================
// 訓練目標與徒手動作資料庫
// =============================
const TRAINING_GOALS = [
  { id: 'strength', title: '基礎肌力與控制', en: 'Strength & Control' },
  { id: 'calisthenics', title: '徒手技巧進階', en: 'Calisthenics Skill' },
  { id: 'physique', title: '健康體態雕塑', en: 'Body Recomposition' },
  { id: 'total', title: '全面體適能平衡', en: 'Total Fitness' }
];

const EXERCISES = [
  { id: 'pushup', name: '徒手伏地挺身', category: '上肢推力', role: 'main', defaultRest: 60, easy: '靠牆或跪姿伏地挺身', hard: '慢速離心伏地挺身', dangerKeywords: ['手腕', '腕', '肩'] },
  { id: 'pike_pushup', name: '倒 V 肩推', category: '上肢推力', role: 'main', defaultRest: 75, easy: '上斜徒手伏地挺身', hard: '墊高腳倒 V 肩推', dangerKeywords: ['手腕', '腕', '肩'] },
  { id: 'squat', name: '徒手深蹲', category: '下肢膝主導', role: 'main', defaultRest: 60, easy: '半蹲控制幅度', hard: '底部停頓 2 秒深蹲', dangerKeywords: ['膝'] },
  { id: 'lunge', name: '徒手交替弓箭步', category: '下肢膝主導', role: 'accessory', defaultRest: 60, easy: '扶牆輔助後跨步弓箭步', hard: '底部停頓弓箭步', dangerKeywords: ['膝', '踝'] },
  { id: 'glute_bridge', name: '臀橋', category: '下肢髖主導', role: 'accessory', defaultRest: 45, easy: '短程雙腳臀橋', hard: '單腳臀橋', dangerKeywords: [] },
  { id: 'prone_ytw', name: '俯臥 Y-T-W 背部啟動', category: '上肢及背部相關訓練', role: 'accessory', defaultRest: 45, easy: '短槓桿 W 字抬舉', hard: '頂端等長停頓 3 秒', dangerKeywords: ['肩', '下背', '腰'] },
  { id: 'bird_dog', name: '鳥狗式核心穩定', category: '上肢及背部相關訓練', role: 'core', defaultRest: 45, easy: '僅單獨抬腿或舉手', hard: '頂端停留 4 秒', dangerKeywords: ['手腕', '膝', '腰'] },
  { id: 'plank', name: '前臂棒式', category: '核心穩定', role: 'core', defaultRest: 45, easy: '跪姿前臂棒式', hard: '單腳微抬棒式', dangerKeywords: ['肩', '下背', '腰'] },
  { id: 'march_in_place', name: '高抬腿低衝擊踏步', category: '心肺耐力', role: 'accessory', defaultRest: 45, easy: '慢節奏踏步', hard: '加快節奏並加強擺臂', dangerKeywords: [] },
  { id: 'jumping_jack', name: '開合跳', category: '心肺耐力', role: 'accessory', defaultRest: 45, easy: '低衝擊交替側跨步開合', hard: '連續 60 秒開合跳', dangerKeywords: ['膝', '踝'] },
  { id: 'single_leg_balance', name: '單腳站立平衡', category: '平衡與協調', role: 'balance', defaultRest: 30, easy: '單手輕扶牆面輔助', hard: '搭配緩慢轉頭', dangerKeywords: ['踝'] },
  { id: 'cat_cow', name: '貓牛式脊椎活動', category: '柔軟度與活動度', role: 'mobility', defaultRest: 30, easy: '小幅度脊椎流動', hard: '搭配肩胛前引後收', dangerKeywords: ['手腕', '膝'] }
];

const ADJUST_REASONS = [
  { id: 'tired', label: '太累 / 體力不足', desc: '組數減 1、休息時間 +15 秒' },
  { id: 'hard', label: '動作太難', desc: '自動切換為簡化友善版' },
  { id: 'time', label: '時間不夠', desc: '組數暫時調整為 2 組' },
  { id: 'pain', label: '關節微不適', desc: '改用簡化版並提醒減量觀察' }
];

// =============================
// 獨立函式：動態恢復與漸進分析
// =============================
function analyzeRecoveryAndProgression(workoutHistory = []) {
  const valid = (workoutHistory || [])
    .filter(w => w && (typeof w.fatigue === 'number' || typeof w.recovery === 'number' || typeof w.rpe === 'number'))
    .slice()
    .sort((a, b) => new Date(b.session_date || b.date || 0) - new Date(a.session_date || a.date || 0))
    .slice(0, 3);

  if (valid.length < 3) {
    return {
      mode: 'conservative',
      isDeload: false,
      allowBonus: valid.length === 0 ? true : false,
      sampleCount: valid.length,
      avgFatigue: valid.length ? Number((valid.reduce((s, w) => s + (Number(w.fatigue) || 5), 0) / valid.length).toFixed(1)) : null,
      avgRecovery: valid.length ? Number((valid.reduce((s, w) => s + (Number(w.recovery) || 6), 0) / valid.length).toFixed(1)) : null,
      avgSoreness: valid.length ? Number((valid.reduce((s, w) => s + (Number(w.soreness) || 4), 0) / valid.length).toFixed(1)) : null,
      avgRpe: valid.length ? Number((valid.reduce((s, w) => s + (Number(w.rpe) || 6), 0) / valid.length).toFixed(1)) : null,
      avgCompletionRate: null,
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
    const done = Number(w.completed_sets ?? w.completedSets ?? 0);
    const plan = Number(w.planned_sets ?? w.plannedSets ?? 1) || 1;
    return s + Math.min(1, done / plan);
  }, 0) / valid.length;

  const isDeload = avgFatigue >= 7 || avgRecovery <= 4 || avgSoreness >= 7.5;
  const isProgress = !isDeload && avgCompletionRate >= 0.9 && avgRpe <= 7.5 && avgRecovery >= 7;

  return {
    mode: isDeload ? 'deload' : isProgress ? 'progress' : 'maintain',
    isDeload,
    allowBonus: !isDeload,
    sampleCount: valid.length,
    avgFatigue: Number(avgFatigue.toFixed(1)),
    avgRecovery: Number(avgRecovery.toFixed(1)),
    avgSoreness: Number(avgSoreness.toFixed(1)),
    avgRpe: Number(avgRpe.toFixed(1)),
    avgCompletionRate: Math.round(avgCompletionRate * 100),
    summary: isDeload
      ? `近 3 次平均疲勞 ${avgFatigue.toFixed(1)}／恢復 ${avgRecovery.toFixed(1)}／痠痛 ${avgSoreness.toFixed(1)}，自動進入減量恢復模式。`
      : isProgress
        ? `近 3 次平均完成率 ${Math.round(avgCompletionRate * 100)}%、RPE ${avgRpe.toFixed(1)}、恢復 ${avgRecovery.toFixed(1)}，狀態良好可維持或微幅進階。`
        : `近 3 次平均疲勞 ${avgFatigue.toFixed(1)}／恢復 ${avgRecovery.toFixed(1)}，建議維持目前強度並穩定動作品質。`
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState('planner');
  const [toast, setToast] = useState(null);

  // Supabase Auth 與雲端同步狀態
  const [supabaseSession, setSupabaseSession] = useState(() => {
    try {
      const saved = window.localStorage.getItem(SESSION_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'signup'
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [cloudLoading, setCloudLoading] = useState(false);
  const [planSaveStatus, setPlanSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const [planSaveError, setPlanSaveError] = useState('');

  // 個人設定與體適能評估
  const [profile, setProfile] = useState({
    primaryGoal: 'strength',
    secondaryGoals: ['total'],
    experience: '中階',
    daysPerWeek: 4,
    minutesPerSession: 40,
    injuries: ''
  });
  const [assessment, setAssessment] = useState({
    cardioSteps: 48,
    squats: 18,
    pushups: 12,
    plankSec: 45,
    balanceSec: 30
  });

  // 動態訓練紀錄（不再使用寫死假陣列）
  const [workoutHistory, setWorkoutHistory] = useState([]);

  // 訓練打卡表單
  const [sessionForm, setSessionForm] = useState({
    rpe: 6,
    fatigue: 4,
    soreness: 3,
    recovery: 7,
    notes: ''
  });
  const [sessionSaveStatus, setSessionSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved' | 'error'
  const [sessionSaveError, setSessionSaveError] = useState('');

  // 自動負荷調節紀錄（localStorage）
  const [exerciseAdjustments, setExerciseAdjustments] = useState(() => {
    try {
      const saved = window.localStorage.getItem('fs_exercise_adjust_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // 課表與訓練執行狀態
  const [workoutPlan, setWorkoutPlan] = useState(null);
  const [activeDayIndex, setActiveDayIndex] = useState(0);
  const [completedExercises, setCompletedExercises] = useState({});
  const [adjustingIndex, setAdjustingIndex] = useState(null);

  // 倒數計時音效與震動提醒
  const [restSeconds, setRestSeconds] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(prev => (prev?.message === message ? null : prev)), 3600);
  };

  useEffect(() => {
    try {
      window.localStorage.setItem('fs_exercise_adjust_v1', JSON.stringify(exerciseAdjustments));
    } catch {
      // ignore storage quota errors
    }
  }, [exerciseAdjustments]);

  useEffect(() => {
    try {
      if (supabaseSession) {
        window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(supabaseSession));
      } else {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore
    }
  }, [supabaseSession]);

  // =============================
  // Token 過期更新與受保護請求
  // =============================
  const refreshAccessToken = useCallback(async (session) => {
    if (!session?.refresh_token) return null;
    try {
      const refreshed = await sbFetch('/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        body: JSON.stringify({ refresh_token: session.refresh_token })
      });
      if (refreshed?.access_token) {
        setSupabaseSession(refreshed);
        return refreshed;
      }
      return null;
    } catch {
      setSupabaseSession(null);
      return null;
    }
  }, []);

  const authFetch = useCallback(async (path, options = {}, currentSession = supabaseSession) => {
    if (!currentSession?.access_token) {
      const err = new Error('請先登入帳號');
      err.status = 401;
      throw err;
    }
    try {
      return await sbFetch(path, options, currentSession.access_token);
    } catch (err) {
      if (err.status === 401 && currentSession?.refresh_token) {
        const refreshed = await refreshAccessToken(currentSession);
        if (refreshed?.access_token) {
          return await sbFetch(path, options, refreshed.access_token);
        }
      }
      throw err;
    }
  }, [supabaseSession, refreshAccessToken]);

  // =============================
  // 讀取使用者最新課表與訓練紀錄
  // =============================
  const loadUserDataFromSupabase = useCallback(async (session) => {
    const uid = session?.user?.id;
    if (!uid) return;
    setCloudLoading(true);
    try {
      const [plans, sessions] = await Promise.all([
        authFetch(`/rest/v1/workout_plans?user_id=eq.${encodeURIComponent(uid)}&order=created_at.desc&limit=1`, { method: 'GET' }, session),
        authFetch(`/rest/v1/workout_sessions?user_id=eq.${encodeURIComponent(uid)}&order=session_date.desc,created_at.desc&limit=30`, { method: 'GET' }, session)
      ]);
      if (Array.isArray(plans) && plans[0]?.plan_data) {
        setWorkoutPlan(plans[0].plan_data);
      }
      if (Array.isArray(sessions)) {
        setWorkoutHistory(sessions);
      }
    } catch (err) {
      showToast(`讀取雲端資料失敗：${err.message}`, 'error');
    } finally {
      setCloudLoading(false);
    }
  }, [authFetch]);

  useEffect(() => {
    if (supabaseSession?.user?.id) {
      loadUserDataFromSupabase(supabaseSession);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabaseSession?.user?.id]);

  // =============================
  // 註冊、登入、登出
  // =============================
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const path = authMode === 'signup' ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password';
      const data = await sbFetch(path, {
        method: 'POST',
        body: JSON.stringify({ email: authEmail.trim(), password: authPassword })
      });
      if (authMode === 'signup' && !data?.access_token) {
        showToast('註冊成功！請至信箱完成驗證後再登入。', 'success');
        setAuthMode('login');
        return;
      }
      setSupabaseSession(data);
      setShowAuthModal(false);
      setAuthPassword('');
      showToast(authMode === 'signup' ? '註冊並登入成功！' : '登入成功，正在同步雲端資料...', 'success');
    } catch (err) {
      setAuthError(err.message || '驗證失敗，請確認帳號密碼與環境變數。');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      if (supabaseSession?.access_token) {
        await sbFetch('/auth/v1/logout', { method: 'POST' }, supabaseSession.access_token);
      }
    } catch {
      // ignore logout network error
    } finally {
      setSupabaseSession(null);
      setWorkoutHistory([]);
      setPlanSaveStatus('idle');
      setSessionSaveStatus('idle');
      showToast('已登出並清除本地 Session。', 'info');
    }
  };

  // =============================
  // 儲存課表至 workout_plans
  // =============================
  const savePlanToSupabase = async (plan) => {
    const uid = supabaseSession?.user?.id;
    if (!uid) return;
    setPlanSaveStatus('saving');
    setPlanSaveError('');
    try {
      await authFetch('/rest/v1/workout_plans', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          user_id: uid,
          primary_goal_name: plan.goalTitle,
          minutes_per_session: plan.mins,
          source_label: 'FitScience AI v2 Rule Engine',
          injury_note: profile.injuries || '',
          plan_data: plan
        })
      });
      setPlanSaveStatus('saved');
      showToast('課表已同步儲存至雲端！', 'success');
    } catch (err) {
      setPlanSaveStatus('error');
      setPlanSaveError(err.message || '雲端儲存失敗');
      showToast(`課表儲存至雲端失敗：${err.message}`, 'error');
    }
  };

  // =============================
  // 音效與倒數計時
  // =============================
  const playBeep = (freq = 660, durationMs = 100, gainValue = 0.12) => {
    if (!soundEnabled || typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.value = gainValue;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => {
        osc.stop();
        ctx.close();
      }, durationMs);
    } catch {
      // ignore audio autoplay restrictions
    }
  };

  const triggerTimerCompleteAlert = () => {
    playBeep(880, 140, 0.16);
    setTimeout(() => playBeep(1100, 220, 0.18), 170);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([180, 100, 180]);
    }
    showToast('休息時間結束！可以開始下一組動作了。', 'success');
  };

  useEffect(() => {
    if (!isTimerRunning || restSeconds <= 0) {
      if (restSeconds === 0 && isTimerRunning) setIsTimerRunning(false);
      return;
    }
    const timer = setInterval(() => {
      setRestSeconds(prev => {
        if (prev <= 1) {
          setIsTimerRunning(false);
          triggerTimerCompleteAlert();
          return 0;
        }
        const next = prev - 1;
        if (next <= 3) playBeep(660, 80, 0.1);
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isTimerRunning, restSeconds, soundEnabled]);

  // =============================
  // 第三階段個人化規則引擎（完整保留）
  // =============================
  const isUnsafe = (ex, injuryText) => {
    if (!injuryText.trim()) return false;
    const text = injuryText.toLowerCase();
    return ex.dangerKeywords.some(k => text.includes(k.toLowerCase()));
  };

  const getSetsForRole = (role, mins, isRecoveryDay, isDeload) => {
    if (isRecoveryDay) return 2;
    if (role === 'mobility' || role === 'balance') return 2;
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

  const estimateDayDurationMin = (exercises, warmupMin, cooldownMin) => {
    const mainSec = exercises.reduce((sum, ex) => sum + ex.sets * (40 + ex.restSec) + 30, 0);
    return Math.round(warmupMin + cooldownMin + mainSec / 60);
  };

  const resolveEffectiveLevel = () => {
    const expMap = { '初學者': 0, '中階': 1, '進階': 2 };
    const claimed = expMap[profile.experience] ?? 0;
    const squatScore = assessment.squats >= 25 ? 2 : assessment.squats >= 12 ? 1 : 0;
    const pushupScore = assessment.pushups >= 20 ? 2 : assessment.pushups >= 8 ? 1 : 0;
    const plankScore = assessment.plankSec >= 60 ? 2 : assessment.plankSec >= 30 ? 1 : 0;
    const assessedAvg = (squatScore + pushupScore + plankScore) / 3;
    const assessedLevel = assessedAvg >= 1.55 ? 2 : assessedAvg >= 0.8 ? 1 : 0;
    const finalLevel = Math.min(claimed, assessedLevel);
    return finalLevel === 2 ? 'hard' : finalLevel === 1 ? 'mid' : 'easy';
  };

  const detectWeakestAreas = () => {
    const scores = [
      { label: '心肺耐力', category: '心肺耐力', ratio: (assessment.cardioSteps || 0) / 60 },
      { label: '下肢肌力', category: '下肢膝主導', ratio: (assessment.squats || 0) / 30 },
      { label: '上肢推力', category: '上肢推力', ratio: (assessment.pushups || 0) / 25 },
      { label: '核心穩定', category: '核心穩定', ratio: (assessment.plankSec || 0) / 90 },
      { label: '平衡能力', category: '平衡與協調', ratio: (assessment.balanceSec || 0) / 45 }
    ];
    return scores.sort((a, b) => a.ratio - b.ratio).slice(0, 2);
  };

  const generateRuleBasedPlan = () => {
    const daysCount = Math.max(2, Math.min(5, Number(profile.daysPerWeek) || 3));
    const mins = Number(profile.minutesPerSession) || 40;
    const injuryText = String(profile.injuries || '').trim();
    const effectiveLevel = resolveEffectiveLevel();
    const weakestAreas = detectWeakestAreas();
    const recoveryAnalysis = analyzeRecoveryAndProgression(workoutHistory);
    const isDeload = recoveryAnalysis.isDeload;

    const splitTemplates = {
      2: [
        { day: 'Day 1', theme: '全身推蹲與核心啟動', isRecoveryDay: false, categories: ['上肢推力', '下肢膝主導', '核心穩定'] },
        { day: 'Day 2', theme: '髖主導、心肺與平衡', isRecoveryDay: false, categories: ['下肢髖主導', '心肺耐力', '平衡與協調'] }
      ],
      3: [
        { day: 'Day 1', theme: '全身啟動與基礎控制', isRecoveryDay: false, categories: ['上肢推力', '下肢膝主導', '核心穩定'] },
        { day: 'Day 2', theme: '後鏈啟動與心肺耐力', isRecoveryDay: false, categories: ['下肢髖主導', '上肢及背部相關訓練', '心肺耐力'] },
        { day: 'Day 3', theme: '活動度、平衡與核心', isRecoveryDay: false, categories: ['核心穩定', '平衡與協調', '柔軟度與活動度'] }
      ],
      4: [
        { day: 'Day 1', theme: '上肢推力與背部啟動', isRecoveryDay: false, categories: ['上肢推力', '上肢及背部相關訓練', '核心穩定'] },
        { day: 'Day 2', theme: '下肢膝／髖主導', isRecoveryDay: false, categories: ['下肢膝主導', '下肢髖主導', '平衡與協調'] },
        { day: 'Day 3', theme: '核心代謝與心肺', isRecoveryDay: false, categories: ['心肺耐力', '核心穩定', '柔軟度與活動度'] },
        { day: 'Day 4', theme: '全身動作整合', isRecoveryDay: false, categories: ['上肢推力', '下肢膝主導', '下肢髖主導', '核心穩定'] }
      ],
      5: [
        { day: 'Day 1', theme: '上肢推力與肩推控制', isRecoveryDay: false, categories: ['上肢推力', '上肢推力', '上肢及背部相關訓練', '核心穩定'] },
        { day: 'Day 2', theme: '下肢肌力與單邊控制', isRecoveryDay: false, categories: ['下肢膝主導', '下肢膝主導', '下肢髖主導', '平衡與協調'] },
        { day: 'Day 3', theme: '主動恢復與活動度', isRecoveryDay: true, categories: ['柔軟度與活動度', '上肢及背部相關訓練', '平衡與協調', '心肺耐力'] },
        { day: 'Day 4', theme: '後鏈啟動與核心穩定', isRecoveryDay: false, categories: ['下肢髖主導', '上肢及背部相關訓練', '核心穩定', '心肺耐力'] },
        { day: 'Day 5', theme: '全身技巧整合', isRecoveryDay: false, categories: ['上肢推力', '下肢膝主導', '核心穩定', '心肺耐力'] }
      ]
    };

    const selectedSplit = splitTemplates[daysCount] || splitTemplates[3];
    const warmupMin = mins <= 25 ? 3 : mins >= 55 ? 5 : 4;
    const cooldownMin = mins <= 25 ? 2 : mins >= 55 ? 5 : 3;

    const days = selectedSplit.map((tpl) => {
      const usedIds = new Set();
      const skippedWarnings = [];
      const picked = [];

      const pickSafe = (category) => {
        const sameCat = EXERCISES.filter(e => e.category === category && !usedIds.has(e.id) && !isUnsafe(e, injuryText));
        if (sameCat.length > 0) return sameCat[0];
        const anySafe = EXERCISES.filter(e => !usedIds.has(e.id) && !isUnsafe(e, injuryText));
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
        const adj = exerciseAdjustments[ex.name];
        const baseSets = getSetsForRole(ex.role, mins, tpl.isRecoveryDay, isDeload);
        const displayName = adj?.forceEasy || effectiveLevel === 'easy'
          ? ex.easy
          : effectiveLevel === 'hard' && !tpl.isRecoveryDay && !isDeload
            ? ex.hard
            : ex.name;
        picked.push({
          id: ex.id,
          name: displayName,
          rawName: ex.name,
          easy: ex.easy,
          category: ex.category,
          role: ex.role,
          sets: adj?.sets || baseSets,
          reps: ex.role === 'mobility' ? '8–10 次' : ex.role === 'balance' ? '每側 30 秒' : effectiveLevel === 'hard' ? '10–15 次' : '8–12 次',
          restSec: adj?.restSec || (tpl.isRecoveryDay ? 30 : ex.defaultRest),
          rpe: getIntensityForRole(ex.role, tpl.isRecoveryDay, isDeload),
          isAdjusted: Boolean(adj),
          isBonus: false
        });
      });

      // 60 分鐘且非恢復日、非減量模式時，依弱項加入第 5 個補強動作
      if (mins >= 55 && !tpl.isRecoveryDay && recoveryAnalysis.allowBonus && !isDeload && picked.length < 5) {
        const weakCats = weakestAreas.map(w => w.category);
        const bonusEx = EXERCISES.find(e => weakCats.includes(e.category) && !usedIds.has(e.id) && !isUnsafe(e, injuryText))
          || EXERCISES.find(e => !usedIds.has(e.id) && !isUnsafe(e, injuryText));
        if (bonusEx) {
          usedIds.add(bonusEx.id);
          picked.push({
            id: bonusEx.id,
            name: effectiveLevel === 'easy' ? bonusEx.easy : bonusEx.name,
            rawName: bonusEx.name,
            easy: bonusEx.easy,
            category: bonusEx.category,
            role: bonusEx.role,
            sets: 2,
            reps: '10–12 次',
            restSec: bonusEx.defaultRest,
            rpe: getIntensityForRole(bonusEx.role, false, false),
            isAdjusted: false,
            isBonus: true
          });
        }
      }

      return {
        ...tpl,
        rpeText: tpl.isRecoveryDay ? 'RPE 3–5（低強度恢復）' : isDeload ? 'RPE 5（減量恢復）' : effectiveLevel === 'hard' ? 'RPE 6–8' : 'RPE 5.5–7.5',
        estimatedMin: estimateDayDurationMin(picked, warmupMin, cooldownMin),
        skippedWarnings,
        exercises: picked
      };
    });

    const goalTitle = TRAINING_GOALS.find(g => g.id === profile.primaryGoal)?.title || '基礎肌力與控制';
    const levelLabel = effectiveLevel === 'hard' ? '進階控制' : effectiveLevel === 'mid' ? '中階穩定' : '初階基礎';
    const newPlan = {
      generatedAt: new Date().toLocaleTimeString('zh-TW'),
      goalTitle,
      levelLabel,
      daysCount,
      mins,
      isDeload,
      recoverySummary: recoveryAnalysis.summary,
      weakestText: weakestAreas.map(w => w.label).join('、'),
      whySelected: `系統綜合您的自稱經驗（${profile.experience}）與實測體適能，判定目前為「${levelLabel}」；課表已避開傷病限制並優先加強「${weakestAreas.map(w => w.label).join('、')}」。`,
      progressionCriteria: '連續 2 次穩定完成目標組數、RPE ≤ 7.5 且恢復評分 ≥ 7 時，再嘗試進階版本或增加次數。',
      days
    };
    setWorkoutPlan(newPlan);
    setActiveDayIndex(0);
    setCompletedExercises({});
    setPlanSaveStatus('idle');
    setPlanSaveError('');
    showToast(`已產生 ${daysCount} 天個人化純徒手課表（${levelLabel}）！`, 'success');
    if (supabaseSession?.user?.id) {
      savePlanToSupabase(newPlan);
    }
  };

  // =============================
  // 完成訓練打卡並寫入 workout_sessions
  // =============================
  const handleSaveSession = async (e) => {
    e.preventDefault();
    if (!activeDay) return;
    if (!supabaseSession?.user?.id) {
      showToast('請先登入帳號後再儲存訓練紀錄至雲端。', 'error');
      setShowAuthModal(true);
      return;
    }
    if (sessionSaveStatus === 'saving') return;

    const plannedSets = activeDay.exercises.reduce((s, ex) => s + (exerciseAdjustments[ex.rawName]?.sets || ex.sets), 0);
    const completedSets = activeDay.exercises.reduce((s, ex, idx) => {
      return completedExercises[idx] ? s + (exerciseAdjustments[ex.rawName]?.sets || ex.sets) : s;
    }, 0);

    const payload = {
      user_id: supabaseSession.user.id,
      session_date: new Date().toISOString().slice(0, 10),
      title: `${activeDay.day}：${activeDay.theme}`,
      duration_min: activeDay.estimatedMin || profile.minutesPerSession,
      completed_sets: completedSets,
      planned_sets: plannedSets,
      rpe: Number(sessionForm.rpe),
      fatigue: Number(sessionForm.fatigue),
      soreness: Number(sessionForm.soreness),
      recovery: Number(sessionForm.recovery),
      notes: sessionForm.notes.trim()
    };

    setSessionSaveStatus('saving');
    setSessionSaveError('');
    try {
      const inserted = await authFetch('/rest/v1/workout_sessions', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(payload)
      });
      const savedRow = Array.isArray(inserted) && inserted[0] ? inserted[0] : { ...payload, id: `local-${Date.now()}` };
      setWorkoutHistory(prev => [savedRow, ...prev]);
      setSessionSaveStatus('saved');
      setSessionForm(prev => ({ ...prev, notes: '' }));
      showToast('訓練紀錄已成功儲存至雲端！', 'success');
    } catch (err) {
      setSessionSaveStatus('error');
      setSessionSaveError(err.message || '寫入失敗，表單內容已保留。');
      showToast(`訓練紀錄儲存失敗：${err.message}`, 'error');
    }
  };

  const applyAdjustment = (ex, reasonId) => {
    const next = {
      sets: reasonId === 'tired' ? Math.max(2, ex.sets - 1) : reasonId === 'time' ? 2 : ex.sets,
      restSec: reasonId === 'tired' ? ex.restSec + 15 : ex.restSec,
      forceEasy: reasonId === 'hard' || reasonId === 'pain',
      reasonLabel: ADJUST_REASONS.find(r => r.id === reasonId)?.label || '已調整'
    };
    setExerciseAdjustments(prev => ({ ...prev, [ex.rawName]: next }));
    setAdjustingIndex(null);
    showToast(`已記錄「${ex.rawName}」調整：${next.reasonLabel}`, 'info');
  };

  const clearAdjustment = (rawName) => {
    setExerciseAdjustments(prev => {
      const copy = { ...prev };
      delete copy[rawName];
      return copy;
    });
    showToast(`已恢復「${rawName}」原目標`, 'info');
  };

  const activeDay = workoutPlan?.days?.[activeDayIndex];
  const currentRecovery = analyzeRecoveryAndProgression(workoutHistory);

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-emerald-50 text-slate-800 p-4 sm:p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* 頂部標題與雲端登入狀態 */}
        <header className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-emerald-500" />
            <div>
              <h1 className="font-extrabold text-lg text-slate-900">FitScience AI（第四階段整合版）</h1>
              <p className="text-xs text-slate-500">個人化規則引擎 v2 + Supabase 雲端同步 + 自動負荷調節</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {supabaseSession?.user ? (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                <span className="font-semibold text-emerald-800 max-w-[140px] truncate">{supabaseSession.user.email}</span>
                {cloudLoading && <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600" />}
                <button onClick={handleLogout} className="text-slate-500 hover:text-rose-600 flex items-center gap-1 ml-1" title="登出">
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => { setAuthError(''); setShowAuthModal(true); }}
                className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" /> 登入 / 註冊雲端
              </button>
            )}
            <button
              onClick={() => setActiveTab('planner')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold ${activeTab === 'planner' ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-700'}`}
            >
              課表規劃
            </button>
            <button
              onClick={() => setActiveTab('workout')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold ${activeTab === 'workout' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-700'}`}
            >
              執行訓練
            </button>
          </div>
        </header>

        {/* 動態恢復狀態提示列 */}
        <div className={`px-4 py-2.5 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${currentRecovery.isDeload ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-white border-slate-200 text-slate-600'}`}>
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 shrink-0" />
            <span><strong>動態恢復分析（{currentRecovery.sampleCount}/3 筆）：</strong>{currentRecovery.summary}</span>
          </div>
          {!supabaseSession?.user && (
            <span className="text-[11px] text-slate-400">未登入僅使用本地預覽，登入後自動同步歷史紀錄。</span>
          )}
        </div>

        {activeTab === 'planner' && (
          <div className="space-y-5">
            <section className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
              <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-sky-600" /> 個人條件設定
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-slate-600 font-semibold">主要目標</span>
                  <select
                    value={profile.primaryGoal}
                    onChange={e => setProfile({ ...profile, primaryGoal: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  >
                    {TRAINING_GOALS.map(g => <option key={g.id} value={g.id}>{g.title}</option>)}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600 font-semibold">每週訓練天數：{profile.daysPerWeek} 天</span>
                  <input
                    type="range" min="2" max="5"
                    value={profile.daysPerWeek}
                    onChange={e => setProfile({ ...profile, daysPerWeek: Number(e.target.value) })}
                    className="w-full accent-emerald-500 mt-2"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600 font-semibold">單次時間：{profile.minutesPerSession} 分鐘</span>
                  <select
                    value={profile.minutesPerSession}
                    onChange={e => setProfile({ ...profile, minutesPerSession: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  >
                    <option value={20}>20 分鐘（精簡）</option>
                    <option value={40}>40 分鐘（標準）</option>
                    <option value={60}>60 分鐘（完整＋弱項補強）</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600 font-semibold">傷病或限制（選填）</span>
                  <input
                    type="text"
                    placeholder="例如：手腕、膝"
                    value={profile.injuries}
                    onChange={e => setProfile({ ...profile, injuries: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs pt-2 border-t border-slate-100">
                <label className="space-y-1">
                  <span className="text-slate-600 font-semibold">自稱經驗</span>
                  <select
                    value={profile.experience}
                    onChange={e => setProfile({ ...profile, experience: e.target.value })}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white"
                  >
                    <option value="初學者">初學者</option>
                    <option value="中階">中階</option>
                    <option value="進階">進階</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600">深蹲測驗(次)</span>
                  <input type="number" value={assessment.squats} onChange={e => setAssessment({ ...assessment, squats: Number(e.target.value) })} className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600">伏地挺身(次)</span>
                  <input type="number" value={assessment.pushups} onChange={e => setAssessment({ ...assessment, pushups: Number(e.target.value) })} className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600">棒式測驗(秒)</span>
                  <input type="number" value={assessment.plankSec} onChange={e => setAssessment({ ...assessment, plankSec: Number(e.target.value) })} className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600">心肺步數/分</span>
                  <input type="number" value={assessment.cardioSteps} onChange={e => setAssessment({ ...assessment, cardioSteps: Number(e.target.value) })} className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-600">單腳平衡(秒)</span>
                  <input type="number" value={assessment.balanceSec} onChange={e => setAssessment({ ...assessment, balanceSec: Number(e.target.value) })} className="w-full px-2.5 py-2 rounded-xl border border-slate-300 bg-white" />
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={generateRuleBasedPlan}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-sm"
                >
                  <Sparkles className="w-4 h-4" /> 產生個人化純徒手課表
                </button>
                {planSaveStatus === 'saving' && <span className="text-xs text-sky-600 flex items-center gap-1"><Loader2 className="w-3.5 h-3.5 animate-spin" /> 雲端儲存中...</span>}
                {planSaveStatus === 'saved' && <span className="text-xs text-emerald-600 font-semibold">✓ 已儲存至 Supabase</span>}
                {planSaveStatus === 'error' && <span className="text-xs text-rose-600">✗ 儲存失敗：{planSaveError}</span>}
              </div>
            </section>

            {workoutPlan && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-slate-700 space-y-1.5">
                  <div className="font-bold text-sky-800">
                    個人化判定：{workoutPlan.levelLabel} · 優先加強：{workoutPlan.weakestText}
                  </div>
                  <div><strong>選動作理由：</strong>{workoutPlan.whySelected}</div>
                  {workoutPlan.recoverySummary && <div><strong>恢復分析：</strong>{workoutPlan.recoverySummary}</div>}
                  <div><strong>進階條件：</strong>{workoutPlan.progressionCriteria}</div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {workoutPlan.days.map((day, idx) => (
                    <div key={day.day} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`text-xs font-bold ${day.isRecoveryDay ? 'text-emerald-600' : 'text-sky-600'}`}>
                            {day.day} {day.isRecoveryDay ? '· 主動恢復日' : ''}
                          </span>
                          <span className="text-[11px] text-slate-500">預估 {day.estimatedMin} 分鐘</span>
                        </div>
                        <h3 className="font-bold text-base text-slate-900">{day.theme}</h3>
                        <div className="text-[11px] font-medium text-slate-600">當日強度：{day.rpeText}</div>
                        {day.skippedWarnings?.length > 0 && (
                          <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-start gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <div>{day.skippedWarnings.join(' ')}</div>
                          </div>
                        )}
                        <div className="space-y-1.5 pt-1">
                          {day.exercises.map((ex, i) => (
                            <div key={i} className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                              <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                                <span>{ex.name}</span>
                                {ex.isBonus && <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[10px]">弱項補強</span>}
                                {ex.isAdjusted && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-700 text-[10px]">已調整</span>}
                              </div>
                              <div className="text-[11px] text-slate-500">{ex.sets} 組 × {ex.reps} · 休 {ex.restSec}s · {ex.rpe}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          setActiveDayIndex(idx);
                          setCompletedExercises({});
                          setSessionSaveStatus('idle');
                          setActiveTab('workout');
                        }}
                        className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5" /> 開始執行此日課表
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'workout' && (
          <div className="space-y-5">
            {!activeDay ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                請先至「課表規劃」產生課表，再開始執行訓練。
              </div>
            ) : (
              <>
                {/* 倒數計時器與音效開關 */}
                <section className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Clock className="w-5 h-5 text-sky-600" />
                    <div>
                      <div className="text-[11px] text-slate-500">組間休息倒數</div>
                      <div className="text-2xl font-mono font-extrabold text-slate-900">{restSeconds}s</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => setSoundEnabled(!soundEnabled)} className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 border ${soundEnabled ? 'bg-emerald-50 border-emerald-300 text-emerald-700' : 'bg-slate-100 border-slate-300 text-slate-600'}`}>
                      {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                      {soundEnabled ? '音效開' : '靜音'}
                    </button>
                    <button onClick={() => { setRestSeconds(5); setIsTimerRunning(true); }} className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-800 text-xs font-bold">5s 測試</button>
                    <button onClick={() => { setRestSeconds(45); setIsTimerRunning(true); }} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">45s</button>
                    <button onClick={() => { setRestSeconds(60); setIsTimerRunning(true); }} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">60s</button>
                    <button onClick={() => setIsTimerRunning(!isTimerRunning)} className="px-3 py-1.5 rounded-lg bg-sky-100 text-sky-700 text-xs font-bold flex items-center gap-1">
                      {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />} {isTimerRunning ? '暫停' : '繼續'}
                    </button>
                    <button onClick={() => { setIsTimerRunning(false); setRestSeconds(0); }} className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs">
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </section>

                {/* 執行動作清單 */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-slate-900">{activeDay.day}：{activeDay.theme}</h2>
                    <span className="text-xs text-slate-500">{activeDay.rpeText}</span>
                  </div>
                  {activeDay.exercises.map((ex, idx) => {
                    const done = Boolean(completedExercises[idx]);
                    const adj = exerciseAdjustments[ex.rawName];
                    return (
                      <div key={idx} className={`bg-white border rounded-2xl p-4 shadow-sm space-y-2.5 ${done ? 'border-emerald-400 bg-emerald-50/40' : 'border-slate-200'}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-bold text-slate-900 text-sm flex items-center gap-2">
                              <span>{adj?.forceEasy ? ex.easy : ex.name}</span>
                              {adj && <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">{adj.reasonLabel}</span>}
                            </div>
                            <div className="text-xs text-slate-500">
                              {adj?.sets || ex.sets} 組 × {ex.reps} · 休息 {adj?.restSec || ex.restSec}s · {ex.rpe}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {adj ? (
                              <button onClick={() => clearAdjustment(ex.rawName)} className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-600 text-xs flex items-center gap-1">
                                <RefreshCw className="w-3 h-3" /> 恢復原目標
                              </button>
                            ) : (
                              <button onClick={() => setAdjustingIndex(adjustingIndex === idx ? null : idx)} className="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
                                未完成／調整
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setCompletedExercises(prev => ({ ...prev, [idx]: !prev[idx] }));
                                if (!done) {
                                  setRestSeconds(adj?.restSec || ex.restSec);
                                  setIsTimerRunning(true);
                                }
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${done ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'}`}
                            >
                              <Check className="w-3.5 h-3.5" /> {done ? '已完成' : '標記完成'}
                            </button>
                          </div>
                        </div>
                        {adjustingIndex === idx && (
                          <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {ADJUST_REASONS.map(r => (
                              <button
                                key={r.id}
                                onClick={() => applyAdjustment(ex, r.id)}
                                className="text-left p-2.5 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-amber-300 text-xs"
                              >
                                <div className="font-bold text-slate-800">{r.label}</div>
                                <div className="text-[11px] text-slate-500">{r.desc}</div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </section>

                {/* 完成訓練打卡並儲存至 workout_sessions */}
                <form onSubmit={handleSaveSession} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                  <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                    <Save className="w-4 h-4 text-emerald-600" /> 完成訓練打卡（同步至 Supabase workout_sessions）
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <label className="space-y-1">
                      <span className="text-slate-600 font-semibold">主觀強度 RPE：{sessionForm.rpe}</span>
                      <input type="range" min="1" max="10" value={sessionForm.rpe} onChange={e => setSessionForm({ ...sessionForm, rpe: Number(e.target.value) })} className="w-full accent-sky-600" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600 font-semibold">疲勞度 Fatigue：{sessionForm.fatigue}</span>
                      <input type="range" min="1" max="10" value={sessionForm.fatigue} onChange={e => setSessionForm({ ...sessionForm, fatigue: Number(e.target.value) })} className="w-full accent-amber-500" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600 font-semibold">痠痛度 Soreness：{sessionForm.soreness}</span>
                      <input type="range" min="1" max="10" value={sessionForm.soreness} onChange={e => setSessionForm({ ...sessionForm, soreness: Number(e.target.value) })} className="w-full accent-rose-500" />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-600 font-semibold">恢復感 Recovery：{sessionForm.recovery}</span>
                      <input type="range" min="1" max="10" value={sessionForm.recovery} onChange={e => setSessionForm({ ...sessionForm, recovery: Number(e.target.value) })} className="w-full accent-emerald-500" />
                    </label>
                  </div>
                  <label className="block space-y-1 text-xs">
                    <span className="text-slate-600 font-semibold">訓練備註（選填）</span>
                    <input
                      type="text"
                      placeholder="例如：今天伏地挺身很穩定，下次可嘗試進階版"
                      value={sessionForm.notes}
                      onChange={e => setSessionForm({ ...sessionForm, notes: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                    />
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={sessionSaveStatus === 'saving'}
                      className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-xs flex items-center gap-2"
                    >
                      {sessionSaveStatus === 'saving' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      {sessionSaveStatus === 'saving' ? '儲存中...' : '儲存本次訓練紀錄'}
                    </button>
                    {sessionSaveStatus === 'saved' && <span className="text-xs text-emerald-600 font-semibold">✓ 已寫入雲端並更新恢復分析</span>}
                    {sessionSaveStatus === 'error' && <span className="text-xs text-rose-600">✗ {sessionSaveError}</span>}
                  </div>
                </form>
              </>
            )}
          </div>
        )}

        <footer className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          純徒手環境背部啟動動作（如俯臥 Y-T-W）無法完整取代外部阻力拉力器材；若出現疼痛請立即停止。
        </footer>
      </div>

      {/* 登入／註冊 Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <User className="w-4 h-4 text-sky-600" />
                {authMode === 'login' ? '登入 FitScience AI' : '註冊新帳號'}
              </h3>
              <button onClick={() => setShowAuthModal(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAuthSubmit} className="space-y-3 text-xs">
              <label className="block space-y-1">
                <span className="text-slate-600 font-semibold">Email</span>
                <input
                  type="email" required
                  value={authEmail}
                  onChange={e => setAuthEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  placeholder="you@example.com"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-slate-600 font-semibold">密碼</span>
                <input
                  type="password" required minLength={6}
                  value={authPassword}
                  onChange={e => setAuthPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  placeholder="至少 6 碼"
                />
              </label>
              {authError && <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700">{authError}</div>}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-60 text-white font-bold flex items-center justify-center gap-1.5"
              >
                {authLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {authMode === 'login' ? '登入' : '註冊帳號'}
              </button>
            </form>
            <div className="text-center text-xs text-slate-500">
              {authMode === 'login' ? (
                <button onClick={() => { setAuthMode('signup'); setAuthError(''); }} className="text-sky-600 font-semibold">沒有帳號？點此註冊</button>
              ) : (
                <button onClick={() => { setAuthMode('login'); setAuthError(''); }} className="text-sky-600 font-semibold">已有帳號？返回登入</button>
              )}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`fixed bottom-4 right-4 z-50 px-4 py-3 rounded-xl shadow-xl border text-white text-xs flex items-center gap-2 ${toast.type === 'error' ? 'bg-rose-900 border-rose-700' : 'bg-slate-900 border-slate-700'}`}>
          <CheckCircle2 className={`w-4 h-4 ${toast.type === 'error' ? 'text-rose-400' : 'text-emerald-400'}`} />
          <span>{toast.message}</span>
          <button onClick={() => setToast(null)} className="ml-1 opacity-70 hover:opacity-100"><X className="w-3.5 h-3.5" /></button>
        </div>
      )}
    </div>
  );
}
