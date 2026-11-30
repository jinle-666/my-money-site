import { useState, useEffect, useRef } from 'react';

// ================= 类型定义 =================
interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  monthlySave: number;
  createdAt: number;
}

interface Transaction {
  id: string;
  goalId: string;
  goalName: string;
  amount: number;
  date: number;
}

interface AppSettings {
  currency: '¥' | '$' | '€';
  hideAmounts: boolean;
  animations: boolean;
  confirmDelete: boolean;
  aiApiKey: string;
}

// 聊天消息类型
interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

// ================= iOS 高级质感全局 CSS =================
const injectGlobalStyles = () => {
  if (document.getElementById('ios-finance-styles')) return;
  const style = document.createElement('style');
  style.id = 'ios-finance-styles';
  style.innerHTML = `
    :root {
      --bg: #050505;
      --bg-glow-1: rgba(79, 70, 229, 0.15);
      --bg-glow-2: rgba(236, 72, 153, 0.1);
      --card-bg: rgba(30, 30, 35, 0.65);
      --card-border: rgba(255, 255, 255, 0.08);
      --card-hover: rgba(45, 45, 50, 0.8);
      --text-main: #ffffff;
      --text-muted: #a1a1aa;
      --primary: #6366f1;
      --primary-hover: #818cf8;
      --success: #10b981;
      --danger: #ef4444;
      --glass-blur: blur(24px);
      --radius-lg: 24px;
      --radius-md: 16px;
    }

    body {
      margin: 0; background-color: var(--bg); color: var(--text-main);
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;
      -webkit-font-smoothing: antialiased; min-height: 100vh; overflow-x: hidden;
    }

    body::before {
      content: ''; position: fixed; top: 0; left: 0; width: 100vw; height: 100vh; z-index: -1;
      background: radial-gradient(circle at 15% 50%, var(--bg-glow-1), transparent 40%),
                  radial-gradient(circle at 85% 30%, var(--bg-glow-2), transparent 40%);
      filter: blur(80px); pointer-events: none;
    }

    * { box-sizing: border-box; }
    
    .glass-card {
      background: var(--card-bg); backdrop-filter: var(--glass-blur); -webkit-backdrop-filter: var(--glass-blur);
      border: 1px solid var(--card-border); border-radius: var(--radius-lg);
      box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.3); transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
    }

    .glass-card:hover {
      background: var(--card-hover); border-color: rgba(255, 255, 255, 0.15);
      transform: translateY(-4px); box-shadow: 0 12px 40px 0 rgba(0, 0, 0, 0.4);
    }

    .glass-modal {
      background: rgba(25, 25, 30, 0.85); backdrop-filter: blur(30px); -webkit-backdrop-filter: blur(30px);
      border: 1px solid rgba(255, 255, 255, 0.1); box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
    }

    .btn-primary {
      background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; border: none;
      border-radius: 12px; font-weight: 600; cursor: pointer; transition: opacity 0.2s;
    }
    .btn-primary:active { transform: scale(0.97); }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

    .btn-glass {
      background: rgba(255, 255, 255, 0.1); color: white; border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 12px; font-weight: 500; cursor: pointer; transition: background 0.2s;
    }
    .btn-glass:hover { background: rgba(255, 255, 255, 0.15); }

    input {
      background: rgba(0, 0, 0, 0.3) !important; border: 1px solid rgba(255, 255, 255, 0.1) !important;
      color: white !important; border-radius: 12px; padding: 14px 16px; font-size: 1rem;
      outline: none; transition: border 0.2s;
    }
    input:focus { border-color: var(--primary) !important; }
    input::placeholder { color: rgba(255, 255, 255, 0.3); }

    ::-webkit-scrollbar { width: 6px; }
    ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 10px; }

    @keyframes slideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
    .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
    
    @keyframes popIn { from { transform: scale(0.9); opacity: 0; } to { transform: scale(1); opacity: 1; } }
    .animate-pop-in { animation: popIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
    
    @keyframes aiTyping { from { opacity: 0.3; } to { opacity: 1; } }
    .ai-typing { animation: aiTyping 1s infinite alternate; }
  `;
  document.head.appendChild(style);
};

