import React, { useState, useRef, useEffect, useCallback } from 'react'

/* ─────────────────────────────────────────────────────────────
   常量 & 工具
───────────────────────────────────────────────────────────── */
const BASE_URL = '/api'

const PIPELINE_STAGES = [
  { id: 'tokenize',  icon: '✂️',  label: 'Tokenize',  desc: '切分输入为 Token 序列',            color: '#8b5cf6' },
  { id: 'context',   icon: '📚',  label: 'Context',   desc: '拼接历史对话，构建完整上下文',     color: '#06b6d4' },
  { id: 'attention', icon: '👁️',  label: 'Prefill',   desc: '前向传播，缓存历史 KV',            color: '#0ea5e9' },
  { id: 'generate',  icon: '⚡',  label: 'Decode',    desc: 'KV Cache 解码，逐 Token 生成',      color: '#e879f9' },
]

const PRESET_QUESTIONS = [
  '注意力机制是怎么工作的？',
  '什么是 KV Cache？',
  '解释一下 MoE 架构',
  '分词器是如何分词的？',
  'Claude 和 DeepSeek 有什么区别？',
  '什么是 temperature 采样？',
]

const DEFAULT_SYSTEM = '你是一个大语言模型教学助手，专门解释 LLM 的工作原理。请简洁、准确地回答用户关于大模型的问题。'

const ROLE_STYLES = {
  system:    { bg: '#1a1a2e', border: '#3a3a50', icon: '⚙️', label: '系统提示', textColor: '#94a3b8' },
  user:      { bg: '#1a1824', border: '#6366f130', icon: '👤', label: '用户',     textColor: '#e2e8f0' },
  assistant: { bg: '#111820', border: '#0ea5e930', icon: '🤖', label: '助手',     textColor: '#e2e8f0' },
}

function estimateTokens(text) {
  const chinese = [...text].filter(c => c >= '一' && c <= '鿿').length
  return Math.max(1, chinese + Math.floor((text.length - chinese) / 3))
}

