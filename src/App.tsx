import { useState, useEffect, useRef } from 'react';

// ================= 类型定义 =================
interface Goal { id: string; name: string; targetAmount: number; savedAmount: number; saveCycle: 'daily' | 'weekly' | 'monthly'; saveAmount: number; createdAt: number; }
interface Budget { id: string; category: string; limit: number; spent: number; createdAt: number; }
interface FixedBill { id: string; name: string; amount: number; dueDay: number; lastPaidMonth: string; }
interface Transaction { id: string; type: 'goal' | 'budget'; refId: string; name: string; amount: number; date: number; }
type ThemeColor = 'purple' | 'blue' | 'green';

interface AppSettings {
  currency: '¥' | '$' | '€'; hideAmounts: boolean; animations: boolean; confirmDelete: boolean;
  themeColor: ThemeColor; budgetResetDay: number;
}
interface UserStats { streak: number; lastActiveDate: string; unlockedAchievements: string[]; }

// ================= 炫酷撒花 =================
const fireConfetti = (isSuper = false) => {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;pointer-events:none;z-index:9999';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d')!;
  canvas.width = window.innerWidth; canvas.height = window.innerHeight;
  const particles: any[] = [];
  const colors = isSuper ? ['#f43f5e', '#8b5cf6', '#facc15', '#10b981'] : ['#6366f1', '#ec4899'];
  for (let i = 0; i < (isSuper ? 200 : 50); i++) {
    particles.push({ x: canvas.width / 2, y: canvas.height / 2, vx: (Math.random() - 0.5) * 20, vy: (Math.random() - 0.5) * 20 - 5, size: Math.random() * 8 + 4, color: colors[Math.floor(Math.random() * colors.length)], life: 1, rot: Math.random() * 360, rotSpd: (Math.random() - 0.5) * 10 });
  }
  const animate = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let active = false;
    particles.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += 0.3; p.life -= 0.015; p.rot += p.rotSpd;
      if (p.life > 0) {
        active = true; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot * Math.PI / 180);
        ctx.globalAlpha = p.life; ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size); ctx.restore();
      }
    });
    if (active) requestAnimationFrame(animate); else canvas.remove();
  };
  animate();
};

