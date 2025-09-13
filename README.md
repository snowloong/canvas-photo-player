# Canvas Photo Player 开发文档

# 分步开发指南

本指南帮助你按阶段实现 Canvas Photo Player 组件，适合个人开发或团队协作。

## 步骤一：项目初始化
- 初始化 npm 包：`npm init -y`
- 配置 TypeScript：`tsc --init`
- 新建目录结构（src、demo、test 等）
- 安装依赖（如 jest、eslint、prettier 等）

## 步骤二：核心类开发
- 在 `src/player.ts` 实现 `CanvasPhotoPlayer` 类：
   - 支持图片加载、canvas 渲染
   - 实现基本的图片切换、缩放、旋转、拖拽
- 在 `src/utils.ts` 编写矩阵变换、手势识别等工具函数
- 在 `src/index.ts` 导出主类

## 步骤三：Web Component 封装
- 在 `src/web-component.ts` 封装自定义元素，继承 HTMLElement
- 属性与事件映射到核心类
- 支持 images、width、height 等属性的响应式
- 注册自定义元素

## 步骤四：交互与动画完善
- 完善鼠标、触摸手势交互逻辑
- 支持动画切换（如淡入淡出、滑动）
- 增加 loading、error 状态处理

## 步骤五：样式与自定义
- 文档中补充样式自定义说明

- 支持外部事件监听（如 change、zoom、rotate、load、error）

- 在 `test/` 编写单元测试（如 jest）
- 在 `demo/` 编写本地调试页面，覆盖单图、多图、嵌入弹窗等场景

## 步骤八：性能与兼容性优化
- 实现图片懒加载、内存释放
- 兼容主流浏览器和移动端，必要时引入 polyfill

## 步骤九：文档与发布
- 完善 README 和 API 文档
- 构建产物（`npm run build`），检查 dist 目录
- 发布 npm 包：`npm publish`

建议每完成一步，先本地测试和代码 review，确保质量再进入下一阶段。
# 架构设计

本组件采用面向对象设计，核心为 `CanvasPhotoPlayer` 类，负责图片渲染、交互处理、状态管理。Web Component 通过继承 `HTMLElement` 封装，内部复用核心类，暴露属性和事件。

主要模块：
- `player.ts`：主逻辑，管理图片、变换、事件绑定
- `utils.ts`：矩阵变换、手势识别等工具
- `web-component.ts`：自定义元素注册与属性映射

数据流：
1. 外部传入图片列表、尺寸等参数
2. 用户交互（鼠标/手势）驱动状态变更
3. 状态变更后自动重绘 canvas
4. 通过事件通知外部（如图片切换、缩放、旋转）

# 属性/方法/事件详细说明

## Web Component 属性
| 属性名      | 类型      | 说明             |
| ----------- | --------- | ----------------|
| images      | string    | 图片 URL 的 JSON 数组，支持远程链接、本地路径，支持单图或多图（如 images='"url1"' 或 images='["url1","url2"]'）|
| width       | number    | 画布宽度         |
| height      | number    | 画布高度         |
| initialIndex| number    | 初始图片索引     |

## 方法（Class API）
| 方法名      | 参数         | 返回值 | 说明         |
| ----------- | ------------| ------ | ------------|
| next        | 无           | void   | 下一张图片   |
| prev        | 无           | void   | 上一张图片   |
| zoom        | factor:number| void   | 按比例缩放   |
| rotate      | deg:number   | void   | 旋转图片     |
| resize      | width:number, height:number | void | 动态调整 canvas 尺寸并自动重绘 |
| setImages   | images:string\|string[] | void | 动态设置图片列表并重置到首张 |
| destroy     | 无           | void   | 销毁组件     |

## 事件
| 事件名   | 说明           | detail 示例           |
| -------- | -------------- | ---------------------|
| change   | 图片切换       | { index: number }    |
| zoom     | 缩放           | { zoom: number }     |
| rotate   | 旋转           | { deg: number }      |

# 交互细节

# 图片加载与错误处理