/* ─────────────────────────────────────────────────────────────
   子组件：聊天气泡
───────────────────────────────────────────────────────────── */
function MessageBubble({ msg, isLatest, isStreaming }) {
  const style = ROLE_STYLES[msg.role]
  const tokens = estimateTokens(msg.content)

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 4,
      animation: isLatest ? 'msgSlideIn 0.25s ease-out' : 'none',
    }}>
      {/* 角色标头 */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        paddingLeft: 4,
      }}>
        <span style={{ fontSize: 13 }}>{style.icon}</span>
        <span style={{ fontSize: 11, fontWeight: 600, color: '#64748b' }}>{style.label}</span>
        <span style={{
          fontSize: 10,
          color: '#3a3a50',
          fontFamily: 'JetBrains Mono, monospace',
          marginLeft: 'auto',
        }}>
          ~{tokens} tokens
        </span>
      </div>

      {/* 消息内容 */}
      <div style={{
        background: style.bg,
        border: `1px solid ${style.border}`,
        borderRadius: 10,
        padding: '10px 14px',
        fontSize: 14,
        color: style.textColor,
        lineHeight: 1.75,
        position: 'relative',
      }}>
        {msg.content}
        {isStreaming && isLatest && msg.role === 'assistant' && (
          <span style={{
            display: 'inline-block',
            width: 2, height: 15,
            background: '#0ea5e9',
            marginLeft: 2,
            verticalAlign: 'text-bottom',
            animation: 'cursorBlink 0.7s ease-in-out infinite',
          }} />
        )}
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   子组件：Pipeline 阶段指示器
───────────────────────────────────────────────────────────── */
function PipelineIndicator({ currentStage }) {
  const activeIdx = PIPELINE_STAGES.findIndex(s => s.id === currentStage)

  return (
    <div style={{
      background: '#0d0d14',
      border: '1px solid #2a2a3a',
      borderRadius: 12,
      padding: '14px 16px',
    }}>
      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 12, fontWeight: 600, letterSpacing: '0.05em' }}>
        PIPELINE 阶段
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        {PIPELINE_STAGES.map((stage, i) => {
          const isDone    = i < activeIdx
          const isActive  = i === activeIdx
          const isPending = i > activeIdx

          return (
            <div key={stage.id} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 10px',
              background: isActive ? `${stage.color}15` : 'transparent',
              border: `1px solid ${isActive ? stage.color + '50' : 'transparent'}`,
              borderRadius: 8,
              transition: 'all 0.3s',
            }}>
              {/* 状态圆点 */}
              <div style={{
                width: 22, height: 22,
                borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
                background: isDone ? '#10b98120' : isActive ? `${stage.color}25` : '#1a1a24',
                border: `1.5px solid ${isDone ? '#10b981' : isActive ? stage.color : '#2a2a3a'}`,
                fontSize: 11,
                transition: 'all 0.3s',
                boxShadow: isActive ? `0 0 10px ${stage.color}50` : 'none',
              }}>
                {isDone ? '✓' : isActive
                  ? <span style={{ fontSize: 12 }}>{stage.icon}</span>
                  : <span style={{ fontSize: 9, color: '#3a3a50', fontFamily: 'monospace' }}>{i + 1}</span>
                }
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 12, fontWeight: 600,
                  color: isDone ? '#10b981' : isActive ? stage.color : '#3a3a50',
                  transition: 'color 0.3s',
                }}>
                  {stage.label}
                </div>
                {isActive && (
                  <div style={{ fontSize: 10, color: '#64748b', marginTop: 1 }}>
                    {stage.desc}
                  </div>
                )}
              </div>

              {/* 旋转动画指示器 */}
              {isActive && (
                <div style={{
                  width: 14, height: 14,
                  border: `2px solid ${stage.color}30`,
                  borderTop: `2px solid ${stage.color}`,
                  borderRadius: '50%',
                  animation: 'spin 0.6s linear infinite',
                  flexShrink: 0,
                }} />
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   子组件：上下文窗口可视化
───────────────────────────────────────────────────────────── */
function ContextWindowViz({ stats }) {
  if (!stats) return null
  const { total_tokens, max_tokens, usage_ratio, role_stats, kv_cache_mb, num_turns } = stats

  // 按角色分配颜色
  const roleColors = { system: '#3a3a50', user: '#6366f1', assistant: '#0ea5e9' }

  return (
    <div style={{
      background: '#0d0d14',
      border: '1px solid #2a2a3a',
      borderRadius: 12,
      padding: '14px 16px',
    }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: 10,
      }}>
        <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, letterSpacing: '0.05em' }}>
          上下文窗口
        </div>
        <div style={{
          fontSize: 11,
          fontFamily: 'JetBrains Mono, monospace',
          color: usage_ratio > 0.8 ? '#ef4444' : usage_ratio > 0.5 ? '#f59e0b' : '#10b981',
        }}>
          {total_tokens} / {max_tokens.toLocaleString()} tokens
        </div>
      </div>

      {/* 分段进度条 */}
      <div style={{
        height: 12,
        background: '#1a1a24',
        borderRadius: 6,
        overflow: 'hidden',
        display: 'flex',
        marginBottom: 10,
      }}>
        {role_stats && role_stats.map((seg, i) => {
          const w = (seg.tokens / max_tokens) * 100
          if (w < 0.1) return null
          return (
            <div key={i} style={{
              width: `${w}%`,
              background: roleColors[seg.role] || '#3a3a50',
              opacity: seg.role === 'system' ? 0.5 : 0.8,
              transition: 'width 0.4s ease',
              minWidth: w > 0.5 ? 2 : 0,
            }} />
          )
        })}
        {/* 空余部分 */}
        <div style={{
          flex: 1,
          background: '#1a1a24',
        }} />
      </div>

      {/* 统计数据 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {[
          { label: '对话轮数', value: `${num_turns} 轮`, color: '#64748b' },
          { label: '上下文用量', value: `${(usage_ratio * 100).toFixed(1)}%`, color: usage_ratio > 0.7 ? '#f59e0b' : '#10b981' },
          { label: 'KV Cache', value: `${kv_cache_mb} MB`, color: '#0ea5e9' },
          { label: '可用空间', value: `${max_tokens - total_tokens} tokens`, color: '#64748b' },
        ].map(item => (
          <div key={item.label} style={{
            background: '#1a1a24',
            borderRadius: 6,
            padding: '6px 10px',
          }}>
            <div style={{ fontSize: 9, color: '#3a3a50', marginBottom: 1 }}>{item.label}</div>
            <div style={{
              fontSize: 13, fontWeight: 700, color: item.color,
              fontFamily: 'JetBrains Mono, monospace',
            }}>{item.value}</div>
          </div>
        ))}
      </div>

      {/* 图例 */}
      <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 10 }}>
        {Object.entries(roleColors).map(([role, color]) => (
          <div key={role} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 8, height: 8, borderRadius: 2, background: color }} />
            <span style={{ color: '#3a3a50' }}>{role}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   子组件：KV Cache 增长动画
───────────────────────────────────────────────────────────── */
function KVCacheGrowth({ stats, prevStats }) {
  const totalMb = stats?.kv_cache_mb || 0
  const maxDisplayMb = 10 // 最大展示 10 MB（演示用）
  const barW = Math.min(100, (totalMb / maxDisplayMb) * 100)
  const growth = prevStats ? (totalMb - prevStats.kv_cache_mb).toFixed(2) : null

  return (
    <div style={{
      background: '#0d0d14',
      border: '1px solid #2a2a3a',
      borderRadius: 12,
      padding: '14px 16px',
    }}>
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: 10,
      }}>
        <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, letterSpacing: '0.05em' }}>
          KV CACHE
        </div>
        {growth && parseFloat(growth) > 0 && (
          <span style={{
            fontSize: 10, color: '#10b981',
            fontFamily: 'JetBrains Mono, monospace',
            background: '#10b98110', border: '1px solid #10b98130',
            borderRadius: 4, padding: '1px 6px',
          }}>
            +{growth} MB
          </span>
        )}
      </div>

      <div style={{ height: 8, background: '#1a1a24', borderRadius: 4, overflow: 'hidden', marginBottom: 6 }}>
        <div style={{
          height: '100%',
          width: `${barW}%`,
          background: 'linear-gradient(to right, #0ea5e9, #6366f1)',
          borderRadius: 4,
          transition: 'width 0.4s ease',
          boxShadow: barW > 0 ? '0 0 8px #0ea5e950' : 'none',
        }} />
      </div>

      <div style={{ fontSize: 11, color: '#64748b', fontFamily: 'JetBrains Mono, monospace' }}>
        当前：<span style={{ color: '#38bdf8' }}>{totalMb} MB</span>
        <span style={{ marginLeft: 8, color: '#3a3a50' }}>/ 每 token 约 {(totalMb / Math.max(1, stats?.total_tokens || 1) * 1024).toFixed(0)} KB</span>
      </div>

      <div style={{ marginTop: 8, fontSize: 10, color: '#3a3a50', lineHeight: 1.5 }}>
        公式：2(K+V) × 32 layers × 8 kv_heads × 128 d_head × 2 bytes(fp16)
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   子组件：实时采样概率条
───────────────────────────────────────────────────────────── */
function LiveProbBars({ vocab, probs, chosenIdx }) {
  if (!vocab || !probs) return null
  const maxP = Math.max(...probs, 0.01)

  return (
    <div style={{
      background: '#0d0d14',
      border: '1px solid #2a2a3a',
      borderRadius: 12,
      padding: '14px 16px',
    }}>
      <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, letterSpacing: '0.05em', marginBottom: 10 }}>
        TOKEN 概率分布
      </div>
      <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 64 }}>
        {vocab.map((word, i) => {
          const p = probs[i] || 0
          const h = Math.max(2, (p / maxP) * 58)
          const isChosen = i === chosenIdx
          return (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <div style={{
                width: '100%', height: h,
                background: isChosen ? '#fbbf24' : '#e879f930',
                border: isChosen ? '1px solid #fbbf24' : '1px solid #e879f920',
                borderRadius: '2px 2px 0 0',
                boxShadow: isChosen ? '0 0 8px #fbbf2460' : 'none',
                transition: 'height 0.2s ease, background 0.2s',
              }} />
              <span style={{
                fontSize: 8, color: isChosen ? '#fbbf24' : '#3a3a50',
                fontFamily: 'monospace', textAlign: 'center',
                maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
              }} title={word}>
                {word.length > 3 ? word.slice(0, 3) : word}
              </span>
            </div>
          )
        })}
      </div>
      {chosenIdx !== undefined && vocab[chosenIdx] && (
        <div style={{ marginTop: 8, fontSize: 11, color: '#fbbf24', fontFamily: 'monospace' }}>
          选中："{vocab[chosenIdx]}"（p={probs[chosenIdx]?.toFixed(3)}）
        </div>
      )}
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   子组件：对话结构可视化
───────────────────────────────────────────────────────────── */
function ConversationStructure({ messages }) {
  const roleColors = { system: '#3a3a50', user: '#6366f1', assistant: '#0ea5e9' }
  const roleLabel  = { system: 'SYS',  user: 'USR',  assistant: 'AST'  }

  return (
    <div style={{
      background: '#0d0d14',
      border: '1px solid #2a2a3a',
      borderRadius: 12,
      padding: '14px 16px',
    }}>
      <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, letterSpacing: '0.05em', marginBottom: 10 }}>
        对话结构（ChatML 格式）
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {messages.map((msg, i) => {
          const c = roleColors[msg.role] || '#3a3a50'
          const l = roleLabel[msg.role]  || '???'
          const t = estimateTokens(msg.content)
          return (
            <div key={i} style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '4px 8px',
              background: `${c}15`,
              border: `1px solid ${c}40`,
              borderRadius: 6,
              fontSize: 10, fontFamily: 'JetBrains Mono, monospace',
            }}>
              <span style={{ color: c, fontWeight: 700 }}>{l}</span>
              <span style={{ color: '#3a3a50' }}>~{t}tok</span>
            </div>
          )
        })}
        <div style={{
          padding: '4px 8px',
          background: '#e879f915',
          border: '1px solid #e879f940',
          borderRadius: 6,
          fontSize: 10, color: '#e879f9',
          fontFamily: 'JetBrains Mono, monospace',
        }}>
          AST ▸
        </div>
      </div>
      <div style={{ marginTop: 8, fontSize: 10, color: '#3a3a50', lineHeight: 1.6 }}>
        每条消息对应一段连续 token 区间；<br />
        模型对整个展开序列做 Attention。
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────
   主组件