// ================= 全局 CSS =================
const injectGlobalStyles = () => {
  if (document.getElementById('ios-finance-styles')) return;
  const style = document.createElement('style');
  style.id = 'ios-finance-styles';
  style.innerHTML = `
    :root { --bg: #050505; --card-bg: rgba(30, 30, 35, 0.65); --card-border: rgba(255, 255, 255, 0.08); --text-main: #fff; --text-muted: #a1a1aa; --success: #10b981; --danger: #ef4444; --glass-blur: blur(24px); --radius-lg: 24px; }
    [data-theme="blue"] { --primary: #3b82f6; --bg-glow-1: rgba(59, 130, 246, 0.15); --bg-glow-2: rgba(6, 182, 212, 0.1); --grad: linear-gradient(135deg, #3b82f6, #06b6d4); }
    [data-theme="purple"] { --primary: #6366f1; --bg-glow-1: rgba(79, 70, 229, 0.15); --bg-glow-2: rgba(236, 72, 153, 0.1); --grad: linear-gradient(135deg, #6366f1, #ec4899); }
    [data-theme="green"] { --primary: #10b981; --bg-glow-1: rgba(16, 185, 129, 0.15); --bg-glow-2: rgba(20, 184, 166, 0.1); --grad: linear-gradient(135deg, #10b981, #14b8a6); }
    body { margin: 0; background-color: var(--bg); color: var(--text-main); font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif; -webkit-font-smoothing: antialiased; min-height: 100vh; overflow-x: hidden; }
    body::before { content: ''; position: fixed; inset: 0; z-index: -1; background: radial-gradient(circle at 15% 50%, var(--bg-glow-1), transparent 40%), radial-gradient(circle at 85% 30%, var(--bg-glow-2), transparent 40%); filter: blur(80px); transition: background 0.5s; }
    * { box-sizing: border-box; }
    .glass-card { background: var(--card-bg); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur); border: 1px solid var(--card-border); border-radius: var(--radius-lg); box-shadow: 0 8px 32px 0 rgba(0,0,0,0.3); transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1); }
    .glass-card:hover { background: rgba(45, 45, 50, 0.8); transform: translateY(-4px); }
    .glass-modal { background: rgba(25, 25, 30, 0.85); backdrop-filter: blur(30px); -webkit-backdrop-filter: blur(30px); border: 1px solid rgba(255,255,255,0.1); }
    .btn-primary { background: var(--grad); color: white; border: none; border-radius: 12px; font-weight: 600; cursor: pointer; transition: opacity 0.2s; }
    .btn-glass { background: rgba(255, 255, 255, 0.1); color: white; border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 12px; font-weight: 500; cursor: pointer; transition: background 0.2s; }
    input, select { background: rgba(0, 0, 0, 0.3) !important; border: 1px solid rgba(255, 255, 255, 0.1) !important; color: white !important; border-radius: 12px; padding: 12px 14px; font-size: 1rem; outline: none; }
    ::-webkit-scrollbar { width: 6px; } ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 10px; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    .animate-fade-in { animation: fadeIn 0.4s ease-out forwards; }
    .tab-btn { padding: 8px 16px; border-radius: 12px; font-weight: 600; cursor: pointer; border: none; background: transparent; color: var(--text-muted); transition: all 0.2s; font-size: 0.95rem; }
    .tab-btn.active { background: rgba(255,255,255,0.1); color: white; }
    
    /* 移动端滑出抽屉样式 */
    .cmd-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.7); backdrop-filter: blur(10px); display: flex; z-index: 9999; }
    .cmd-box { width: 100%; max-width: 500px; background: rgba(25, 25, 30, 0.95); border: 1px solid rgba(255,255,255,0.15); display: flex; flex-direction: column; }
    
    /* 电脑端居中，手机端从底部滑出 */
    @media (min-width: 601px) {
      .cmd-overlay { align-items: flex-start; justify-content: center; padding-top: 15vh; }
      .cmd-box { border-radius: 20px; box-shadow: 0 30px 60px rgba(0,0,0,0.6); overflow: hidden; max-height: 60vh; }
    }
    @media (max-width: 600px) {
      .cmd-overlay { align-items: flex-end; }
      .cmd-box { border-radius: 24px 24px 0 0; border-bottom: none; max-height: 80vh; animation: slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      @keyframes slideUp { from { transform: translateY(100%); } to { transform: translateY(0); } }
    }

    .cmd-input { width: 100%; background: transparent !important; border: none !important; border-bottom: 1px solid rgba(255,255,255,0.1) !important; padding: 20px; font-size: 1.1rem; border-radius: 0 !important; }
    .cmd-results { flex: 1; overflow-y: auto; padding: 10px; }
    .cmd-item { padding: 14px 16px; border-radius: 10px; cursor: pointer; display: flex; align-items: center; gap: 12px; color: var(--text-muted); font-size: 1rem; }
    .cmd-item:hover, .cmd-item.selected { background: rgba(255,255,255,0.1); color: white; }

    /* 悬浮魔法按钮 */
    .fab-btn {
      position: fixed; bottom: 30px; right: 30px; width: 56px; height: 56px; border-radius: 28px;
      background: var(--grad); color: white; font-size: 1.5rem; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 10px 25px rgba(0,0,0,0.5); border: none; cursor: pointer; z-index: 900;
      transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    }
    .fab-btn:active { transform: scale(0.9); }
    
    @media (max-width: 600px) { .header-container { flex-direction: column; align-items: flex-start !important; gap: 16px; } .header-actions { width: 100%; justify-content: space-between; } .tab-container { width: 100%; overflow-x: auto; white-space: nowrap; } }
  `;
  document.head.appendChild(style);
};