- 组件应支持图片加载中、加载失败的状态反馈（如 loading 占位、error 占位），可通过事件或插槽自定义。
- 建议监听 `load`、`error` 事件，或暴露 `on('load', ...)`、`on('error', ...)`。

# 图片切换动画

- 支持淡入淡出、滑动等切换动画，可通过属性或方法配置动画类型。
- 动画可扩展，建议提供 `animation` 属性（如 'fade'、'slide'、'none'）。

# 样式自定义

- 支持通过 CSS 变量或自定义 class 覆盖默认样式。
- 推荐暴露如 `--cpp-bg-color`、`--cpp-loading-color` 等 CSS 变量。
- Web Component 默认样式封装在 shadow DOM，可通过 `::part` 或 `:host` 选择器自定义。

# 国际化/多语言

- 组件内如有文案（如“加载中”、“加载失败”），建议支持多语言配置。
- 可通过属性 `locale` 或插槽自定义文案。

# 性能优化建议

- 支持图片懒加载，仅加载当前及相邻图片，减少内存占用。
- 大图建议开启图片解码优化（如 `decode()`）。
- 切换图片时及时释放前一张图片资源。

# 事件参数结构示例

- `change` 事件：`{ index: number, url: string }`
- `zoom` 事件：`{ zoom: number }`
- `rotate` 事件：`{ deg: number }`
- `load` 事件：`{ index: number, url: string, success: boolean }`
- `error` 事件：`{ index: number, url: string, error: Error }`

# 组件生命周期

- 挂载：初始化 canvas、绑定事件、加载首张图片
- 卸载/销毁：移除事件监听、释放图片资源、清理定时器
- Web Component 可监听 `connectedCallback`、`disconnectedCallback`

# 兼容性说明

- 兼容主流现代浏览器（Chrome 60+、Safari 12+、Edge 79+、Firefox 60+）
- 移动端适配 iOS 12+、Android 8+
- 低版本浏览器不支持 Web Components 时可用 polyfill

# 安全性建议

- 图片链接建议校验合法性，防止 XSS
- 不信任的图片源建议加 referrerpolicy="no-referrer"、crossorigin="anonymous"

# 典型用例/场景代码片段

## 单图查看
```html
<canvas-photo-player images='"https://example.com/1.jpg"' width="600" height="400"></canvas-photo-player>
```

## 多图轮播
```html
<canvas-photo-player images='["1.jpg","2.jpg","3.jpg"]' width="800" height="600"></canvas-photo-player>
```

## 嵌入弹窗
```html
<dialog open>
   <canvas-photo-player images='["1.jpg"]' width="500" height="300"></canvas-photo-player>
</dialog>
```

## 自定义 loading/error
```html
<canvas-photo-player>
   <span slot="loading">加载中...</span>
   <span slot="error">加载失败</span>
</canvas-photo-player>
```

## PC 端
- 拖拽图片：鼠标左键拖动
- 缩放：鼠标滚轮（以指针为中心）
- 旋转：Shift + 拖拽

## 移动端
- 拖拽图片：单指拖动
- 缩放：双指捏合
- 旋转：双指旋转

所有交互均通过监听原生事件（pointer/touch/mouse）并结合矩阵变换实现。

# 跨框架集成注意事项

- Web Component 属性需用字符串传递（如 images='["1.jpg"]'）
- 事件通过 `addEventListener` 监听，不能用 Vue/React 的 onXxx 语法
- React 需确保自定义元素已注册（import '.../web-component'）
- Vue3 支持自定义元素，Vue2 需配置 ignoredElements

# 本地开发、调试、打包、发布流程

1. `npm run dev` 启动本地 demo，支持热更新
2. `npm run build` 生成 dist 目录，包含 ESM/CJS/Web Component 构建
3. `npm test` 运行单元测试
4. `npm publish` 发布到 npm（需先登录）

# 目录结构与职责

- `src/`：核心源码
   - `index.ts`：入口，导出主类和 Web Component 注册
   - `player.ts`：CanvasPhotoPlayer 实现
   - `web-component.ts`：自定义元素封装
   - `utils.ts`：工具函数