───────────────────────────────────────────────────────────── */
export default function ChatFlowChapter() {
  /* ── 对话状态 ─────────────────────────────────────────────── */
  const [systemPrompt, setSystemPrompt]     = useState(DEFAULT_SYSTEM)
  const [editingSystem, setEditingSystem]   = useState(false)
  const [messages, setMessages]             = useState([])
  const [input, setInput]                   = useState('')
  const [isProcessing, setIsProcessing]     = useState(false)

  /* ── 参数 ──────────────────────────────────────────────────── */
  const [temperature, setTemperature] = useState(0.8)
  const [showParams,  setShowParams]  = useState(false)

  /* ── Pipeline 状态 ────────────────────────────────────────── */
  const [currentStage, setCurrentStage] = useState(null)  // null | 'tokenize' | 'context' | 'attention' | 'generate'
  const [contextStats, setContextStats] = useState(null)
  const [prevStats,    setPrevStats]    = useState(null)
  const [samplingInfo, setSamplingInfo] = useState(null)

  /* ── DOM 引用 ─────────────────────────────────────────────── */
  const messagesEndRef = useRef(null)
  const readerRef      = useRef(null)
  const inputRef       = useRef(null)

  /* ── 自动滚动 ─────────────────────────────────────────────── */
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  /* ── 停止生成 ─────────────────────────────────────────────── */
  const stopGeneration = useCallback(() => {
    readerRef.current?.cancel().catch(() => {})
    readerRef.current = null
    setIsProcessing(false)
    setCurrentStage(null)
  }, [])

  /* ── 发送消息 ─────────────────────────────────────────────── */
  const handleSend = useCallback(async (text) => {
    const userText = (text || input).trim()
    if (!userText || isProcessing) return

    setInput('')
    stopGeneration()

    // 构造完整消息列表
    const history = [
      { role: 'system',    content: systemPrompt },
      ...messages,
      { role: 'user',      content: userText },
    ]

    // 更新 UI：追加用户消息
    setMessages(prev => [...prev, { role: 'user', content: userText }])
    setIsProcessing(true)
    setCurrentStage(null)
    setSamplingInfo(null)
    setPrevStats(contextStats)

    // 追加空白助手消息（会逐步填充）
    setMessages(prev => [...prev, { role: 'assistant', content: '' }])

    try {
      const resp = await fetch(`${BASE_URL}/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history,
          temperature,
          top_k: 40,
          top_p: 0.9,
        }),
      })

      if (!resp.ok) throw new Error(`HTTP ${resp.status}`)

      const reader  = resp.body.getReader()
      const decoder = new TextDecoder()
      readerRef.current = reader

      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() // 保留不完整的行

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const payload = line.slice(6).trim()
          if (payload === '[DONE]') {
            setCurrentStage(null)
            setIsProcessing(false)
            return
          }

          let chunk
          try { chunk = JSON.parse(payload) } catch { continue }

          // 更新 Pipeline 阶段
          if (chunk.stage) setCurrentStage(chunk.stage)

          // 更新上下文统计
          if (chunk.context_stats) setContextStats(chunk.context_stats)

          // 更新采样信息
          if (chunk.sampling_info) {
            setSamplingInfo({
              vocab:    chunk.display_vocab,
              probs:    chunk.sampling_info.final_probs,
              chosen:   chunk.sampling_info.chosen_idx,
            })
          }

          // 追加 token 到最后一条 assistant 消息
          if (chunk.stage === 'generate' && chunk.token) {
            setMessages(prev => {
              const next = [...prev]
              const last = next[next.length - 1]
              if (last?.role === 'assistant') {
                next[next.length - 1] = { ...last, content: last.content + chunk.token }
              }
              return next
            })
          }

          // 生成完毕
          if (chunk.stage === 'done') {
            setCurrentStage(null)
            setIsProcessing(false)
            setSamplingInfo(null)
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        setMessages(prev => {
          const next = [...prev]
          const last = next[next.length - 1]
          if (last?.role === 'assistant' && last.content === '') {
            next[next.length - 1] = { ...last, content: '（生成出错，请重试）' }
          }
          return next
        })
      }
    } finally {
      readerRef.current = null
      setIsProcessing(false)
      setCurrentStage(null)
      inputRef.current?.focus()
    }
  }, [input, isProcessing, messages, systemPrompt, temperature, contextStats, stopGeneration])

  /* ── 清空对话 ─────────────────────────────────────────────── */
  const clearChat = useCallback(() => {
    stopGeneration()
    setMessages([])
    setContextStats(null)
    setPrevStats(null)
    setSamplingInfo(null)
  }, [stopGeneration])

  /* ── 按键处理 ─────────────────────────────────────────────── */
  const handleKeyDown = useCallback((e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }, [handleSend])

  /* ── 计算右侧显示的消息列表（含 system） ─────────────────── */
  const allMessagesForViz = [
    { role: 'system', content: systemPrompt },
    ...messages,
  ]

  /* ─────────────────────────────────────────────────────────── */
  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* 标题 */}
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: '#e2e8f0', margin: 0, marginBottom: 8 }}>
          完整对话流程
        </h1>
        <p style={{ color: '#64748b', margin: 0 }}>
          观察一次对话从<b style={{ color: '#8b5cf6' }}>分词</b>→<b style={{ color: '#06b6d4' }}>上下文构建</b>→<b style={{ color: '#0ea5e9' }}>KV Cache 预填充</b>→<b style={{ color: '#e879f9' }}>逐 Token 解码</b>的完整管线
        </p>
      </div>

      {/* 主体双栏 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20, alignItems: 'start' }}>

        {/* ═══════════════ 左：聊天界面 ═══════════════ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

          {/* 系统提示编辑区 */}
          <div style={{
            background: '#111118',
            border: '1px solid #2a2a3a',
            borderRadius: 14,
            overflow: 'hidden',
          }}>
            <div
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '10px 14px',
                background: '#1a1a24',
                cursor: 'pointer',
                borderBottom: editingSystem ? '1px solid #2a2a3a' : 'none',
              }}
              onClick={() => setEditingSystem(v => !v)}
            >
              <span style={{ fontSize: 13 }}>⚙️</span>
              <span style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>系统提示（System Prompt）</span>
              <span style={{
                marginLeft: 'auto',
                fontSize: 10,
                fontFamily: 'JetBrains Mono, monospace',
                color: '#3a3a50',
              }}>
                ~{estimateTokens(systemPrompt)} tokens  {editingSystem ? '▲' : '▼'}
              </span>
            </div>
            {editingSystem ? (
              <div style={{ padding: '10px 14px' }}>
                <textarea
                  value={systemPrompt}
                  onChange={e => setSystemPrompt(e.target.value)}
                  rows={3}
                  style={{
                    width: '100%',
                    background: '#0d0d14',
                    border: '1px solid #3a3a50',
                    borderRadius: 8,
                    padding: '8px 12px',
                    color: '#94a3b8',
                    fontSize: 13,
                    outline: 'none',
                    resize: 'none',
                    lineHeight: 1.6,
                    fontFamily: 'Inter, sans-serif',
                  }}
                />
                <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                  <button onClick={() => setEditingSystem(false)} style={{
                    padding: '5px 14px',
                    background: '#6366f1',
                    border: 'none',
                    borderRadius: 6,
                    color: '#fff',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}>确认</button>
                  <button onClick={() => { setSystemPrompt(DEFAULT_SYSTEM); setEditingSystem(false) }} style={{
                    padding: '5px 14px',
                    background: 'transparent',
                    border: '1px solid #3a3a50',
                    borderRadius: 6,
                    color: '#64748b',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}>重置</button>
                </div>
              </div>
            ) : (
              <div style={{ padding: '8px 14px', fontSize: 12, color: '#3a3a50', fontStyle: 'italic' }}>
                {systemPrompt.slice(0, 60)}...
              </div>
            )}
          </div>

          {/* 消息列表 */}
          <div style={{
            background: '#111118',
            border: '1px solid #2a2a3a',
            borderRadius: 14,
            padding: '16px 16px',
            minHeight: 340,
            maxHeight: 480,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}>
            {messages.length === 0 ? (
              <div style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 14,
                padding: '20px 0',
              }}>
                <span style={{ fontSize: 36 }}>💬</span>
                <div style={{ fontSize: 14, color: '#3a3a50', textAlign: 'center' }}>
                  发送第一条消息，观察完整的对话处理流程
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', maxWidth: 420 }}>
                  {PRESET_QUESTIONS.map(q => (
                    <button
                      key={q}
                      onClick={() => handleSend(q)}
                      style={{
                        padding: '6px 14px',
                        background: '#1a1a24',
                        border: '1px solid #3a3a50',
                        borderRadius: 20,
                        color: '#64748b',
                        fontSize: 12,
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.borderColor = '#6366f1'
                        e.currentTarget.style.color = '#818cf8'
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.borderColor = '#3a3a50'
                        e.currentTarget.style.color = '#64748b'
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, i) => (
                <MessageBubble
                  key={i}
                  msg={msg}
                  isLatest={i === messages.length - 1}
                  isStreaming={isProcessing}
                />
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* 输入区 */}
          <div style={{
            background: '#111118',
            border: '1px solid #2a2a3a',
            borderRadius: 14,
            padding: '12px 14px',
          }}>
            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
              <textarea
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="输入问题（Enter 发送，Shift+Enter 换行）…"
                rows={2}
                style={{
                  flex: 1,
                  background: '#1a1a24',
                  border: '1px solid #3a3a50',
                  borderRadius: 8,
                  padding: '8px 12px',
                  color: '#e2e8f0',
                  fontSize: 14,
                  outline: 'none',
                  resize: 'none',
                  lineHeight: 1.6,
                  fontFamily: 'Inter, sans-serif',
                }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <button
                  onClick={() => isProcessing ? stopGeneration() : handleSend()}
                  style={{
                    padding: '9px 18px',
                    background: isProcessing ? '#ef444420' : '#6366f1',
                    border: `1px solid ${isProcessing ? '#ef4444' : '#6366f1'}`,
                    borderRadius: 8,
                    color: isProcessing ? '#f87171' : '#fff',
                    fontSize: 14,
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    transition: 'all 0.2s',
                  }}
                >
                  {isProcessing ? (
                    <><div className="spinner" style={{ borderTopColor: '#f87171' }} />停止</>
                  ) : '发送 ↵'}
                </button>
                <button
                  onClick={clearChat}
                  disabled={messages.length === 0}
                  style={{
                    padding: '5px 18px',
                    background: 'transparent',
                    border: '1px solid #2a2a3a',
                    borderRadius: 8,
                    color: '#3a3a50',
                    fontSize: 11,
                    cursor: messages.length > 0 ? 'pointer' : 'not-allowed',
                    textAlign: 'center',
                  }}
                >
                  清空对话
                </button>
              </div>
            </div>

            {/* 参数折叠 */}
            <div style={{ marginTop: 8 }}>
              <button
                onClick={() => setShowParams(v => !v)}
                style={{
                  background: 'none', border: 'none',
                  color: '#3a3a50', fontSize: 11, cursor: 'pointer', padding: 0,
                }}
              >
                {showParams ? '▲' : '▼'} 采样参数（temperature = {temperature}）
              </button>
              {showParams && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
                  <span style={{ fontSize: 11, color: '#64748b', whiteSpace: 'nowrap' }}>temperature</span>
                  <input
                    type="range" min={0.1} max={2.0} step={0.1}
                    value={temperature}
                    onChange={e => setTemperature(Number(e.target.value))}
                    style={{ flex: 1, accentColor: '#6366f1' }}
                  />
                  <span style={{ fontSize: 12, color: '#818cf8', fontFamily: 'monospace', minWidth: 28 }}>
                    {temperature}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ═══════════════ 右：Pipeline 可视化 ═══════════════ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, position: 'sticky', top: 24 }}>

          {/* Pipeline 阶段指示器 */}
          <PipelineIndicator currentStage={currentStage} />

          {/* 上下文窗口 */}
          {contextStats && <ContextWindowViz stats={contextStats} />}

          {/* KV Cache 增长 */}
          {contextStats && <KVCacheGrowth stats={contextStats} prevStats={prevStats} />}

          {/* 实时概率（仅生成阶段显示） */}
          {currentStage === 'generate' && samplingInfo && (
            <LiveProbBars
              vocab={samplingInfo.vocab}
              probs={samplingInfo.probs}
              chosenIdx={samplingInfo.chosen}
            />
          )}

          {/* 对话结构 */}
          {messages.length > 0 && (
            <ConversationStructure messages={allMessagesForViz} />
          )}

          {/* 空状态提示 */}
          {!contextStats && messages.length === 0 && (
            <div style={{
              background: '#0d0d14',
              border: '1px dashed #2a2a3a',
              borderRadius: 12,
              padding: '24px 16px',
              textAlign: 'center',
              color: '#3a3a50',
              fontSize: 12,
              lineHeight: 1.7,
            }}>
              发送消息后<br />Pipeline 可视化将显示在这里
            </div>
          )}

          {/* 概念说明 */}
          <div style={{
            background: '#0d0d14',
            border: '1px solid #2a2a3a',
            borderRadius: 12,
            padding: '14px 16px',
          }}>
            <div style={{ fontSize: 11, color: '#64748b', fontWeight: 600, letterSpacing: '0.05em', marginBottom: 10 }}>
              每轮对话发生了什么
            </div>
            {[
              { step: '①', color: '#8b5cf6', text: '用户输入 + 历史 → 完整 prompt token 序列' },
              { step: '②', color: '#06b6d4', text: '上下文构建：[SYS]+[USR]+[AST]+… 拼接' },
              { step: '③', color: '#0ea5e9', text: 'Prefill：一次性计算全部 token 的 KV，缓存它' },
              { step: '④', color: '#e879f9', text: 'Decode：每步只计算新 token 的 Q，复用 KV Cache' },
            ].map(item => (
              <div key={item.step} style={{
                display: 'flex', gap: 8,
                padding: '5px 0',
                borderBottom: '1px solid #1a1a24',
                fontSize: 11, color: '#64748b',
              }}>
                <span style={{ color: item.color, fontWeight: 700, flexShrink: 0 }}>{item.step}</span>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CSS 动画 */}
      <style>{`
        @keyframes cursorBlink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0; }
        }
        @keyframes msgSlideIn {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  )
}