const CircularProgress = ({ progress, size = 60, strokeWidth = 6, isDanger = false }: any) => {
  const radius = (size - strokeWidth) / 2; const circumference = radius * 2 * Math.PI;
  const offset = circumference - (Math.min(progress, 100) / 100) * circumference;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <defs><linearGradient id={isDanger ? "gradD" : "gradN"}><stop offset="0%" stopColor={isDanger ? "#ef4444" : "var(--primary)"} /><stop offset="100%" stopColor={isDanger ? "#b91c1c" : "#ec4899"} /></linearGradient></defs>
      <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.1)" strokeWidth={strokeWidth} fill="none" />
      <circle cx={size / 2} cy={size / 2} r={radius} stroke={`url(#${isDanger ? 'gradD' : 'gradN'})`} strokeWidth={strokeWidth} fill="none" strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s ease-in-out' }} />
    </svg>
  );
};

const getEstimatedDate = (target: number, saved: number, amount: number, cycle: 'daily' | 'weekly' | 'monthly') => {
  if (saved >= target) return "已完成 ✨"; if (!amount || amount <= 0) return "未设计划";
  const remaining = target - saved; const d = new Date();
  if (cycle === 'monthly') { d.setMonth(d.getMonth() + Math.ceil(remaining / amount)); return `预计 ${d.getFullYear()}年${d.getMonth() + 1}月`; }
  if (cycle === 'weekly') d.setDate(d.getDate() + Math.ceil(remaining / amount) * 7);
  else d.setDate(d.getDate() + Math.ceil(remaining / amount));
  return `预计 ${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`;
};

