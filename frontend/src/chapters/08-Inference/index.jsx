import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useApi } from '../../hooks/useApi.js'

const BASE_URL = '/api'

// 概率分布柱状图
function ProbBarChart({ vocab, probs, chosenIdx, title, color = '#6366f1' }) {
  if (!vocab || !probs) return null
  const maxP = Math.max(...probs, 0.01)

  return (
    <div>
      {title && (
        <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>{title}</div>
      )}
      <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 80 }}>
        {vocab.map((word, i) => {
          const p = probs[i] || 0
          const h = (p / maxP) * 72
          const isChosen = i === chosenIdx
          const isActive = p > 0.001

          return (
            <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
              <div style={{
                width: '100%',
                height: `${Math.max(2, h)}px`,
                background: isChosen ? '#fbbf24' : isActive ? `${color}` : '#2a2a3a',
                borderRadius: '3px 3px 0 0',
                border: isChosen ? '1px solid #fbbf24' : 'none',
                boxShadow: isChosen ? '0 0 8px #fbbf2480' : 'none',
                transition: 'height 0.3s ease, background 0.2s',
                opacity: isActive ? 1 : 0.2,
              }} />
              <span style={{
                fontSize: 8,
                color: isChosen ? '#fbbf24' : '#64748b',
                fontFamily: 'JetBrains Mono, monospace',
                textAlign: 'center',
                overflow: 'hidden',
                maxWidth: '100%',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }} title={word}>
                {word.length > 3 ? word.slice(0, 3) : word}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// 采样参数滑块
function ParamSlider({ label, value, min, max, step, onChange, color, description }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
        <div>
          <span style={{ fontSize: 13, fontWeight: 600, color, fontFamily: 'JetBrains Mono, monospace' }}>
            {label}
          </span>
          <span style={{ fontSize: 11, color: '#64748b', marginLeft: 8 }}>{description}</span>
        </div>
        <span style={{
          fontSize: 14, fontWeight: 700, color,
          fontFamily: 'JetBrains Mono, monospace',
          minWidth: 40, textAlign: 'right',
        }}>
          {value}
        </span>
      </div>
      <input
        type="range"
        min={min} max={max} step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        style={{ width: '100%', accentColor: color }}
      />
    </div>
  )
}

export default function InferenceChapter() {
  const { post, loading: apiLoading } = useApi()

  // 生成状态
  const [prompt, setPrompt] = useState('大语言模型通过注意力机制')
  const [generatedText, setGeneratedText] = useState('')
  const [generatedTokens, setGeneratedTokens] = useState([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [lastSamplingInfo, setLastSamplingInfo] = useState(null)
  const esRef = useRef(null)

  // 采样参数
  const [temperature, setTemperature] = useState(0.8)
  const [topK, setTopK] = useState(40)
  const [topP, setTopP] = useState(0.9)

  // 实时概率分布（不生成）
  const [samplingDemo, setSamplingDemo] = useState(null)
  const [demoLoading, setDemoLoading] = useState(false)

  // 获取实时概率分布演示
  const fetchSamplingDemo = useCallback(async () => {
    setDemoLoading(true)
    try {
      const data = await post('/sampling-demo', {
        temperature,
        top_k: topK,
        top_p: topP,
      })
      setSamplingDemo(data)
    } catch (e) {
      console.error(e)
    } finally {
      setDemoLoading(false)
    }
  }, [temperature, topK, topP, post])

  useEffect(() => {
    const timer = setTimeout(fetchSamplingDemo, 300)
    return () => clearTimeout(timer)
  }, [fetchSamplingDemo])

  // 停止生成
  const stopGeneration = () => {
    if (esRef.current) {
      esRef.current.close()
      esRef.current = null
    }
    setIsGenerating(false)
  }

  // 开始生成
  const startGeneration = () => {
    if (isGenerating) {
      stopGeneration()
      return
    }

    stopGeneration()
    setGeneratedText('')
    setGeneratedTokens([])
    setLastSamplingInfo(null)
    setIsGenerating(true)

    const params = new URLSearchParams({
      prompt,
      max_tokens: 50,
      temperature,
      top_k: topK,
      top_p: topP,
    })

    const es = new EventSource(`${BASE_URL}/generate?${params}`)
    esRef.current = es

    es.onmessage = (e) => {
      if (e.data === '[DONE]') {
        es.close()
        esRef.current = null
        setIsGenerating(false)
        return
      }
      try {
        const data = JSON.parse(e.data)
        if (data.done) {
          es.close()
          esRef.current = null
          setIsGenerating(false)
          return
        }
        if (data.token) {
          setGeneratedTokens(prev => [...prev, data.token])
          setGeneratedText(prev => prev + data.token)
          if (data.sampling_info) {
            setLastSamplingInfo(data.sampling_info)
          }
        }
      } catch (err) {}
    }

    es.onerror = () => {
      es.close()
      esRef.current = null
      setIsGenerating(false)
    }
  }

  useEffect(() => () => stopGeneration(), [])

  const samplingExamples = [
    { temp: 0.1, topk: 1,  topp: 1.0, label: '贪心 (Greedy)', desc: '总选最高概率，确定性输出' },
    { temp: 0.7, topk: 40, topp: 0.9, label: '平衡采样',       desc: '连贯性与多样性均衡' },
    { temp: 1.5, topk: 0,  topp: 1.0, label: '高温度 (创意)',  desc: '更随机，适合创意写作' },
    { temp: 1.0, topk: 5,  topp: 1.0, label: 'Top-5 采样',     desc: '只从前5个候选中采样' },
  ]

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, color: '#e2e8f0', margin: 0, marginBottom: 8 }}>
          推理与采样 (Inference & Sampling)
        </h1>
        <p style={{ color: '#64748b', margin: 0 }}>
          LLM 的生成过程：<b style={{ color: '#e879f9' }}>自回归预测下一个 token</b>，采样策略决定生成的多样性与质量
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

        {/* 左列：实时生成 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 生成区 */}
          <div style={{
            background: '#111118',
            border: '1px solid #2a2a3a',
            borderRadius: 16,
            padding: 20,
          }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 14 }}>
              ⚡ 自回归生成演示
            </div>

            {/* Prompt 输入 */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>输入提示词 (Prompt)</div>
              <textarea
                value={prompt}
                onChange={e => setPrompt(e.target.value)}
                rows={2}
                style={{
                  width: '100%',
                  background: '#1a1a24',
                  border: '1px solid #3a3a50',
                  borderRadius: 8,
                  padding: '8px 12px',
                  color: '#e2e8f0',
                  fontSize: 13,
                  outline: 'none',
                  resize: 'none',
                  lineHeight: 1.6,
                  fontFamily: 'Inter, sans-serif',
                }}
              />
            </div>

            {/* 快速示例 */}
            <div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
              {[
                '大语言模型通过注意力机制',
                '深度学习的核心原理是',
                'Transformer 架构的优势',
              ].map(ex => (
                <button key={ex} onClick={() => setPrompt(ex)} style={{
                  padding: '3px 10px',
                  background: '#1a1a24',
                  border: '1px solid #3a3a50',
                  borderRadius: 20,
                  color: '#64748b',
                  fontSize: 11,
                  cursor: 'pointer',
                }}>
                  {ex}
                </button>
              ))}
            </div>

            {/* 生成按钮 */}
            <button
              onClick={startGeneration}
              style={{
                width: '100%',
                padding: '10px',
                background: isGenerating ? '#ef444420' : '#e879f920',
                border: `1px solid ${isGenerating ? '#ef4444' : '#e879f9'}`,
                borderRadius: 10,
                color: isGenerating ? '#f87171' : '#f0abfc',
                fontSize: 14,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                transition: 'all 0.2s',
              }}
            >
              {isGenerating ? (
                <>
                  <div className="spinner" />
                  停止生成
                </>
              ) : '▶ 开始生成'}
            </button>
          </div>

          {/* 生成结果 */}
          <div style={{
            background: '#111118',
            border: '1px solid #2a2a3a',
            borderRadius: 16,
            padding: 20,
            minHeight: 140,
          }}>
            <div style={{ fontSize: 12, color: '#64748b', marginBottom: 10 }}>
              生成输出 {isGenerating && <span style={{ color: '#e879f9' }}>（生成中...）</span>}
            </div>
            <div style={{
              fontSize: 15,
              color: '#94a3b8',
              lineHeight: 1.8,
              minHeight: 60,
            }}>
              <span style={{ color: '#64748b' }}>{prompt}</span>
              {generatedTokens.map((tok, i) => (
                <span
                  key={i}
                  style={{
                    color: '#e2e8f0',
                    background: i === generatedTokens.length - 1
                      ? '#e879f915'
                      : 'transparent',
                    borderRadius: 2,
                    padding: i === generatedTokens.length - 1 ? '0 2px' : 0,
                    transition: 'background 0.3s',
                  }}
                >
                  {tok}
                </span>
              ))}
              {isGenerating && (
                <span style={{
                  display: 'inline-block',
                  width: 2, height: 16,
                  background: '#e879f9',
                  marginLeft: 2,
                  animation: 'cursorBlink 0.8s ease-in-out infinite',
                }} />
              )}
            </div>
            {generatedTokens.length > 0 && (
              <div style={{ marginTop: 10, fontSize: 11, color: '#3a3a50' }}>
                已生成 {generatedTokens.length} 个 token
              </div>
            )}
          </div>

          {/* 最后一步采样信息 */}
          {lastSamplingInfo && (
            <div style={{
              background: '#111118',
              border: '1px solid #2a2a3a',
              borderRadius: 16,
              padding: 16,
            }}>
              <div style={{ fontSize: 12, color: '#64748b', marginBottom: 10 }}>
                最后一步采样：选中 "<span style={{ color: '#fbbf24' }}>{lastSamplingInfo.chosen_token}</span>"
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <ProbBarChart
                  vocab={lastSamplingInfo.display_vocab || []}
                  probs={lastSamplingInfo.original_probs}
                  chosenIdx={lastSamplingInfo.chosen_idx}
                  title="原始概率分布"
                  color="#6366f180"
                />
                <ProbBarChart
                  vocab={lastSamplingInfo.display_vocab || []}
                  probs={lastSamplingInfo.final_probs}
                  chosenIdx={lastSamplingInfo.chosen_idx}
                  title={`经过 T=${temperature}/top-k=${topK}/top-p=${topP} 后`}
                  color="#e879f9"
                />
              </div>
            </div>
          )}
        </div>

        {/* 右列：参数控制 + 实时概率展示 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 参数面板 */}
          <div style={{
            background: '#111118',
            border: '1px solid #2a2a3a',
            borderRadius: 16,
            padding: 20,
          }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>
              🎛️ 采样参数调节
            </div>

            <ParamSlider
              label="temperature"
              value={temperature}
              min={0.1} max={2.0} step={0.1}
              onChange={setTemperature}
              color="#f59e0b"
              description="控制随机性：越高越随机"
            />
            <ParamSlider
              label="top_k"
              value={topK}
              min={0} max={50} step={1}
              onChange={setTopK}
              color="#0ea5e9"
              description="只从前K个候选采样（0=不限制）"
            />
            <ParamSlider
              label="top_p"
              value={topP}
              min={0.1} max={1.0} step={0.05}
              onChange={setTopP}
              color="#10b981"
              description="保留累积概率达到p的最小token集"
            />

            {/* 快速预设 */}
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 8 }}>快速预设：</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {samplingExamples.map(ex => (
                  <button
                    key={ex.label}
                    onClick={() => {
                      setTemperature(ex.temp)
                      setTopK(ex.topk)
                      setTopP(ex.topp)
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '7px 12px',
                      background: '#1a1a24',
                      border: '1px solid #2a2a3a',
                      borderRadius: 8,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: 12, color: '#e2e8f0', fontWeight: 500 }}>{ex.label}</span>
                      <span style={{ fontSize: 10, color: '#64748b', marginLeft: 8 }}>{ex.desc}</span>
                    </div>
                    <span style={{
                      fontSize: 10,
                      color: '#64748b',
                      fontFamily: 'JetBrains Mono, monospace',
                    }}>
                      T={ex.temp} k={ex.topk} p={ex.topp}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 实时概率分布 */}
          {samplingDemo && (
            <div style={{
              background: '#111118',
              border: '1px solid #2a2a3a',
              borderRadius: 16,
              padding: 20,
            }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>
                📊 采样步骤可视化（实时）
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <ProbBarChart
                  vocab={samplingDemo.vocab}
                  probs={samplingDemo.original_probs}
                  title="① 原始 Logits → Softmax 概率"
                  color="#6366f1"
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ flex: 1, height: 1, background: '#2a2a3a' }} />
                  <span style={{ fontSize: 10, color: '#f59e0b', fontFamily: 'monospace' }}>
                    ÷ temperature={temperature}
                  </span>
                  <div style={{ flex: 1, height: 1, background: '#2a2a3a' }} />
                </div>
                <ProbBarChart
                  vocab={samplingDemo.vocab}
                  probs={samplingDemo.probs_after_temp}
                  title="② 应用 Temperature"
                  color="#f59e0b"
                />
                {topK > 0 && (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ flex: 1, height: 1, background: '#2a2a3a' }} />
                      <span style={{ fontSize: 10, color: '#0ea5e9', fontFamily: 'monospace' }}>
                        top_k={topK} 过滤
                      </span>
                      <div style={{ flex: 1, height: 1, background: '#2a2a3a' }} />
                    </div>
                    <ProbBarChart
                      vocab={samplingDemo.vocab}
                      probs={samplingDemo.probs_after_topk}
                      title="③ Top-K 过滤"
                      color="#0ea5e9"
                    />
                  </>
                )}
                {topP < 1.0 && (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ flex: 1, height: 1, background: '#2a2a3a' }} />
                      <span style={{ fontSize: 10, color: '#10b981', fontFamily: 'monospace' }}>
                        top_p={topP} 核采样
                      </span>
                      <div style={{ flex: 1, height: 1, background: '#2a2a3a' }} />
                    </div>
                    <ProbBarChart
                      vocab={samplingDemo.vocab}
                      probs={samplingDemo.probs_after_topp}
                      title="④ Top-P 核采样"
                      color="#10b981"
                    />
                  </>
                )}
              </div>

              {/* 保留的 token */}
              <div style={{
                marginTop: 12,
                padding: '8px 12px',
                background: '#1a1a24',
                borderRadius: 8,
                fontSize: 11,
                color: '#64748b',
              }}>
                当前保留候选词：
                <span style={{ color: '#e2e8f0' }}>
                  {samplingDemo.vocab.filter((_, i) => samplingDemo.kept_mask[i]).join(', ')}
                </span>
                <span style={{ marginLeft: 6 }}>
                  ({samplingDemo.kept_mask.filter(Boolean).length} / {samplingDemo.vocab.length})
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 底部：自回归生成流程图 */}
      <div style={{
        marginTop: 24,
        background: '#111118',
        border: '1px solid #2a2a3a',
        borderRadius: 16,
        padding: 24,
      }}>
        <div style={{ fontSize: 14, fontWeight: 600, color: '#94a3b8', marginBottom: 16 }}>
          🔄 自回归生成流程
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 0, overflowX: 'auto' }}>
          {[
            { icon: '📝', label: 'Prompt', sub: '输入提示词', color: '#94a3b8' },
            null,
            { icon: '🔢', label: 'Tokenize', sub: '分词 → Token IDs', color: '#8b5cf6' },
            null,
            { icon: '🧠', label: 'Forward Pass', sub: '完整前向传播', color: '#6366f1' },
            null,
            { icon: '📊', label: 'Logits', sub: '词表概率分布', color: '#0ea5e9' },
            null,
            { icon: '🎲', label: 'Sample', sub: 'T/TopK/TopP 采样', color: '#e879f9' },
            null,
            { icon: '➕', label: 'Append', sub: '追加到序列', color: '#10b981' },
            null,
            { icon: '🔁', label: 'Repeat', sub: '直到 EOS', color: '#f59e0b', badge: 'loop' },
          ].map((step, i) => {
            if (step === null) {
              return (
                <div key={i} style={{ color: '#3a3a50', fontSize: 20, padding: '0 4px' }}>→</div>
              )
            }
            return (
              <div key={i} style={{
                background: `${step.color}10`,
                border: `1px solid ${step.color}25`,
                borderRadius: 10,
                padding: '10px 12px',
                textAlign: 'center',
                minWidth: 90,
                flexShrink: 0,
                position: 'relative',
              }}>
                {step.badge && (
                  <div style={{
                    position: 'absolute',
                    top: -8,
                    right: -4,
                    background: '#f59e0b',
                    color: '#000',
                    fontSize: 9,
                    fontWeight: 700,
                    padding: '2px 4px',
                    borderRadius: 4,
                  }}>
                    {step.badge}
                  </div>
                )}
                <div style={{ fontSize: 20, marginBottom: 4 }}>{step.icon}</div>
                <div style={{ fontSize: 12, fontWeight: 600, color: step.color }}>{step.label}</div>
                <div style={{ fontSize: 10, color: '#64748b' }}>{step.sub}</div>
              </div>
            )
          })}
        </div>
        <div style={{ marginTop: 12, fontSize: 11, color: '#3a3a50' }}>
          KV Cache 优化：从第二步起，Forward Pass 只处理最新 1 个 token（Query），K/V 从 Cache 中读取
        </div>
      </div>

      <style>{`
        @keyframes cursorBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
      `}</style>
    </div>
  )
}
