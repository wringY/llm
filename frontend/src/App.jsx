import React, { useState } from 'react'
import Sidebar from './components/layout/Sidebar.jsx'
import Header from './components/layout/Header.jsx'

// 懒加载各章节组件
import Overview from './chapters/01-Overview/index.jsx'
import Tokenizer from './chapters/02-Tokenizer/index.jsx'
import Embedding from './chapters/03-Embedding/index.jsx'
import Attention from './chapters/04-Attention/index.jsx'
import TransformerBlock from './chapters/05-TransformerBlock/index.jsx'
import MoE from './chapters/06-MoE/index.jsx'
import KVCache from './chapters/07-KVCache/index.jsx'
import Inference from './chapters/08-Inference/index.jsx'
import RLHF from './chapters/09-RLHF/index.jsx'
import ChatFlow from './chapters/10-Chat/index.jsx'

const CHAPTER_MAP = {
  overview:    Overview,
  tokenizer:   Tokenizer,
  embedding:   Embedding,
  attention:   Attention,
  transformer: TransformerBlock,
  moe:         MoE,
  kvcache:     KVCache,
  inference:   Inference,
  rlhf:        RLHF,
  chat:        ChatFlow,
}

export default function App() {
  const [current, setCurrent] = useState('overview')

  const ChapterComponent = CHAPTER_MAP[current] || Overview

  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      background: '#0a0a0f',
      overflow: 'hidden',
    }}>
      {/* 侧边栏 */}
      <Sidebar current={current} onChange={setCurrent} />

      {/* 主内容区 */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {/* 顶部标题栏 */}
        <Header current={current} onChapterChange={setCurrent} />

        {/* 章节内容 */}
        <main style={{
          flex: 1,
          overflowY: 'auto',
          padding: '28px 32px',
        }}>
          <div key={current} className="chapter-enter">
            <ChapterComponent onNavigate={setCurrent} />
          </div>
        </main>
      </div>
    </div>
  )
}
