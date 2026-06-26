import React, { useState, useEffect } from 'react'
import { useApi } from '../../hooks/useApi.js'

const TOKEN_COLORS = [
  { bg: '#6366f115', border: '#6366f1', text: '#818cf8' },
  { bg: '#7c3aed15', border: '#8b5cf6', text: '#a78bfa' },
  { bg: '#0e749015', border: '#06b6d4', text: '#22d3ee' },
  { bg: '#05966915', border: '#10b981', text: '#34d399' },
  { bg: '#d9770615', border: '#f59e0b', text: '#fbbf24' },
  { bg: '#dc262615', border: '#ef4444', text: '#f87171' },
  { bg: '#c026d315', border: '#e879f9', text: '#f0abfc' },
  { bg: '#0369a115', border: '#0ea5e9', text: '#38bdf8' },
]

const BPE_STEPS_DEMO = [
  { tokens: ['t','r','a','n','s','f','o','r','m','e','r'], merged: null },
  { tokens: ['t','r','a','n','s','fo','r','m','e','r'],    merged: 'f+o → fo' },
  { tokens: ['t','r','a','n','s','for','m','e','r'],       merged: 'fo+r → for' },
  { tokens: ['t','r','a','n','s','form','e','r'],          merged: 'for+m → form' },
  { tokens: ['tr','a','n','s','form','e','r'],             merged: 't+r → tr' },
  { tokens: ['tr','an','s','form','e','r'],                merged: 'a+n → an' },
  { tokens: ['tr','an','s','form','er'],                   merged: 'e+r → er' },
  { tokens: ['trans','form','er'],                         merged: 'tr+an+s → trans' },
  { tokens: ['transformer'],                               merged: 'trans+form+er → transformer' },
]

