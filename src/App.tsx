import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { dimport { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Goal } from './db';

// iOS 系统标准色板
const iosColors = {
  blue: '#007AFF',      // iOS 系统蓝
  green: '#34C759',     // iOS 系统绿
  red: '#FF3B30',       // iOS 系统红
  orange: '#FF9500',    // iOS 系统橙
  bg: '#F2F2F7',        // iOS 浅灰背景
  card: '#FFFFFF',      // 卡片纯白
  textPrimary: '#000000',
  textSecondary: '#8E8E93',
  inputBg: '#F2F2F7',
};

function App() {
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalMonthly, setNewGoalMonthly] = useState('');

  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('餐饮');
  const [expenseNote, setExpenseNote] = useState('');

  const goals = useLiveQuery(() => db.goals.toArray());
  const deposits = useLiveQuery(() => db.deposits.toArray());
  const expenses = useLiveQuery(() => db.expenses.toArray());

  if (!goals || !deposits || !expenses) return <div style={{ padding: 50, textAlign: 'center', color: iosColors.textSecondary }}>载入中...</div>;

  const totalSaved = deposits.reduce((s, d) => s + d.amount, 0);
  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);

  // 添加目标
  async function addGoal() {
    if (!newGoalName || !newGoalTarget) return alert('请填写目标和金额');
    await db.goals.add({
      name: newGoalName,
      targetAmount: Number(newGoalTarget),
      monthlyPlan: Number(newGoalMonthly) || 0,
      status: 'active',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setNewGoalName(''); setNewGoalTarget(''); setNewGoalMonthly('');
  }

  // 存入一笔钱
  async function addDeposit(goalId: number, amountStr: string) {
    if (!amountStr) return;
    await db.deposits.add({
      goalId: goalId,
      amount: Number(amountStr),
      date: new Date().toISOString().slice(0, 10),
    });
  }

  // 记录一笔支出
  async function addExpense() {
    if (!expenseAmount) return alert('请输入支出金额');
    await db.expenses.add({
      amount: Number(expenseAmount),
      category: expenseCategory,
      note: expenseNote,
      date: new Date().toISOString().slice(0, 10),
    });
    setExpenseAmount(''); setExpenseNote('');
  }

  // 删除目标
  async function deleteGoal(id: number) {
    if(window.confirm('确定要删除这个目标吗？')) {
      await db.goals.delete(id);
      await db.deposits.where('goalId').equals(id).delete();
    }
  }

  return (
    <div style={{ backgroundColor: iosColors.bg, minHeight: '100vh', padding: '30px 16px', fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif' }}>
      <style>{`
        * { box-sizing: border-box; }
        .ios-card {
          background: ${iosColors.card};
          border-radius: 20px;
          padding: 20px;
          margin-bottom: 20px;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.04);
        }
        .ios-input {
          width: 100%;
          background: ${iosColors.inputBg};
          border: none;
          border-radius: 12px;
          padding: 12px 16px;
          font-size: 16px;
          color: ${iosColors.textPrimary};
          outline: none;
          margin-bottom: 12px;
          transition: all 0.2s;
        }
        .ios-input:focus {
          background: #E5E5EA;
        }
        .ios-btn {
          width: 100%;
          padding: 14px;
          border-radius: 14px;
          border: none;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.2s;
        }
        .ios-btn:active { opacity: 0.7; }
        .ios-btn-blue { background: ${iosColors.blue}; color: white; }
        .ios-btn-red { background: ${iosColors.red}15; color: ${iosColors.red}; }
        
        .title-large {
          font-size: 34px;
          font-weight: 700;
          letter-spacing: -0.5px;
          margin: 0 0 20px 8px;
          color: ${iosColors.textPrimary};
        }
        .section-title {
          font-size: 20px;
          font-weight: 600;
          margin: 0 0 12px 8px;
          color: ${iosColors.textPrimary};
        }
      `}</style>

      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        
        <h1 className="title-large">财务</h1>

        {/* 顶部数据总览 (类似 Apple Wallet 卡片) */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
          <div style={{ flex: 1, background: 'linear-gradient(135deg, #007AFF, #00C6FF)', borderRadius: 20, padding: 20, color: 'white', boxShadow: '0 8px 20px rgba(0,122,255,0.2)' }}>
            <div style={{ fontSize: 13, opacity: 0.8, fontWeight: 500, marginBottom: 8 }}>总存款</div>
            <div style={{ fontSize: 28, fontWeight: 700 }}>¥ {totalSaved}</div>
          </div>
          <div style={{ flex: 1, background: '#FFFFFF', borderRadius: 20, padding: 20, boxShadow: '0 4px 14px rgba(0,0,0,0.04)' }}>
            <div style={{ fontSize: 13, color: iosColors.textSecondary, fontWeight: 500, marginBottom: 8 }}>总支出</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: iosColors.textPrimary }}>¥ {totalExpense}</div>
          </div>
        </div>

        {/* 目标列表 */}
        <div className="section-title">储蓄目标</div>
        {goals.map((g: Goal) => {
          const saved = deposits.filter(d => d.goalId === g.id).reduce((sum, d) => sum + d.amount, 0);
          const remaining = Math.max(0, g.targetAmount - saved);
          const progress = Math.min(100, (saved / g.targetAmount) * 100);
          const monthsText = remaining <= 0 ? "已达成" : (g.monthlyPlan > 0 ? `${Math.ceil(remaining / g.monthlyPlan)} 个月` : "未设");

          return (
            <div key={g.id} className="ios-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ fontSize: 18, fontWeight: 600 }}>{g.name}</div>
                <button onClick={() => deleteGoal(g.id!)} style={{ background: 'none', border: 'none', color: iosColors.textSecondary, fontSize: 14, cursor: 'pointer' }}>删除</button>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: iosColors.textSecondary, marginBottom: 12 }}>
                <span>目标: ¥{g.targetAmount}</span>
                <span style={{ color: progress >= 100 ? iosColors.green : iosColors.blue }}>进度: {progress.toFixed(1)}%</span>
              </div>

              {/* iOS 风格进度条 */}
              <div style={{ background: '#E5E5EA', height: 8, borderRadius: 4, marginBottom: 16 }}>
                <div style={{ width: `${progress}%`, background: progress >= 100 ? iosColors.green : iosColors.blue, height: '100%', borderRadius: 4, transition: 'width 0.4s ease' }} />
              </div>

              <div style={{ fontSize: 13, color: iosColors.textSecondary, marginBottom: 12 }}>
                还需 ¥{remaining} · 按计划约 {monthsText}
              </div>
              
              <div style={{ display: 'flex', gap: 10 }}>
                <input type="number" placeholder="存入金额" className="ios-input" style={{ marginBottom: 0, flex: 1 }} onKeyDown={(e: any) => {
                  if(e.key === 'Enter') { addDeposit(g.id!, e.target.value); e.target.value = ''; }
                }} />
                <button className="ios-btn ios-btn-blue" style={{ width: 'auto', padding: '0 20px' }} onClick={(e: any) => {
                  const input = e.target.previousSibling;
                  addDeposit(g.id!, input.value); input.value = '';
                }}>存入</button>
              </div>
            </div>
          );
        })}

        {/* 添加目标 (折叠在最后，保持首页简洁) */}
        <div className="section-title" style={{ marginTop: 32 }}>添加新目标</div>
        <div className="ios-card">
          <input placeholder="名称 (例如：MacBook Pro)" className="ios-input" value={newGoalName} onChange={e => setNewGoalName(e.target.value)} />
          <input placeholder="目标金额" type="number" className="ios-input" value={newGoalTarget} onChange={e => setNewGoalTarget(e.target.value)} />
          <input placeholder="每月计划存 (可选)" type="number" className="ios-input" value={newGoalMonthly} onChange={e => setNewGoalMonthly(e.target.value)} />
          <button className="ios-btn ios-btn-blue" onClick={addGoal}>添加目标</button>
        </div>

        {/* 日常支出记录 */}
        <div className="section-title" style={{ marginTop: 32 }}>日常支出</div>
        <div className="ios-card">
          <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
            <input placeholder="金额" type="number" className="ios-input" style={{ marginBottom: 0, flex: 1 }} value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} />
            <select className="ios-input" style={{ marginBottom: 0, flex: 1 }} value={expenseCategory} onChange={e => setExpenseCategory(e.target.value)}>
              <option>餐饮</option><option>交通</option><option>购物</option><option>娱乐</option><option>其他</option>
            </select>
          </div>
          <input placeholder="备注 (例如：买咖啡)" className="ios-input" value={expenseNote} onChange={e => setExpenseNote(e.target.value)} />
          <button className="ios-btn ios-btn-red" onClick={addExpense}>记一笔支出</button>
        </div>

        {/* 支出列表 (iOS Grouped List 风格) */}
        <div className="ios-card" style={{ padding: 0, overflow: 'hidden' }}>
          {expenses.length === 0 && <div style={{ padding: 20, textAlign: 'center', color: iosColors.textSecondary }}>暂无支出记录</div>}
          {expenses.slice().reverse().map((e, index) => (
            <div key={e.id} style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: index !== expenses.length - 1 ? '1px solid #E5E5EA' : 'none' }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 500, color: iosColors.textPrimary, marginBottom: 4 }}>{e.note || e.category}</div>
                <div style={{ fontSize: 13, color: iosColors.textSecondary }}>{e.date} · {e.category}</div>
              </div>
              <div style={{ fontSize: 17, fontWeight: 600, color: iosColors.red }}>-¥{e.amount}</div>
            </div>
          ))}
        </div>

        <div style={{ height: 40 }}></div>
      </div>
    </div>
  );
}

