import React, { useState, useEffect, useCallback } from 'react'

const DEMO_TOKENS = ['大', '语', '言', '模', '型', '生', '成', '文', '本', '效', '率', '高']

function KVCacheAnimation({ useCache, speed = 800 }) {
  const [step, setStep] = useState(0)
  const [running, setRunning] = useState(false)
  const maxTokens = 8

  useEffect(() => {
    if (!running) return
    if (step >= maxTokens - 1) {
      setRunning(false)
      return
    }
    const timer = setTimeout(() => setStep(s => s + 1), speed)
    return () => clearTimeout(timer)
  }, [running, step, speed])

  const reset = () => { setStep(0); setRunning(false); }
  const start = () => { setStep(0); setRunning(true); }

  // 计算当前步骤的计算量
  const computeOps = (t) => {
    if (useCache) {
      // 只计算新 token
      return t === 0 ? (t + 1) : 1
    } else {
      // 重新计算所有 token
      return t + 1
    }
  }

  const totalOps = Array.from({ length: step + 1 }, (_, i) => computeOps(i)).reduce((a, b) => a + b, 0)

  return (
    <div style={{
      background: '#0d0d14',
      border: '1px solid #2a2a3a',
      borderRadius: 14,
      padding: 20,
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 14,
      }}>
        <div style={{
          fontSize: 13, fontWeight: 600,
          color: useCache ? '#10b981' : '#ef4444',
        }}>
          {useCache ? '✅ 使用 KV Cache' : '❌ 不使用 KV Cache'}
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button onClick={start} style={{
            padding: '4px 12px',
            background: useCache ? '#10b981' : '#ef4444',
            border: 'none',
            borderRadius: 6,
            color: '#fff',
            fontSize: 11,
            cursor: 'pointer',
            fontWeight: 600,
          }}>▶ 开始</button>
          <button onClick={reset} style={{
            padding: '4px 10px',
            background: '#1a1a24',
            border: '1px solid #3a3a50',
            borderRadius: 6,
            color: '#64748b',
            fontSize: 11,
            cursor: 'pointer',
          }}>⟳ 重置</button>
        </div>
      </div>

      {/* token 序列 */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 16, flexWrap: 'wrap' }}>
        {DEMO_TOKENS.slice(0, maxTokens).map((tok, i) => {
          const isCurrent = i === step
          const isGenerated = i <= step
          const isCached = useCache && i < step

          return (
            <div key={i} style={{
              width: 38, height: 38,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              background: isCurrent ? '#6366f120' : isCached ? '#10b98115' : isGenerated ? '#1a1a24' : '#0d0d14',
              border: `1px solid ${isCurrent ? '#6366f1' : isCached ? '#10b98140' : isGenerated ? '#3a3a50' : '#1a1a24'}`,
              borderRadius: 6,
              fontSize: 13,
              color: isCurrent ? '#a5b4fc' : isGenerated ? '#64748b' : '#2a2a3a',
              fontFamily: 'JetBrains Mono, monospace',
              transition: 'all 0.3s',
              position: 'relative',
            }}>
              {tok}
              {isCached && (
                <div style={{
                  position: 'absolute',
                  bottom: -2,
                  fontSize: 8,
                  color: '#10b981',
                  fontWeight: 700,
                }}>
                  K/V
                </div>
              )}
              {isCurrent && (
                <div style={{
                  position: 'absolute',
                  top: -18,
                  fontSize: 10,
                  color: '#6366f1',
                }}>
                  ↓
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* 当前步骤说明 */}
      <div style={{
        padding: '10px 14px',
        background: '#1a1a24',
        borderRadius: 8,
        marginBottom: 12,
        fontSize: 12,
        color: '#94a3b8',
        lineHeight: 1.6,
      }}>
        <b style={{ color: useCache ? '#10b981' : '#ef4444' }}>步骤 {step + 1}：</b>
        生成 "{DEMO_TOKENS[step]}"
        {useCache
          ? step === 0
            ? ' — 首次前向传播，计算并缓存所有 K, V'
            : ` — 复用已缓存的 K, V（${step} 个），只计算当前 token 的 Q 和新的 K, V`
          : ` — 重新计算所有 ${step + 1} 个 token 的 K, V（${step} 次重复计算）`
        }
      </div>

      {/* 计算量统计 */}
      <div style={{ display: 'flex', gap: 12 }}>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: '#64748b' }}>本步计算量</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: useCache ? '#10b981' : '#ef4444' }}>
            {computeOps(step)} token(s)
          </div>
        </div>
        <div style={{ flex: 1, textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: '#64748b' }}>累计计算量</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: useCache ? '#10b981' : '#ef4444' }}>
            {totalOps} ops
          </div>
        </div>
      </div>
    </div>
  )
}