export default function TokenizerChapter() {
  const { post, get, loading } = useApi()
  const [text, setText] = useState('大语言模型通过训练学习语言')
  const [result, setResult] = useState(null)
  const [bpeStep, setBpeStep] = useState(0)
  const [bpeDemo, setBpeDemo] = useState(null)
  const [autoPlay, setAutoPlay] = useState(false)

  // BPE 演示自动播放
  useEffect(() => {
    if (!autoPlay) return
    if (bpeStep >= BPE_STEPS_DEMO.length - 1) {
      setAutoPlay(false)
      return
    }
    const timer = setTimeout(() => setBpeStep(s => s + 1), 900)
    return () => clearTimeout(timer)
  }, [autoPlay, bpeStep])

  const handleTokenize = async () => {
    try {
      const data = await post('/tokenize', { text })
      setResult(data)
    } catch (e) {
      console.error(e)
    }
  }

  const handleBpeDemo = async () => {
    try {
      const data = await get('/tokenize/bpe-demo', { text: 'transformer model' })
      setBpeDemo(data)
    } catch (e) {
      console.error(e)
    }
  }

  const startBpeAnim = () => {
    setBpeStep(0)
    setAutoPlay(true)
  }

  return (
    <div style={{ maxWidth: 960, margin: '0 auto' }}>
      {/* 标题 */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: '#e2e8f0', margin: 0, marginBottom: 8 }}>
          分词器 (Tokenizer)
        </h1>
        <p style={{ color: '#64748b', margin: 0 }}>
          文本在进入模型前必须先被切分为离散的 <b style={{ color: '#a78bfa' }}>token</b>，分词器决定了模型"看到"的基本单位
        </p>
      </div>

      {/* 概念卡片 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginBottom: 28 }}>
        {[
          {
            icon: '📖', title: '什么是 Token',
            desc: 'Token 是模型处理的最小单位，可以是一个字、子词、标点或特殊符号。英语单词通常被切成 1-3 个 token。',
            color: '#8b5cf6',
          },
          {
            icon: '🔗', title: 'BPE 算法',
            desc: 'Byte Pair Encoding：从字符开始，迭代合并频率最高的相邻对，直到词表大小达到目标。',
            color: '#06b6d4',
          },
          {
            icon: '🔢', title: 'Token ID',
            desc: '每个 token 对应词表中的唯一整数 ID，模型真正处理的是 ID 序列，而非字符串。',
            color: '#10b981',
          },
        ].map(card => (
          <div key={card.title} style={{
            background: '#1a1a24',
            border: `1px solid ${card.color}25`,
            borderRadius: 12,
            padding: 18,
          }}>
            <div style={{ fontSize: 22, marginBottom: 8 }}>{card.icon}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#e2e8f0', marginBottom: 6 }}>{card.title}</div>
            <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.6 }}>{card.desc}</div>
          </div>
        ))}
      </div>

      {/* 交互演示 */}
      <div style={{
        background: '#111118',
        border: '1px solid #2a2a3a',
        borderRadius: 16,
        padding: 24,
        marginBottom: 24,
      }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>
          🔬 交互演示：输入文本，查看分词结果
        </div>

        {/* 输入区 */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleTokenize()}
            placeholder="输入任意文本..."
            style={{
              flex: 1,
              background: '#1a1a24',
              border: '1px solid #3a3a50',
              borderRadius: 8,
              padding: '10px 14px',
              color: '#e2e8f0',
              fontSize: 14,
              outline: 'none',
            }}
          />
          <button
            onClick={handleTokenize}
            disabled={loading}
            style={{
              padding: '10px 20px',
              background: loading ? '#2a2a3a' : '#6366f1',
              border: 'none',
              borderRadius: 8,
              color: '#fff',
              fontSize: 14,
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            {loading ? <><span className="spinner" style={{ display: 'inline-block' }} /> 处理中</> : '✂️ 分词'}
          </button>
        </div>

        {/* 快速示例 */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
          {[
            '大语言模型通过训练学习语言',
            'Transformer architecture',
            'Hello World! 你好世界',
            'attention is all you need',
          ].map(ex => (
            <button
              key={ex}
              onClick={() => { setText(ex); }}
              style={{
                padding: '4px 12px',
                background: '#1a1a24',
                border: '1px solid #3a3a50',
                borderRadius: 20,
                color: '#94a3b8',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              {ex}
            </button>
          ))}
        </div>

        {/* 分词结果 */}
        {result && (
          <div>
            {/* 统计 */}
            <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
              {[
                { label: 'Token 数', value: result.num_tokens, color: '#818cf8' },
                { label: '字符数', value: result.text.length, color: '#22d3ee' },
                { label: '词表大小', value: result.vocab_size.toLocaleString(), color: '#34d399' },
                { label: '压缩比', value: (result.text.length / result.num_tokens).toFixed(2) + ' 字/token', color: '#fbbf24' },
              ].map(stat => (
                <div key={stat.label} style={{
                  background: '#1a1a24',
                  border: `1px solid ${stat.color}25`,
                  borderRadius: 8,
                  padding: '8px 14px',
                }}>
                  <div style={{ fontSize: 11, color: '#64748b' }}>{stat.label}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: stat.color }}>{stat.value}</div>
                </div>
              ))}
            </div>

            {/* Token 可视化 */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>Token 分块（每种颜色代表一个 token）：</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {result.tokens.map((token, i) => {
                  const c = TOKEN_COLORS[i % TOKEN_COLORS.length]
                  return (
                    <span key={i} style={{
                      display: 'inline-flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      padding: '4px 8px',
                      background: c.bg,
                      border: `1px solid ${c.border}60`,
                      borderRadius: 6,
                      fontSize: 13,
                      color: c.text,
                      fontFamily: 'JetBrains Mono, monospace',
                      gap: 2,
                      cursor: 'default',
                      position: 'relative',
                    }}
                    title={`ID: ${result.token_ids[i]}`}
                    >
                      {token === '▁' ? '·' : token}
                      <span style={{ fontSize: 9, color: `${c.border}80`, lineHeight: 1 }}>
                        {result.token_ids[i]}
                      </span>
                    </span>
                  )
                })}
              </div>
            </div>

            {/* 合并步骤 */}
            {result.merge_steps && result.merge_steps.length > 0 && (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>
                  BPE 合并步骤（前 {result.merge_steps.length} 步）：
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {result.merge_steps.slice(0, 8).map((step, i) => (
                    <div key={i} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '6px 12px',
                      background: '#1a1a24',
                      borderRadius: 6,
                      fontSize: 12,
                    }}>
                      <span style={{ color: '#3a3a50', minWidth: 20 }}>#{i+1}</span>
                      <span style={{ color: '#818cf8', fontFamily: 'JetBrains Mono, monospace' }}>
                        {step.rule}
                      </span>
                      <span style={{ color: '#3a3a50', fontSize: 10 }}>→</span>
                      <span style={{ color: '#64748b', fontSize: 11 }}>
                        [{step.after.join(', ')}]
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* BPE 动画演示 */}
      <div style={{
        background: '#111118',
        border: '1px solid #2a2a3a',
        borderRadius: 16,
        padding: 24,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8' }}>
              📽️ BPE 合并动画 — "transformer" 分词过程
            </div>
            <div style={{ fontSize: 12, color: '#3a3a50', marginTop: 2 }}>
              观察字符如何逐步合并为有意义的子词单元
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              onClick={() => setBpeStep(Math.max(0, bpeStep - 1))}
              disabled={bpeStep === 0}
              style={{
                padding: '6px 14px',
                background: '#1a1a24',
                border: '1px solid #3a3a50',
                borderRadius: 8,
                color: '#94a3b8',
                fontSize: 12,
                cursor: bpeStep === 0 ? 'not-allowed' : 'pointer',
              }}
            >← 上一步</button>
            <button
              onClick={startBpeAnim}
              style={{
                padding: '6px 14px',
                background: '#8b5cf6',
                border: 'none',
                borderRadius: 8,
                color: '#fff',
                fontSize: 12,
                cursor: 'pointer',
                fontWeight: 600,
              }}
            >▶ 自动播放</button>
            <button
              onClick={() => setBpeStep(Math.min(BPE_STEPS_DEMO.length - 1, bpeStep + 1))}
              disabled={bpeStep === BPE_STEPS_DEMO.length - 1}
              style={{
                padding: '6px 14px',
                background: '#1a1a24',
                border: '1px solid #3a3a50',
                borderRadius: 8,
                color: '#94a3b8',
                fontSize: 12,
                cursor: bpeStep === BPE_STEPS_DEMO.length - 1 ? 'not-allowed' : 'pointer',
              }}
            >下一步 →</button>
          </div>
        </div>

        {/* 步骤进度 */}
        <div style={{ display: 'flex', gap: 4, marginBottom: 20 }}>
          {BPE_STEPS_DEMO.map((_, i) => (
            <div
              key={i}
              onClick={() => setBpeStep(i)}
              style={{
                flex: 1,
                height: 4,
                borderRadius: 2,
                background: i <= bpeStep ? '#8b5cf6' : '#2a2a3a',
                cursor: 'pointer',
                transition: 'background 0.3s',
              }}
            />
          ))}
        </div>

        {/* 当前步骤展示 */}
        <div style={{
          background: '#0d0d14',
          border: '1px solid #2a2a3a',
          borderRadius: 12,
          padding: 20,
          minHeight: 100,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
        }}>
          <div style={{ fontSize: 13, color: '#64748b' }}>
            步骤 {bpeStep + 1} / {BPE_STEPS_DEMO.length}
            {BPE_STEPS_DEMO[bpeStep].merged &&
              <span style={{ marginLeft: 12, color: '#a78bfa', fontFamily: 'JetBrains Mono, monospace' }}>
                合并规则：{BPE_STEPS_DEMO[bpeStep].merged}
              </span>
            }
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
            {BPE_STEPS_DEMO[bpeStep].tokens.map((tok, i) => {
              const c = TOKEN_COLORS[i % TOKEN_COLORS.length]
              const isNew = bpeStep > 0 && !BPE_STEPS_DEMO[bpeStep - 1]?.tokens.includes(tok)
                         && BPE_STEPS_DEMO[bpeStep].tokens.filter(t => t === tok).length > 0
              return (
                <span key={i} style={{
                  padding: '8px 14px',
                  background: isNew ? '#8b5cf620' : c.bg,
                  border: `1.5px solid ${isNew ? '#8b5cf6' : c.border + '60'}`,
                  borderRadius: 8,
                  fontSize: 16,
                  color: isNew ? '#c4b5fd' : c.text,
                  fontFamily: 'JetBrains Mono, monospace',
                  fontWeight: isNew ? 700 : 400,
                  boxShadow: isNew ? '0 0 12px #8b5cf640' : 'none',
                  transition: 'all 0.3s',
                }}>
                  {tok}
                </span>
              )
            })}
          </div>
          <div style={{ fontSize: 12, color: '#3a3a50' }}>
            {BPE_STEPS_DEMO[bpeStep].tokens.length} 个 token
            → {bpeStep === BPE_STEPS_DEMO.length - 1 ? '✓ 分词完成' : '继续合并...'}
          </div>
        </div>

        {/* 公式 */}
        <div style={{
          marginTop: 16,
          padding: '12px 16px',
          background: '#0d0d14',
          border: '1px solid #2a2a3a',
          borderRadius: 10,
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: 12,
          color: '#64748b',
          lineHeight: 1.8,
        }}>
          <span style={{ color: '#8b5cf6' }}>BPE 算法：</span>
          {'  '}<span style={{ color: '#94a3b8' }}>初始化</span>: vocab = 所有字符 (256 bytes)<br />
          {'  '}<span style={{ color: '#94a3b8' }}>迭代</span>: while len(vocab) {'<'} target_size:<br />
          {'  '}{'  '}pair = argmax(count_pairs(corpus))<br />
          {'  '}{'  '}merge(corpus, pair); vocab.add(pair[0]+pair[1])
        </div>
      </div>
    </div>
  )
}