export default App;b, type Goal } from './db';

// 颜色配置
const colors = {
  primary: '#6366f1',
  success: '#10b981',
  danger: '#ef4444',
  bg: '#f3f4f6',
  card: '#ffffff'
};

function App() {
  // 目标表单状态
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalMonthly, setNewGoalMonthly] = useState('');
  
  // 存钱表单状态
  const [depositGoalId, setDepositGoalId] = useState<number | null>(null);
  const [depositAmount, setDepositAmount] = useState('');

  // 记账表单状态
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseCategory, setExpenseCategory] = useState('餐饮');
  const [expenseNote, setExpenseNote] = useState('');

  const goals = useLiveQuery(() => db.goals.toArray());
  const deposits = useLiveQuery(() => db.deposits.toArray());
  const expenses = useLiveQuery(() => db.expenses.toArray());

  if (!goals || !deposits || !expenses) return <div style={{ padding: 50, textAlign: 'center', fontSize: 24 }}>✨ 正在加载魔法数据...</div>;

  // 统计数据
  const totalSaved = deposits.reduce((s, d) => s + d.amount, 0);
  const totalExpense = expenses.reduce((s, e) => s + e.amount, 0);
  
  // 添加目标
  async function addGoal() {
    if (!newGoalName || !newGoalTarget) return alert('请填写目标和金额');
    await db.goals.add({
      name: newGoalName,
      targetAmount: Number(newGoalTarget),
      monthlyPlan: Number(newGoalMonthly) || 0,
      status: 'active',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    setNewGoalName(''); setNewGoalTarget(''); setNewGoalMonthly('');
  }

  // 存入一笔钱
  async function addDeposit() {
    if (!depositGoalId || !depositAmount) return alert('请选择目标并输入金额');
    await db.deposits.add({
      goalId: depositGoalId,
      amount: Number(depositAmount),
      date: new Date().toISOString().slice(0, 10),
    });
    setDepositAmount('');
  }

  // 记录一笔支出
  async function addExpense() {
    if (!expenseAmount) return alert('请输入支出金额');
    await db.expenses.add({
      amount: Number(expenseAmount),
      category: expenseCategory,
      note: expenseNote,
      date: new Date().toISOString().slice(0, 10),
    });
    setExpenseAmount(''); setExpenseNote('');
  }

  // 删除目标
  async function deleteGoal(id: number) {
    if(confirm('确定要删除这个目标吗？')) {
      await db.goals.delete(id);
      await db.deposits.where('goalId').equals(id).delete();
    }
  }

  return (
    <div style={{ backgroundColor: colors.bg, minHeight: '100vh', padding: '20px 10px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <div style={{ maxWidth: 600, margin: '0 auto' }}>
        
        {/* 顶部标题与总览 */}
        <div style={{ background: 'linear-gradient(135deg, #6366f1, #a855f7)', padding: 24, borderRadius: 16, color: 'white', marginBottom: 20, boxShadow: '0 10px 20px -10px rgba(99, 102, 241, 0.5)' }}>
          <h1 style={{ margin: '0 0 16px 0', fontSize: 28 }}>💰 我的财富中心</h1>
          <div style={{ display: 'flex', justifyContent: 'space-between', background: 'rgba(255,255,255,0.2)', padding: 16, borderRadius: 12 }}>
            <div><div style={{ fontSize: 12, opacity: 0.8 }}>总已存金额</div><div style={{ fontSize: 24, fontWeight: 'bold' }}>¥ {totalSaved}</div></div>
            <div><div style={{ fontSize: 12, opacity: 0.8 }}>总日常支出</div><div style={{ fontSize: 24, fontWeight: 'bold' }}>¥ {totalExpense}</div></div>
          </div>
        </div>

        {/* 添加新目标 */}
        <div style={{ background: colors.card, padding: 20, borderRadius: 16, marginBottom: 20, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
          <h3 style={{ marginTop: 0, borderBottom: '2px solid #f3f4f6', paddingBottom: 10 }}>🎯 添加新目标</h3>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input placeholder="目标名称 (如 买相机)" value={newGoalName} onChange={e => setNewGoalName(e.target.value)} style={{ flex: '1 1 100%', padding: 10, borderRadius: 8, border: '1px solid #ddd' }} />
            <input placeholder="目标金额" type="number" value={newGoalTarget} onChange={e => setNewGoalTarget(e.target.value)} style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid #ddd' }} />
            <input placeholder="每月计划存" type="number" value={newGoalMonthly} onChange={e => setNewGoalMonthly(e.target.value)} style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid #ddd' }} />
          </div>
          <button onClick={addGoal} style={{ marginTop: 10, width: '100%', padding: 12, background: colors.primary, color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold' }}>添加目标</button>
        </div>

        {/* 目标列表 */}
        {goals.map((g: Goal) => {
          const saved = deposits.filter(d => d.goalId === g.id).reduce((sum, d) => sum + d.amount, 0);
          const remaining = Math.max(0, g.targetAmount - saved);
          const progress = Math.min(100, (saved / g.targetAmount) * 100);
          let monthsText = remaining <= 0 ? "🎉 目标已达成！" : (g.monthlyPlan > 0 ? `按计划还需约 ${Math.ceil(remaining / g.monthlyPlan)} 个月` : "未设置每月计划");

          return (
            <div key={g.id} style={{ background: colors.card, padding: 20, borderRadius: 16, marginBottom: 20, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <h3 style={{ margin: 0, fontSize: 20 }}>{g.name}</h3>
                <button onClick={() => deleteGoal(g.id!)} style={{ background: 'none', border: 'none', color: colors.danger, cursor: 'pointer' }}>删除</button>
              </div>
              <p style={{ margin: '0 0 10px 0', color: '#666', fontSize: 14 }}>目标 {g.targetAmount} 元 · 已存 {saved} 元 · 剩余 {remaining} 元</p>
              
              {/* 进度条 */}
              <div style={{ background: '#e5e7eb', height: 12, borderRadius: 6, marginBottom: 10, overflow: 'hidden' }}>
                <div style={{ width: `${progress}%`, background: colors.success, height: '100%', transition: 'width 0.5s ease-in-out' }} />
              </div>
              <p style={{ margin: '0 0 16px 0', fontSize: 14, color: colors.success, fontWeight: 'bold' }}>进度 {progress.toFixed(1)}% · {monthsText}</p>
              
              {/* 存入操作 */}
              <div style={{ display: 'flex', gap: 10 }}>
                <input placeholder="存入金额" type="number" onChange={e => setDepositAmount(e.target.value)} style={{ flex: 1, padding: 8, borderRadius: 8, border: '1px solid #ddd' }} />
                <button onClick={() => { setDepositGoalId(g.id!); addDeposit(); }} style={{ padding: '8px 16px', background: '#e0e7ff', color: colors.primary, border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold' }}>存入</button>
              </div>
            </div>
          );
        })}

        {/* 日常记账 */}
        <div style={{ background: colors.card, padding: 20, borderRadius: 16, marginBottom: 20, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
          <h3 style={{ marginTop: 0, borderBottom: '2px solid #f3f4f6', paddingBottom: 10 }}>💸 记录日常支出</h3>
          <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
            <input placeholder="金额" type="number" value={expenseAmount} onChange={e => setExpenseAmount(e.target.value)} style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid #ddd' }} />
            <select value={expenseCategory} onChange={e => setExpenseCategory(e.target.value)} style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid #ddd' }}>
              <option>餐饮</option><option>交通</option><option>购物</option><option>娱乐</option><option>其他</option>
            </select>
          </div>
          <input placeholder="备注 (如：中午吃拉面)" value={expenseNote} onChange={e => setExpenseNote(e.target.value)} style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #ddd', boxSizing: 'border-box', marginBottom: 10 }} />
          <button onClick={addExpense} style={{ width: '100%', padding: 12, background: colors.danger, color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 'bold' }}>记一笔</button>
        </div>

        {/* 支出流水 */}
        <h3 style={{ textAlign: 'center', color: '#666' }}>📝 最近支出流水</h3>
        {expenses.slice().reverse().map(e => (
          <div key={e.id} style={{ background: colors.card, padding: 15, borderRadius: 12, marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <span style={{ background: '#f3f4f6', padding: '4px 8px', borderRadius: 4, fontSize: 12, marginRight: 10 }}>{e.category}</span>
              <span style={{ fontSize: 16 }}>{e.note || '无备注'}</span>
            </div>
            <div style={{ fontWeight: 'bold', color: colors.danger }}>- ¥{e.amount}</div>
          </div>
        ))}

      </div>
    </div>
  );
}

export default App;