// ================= 环形进度条 =================
const CircularProgress = ({ progress, size = 60, strokeWidth = 6 }: any) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <defs>
        <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={radius} stroke="rgba(255,255,255,0.1)" strokeWidth={strokeWidth} fill="none" />
      <circle cx={size / 2} cy={size / 2} r={radius} stroke="url(#grad)" strokeWidth={strokeWidth} fill="none" 
        strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s ease-in-out' }} />
    </svg>
  );
};

const calculateTimeToGoal = (target: number, saved: number, monthly: number) => {
  if (saved >= target) return "已完成 ✨";
  if (!monthly || monthly <= 0) return null;
  const totalMonths = Math.ceil((target - saved) / monthly);
  if (totalMonths < 12) return `${totalMonths} 个月`;
  return `${Math.floor(totalMonths / 12)} 年 ${totalMonths % 12} 个月`;
};

// ================= 主应用 =================
export default function App() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    currency: '¥', hideAmounts: false, animations: true, confirmDelete: true, aiApiKey: ''
  });

  // 弹窗状态
  const [showSettings, setShowSettings] = useState(false);
  const [showLedger, setShowLedger] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null);
  const [depositGoalId, setDepositGoalId] = useState<string | null>(null);
  const [depositMode, setDepositMode] = useState<'add' | 'subtract'>('add');

  // 表单状态
  const [depositAmount, setDepositAmount] = useState('');
  const [formData, setFormData] = useState({ name: '', target: '', monthly: '' });
  const [editForm, setEditForm] = useState({ target: '', monthly: '' });

  // ====== AI 聊天状态 ======
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isAiReplying, setIsAiReplying] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    injectGlobalStyles();
    const load = (key: string, setter: any, fallback: any) => {
      const item = localStorage.getItem(key);
      if (item) { try { setter(JSON.parse(item)); } catch (e) { setter(fallback); } }
    };
    load('ios_finance_goals', setGoals, []);
    load('ios_finance_tx', setTransactions, []);
    load('ios_finance_settings', setSettings, { currency: '¥', hideAmounts: false, animations: true, confirmDelete: true, aiApiKey: '' });
  }, []);

  // 自动滚动到聊天底部
  useEffect(() => {
    if (isChatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isChatOpen, isAiReplying]);

  const saveGoals = (newGoals: Goal[]) => { setGoals(newGoals); localStorage.setItem('ios_finance_goals', JSON.stringify(newGoals)); };
  const saveTx = (newTx: Transaction[]) => { setTransactions(newTx); localStorage.setItem('ios_finance_tx', JSON.stringify(newTx)); };
  const saveSettings = (newSet: AppSettings) => { setSettings(newSet); localStorage.setItem('ios_finance_settings', JSON.stringify(newSet)); };

  const handleAddGoal = () => {
    if (!formData.name || !formData.target) return;
    const newGoal: Goal = {
      id: Date.now().toString(), name: formData.name, targetAmount: Number(formData.target),
      savedAmount: 0, monthlySave: Number(formData.monthly) || 0, createdAt: Date.now(),
    };
    saveGoals([...goals, newGoal]);
    setFormData({ name: '', target: '', monthly: '' });
    setIsAddModalOpen(false);
  };

  const handleDeleteGoal = (id: string) => {
    if (settings.confirmDelete && !window.confirm('确定删除该目标？相关的流水记录将保留在总账本中。')) return;
    saveGoals(goals.filter(g => g.id !== id));
    setActiveGoalId(null);
  };

  const executeTransaction = () => {
    if (!depositAmount || isNaN(Number(depositAmount)) || !depositGoalId) return;
    const amount = Number(depositAmount) * (depositMode === 'add' ? 1 : -1);
    const goal = goals.find(g => g.id === depositGoalId);
    if (goal) {
      const newSaved = Math.max(0, goal.savedAmount + amount);
      const actualChange = newSaved - goal.savedAmount;
      if (actualChange !== 0) {
        saveGoals(goals.map(g => g.id === depositGoalId ? { ...g, savedAmount: newSaved } : g));
        const newTx: Transaction = { id: Date.now().toString(), goalId: goal.id, goalName: goal.name, amount: actualChange, date: Date.now() };
        saveTx([newTx, ...transactions]);
      }
    }
    setDepositAmount(''); setDepositGoalId(null);
  };

  const handleUpdateGoalConfig = () => {
    if (!activeGoalId) return;
    saveGoals(goals.map(g => g.id === activeGoalId ? { ...g, targetAmount: Number(editForm.target) || g.targetAmount, monthlySave: Number(editForm.monthly) || 0 } : g));
    alert('目标配置已更新');
  };

  const formatMoney = (amount: number) => settings.hideAmounts ? '***' : `${settings.currency} ${Math.abs(amount).toLocaleString()}`;

  const exportData = () => {
    const data = { goals, transactions, settings };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `finance_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
  };

  const importData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.goals) saveGoals(parsed.goals);
        if (parsed.transactions) saveTx(parsed.transactions);
        if (parsed.settings) saveSettings(parsed.settings);
        alert('数据导入成功！');
      } catch (err) { alert('导入失败，文件格式错误。'); }
    };
    reader.readAsText(file);
  };

  // ================= AI 聊天核心逻辑 =================
  const sendMessage = async (text: string) => {
    if (!text.trim()) return;

    if (!settings.aiApiKey) {
      alert('请先在右上角【设置】中填入你的 Gemini API Key！');
      setShowSettings(true);
      return;
    }

    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text };
    const newMessages = [...chatMessages, userMsg];
    setChatMessages(newMessages);
    setChatInput('');
    setIsAiReplying(true);

    // 构建当前财务上下文
    const totalSaved = goals.reduce((acc, g) => acc + g.savedAmount, 0);
    const goalsSummary = goals.map(g => `${g.name}(已存${g.savedAmount}/目标${g.targetAmount}，每月存${g.monthlySave})`).join('； ');
    const contextPrompt = `[系统提示：你是极简、专业且温和的财务顾问。以下是我的实时财务数据：总存款 ${totalSaved} 元；目标列表：${goalsSummary || '暂无'}。请结合这些真实数据回答我的问题，字数控制在 150 字以内，语言要自然有温度。]`;

    // 将历史记录转换成 Gemini 的格式，并在第一句话注入系统提示
    const contents = newMessages.map((msg, idx) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: idx === 0 ? `${contextPrompt}\n用户说：${msg.text}` : msg.text }]
    }));

    try {
      // ⚠️ 注意这里：已经替换为目前支持的 gemini-2.0-flash 模型
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${settings.aiApiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 300 }
        })
      });

      const data = await response.json();
      if (data.error) throw new Error(data.error.message || 'API调用失败');

      const aiText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (aiText) {
        setChatMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: aiText.trim() }]);
      } else {
        throw new Error('AI 没有返回内容');
      }
    } catch (error: any) {
      setChatMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: `❌ 出错啦：${error.message}` }]);
    } finally {
      setIsAiReplying(false);
    }
  };

  const handleQuickAsk = (prompt: string) => {
    sendMessage(prompt);
  };

  const activeGoal = goals.find(g => g.id === activeGoalId);
  const activeGoalTxs = transactions.filter(tx => tx.goalId === activeGoalId);

  return (
    <div style={{ minHeight: '100vh', padding: '40px 20px', maxWidth: '1000px', margin: '0 auto' }}>
      
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '40px' }}>
        <div>
          <h1 style={{ fontSize: '2.5rem', fontWeight: 800, margin: 0, letterSpacing: '-1px' }}>财务中心</h1>
          <p style={{ color: 'var(--text-muted)', margin: '8px 0 0 0', fontSize: '1rem' }}>极简 · 优雅 · AI 赋能</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn-glass" style={{ padding: '10px 16px' }} onClick={() => setShowLedger(true)}>📖 总流水</button>
          <button className="btn-glass" style={{ padding: '10px', width: '44px' }} onClick={() => saveSettings({ ...settings, hideAmounts: !settings.hideAmounts })}>
            {settings.hideAmounts ? '🙈' : '👁️'}
          </button>
          <button className="btn-glass" style={{ padding: '10px', width: '44px' }} onClick={() => setShowSettings(true)}>⚙️</button>
          <button className="btn-primary" style={{ padding: '10px 20px' }} onClick={() => setIsAddModalOpen(true)}>+ 新建目标</button>
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
        {goals.map(goal => {
          const progress = Math.min((goal.savedAmount / goal.targetAmount) * 100, 100);
          const isComplete = goal.savedAmount >= goal.targetAmount;
          return (
            <div key={goal.id} className="glass-card" style={{ padding: '24px', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}
              onClick={() => { setActiveGoalId(goal.id); setEditForm({ target: goal.targetAmount.toString(), monthly: goal.monthlySave.toString() }); }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 600 }}>{goal.name}</h3>
                  <p style={{ margin: '6px 0 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    {isComplete ? '已达成 ✨' : (calculateTimeToGoal(goal.targetAmount, goal.savedAmount, goal.monthlySave) || '未设目标')}
                  </p>
                </div>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <CircularProgress progress={progress} />
                  <span style={{ position: 'absolute', fontSize: '0.8rem', fontWeight: 800 }}>{progress.toFixed(0)}%</span>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 'auto' }}>
                <div>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>已存</p>
                  <p style={{ margin: 0, fontSize: '1.4rem', fontWeight: 700 }}>{formatMoney(goal.savedAmount)}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '4px' }}>目标</p>
                  <p style={{ margin: 0, fontSize: '1rem', fontWeight: 500 }}>{formatMoney(goal.targetAmount)}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {goals.length === 0 && (
        <div style={{ textAlign: 'center', padding: '100px 20px', color: 'var(--text-muted)' }}>
          <p style={{ fontSize: '3rem', marginBottom: '20px' }}>💎</p>
          <p>还没有目标，点击右上角新建一个吧</p>
        </div>
      )}

      {/* ================= 悬浮 AI 聊天室 ================= */}
      {/* 悬浮按钮 */}
      {!isChatOpen && (
        <button
          onClick={() => setIsChatOpen(true)}
          className="animate-pop-in"
          style={{
            position: 'fixed', bottom: '30px', right: '30px', zIndex: 999,
            width: '60px', height: '60px', borderRadius: '30px',
            background: 'linear-gradient(135deg, #a855f7, #ec4899)',
            border: 'none', color: 'white', fontSize: '1.8rem',
            boxShadow: '0 10px 25px -5px rgba(236, 72, 153, 0.5)',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}
        >
          🤖
        </button>
      )}

      {/* 聊天窗口 */}
      {isChatOpen && (
        <div 
          className="glass-modal animate-slide-up"
          style={{
            position: 'fixed', bottom: '30px', right: '30px', zIndex: 1000,
            width: '360px', height: '550px', maxHeight: '80vh',
            display: 'flex', flexDirection: 'column', borderRadius: '24px',
            overflow: 'hidden', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.8)'
          }}
        >
          {/* 聊天头部 */}
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.2rem' }}>🤖</span>
              <span style={{ fontWeight: 600 }}>AI 财务顾问</span>
            </div>
            <button onClick={() => setIsChatOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
          </div>

          {/* 聊天记录区 */}
          <div style={{ flex: 1, overflowY: 'auto', padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {chatMessages.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', marginTop: '20px' }}>
                <p>你好！我是你的专属 AI 财务顾问。</p>
                <p style={{ fontSize: '0.9rem' }}>我已经读取了你的目标数据，你可以问我：</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginTop: '16px' }}>
                  <button onClick={() => handleQuickAsk('帮我分析下目前的理财进度，给点建议。')} className="btn-glass" style={{ padding: '8px 12px', fontSize: '0.85rem' }}>分析我的进度</button>
                  <button onClick={() => handleQuickAsk('我想早点买下目标里的东西，有什么建议？')} className="btn-glass" style={{ padding: '8px 12px', fontSize: '0.85rem' }}>如何加速存钱</button>
                  <button onClick={() => handleQuickAsk('帮我算算，如果每个月少存一点，会有什么影响？')} className="btn-glass" style={{ padding: '8px 12px', fontSize: '0.85rem' }}>调整存款计划</button>
                </div>
              </div>
            )}
            
            {chatMessages.map((msg) => (
              <div key={msg.id} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  maxWidth: '85%', padding: '12px 16px', borderRadius: '16px', fontSize: '0.95rem', lineHeight: '1.5',
                  background: msg.role === 'user' ? 'var(--primary)' : 'rgba(255,255,255,0.08)',
                  color: 'white',
                  borderBottomRightRadius: msg.role === 'user' ? '4px' : '16px',
                  borderBottomLeftRadius: msg.role === 'model' ? '4px' : '16px',
                }}>
                  {msg.text}
                </div>
              </div>
            ))}
            
            {isAiReplying && (
              <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                <div className="ai-typing" style={{ padding: '12px 16px', borderRadius: '16px', background: 'rgba(255,255,255,0.08)', fontSize: '0.95rem', color: 'var(--text-muted)' }}>
                  思考中...
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* 输入区 */}
          <div style={{ padding: '16px', borderTop: '1px solid var(--card-border)', background: 'rgba(0,0,0,0.2)' }}>
            <form 
              onSubmit={(e) => { e.preventDefault(); sendMessage(chatInput); }}
              style={{ display: 'flex', gap: '8px' }}
            >
              <input 
                type="text" 
                placeholder="问我任何理财问题..." 
                value={chatInput} 
                onChange={e => setChatInput(e.target.value)}
                disabled={isAiReplying}
                style={{ flex: 1, padding: '12px', fontSize: '0.95rem', borderRadius: '20px' }}
              />
              <button 
                type="submit" 
                className="btn-primary" 
                disabled={!chatInput.trim() || isAiReplying}
                style={{ width: '44px', height: '44px', borderRadius: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}
              >
                ↑
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ================= 详情页 ================= */}
      {activeGoal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'var(--bg)', display: 'flex', flexDirection: 'column' }} className="animate-slide-up">
          <div style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--card-border)' }}>
            <button onClick={() => setActiveGoalId(null)} style={{ background: 'none', border: 'none', color: 'var(--text-main)', fontSize: '1.2rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}><span>←</span> 返回</button>
            <button onClick={() => handleDeleteGoal(activeGoal.id)} style={{ background: 'none', border: 'none', color: 'var(--danger)', cursor: 'pointer' }}>删除目标</button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', padding: '40px 20px', maxWidth: '800px', margin: '0 auto', width: '100%' }}>
            <div style={{ textAlign: 'center', marginBottom: '40px' }}>
              <h2 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '10px' }}>{activeGoal.name}</h2>
              <div style={{ display: 'inline-flex', gap: '20px', alignItems: 'baseline' }}>
                <span style={{ fontSize: '3rem', fontWeight: 700, color: 'var(--primary)' }}>{formatMoney(activeGoal.savedAmount)}</span>
                <span style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>/ {formatMoney(activeGoal.targetAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '20px' }}>
                <CircularProgress progress={Math.min((activeGoal.savedAmount / activeGoal.targetAmount) * 100, 100)} size={100} strokeWidth={8} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '40px' }}>
              <button className="btn-primary" style={{ flex: 1, padding: '16px', fontSize: '1.1rem' }} onClick={() => { setDepositGoalId(activeGoal.id); setDepositMode('add'); }}>💰 存入一笔</button>
              <button className="btn-glass" style={{ flex: 1, padding: '16px', fontSize: '1.1rem' }} onClick={() => { setDepositGoalId(activeGoal.id); setDepositMode('subtract'); }}>💸 扣减金额</button>
            </div>
            <div className="glass-card" style={{ padding: '24px', marginBottom: '40px' }}>
              <h3 style={{ margin: '0 0 20px 0', fontSize: '1.1rem' }}>⚙️ 目标配置</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>总金额目标</label>
                  <input type="number" value={editForm.target} onChange={e => setEditForm({ ...editForm, target: e.target.value })} style={{ width: '100%' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '8px' }}>每月计划存入</label>
                  <input type="number" value={editForm.monthly} onChange={e => setEditForm({ ...editForm, monthly: e.target.value })} style={{ width: '100%' }} />
                </div>
              </div>
              <div style={{ marginTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.9rem', color: 'var(--primary)' }}>⏱️ 预计达成：{calculateTimeToGoal(Number(editForm.target), activeGoal.savedAmount, Number(editForm.monthly)) || '未设置'}</span>
                <button className="btn-primary" style={{ padding: '10px 20px' }} onClick={handleUpdateGoalConfig}>保存修改</button>
              </div>
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '20px' }}>📝 该目标流水记录</h3>
            {activeGoalTxs.length === 0 ? <p style={{ color: 'var(--text-muted)' }}>暂无记录，存一笔试试吧。</p> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {activeGoalTxs.map(tx => (
                  <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px' }}>
                    <div>
                      <div style={{ fontWeight: 500, color: tx.amount > 0 ? 'var(--text-main)' : 'var(--danger)' }}>{tx.amount > 0 ? '存入' : '扣除'}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(tx.date).toLocaleString()}</div>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '1.1rem', color: tx.amount > 0 ? 'var(--success)' : 'var(--danger)' }}>{tx.amount > 0 ? '+' : '-'}{formatMoney(tx.amount)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= 设置 ================= */}
      {showSettings && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', justifyContent: 'flex-end', zIndex: 1000 }} className="animate-fade-in">
          <div className="glass-modal" style={{ width: '100%', maxWidth: '400px', height: '100%', padding: '32px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '32px' }}>
              <h2 style={{ margin: 0 }}>⚙️ 设置</h2>
              <button onClick={() => setShowSettings(false)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '1.5rem', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              <div>
                <h3 style={{ fontSize: '1rem', marginBottom: '12px', color: 'var(--text-muted)' }}>AI 助手配置</h3>
                <input 
                  type="password" 
                  placeholder="填入 Gemini API Key" 
                  value={settings.aiApiKey} 
                  onChange={e => saveSettings({ ...settings, aiApiKey: e.target.value })} 
                  style={{ width: '100%' }} 
                />
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '8px' }}>Key 仅保存在你的本地浏览器，用于免费调用 Google AI 分析你的财务数据。</p>
              </div>
              
              <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--card-border)' }}>
                <h3 style={{ fontSize: '1rem', marginBottom: '12px', color: 'var(--text-muted)' }}>偏好设置</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid var(--card-border)' }}>
                  <span>隐藏金额 (隐私模式)</span>
                  <input type="checkbox" checked={settings.hideAmounts} onChange={e => saveSettings({ ...settings, hideAmounts: e.target.checked })} style={{ width: '20px', height: '20px', accentColor: 'var(--primary)' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0' }}>
                  <span>删除前二次确认</span>
                  <input type="checkbox" checked={settings.confirmDelete} onChange={e => saveSettings({ ...settings, confirmDelete: e.target.checked })} style={{ width: '20px', height: '20px', accentColor: 'var(--primary)' }} />
                </div>
              </div>

              <div style={{ marginTop: '20px', paddingTop: '20px', borderTop: '1px solid var(--card-border)' }}>
                <h3 style={{ fontSize: '1rem', marginBottom: '12px', color: 'var(--danger)' }}>数据管理</h3>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button className="btn-glass" style={{ flex: 1, padding: '10px' }} onClick={exportData}>📤 备份</button>
                  <button className="btn-glass" style={{ flex: 1, padding: '10px' }} onClick={() => fileInputRef.current?.click()}>📥 导入</button>
                </div>
                <input type="file" accept=".json" ref={fileInputRef} onChange={importData} style={{ display: 'none' }} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 总流水 ================= */}
      {showLedger && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} className="animate-fade-in">
          <div className="glass-modal" style={{ width: '90%', maxWidth: '500px', maxHeight: '80vh', borderRadius: '24px', display: 'flex', flexDirection: 'column' }}>
            <div style={{ padding: '24px', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem' }}>📖 全局流水</h2>
              <button onClick={() => setShowLedger(false)} style={{ background: 'none', border: 'none', color: 'white', fontSize: '1.2rem', cursor: 'pointer' }}>✕</button>
            </div>
            <div style={{ padding: '24px', overflowY: 'auto', flex: 1 }}>
              {transactions.length === 0 ? <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>还没有任何流水</p> : 
                transactions.map(tx => (
                  <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '16px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                    <div>
                      <div style={{ fontWeight: 500 }}>{tx.goalName}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{new Date(tx.date).toLocaleString()}</div>
                    </div>
                    <div style={{ fontWeight: 600, color: tx.amount > 0 ? 'var(--success)' : 'var(--danger)' }}>{tx.amount > 0 ? '+' : '-'}{formatMoney(tx.amount)}</div>
                  </div>
                ))
              }
            </div>
          </div>
        </div>
      )}

      {/* ================= 新建目标 ================= */}
      {isAddModalOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} className="animate-fade-in">
          <div className="glass-modal" style={{ width: '90%', maxWidth: '400px', padding: '32px', borderRadius: '24px' }}>
            <h2 style={{ margin: '0 0 24px 0' }}>✨ 新建目标</h2>
            <input style={{ width: '100%', marginBottom: '16px' }} placeholder="目标名称 (如: 换新电脑)" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '16px' }} type="number" placeholder="目标金额" value={formData.target} onChange={e => setFormData({ ...formData, target: e.target.value })} />
            <input style={{ width: '100%', marginBottom: '24px' }} type="number" placeholder="每月计划存 (可选)" value={formData.monthly} onChange={e => setFormData({ ...formData, monthly: e.target.value })} />
            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '14px' }} onClick={() => setIsAddModalOpen(false)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '14px' }} onClick={handleAddGoal}>确认创建</button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 存入/扣减 ================= */}
      {depositGoalId && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(10px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }} className="animate-fade-in">
          <div className="glass-modal" style={{ width: '90%', maxWidth: '320px', padding: '32px', borderRadius: '24px' }}>
            <h2 style={{ margin: '0 0 24px 0', fontSize: '1.2rem' }}>{depositMode === 'add' ? '💰 存入金额' : '💸 扣减金额'}</h2>
            <input style={{ width: '100%', marginBottom: '24px', fontSize: '1.2rem', textAlign: 'center' }} type="number" placeholder="0.00" value={depositAmount} onChange={e => setDepositAmount(e.target.value)} autoFocus />
            <div style={{ display: 'flex', gap: '12px' }}>
              <button className="btn-glass" style={{ flex: 1, padding: '14px' }} onClick={() => setDepositGoalId(null)}>取消</button>
              <button className="btn-primary" style={{ flex: 1, padding: '14px', background: depositMode === 'add' ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #ef4444, #b91c1c)' }} onClick={executeTransaction}>确认{depositMode === 'add' ? '存入' : '扣除'}</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
