import React from 'react'

const CHAPTERS = [
  { id: 'overview',      num: '01', label: '架构总览',      icon: '🏗️', color: '#6366f1' },
  { id: 'tokenizer',     num: '02', label: '分词器',        icon: '✂️', color: '#8b5cf6' },
  { id: 'embedding',     num: '03', label: '嵌入层',        icon: '🔢', color: '#06b6d4' },
  { id: 'attention',     num: '04', label: '注意力机制',    icon: '👁️', color: '#0ea5e9' },
  { id: 'transformer',   num: '05', label: 'Transformer块', icon: '⚙️', color: '#10b981' },
  { id: 'moe',           num: '06', label: '混合专家 MoE',  icon: '🧩', color: '#f59e0b' },
  { id: 'kvcache',       num: '07', label: 'KV Cache',      icon: '💾', color: '#ef4444' },
  { id: 'inference',     num: '08', label: '推理与采样',    icon: '⚡', color: '#e879f9' },
  { id: 'rlhf',          num: '09', label: 'RLHF 对齐',    icon: '🎯', color: '#34d399' },
  { id: 'chat',          num: '10', label: '完整对话流程',  icon: '💬', color: '#f472b6' },
]

export default function Sidebar({ current, onChange }) {
  return (
    <aside
      style={{
        width: 220,
        minWidth: 220,
        background: '#0d0d14',
        borderRight: '1px solid #2a2a3a',
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        position: 'sticky',
        top: 0,
        overflow: 'hidden',
      }}
    >
      {/* Logo 区域 */}
      <div style={{
        padding: '20px 16px 16px',
        borderBottom: '1px solid #1e1e2e',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 32, height: 32,
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            borderRadius: 8,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 16,
          }}>🧠</div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#e2e8f0', lineHeight: 1.2 }}>
              LLM 原理
            </div>
            <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.2 }}>
              可视化演示
            </div>
          </div>
        </div>
      </div>

      {/* 章节列表 */}
      <nav style={{ padding: '8px 8px', overflowY: 'auto', flex: 1 }}>
        <div style={{ fontSize: 10, color: '#3a3a50', padding: '8px 8px 4px', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          章节导航
        </div>
        {CHAPTERS.map((ch) => {
          const active = current === ch.id
          return (
            <button
              key={ch.id}
              onClick={() => onChange(ch.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                width: '100%',
                padding: '9px 10px',
                borderRadius: 8,
                border: 'none',
                cursor: 'pointer',
                marginBottom: 2,
                background: active ? `${ch.color}18` : 'transparent',
                outline: active ? `1px solid ${ch.color}40` : 'none',
                transition: 'all 0.15s',
                textAlign: 'left',
              }}
              onMouseEnter={e => {
                if (!active) e.currentTarget.style.background = '#1a1a24'
              }}
              onMouseLeave={e => {
                if (!active) e.currentTarget.style.background = 'transparent'
              }}
            >
              {/* 序号 */}
              <span style={{
                fontSize: 10,
                color: active ? ch.color : '#3a3a50',
                fontFamily: 'JetBrains Mono, monospace',
                fontWeight: 600,
                minWidth: 20,
              }}>
                {ch.num}
              </span>
              {/* 图标 */}
              <span style={{ fontSize: 14 }}>{ch.icon}</span>
              {/* 标签 */}
              <span style={{
                fontSize: 13,
                color: active ? '#e2e8f0' : '#94a3b8',
                fontWeight: active ? 600 : 400,
                flex: 1,
              }}>
                {ch.label}
              </span>
              {/* 激活指示器 */}
              {active && (
                <div style={{
                  width: 4, height: 4,
                  borderRadius: 2,
                  background: ch.color,
                }} />
              )}
            </button>
          )
        })}
      </nav>

      {/* 底部说明 */}
      <div style={{
        padding: '12px 16px',
        borderTop: '1px solid #1e1e2e',
        fontSize: 11,
        color: '#3a3a50',
        lineHeight: 1.5,
      }}>
        <div>参考 Claude / DeepSeek</div>
        <div>架构设计 · 交互式演示</div>
      </div>
    </aside>
  )
}

export { CHAPTERS }
