# 梨园雅韵·戏曲伴奏播放器 — 技术架构文档

## 1. 架构设计
纯前端单页应用，**无后端**。音频由 Web Audio API 处理，实时变调变速由 `@soundtouchjs/audio-worklet`（SoundTouchJS 的 AudioWorklet 实现）在音频渲染线程完成，数据持久化用 IndexedDB（音频 Blob + 元数据）。断网可用。

```mermaid
flowchart TD
    subgraph "前端应用(React+Vite)"
        "UI层(组件)" --> "状态层(zustand store)"
        "状态层(zustand store)" --> "音频引擎(AudioEngine)"
        "音频引擎(AudioEngine)" --> "WebAudio节点图"
        "UI层(组件)" --> "波形可视化(Waveform Canvas)"
        "音频引擎(AudioEngine)" --> "IndexedDB封装(db)"
        "IndexedDB封装(db)" --> "音频Blob与元数据持久化"
    end
    "WebAudio节点图" --> "扬声器输出"
```

## 2. 技术栈
- 前端：React@18 + TypeScript + Vite@6 + TailwindCSS@3（现有脚手架，`@/` 别名、`cn()` 工具）
- 状态：zustand@5
- 图标：lucide-react
- 实时变调变速：`@soundtouchjs/audio-worklet`（AudioWorklet，基于 SoundTouch WSOLA 算法，纯前端运行时无网络请求）
- 持久化：IndexedDB（原生封装，存音频 Blob 与元数据 + 板式标记）
- 字体：`@fontsource/ma-shan-zheng`（本地打包，书法标题，断网不丢韵味）+ Google Fonts `Noto Serif SC`（正文，断网降级系统宋体栈）
- 初始化工具：现有 Vite 脚手架

## 3. 路由定义
| 路由 | 用途 |
|------|------|
| `/` | 主播放台（戏曲伴奏播放器） |

## 4. 音频处理架构（核心）

### 4.1 节点图
`AudioBufferSourceNode` → `SoundTouchNode` → `GainNode` → `AudioContext.destination`

### 4.2 调门（变调不变速）
- 通过 `SoundTouchNode.pitchSemitones`（AudioParam）设置，支持小数半音，步进 0.05 半音 = 5 音分，满足"误差 ≤ 5 音分"。
- 范围 ±6 半音。实时拖动即时生效（AudioWorklet 线程）。

### 4.3 速度（变速不变调）
- 通过 `source.playbackRate`（AudioBufferSourceNode）设置速度倍率（0.5–1.5），并同步设置 `SoundTouchNode.playbackRate`，处理器自动补偿音高，实现变速不变调。
- SoundTouch WSOLA 算法在 0.5–1.5 区间稳定，无明显失真。

### 4.4 AB 循环
- 设置 `source.loop = true`、`source.loopStart = A`、`source.loopEnd = B`（基于原始 buffer 时间坐标）。
- 循环由音频硬件调度，落点精度亚毫秒级，远优于 50ms 要求。

### 4.5 进度与 seek
- 播放位置基于 `AudioContext.currentTime` 与 start 时间差 × tempo 计算，AB 循环开启时对区间取模。
- seek：stop 当前 source → 重建 source（保留 buffer、loop、playbackRate）设新 offset → start；SoundTouchNode 复用，仅更新参数。

### 4.6 SoundTouchNode 初始化（Vite 集成）
```ts
import processorUrl from '@soundtouchjs/audio-worklet/processor?url';
import { SoundTouchNode } from '@soundtouchjs/audio-worklet';
await SoundTouchNode.register(audioCtx, processorUrl);
const stNode = new SoundTouchNode({ context: audioCtx });
```

## 5. 波形可视化
- 解码后预计算降采样峰值包络（min/max per pixel bucket），存 `Float32Array`。
- Canvas 双通道镜像绘制，暗金描边，朱红游标。
- **调门同步**：按 `pitchRatio = 2^(semitones/12)` 对峰值数组重采样到显示宽度——升调波形视觉变密、降调变疏。tempo 不影响波形形状（仅影响进度推进速度）。

## 6. 数据模型

### 6.1 数据模型定义
```mermaid
erDiagram
    Track ||--o{ Marker : has
    Track {
        string id PK
        string name
        number duration
        number sampleRate
        number channels
        string mimeType
        number size
        blob audioBlob
        number pitch
        number tempo
        number abStart
        number abEnd
        boolean abEnabled
        number createdAt
    }
    Marker {
        string id PK
        string trackId FK
        number time
        string banshi
        string label
    }
```

### 6.2 IndexedDB 定义
- 数据库 `liyun_player`，version 1
- Object Store `tracks`：keyPath `id`，索引 `createdAt`
- Object Store `markers`：keyPath `id`，索引 `trackId`

## 7. 精度与质量保障（验收标准对照）
1. **调门半音误差 ≤ 5 音分**：`pitchSemitones` 为浮点 AudioParam，0.05 半音步进；SoundTouch 算法音高精度亚音分级。
2. **变速不变调无明显失真**：WSOLA 时域算法，0.5–1.5 倍速稳定区间，由 `playbackRate` 驱动 + 处理器自动补偿。
3. **AB 循环落点 ≤ 50ms**：`AudioBufferSourceNode.loop` 硬件级调度，亚毫秒精度。
4. **断网可用**：前端纯静态构建，`@fontsource` 本地标题字体，IndexedDB 本地存储，运行时无网络依赖（正文字体 CDN 断网降级系统宋体栈，不影响功能）。

## 8. 模块划分
| 模块 | 路径 | 职责 |
|------|------|------|
| 音频引擎 | `src/audio/AudioEngine.ts` | AudioContext、SoundTouchNode、解码、播放/暂停/seek、AB loop、参数下发 |
| 状态 | `src/audio/store.ts` | zustand：播放列表、当前曲目、pitch/tempo/AB/标记 |
| 存储 | `src/audio/db.ts` | IndexedDB 原生封装：tracks/markers 增删查 |
| 波形 | `src/components/Waveform.tsx` | Canvas 峰值绘制、调门同步重采样、游标/标记/AB 区间 |
| 传输控制 | `src/components/Transport.tsx` | 播放/暂停/停止/上下曲/进度条/时间码 |
| 调门速度 | `src/components/PitchSpeed.tsx` | 半音旋钮、倍率旋钮、重置 |
| AB 循环 | `src/components/ABLoop.tsx` | 设 A/B、清除、循环开关 |
| 板式打点 | `src/components/Markers.tsx` | 进度条打点、命名、跳转、删除 |
| 播放列表 | `src/components/Playlist.tsx` | 上传、列表、删除、重命名、选中 |
| 主页 | `src/pages/Home.tsx` | 组合布局 |
| 样式 | `src/index.css` | 暗金云纹变量、字体、纹样 |