function MemoryChart({ seqLen }) {
  const W = 400, H = 160
  const maxSeq = 100
  const padding = { top: 20, right: 20, bottom: 30, left: 50 }
  const chartW = W - padding.left - padding.right
  const chartH = H - padding.top - padding.bottom

  const scaleX = (x) => padding.left + (x / maxSeq) * chartW
  const scaleY = (y) => padding.top + chartH - (y / (maxSeq * maxSeq)) * chartH

  // 生成数据点
  const seqLens = Array.from({ length: maxSeq + 1 }, (_, i) => i)
  const noCache = seqLens.map(n => n * n)       // O(n²)
  const withCache = seqLens.map(n => n)          // O(n)

  const toPath = (data) => {
    const pts = data.map((y, i) => `${scaleX(i).toFixed(1)},${scaleY(y).toFixed(1)}`)
    return 'M ' + pts.join(' L ')
  }

  const curX = scaleX(seqLen)

  return (
    <div>
      <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 8 }}>
        计算量对比（序列长度 = {seqLen}）
      </div>
      <svg width={W} height={H} style={{ background: '#080810', borderRadius: 8 }}>
        {/* 网格 */}
        {[0.25, 0.5, 0.75, 1].map(t => (
          <React.Fragment key={t}>
            <line
              x1={padding.left} y1={padding.top + t * chartH}
              x2={W - padding.right} y2={padding.top + t * chartH}
              stroke="#1a1a2e" strokeWidth={1}
            />
          </React.Fragment>
        ))}

        {/* 曲线 */}
        <path d={toPath(noCache)} fill="none" stroke="#ef4444" strokeWidth={2} />
        <path d={toPath(withCache)} fill="none" stroke="#10b981" strokeWidth={2} />

        {/* 当前位置指示 */}
        <line x1={curX} y1={padding.top} x2={curX} y2={H - padding.bottom}
          stroke="#6366f1" strokeWidth={1} strokeDasharray="4 2" />

        {/* Y 轴标签 */}
        <text x={padding.left - 4} y={padding.top + 4} textAnchor="end" fontSize={9} fill="#64748b">O(n²)</text>
        <text x={padding.left - 4} y={H - padding.bottom} textAnchor="end" fontSize={9} fill="#64748b">0</text>

        {/* X 轴标签 */}
        <text x={W - padding.right} y={H - 2} textAnchor="end" fontSize={9} fill="#64748b">seq={maxSeq}</text>
        <text x={padding.left} y={H - 2} textAnchor="start" fontSize={9} fill="#64748b">0</text>
      </svg>

      <div style={{ display: 'flex', gap: 16, marginTop: 8, fontSize: 11 }}>
        <span style={{ color: '#ef4444' }}>— 无 Cache: O(n²)</span>
        <span style={{ color: '#10b981' }}>— 有 Cache: O(n)</span>
        <span style={{ color: '#6366f1' }}>| 当前 seq={seqLen}</span>
      </div>
    </div>
  )
}