- `demo/`：本地调试页面
- `test/`：单元测试
- `dist/`：构建产物

# 常见问题与扩展建议

- 图片跨域加载失败：确保图片服务器允许 CORS
- 容器尺寸变化需手动调用 `resize()`（如有实现）
- 可扩展支持更多手势、动画、图片加载占位符等


## 项目简介

Canvas Photo Player 是一个基于 TypeScript 的 npm 库，使用 HTML5 Canvas 实现图片播放，支持 PC 和移动端，具备手势与鼠标的缩放、旋转、拖拽等交互能力。

## 主要特性
- 支持图片轮播与切换
- 鼠标拖拽、滚轮缩放、Shift+拖拽旋转（PC）
- 双指捏合缩放、双指旋转、单指拖拽（移动端）
- 高性能 Canvas 渲染
- TypeScript 类型安全
- 支持 Web Components，可直接在 Vue、React 等主流框架中使用

## 目录结构建议
```
canvas-photo-player/
├── src/                # 核心源码
│   ├── index.ts        # 入口文件
│   ├── player.ts       # 主组件实现
│   └── utils.ts        # 工具函数
├── demo/               # 示例与本地调试
├── test/               # 单元测试
├── package.json        # npm 配置
├── tsconfig.json       # TypeScript 配置
├── README.md           # 项目说明
```

## 安装与使用

### 安装
```bash
npm install canvas-photo-player
```

### 作为 Web Component 使用
#### slot 自定义 loading/error

可通过 slot 方式自定义 loading 和 error 内容，优先级高于类默认实现。例如：

```html
<canvas-photo-player images='["1.jpg"]' width="400" height="300">
   <div slot="loading" style="color:#1976d2;font-size:22px;">
      <svg width="32" height="32" viewBox="0 0 50 50" style="vertical-align:middle;"><circle cx="25" cy="25" r="20" fill="none" stroke="#1976d2" stroke-width="4" stroke-dasharray="31.4 31.4" stroke-linecap="round"><animateTransform attributeName="transform" type="rotate" from="0 25 25" to="360 25 25" dur="1s" repeatCount="indefinite"/></circle></svg>
      Slot 加载中...
   </div>
   <div slot="error" style="color:#c00;font-size:22px;"><b>Slot 加载失败</b> <span style="font-size:16px;">😢</span></div>
</canvas-photo-player>
```

插槽内容会在 loading/error 状态时自动显示，未插入时回退到默认样式。

| setLoading   | content:string\|HTMLElement\|false | void | 显示/关闭 loading 状态（动态/自定义） |
| setError     | content:string\|HTMLElement\|false | void | 显示/关闭 error 状态（动态/自定义）   |
- `setLoading(content)` 显示/关闭 loading 状态（content 可为 string/HTMLElement/false）
- `setError(content)`   显示/关闭 error 状态（content 可为 string/HTMLElement/false）
#### setLoading/setError 用法示例
```js
player.setLoading("<div style='color:#1976d2'>加载中...</div>");
setTimeout(() => player.setLoading(false), 2000); // 2秒后关闭 loading
player.setError("<div style='color:#c00'>加载失败</div>");
setTimeout(() => player.setError(false), 2000); // 2秒后关闭 error
```

本库支持自定义元素（Web Components），可直接在任何支持 Web Components 的框架中使用。

#### 注册自定义元素
```typescript
import 'canvas-photo-player/dist/web-component';
```

#### HTML 直接用法
```html
<canvas-photo-player
   images='["1.jpg","2.jpg"]'
   width="800"
   height="600">
</canvas-photo-player>
```

#### 在 Vue 中使用
```vue
<template>
   <canvas-photo-player
      images='["1.jpg","2.jpg"]'
      width="800"
      height="600">
   </canvas-photo-player>
</template>
```