// ================= 主应用 =================
export default function App() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [bills, setBills] = useState<FixedBill[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [stats, setStats] = useState<UserStats>({ streak: 0, lastActiveDate: '', unlockedAchievements: [] });
  const [settings, setSettings] = useState<AppSettings>({ currency: '¥', hideAmounts: false, animations: true, confirmDelete: true, themeColor: 'purple', budgetResetDay: 1 });

  const [activeTab, setActiveTab] = useState<'goals' | 'budgets' | 'stats'>('goals');
  
  // 魔法控制台状态
  const [isCmdOpen, setIsCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdSelectedIndex, setCmdSelectedIndex] = useState(0);

  const [actionModal, setActionModal] = useState<{ isOpen: boolean; type: 'goal' | 'budget'; mode: 'add' | 'subtract'; id: string; } | null>(null);
  const [actionAmount, setActionAmount] = useState(''); const [actionDate, setActionDate] = useState('');
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);

  useEffect(() => {
    injectGlobalStyles();
    const load = (key: string, setter: any, fallback: any) => {
      const item = localStorage.getItem(key); if (item) { try { setter(JSON.parse(item)); } catch (e) { setter(fallback); } }
    };
    load('ios_finance_goals', setGoals, []); load('ios_finance_budgets', setBudgets, []); load('ios_finance_bills', setBills, []); load('ios_finance_tx', setTransactions, []);
    load('ios_finance_settings', setSettings, { currency: '¥', hideAmounts: false, animations: true, confirmDelete: true, themeColor: 'purple', budgetResetDay: 1 });
    load('ios_finance_stats', setStats, { streak: 0, lastActiveDate: '', unlockedAchievements: [] });

    const today = new Date().toISOString().split('T')[0];
    let currentStats = stats;
    if (stats.lastActiveDate !== today) {
      const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
      const isConsecutive = stats.lastActiveDate === yesterday.toISOString().split('T')[0];
      currentStats = { ...stats, streak: isConsecutive ? stats.streak + 1 : 1, lastActiveDate: today };
      setStats(currentStats); localStorage.setItem('ios_finance_stats', JSON.stringify(currentStats));
    }
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.themeColor);
    localStorage.setItem('ios_finance_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') { e.preventDefault(); setIsCmdOpen(true); setCmdQuery(''); setCmdSelectedIndex(0); }
      if (e.key === 'Escape') setIsCmdOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const commands = [
    { id: 'goals', label: '切换到存钱目标', icon: '🎯', action: () => setActiveTab('goals') },
    { id: 'budgets', label: '切换到预算与订阅', icon: '🛒', action: () => setActiveTab('budgets') },
    { id: 'stats', label: '切换到数据成就', icon: '📊', action: () => setActiveTab('stats') },
    { id: 'theme-purple', label: '主题：暗夜紫', icon: '🎨', action: () => setSettings(s => ({ ...s, themeColor: 'purple' })) },
    { id: 'theme-blue', label: '主题：赛博蓝', icon: '🎨', action: () => setSettings(s => ({ ...s, themeColor: 'blue' })) },
    { id: 'theme-green', label: '主题：翡翠绿', icon: '🎨', action: () => setSettings(s => ({ ...s, themeColor: 'green' })) },
  ];

  const filteredCommands = commands.filter(c => c.label.includes(cmdQuery));
  const executeCommand = (cmd: any) => { cmd.action(); setIsCmdOpen(false); };

  const handleCmdKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setCmdSelectedIndex(prev => (prev + 1) % filteredCommands.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setCmdSelectedIndex(prev => (prev - 1 + filteredCommands.length) % filteredCommands.length); }
    else if (e.key === 'Enter' && filteredCommands.length > 0) { executeCommand(filteredCommands[cmdSelectedIndex]); }
  };

  // 真实数据计算热力图
  const generateHeatmap = () => {
    const data = [];
    const today = new Date();
    for (let i = 364; i >= 0; i--) {
      const d = new Date(today); d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayTxs = transactions.filter(t => new Date(t.date).toISOString().split('T')[0] === dateStr);
      const amount = dayTxs.reduce((sum, t) => sum + Math.abs(t.amount), 0);
      data.push({ date: dateStr, amount });
    }
    return data;
  };
  const heatmapData = generateHeatmap();

  // 真实数据计算近 6 个月趋势
  const getChartData = () => {
    const data = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(); d.setMonth(d.getMonth() - i);
      const mKey = `${d.getFullYear()}-${d.getMonth()}`;
      const monthTxs = transactions.filter(t => {
        const td = new Date(t.date); return `${td.getFullYear()}-${td.getMonth()}` === mKey;
      });
      const income = monthTxs.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
      const expense = Math.abs(monthTxs.filter(t => t.amount < 0).reduce((s, t) => s + t.amount, 0));
      data.push({ name: `${d.getMonth() + 1}月`, income, expense });
    }
    return data;
  };
  const chartData = getChartData();
  const maxChartValue = Math.max(...chartData.map(d => Math.max(d.income, d.expense)), 1000);

  return (
    <div style={{ minHeight: '100vh', padding: '40px 20px', maxWidth: '1000px', margin: '0 auto' }}>
      
      {/* 移动端悬浮魔法按钮 */}
      <button className="fab-btn animate-fade-in" onClick={() => { setIsCmdOpen(true); setCmdQuery(''); setCmdSelectedIndex(0); }}>
        ✨
      </button>

      {/* 极客控制台弹窗（手机底部滑出/电脑居中） */}
      {isCmdOpen && (
        <div className="cmd-overlay animate-fade-in" onClick={() => setIsCmdOpen(false)}>
          <div className="cmd-box" onClick={e => e.stopPropagation()}>
            <input className="cmd-input" placeholder="输入指令 (如: 主题, 预算)..." value={cmdQuery} onChange={e => setCmdQuery(e.target.value)} onKeyDown={handleCmdKeyDown} autoFocus />
            <div className="cmd-results">
              {filteredCommands.map((cmd, idx) => (
                <div key={cmd.id} className={`cmd-item ${idx === cmdSelectedIndex ? 'selected' : ''}`} onClick={() => executeCommand(cmd)}>
                  <span>{cmd.icon}</span> <span>{cmd.label}</span>
                </div>
              ))}
              {filteredCommands.length === 0 && <div style={{ padding: '16px', textAlign: 'center', color: 'var(--text-muted)' }}>未找到指令</div>}
            </div>
          </div>
        </div>
      )}

      <header className="header-container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <div>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, margin: 0, letterSpacing: '-1px' }}>财务中心</h1>
          <p style={{ color: 'var(--text-muted)', margin: '8px 0 0 0', fontSize: '0.95rem' }}>连续打卡 {stats.streak} 天</p>
        </div>
      </header>

      <div className="tab-container" style={{ display: 'flex', gap: '8px', background: 'rgba(255,255,255,0.05)', padding: '6px', borderRadius: '16px', marginBottom: '24px', overflowX: 'auto' }}>
        <button className={`tab-btn ${activeTab === 'goals' ? 'active' : ''}`} onClick={() => setActiveTab('goals')}>🎯 存钱目标</button>
        <button className={`tab-btn ${activeTab === 'budgets' ? 'active' : ''}`} onClick={() => setActiveTab('budgets')}>🛒 预算与订阅</button>
        <button className={`tab-btn ${activeTab === 'stats' ? 'active' : ''}`} onClick={() => setActiveTab('stats')}>📊 数据成就</button>
      </div>

      {/* ================= 数据与成就 ================= */}
      {activeTab === 'stats' && (
        <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* 炫酷热力图 */}
          <div className="glass-card" style={{ padding: '24px', overflowX: 'auto' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: '1.1rem' }}>🟩 近一年资金活跃度</h3>
            <div style={{ display: 'grid', gridTemplateRows: 'repeat(7, 12px)', gridAutoFlow: 'column', gap: '4px', width: 'max-content' }}>
              {heatmapData.map((d, i) => {
                let bg = 'rgba(255,255,255,0.05)';
                if (d.amount > 0 && d.amount <= 100) bg = 'rgba(99, 102, 241, 0.4)';
                else if (d.amount > 100 && d.amount <= 500) bg = 'rgba(99, 102, 241, 0.7)';
                else if (d.amount > 500) bg = 'rgba(99, 102, 241, 1)';
                return <div key={i} title={`${d.date}: ${d.amount}元`} style={{ width: '12px', height: '12px', borderRadius: '2px', background: bg, transition: 'background 0.3s' }} />;
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '4px', marginTop: '12px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              少 <div style={{ width: '10px', height: '10px', background: 'rgba(255,255,255,0.05)', borderRadius: '2px' }} />
              <div style={{ width: '10px', height: '10px', background: 'rgba(99, 102, 241, 0.4)', borderRadius: '2px' }} />
              <div style={{ width: '10px', height: '10px', background: 'rgba(99, 102, 241, 0.7)', borderRadius: '2px' }} />
              <div style={{ width: '10px', height: '10px', background: 'rgba(99, 102, 241, 1)', borderRadius: '2px' }} /> 多
            </div>
          </div>

          {/* 真实数据柱状图 */}
          <div className="glass-card" style={{ padding: '24px' }}>
            <h3 style={{ margin: '0 0 20px', fontSize: '1.1rem' }}>📊 近 6 个月收支趋势</h3>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-around', height: '150px', paddingBottom: '20px', borderBottom: '1px solid var(--card-border)' }}>
              {chartData.map((d, i) => {
                const hInc = (d.income / maxChartValue) * 100; const hExp = (d.expense / maxChartValue) * 100;
                return (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', width: '30px' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: '100px' }}>
                      <div style={{ width: '10px', height: `${hInc}%`, background: 'var(--primary)', borderRadius: '4px 4px 0 0', transition: 'height 1s ease' }} title={`存入: ${d.income}`} />
                      <div style={{ width: '10px', height: `${hExp}%`, background: 'var(--danger)', borderRadius: '4px 4px 0 0', transition: 'height 1s ease' }} title={`花销: ${d.expense}`} />
                    </div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{d.name}</span>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '16px', fontSize: '0.85rem' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{ width: '10px', height: '10px', background: 'var(--primary)', borderRadius: '50%' }}/> 存入</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><div style={{ width: '10px', height: '10px', background: 'var(--danger)', borderRadius: '50%' }}/> 花销</span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
