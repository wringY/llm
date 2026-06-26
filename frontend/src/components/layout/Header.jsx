import React from 'react'

const CHAPTER_META = {
  overview:    { title: '架构总览', subtitle: 'Claude vs DeepSeek 架构对比与数据流', color: '#6366f1' },
  tokenizer:   { title: '分词器 (Tokenizer)', subtitle: 'BPE 算法：将文本切分为 token', color: '#8b5cf6' },
  embedding:   { title: '嵌入层 (Embedding)', subtitle: 'Token → 高维向量 + RoPE 位置编码', color: '#06b6d4' },
  attention:   { title: '注意力机制 (Attention)', subtitle: 'Self-Attention · Multi-Head · GQA', color: '#0ea5e9' },
  transformer: { title: 'Transformer Block', subtitle: 'Pre-norm · RMSNorm · SwiGLU FFN · 残差连接', color: '#10b981' },
  moe:         { title: '混合专家 (MoE)', subtitle: 'DeepSeek Fine-grained MoE · TopK 路由', color: '#f59e0b' },
  kvcache:     { title: 'KV Cache', subtitle: '推理加速：缓存历史键值对', color: '#ef4444' },
  inference:   { title: '推理与采样', subtitle: '自回归生成 · Temperature · Top-p · Top-k', color: '#e879f9' },
  rlhf:        { title: 'RLHF / DPO 对齐',   subtitle: 'SFT → 奖励模型 → PPO 强化学习',                      color: '#34d399' },
  chat:        { title: '完整对话流程',       subtitle: 'Tokenize → Context → Prefill → Decode 全链路演示',  color: '#f472b6' },
}

export default function Header({ current, onChapterChange }) {
  const meta = CHAPTER_META[current] || CHAPTER_META.overview

  return (
    <header style={{
      height: 56,
      background: '#0d0d14',
      borderBottom: '1px solid #2a2a3a',
      display: 'flex',
      alignItems: 'center',
      padding: '0 24px',
      gap: 16,
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      {/* 章节标题 */}
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 3, height: 18,
            background: meta.color,
            borderRadius: 2,
          }} />
          <span style={{ fontSize: 15, fontWeight: 600, color: '#e2e8f0' }}>
            {meta.title}
          </span>
          <span style={{
            fontSize: 12,
            color: '#64748b',
            paddingLeft: 4,
          }}>
            — {meta.subtitle}
          </span>
        </div>
      </div>

      {/* 快速导航按钮 */}
      <div style={{ display: 'flex', gap: 6 }}>
        {Object.entries(CHAPTER_META).map(([id, m]) => (
          <button
            key={id}
            onClick={() => onChapterChange(id)}
            title={m.title}
            style={{
              width: 8, height: 8,
              borderRadius: 4,
              border: 'none',
              cursor: 'pointer',
              background: current === id ? m.color : '#2a2a3a',
              transition: 'all 0.15s',
              padding: 0,
            }}
          />
        ))}
      </div>

      {/* 标签 */}
      <div style={{
        padding: '3px 8px',
        background: '#6366f115',
        border: '1px solid #6366f130',
        borderRadius: 6,
        fontSize: 11,
        color: '#818cf8',
        fontFamily: 'JetBrains Mono, monospace',
      }}>
        DEMO · MOCK
      </div>
    </header>
  )
}