export default function KVCacheChapter() {
  const [seqLen, setSeqLen] = useState(20)

  const noOps = seqLen * seqLen
  const withOps = seqLen
  const speedup = seqLen

  return (
    <div style={{ maxWidth: 1080, margin: '0 auto' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: '#e2e8f0', margin: 0, marginBottom: 8 }}>
          KV Cache 推理加速
        </h1>
        <p style={{ color: '#64748b', margin: 0 }}>
          在<b style={{ color: '#ef4444' }}>自回归生成</b>时，缓存历史 token 的 Key 和 Value，避免每步都重复计算
        </p>
      </div>

      {/* 核心问题说明 */}
      <div style={{
        background: '#111118',
        border: '1px solid #2a2a3a',
        borderRadius: 16,
        padding: 20,
        marginBottom: 24,
      }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 14 }}>
          ⚠️ 为什么需要 KV Cache？
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div style={{
            background: '#ef444410',
            border: '1px solid #ef444430',
            borderRadius: 10,
            padding: 16,
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#f87171', marginBottom: 8 }}>
              没有 KV Cache 的问题
            </div>
            <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.7 }}>
              生成第 n 个 token 时，需要完整地前向传播 n 个 token：<br />
              • 每次都重新计算所有历史 token 的 K, V<br />
              • 第 n 步的计算量是第 1 步的 n 倍<br />
              • 生成 100 个 token 的总计算量 ≈ 生成 1 个 token 的 <b style={{ color: '#ef4444' }}>5050 倍</b>
            </div>
          </div>
          <div style={{
            background: '#10b98110',
            border: '1px solid #10b98130',
            borderRadius: 10,
            padding: 16,
          }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#34d399', marginBottom: 8 }}>
              KV Cache 的解决方案
            </div>
            <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.7 }}>
              首次计算时缓存所有 K, V，后续每步只计算新 token 的 K, V：<br />
              • 复用缓存：Attn = softmax([Q_new @ [K_cache; K_new]]) @ [V_cache; V_new]<br />
              • 每步计算量恒为 O(1)（相对 token 数量）<br />
              • 代价：内存消耗 = <b style={{ color: '#10b981' }}>2 × layers × heads × seq_len × d_head</b>
            </div>
          </div>
        </div>
      </div>

      {/* 动画演示 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
        <KVCacheAnimation useCache={false} />
        <KVCacheAnimation useCache={true} />
      </div>

      {/* 计算量对比滑块 */}
      <div style={{
        background: '#111118',
        border: '1px solid #2a2a3a',
        borderRadius: 16,
        padding: 24,
        marginBottom: 24,
      }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>
          📊 计算量随序列长度的变化
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <span style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>
            序列长度：{seqLen}
          </span>
          <input
            type="range"
            min={1} max={100}
            value={seqLen}
            onChange={e => setSeqLen(Number(e.target.value))}
            style={{ flex: 1, accentColor: '#6366f1' }}
          />
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{
              padding: '6px 12px',
              background: '#ef444410',
              border: '1px solid #ef444430',
              borderRadius: 8,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 10, color: '#ef4444' }}>无 Cache</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#f87171' }}>{noOps.toLocaleString()}</div>
            </div>
            <div style={{
              padding: '6px 12px',
              background: '#10b98110',
              border: '1px solid #10b98130',
              borderRadius: 8,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 10, color: '#10b981' }}>有 Cache</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#34d399' }}>{withOps}</div>
            </div>
            <div style={{
              padding: '6px 12px',
              background: '#6366f110',
              border: '1px solid #6366f130',
              borderRadius: 8,
              textAlign: 'center',
            }}>
              <div style={{ fontSize: 10, color: '#6366f1' }}>加速比</div>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#818cf8' }}>{speedup}×</div>
            </div>
          </div>
        </div>

        <MemoryChart seqLen={seqLen} />
      </div>

      {/* 内存占用说明 */}
      <div style={{
        background: '#111118',
        border: '1px solid #2a2a3a',
        borderRadius: 16,
        padding: 24,
      }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>
          💾 KV Cache 内存计算
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 10 }}>内存公式：</div>
            <div style={{
              background: '#0d0d14',
              border: '1px solid #2a2a3a',
              borderRadius: 8,
              padding: '12px 14px',
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 12,
              color: '#a5b4fc',
              lineHeight: 1.8,
            }}>
              KV Cache Memory =<br />
              {'  '}2  <span style={{ color: '#64748b' }}>(K + V)</span><br />
              × layers<br />
              × num_kv_heads<br />
              × seq_len<br />
              × head_dim<br />
              × bytes_per_element
            </div>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 10 }}>示例（7B 模型，fp16）：</div>
            {[
              { label: 'layers', value: '32' },
              { label: 'num_kv_heads (GQA)', value: '8' },
              { label: 'head_dim', value: '128' },
              { label: 'seq_len = 2K', value: '≈ 256 MB' },
              { label: 'seq_len = 32K', value: '≈ 4 GB' },
              { label: 'seq_len = 200K (Claude)', value: '≈ 25 GB' },
            ].map(row => (
              <div key={row.label} style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '6px 0',
                borderBottom: '1px solid #1a1a24',
                fontSize: 12,
              }}>
                <span style={{ color: '#64748b', fontFamily: 'JetBrains Mono, monospace' }}>{row.label}</span>
                <span style={{ color: '#a5b4fc', fontFamily: 'JetBrains Mono, monospace' }}>{row.value}</span>
              </div>
            ))}
            <div style={{ marginTop: 10, fontSize: 11, color: '#64748b' }}>
              GQA 通过减少 KV heads 数量（如从 32→8）显著降低 KV Cache 占用。
              DeepSeek 的 MLA 用低秩压缩进一步减少。
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