#### 在 React 中使用
```jsx
import 'canvas-photo-player/dist/web-component';

export default function App() {
   return (
      <canvas-photo-player
         images='["1.jpg","2.jpg"]'
         width="800"
         height="600"
      ></canvas-photo-player>
   );
}
```

#### 事件监听
可通过 `addEventListener` 监听自定义事件，例如：
```js
const el = document.querySelector('canvas-photo-player');
el.addEventListener('change', e => {
   console.log('当前图片索引', e.detail.index);
});
```

### 基本用法
```typescript
import { CanvasPhotoPlayer } from 'canvas-photo-player';

const container = document.getElementById('player-container');
const player = new CanvasPhotoPlayer(container, {
  images: ['1.jpg', '2.jpg'],
  width: 800,
  height: 600,
});

player.next();
player.zoom(1.2);
player.rotate(90);
```

### HTML 示例
```html
<div id="player-container" style="width:800px;height:600px;"></div>
```

## API 说明

### 构造函数
```typescript
new CanvasPhotoPlayer(container: HTMLElement, options: PlayerOptions)
```

**options 支持参数：**
- `images: string | string[]`  图片 URL，可以是单个字符串（单图）或字符串数组（多图），支持远程链接、本地路径
- `width?: number`    画布宽度
- `height?: number`   画布高度
- `initialIndex?: number` 初始图片索引
- `locale?: Partial<PlayerLocale>`  多语言文案
- `animation?: 'fade' | 'slide' | 'none'` 切换动画
- `onLoading?: (ctx, width, height) => void`  自定义 loading 渲染回调，参数为 canvas context、宽、高
- `onError?: (ctx, width, height, error?) => void`  自定义 error 渲染回调，参数为 canvas context、宽、高、错误对象

> 若未提供 onLoading/onError，则使用内置默认样式和文案。

**示例：自定义 loading/error**
```js
const player = new CanvasPhotoPlayer(container, {
   images: [...],
   onLoading(ctx, w, h) {
      ctx.save();
      ctx.fillStyle = '#ffe';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f90';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Loading...', w/2, h/2);
      ctx.restore();
   },
   onError(ctx, w, h, err) {
      ctx.save();
      **options 支持参数：**
      - `images: string | string[]`  图片 URL，可以是单个字符串（单图）或字符串数组（多图），支持远程链接、本地路径
      - `width?: number`    画布宽度
      - `height?: number`   画布高度
      - `initialIndex?: number` 初始图片索引
      - `locale?: Partial<PlayerLocale>`  多语言文案
      - `animation?: 'fade' | 'slide' | 'none'` 切换动画
      - `loadingNode?: string | HTMLElement | (() => HTMLElement)`  自定义 loading DOM，可为字符串、节点或函数
      - `errorNode?: string | HTMLElement | (() => HTMLElement)`  自定义 error DOM，可为字符串、节点或函数

      > 若未提供 loadingNode/errorNode，则使用内置默认样式和文案。

      **示例：自定义 loading/error DOM**
      ```js
      const player = new CanvasPhotoPlayer(container, {
         images: [...],
         loadingNode: "<div style='color:#1976d2;font-size:22px;'><svg width='32' height='32' viewBox='0 0 50 50' style='vertical-align:middle;'><circle cx='25' cy='25' r='20' fill='none' stroke='#1976d2' stroke-width='4' stroke-dasharray='31.4 31.4' stroke-linecap='round'><animateTransform attributeName='transform' type='rotate' from='0 25 25' to='360 25 25' dur='1s' repeatCount='indefinite'/></circle></svg> 加载中...</div>",
         errorNode: "<div style='color:#c00;font-size:22px;'><b>图片加载失败</b> <span style='font-size:16px;'>😢</span></div>",
      });
      ```
   ```bash
   npm run build
   ```
4. 运行测试：
   ```bash
   npm test
   ```

## 贡献指南
- 遵循 TypeScript 书写规范
- 组件主入口为 `src/player.ts`
- 工具函数统一放在 `src/utils.ts`
- 单元测试建议使用 Jest
- PR 前请确保所有测试通过

## License
MIT
