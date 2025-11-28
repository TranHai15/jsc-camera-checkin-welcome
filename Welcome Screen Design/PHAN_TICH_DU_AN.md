# Phân Tích Cấu Trúc Dự Án & Thư Viện

## 📋 Tổng Quan Dự Án

**Tên dự án:** Welcome Screen Design  
**Version:** 0.1.0  
**Framework:** React 18.3.1 với TypeScript  
**Build Tool:** Vite 6.3.5  
**Mục đích:** Ứng dụng hiển thị màn hình chào mừng khách hàng với hệ thống nhận diện khuôn mặt AI

---

## 🏗️ Cấu Trúc Thư Mục

```
Welcome Screen Design/
├── src/
│   ├── App.tsx                    # Component chính, quản lý state và logic
│   ├── main.tsx                   # Entry point của ứng dụng
│   ├── index.css                  # Tailwind CSS (v4.1.3)
│   ├── components/
│   │   ├── WelcomeDisplay.tsx     # Component hiển thị màn hình chào mừng (ảnh 2)
│   │   ├── VisitorsList.tsx       # Component danh sách khách bên phải
│   │   ├── figma/
│   │   │   └── ImageWithFallback.tsx  # Component xử lý ảnh với fallback
│   │   └── ui/                    # Thư viện UI components (shadcn/ui style)
│   │       ├── accordion.tsx
│   │       ├── alert.tsx
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── dialog.tsx
│   │       └── ... (50+ components)
│   ├── guidelines/
│   │   └── Guidelines.md          # Hướng dẫn cho AI
│   └── styles/
│       └── globals.css            # CSS global
├── package.json
├── vite.config.ts                # Cấu hình Vite
└── index.html
```

---

## 📚 Thư Viện Đang Sử Dụng

### 🔵 Core Framework & Build Tools

| Thư viện | Version | Mục đích |
|----------|---------|----------|
| **react** | ^18.3.1 | Framework UI chính |
| **react-dom** | ^18.3.1 | React DOM renderer |
| **vite** | 6.3.5 | Build tool & dev server |
| **@vitejs/plugin-react-swc** | ^3.10.2 | Vite plugin cho React với SWC compiler |

### 🎨 UI Component Libraries

#### **Radix UI** (Headless UI Components)
Dự án sử dụng rất nhiều components từ Radix UI - một thư viện headless UI components:

| Component | Version | Mục đích |
|-----------|---------|----------|
| @radix-ui/react-accordion | ^1.2.3 | Accordion component |
| @radix-ui/react-alert-dialog | ^1.1.6 | Alert dialog |
| @radix-ui/react-avatar | ^1.1.3 | Avatar component |
| @radix-ui/react-checkbox | ^1.1.4 | Checkbox |
| @radix-ui/react-dialog | ^1.1.6 | Modal dialog |
| @radix-ui/react-dropdown-menu | ^2.1.6 | Dropdown menu |
| @radix-ui/react-label | ^2.1.2 | Label component |
| @radix-ui/react-popover | ^1.1.6 | Popover |
| @radix-ui/react-progress | ^1.1.2 | Progress bar |
| @radix-ui/react-radio-group | ^1.2.3 | Radio buttons |
| @radix-ui/react-scroll-area | ^1.2.3 | Custom scrollbar |
| @radix-ui/react-select | ^2.1.6 | Select dropdown |
| @radix-ui/react-slider | ^1.2.3 | Slider |
| @radix-ui/react-switch | ^1.1.3 | Toggle switch |
| @radix-ui/react-tabs | ^1.1.3 | Tabs component |
| @radix-ui/react-tooltip | ^1.1.8 | Tooltip |
| ... và nhiều hơn nữa | | |

**Tổng cộng:** ~25+ Radix UI components

#### **shadcn/ui Style Components**
Dự án sử dụng pattern của shadcn/ui - các components được build trên Radix UI với Tailwind CSS styling.

### 🎭 Animation & Motion

| Thư viện | Version | Mục đích |
|----------|---------|----------|
| **motion** | * | Animation library (Framer Motion fork) |
| **framer-motion** | (dependency) | Animation framework |

**Sử dụng trong:**
- `WelcomeDisplay.tsx`: Animation cho màn hình chào mừng
- `VisitorsList.tsx`: Animation khi thêm/sửa/xóa khách trong danh sách

### 🎨 Styling & Design

| Thư viện | Version | Mục đích |
|----------|---------|----------|
| **Tailwind CSS** | v4.1.3 | Utility-first CSS framework |
| **tailwind-merge** | * | Merge Tailwind classes |
| **clsx** | * | Conditional className utility |
| **class-variance-authority** | ^0.7.1 | Component variant management |

**Cách sử dụng:**
- Tất cả styling sử dụng Tailwind CSS classes
- `cn()` utility function (từ `utils.ts`) để merge classes
- CVA (class-variance-authority) để quản lý variants của components

### 🎯 Icons

| Thư viện | Version | Mục đích |
|----------|---------|----------|
| **lucide-react** | ^0.487.0 | Icon library |

**Icons được sử dụng:**
- `User`, `Clock`, `CreditCard`, `Building2`, `Users` trong các components

### 📊 Charts & Data Visualization

| Thư viện | Version | Mục đích |
|----------|---------|----------|
| **recharts** | ^2.15.2 | Chart library (React charts) |

### 📝 Forms

| Thư viện | Version | Mục đích |
|----------|---------|----------|
| **react-hook-form** | ^7.55.0 | Form state management |
| **input-otp** | ^1.4.2 | OTP input component |

### 🎪 UI Utilities

| Thư viện | Version | Mục đích |
|----------|---------|----------|
| **cmdk** | ^1.1.1 | Command menu (⌘K style) |
| **sonner** | ^2.0.3 | Toast notifications |
| **vaul** | ^1.1.2 | Drawer component |
| **embla-carousel-react** | ^8.6.0 | Carousel/slider |
| **react-resizable-panels** | ^2.1.7 | Resizable panels |
| **react-day-picker** | ^8.10.1 | Date picker |
| **next-themes** | ^0.4.6 | Theme management (dark/light mode) |

---

## 🔧 Cấu Hình Build

### Vite Configuration (`vite.config.ts`)

```typescript
- Plugin: @vitejs/plugin-react-swc (SWC compiler cho performance)
- Port: 3000
- Build target: esnext
- Output: build/
- Path aliases: '@' -> './src'
```

### Scripts

```json
{
  "dev": "vite",        // Development server
  "build": "vite build" // Production build
}
```

---

## 🎯 Cách Dự Án Sử Dụng Thư Viện

### 1. **Component Architecture**
- **Pattern:** shadcn/ui style
- **Base:** Radix UI (headless) + Tailwind CSS (styling)
- **Utilities:** `cn()` function để merge classes, CVA cho variants

### 2. **Animation Strategy**
- Sử dụng `motion/react` (Framer Motion) cho:
  - Page transitions
  - List animations (AnimatePresence)
  - Component entrance/exit animations

### 3. **Styling Approach**
- **100% Tailwind CSS** - không có CSS modules hay styled-components
- Utility-first approach
- Responsive design với Tailwind breakpoints
- Gradient backgrounds và modern UI effects

### 4. **State Management**
- **React Hooks** (useState, useEffect)
- Chưa sử dụng Redux, Zustand, hay Context API phức tạp
- Local component state

---

## 📦 Tổng Kết Dependencies

### Production Dependencies: **49 packages**
- React ecosystem: 2 packages
- Radix UI: ~25 packages
- Styling: 4 packages
- Animation: 1 package
- Icons: 1 package
- Forms: 2 packages
- Charts: 1 package
- UI Utilities: 13 packages

### Dev Dependencies: **3 packages**
- Vite & plugins
- TypeScript types

---

## 🚀 Điểm Mạnh Của Stack

1. **Modern & Fast:**
   - Vite cho dev experience nhanh
   - React 18 với concurrent features
   - SWC compiler

2. **Accessible:**
   - Radix UI components đều accessible (ARIA compliant)

3. **Customizable:**
   - Tailwind CSS dễ customize
   - shadcn/ui pattern cho phép copy-paste components

4. **Type-Safe:**
   - TypeScript
   - Type-safe component props

5. **Performance:**
   - Tree-shaking tốt
   - Code splitting với Vite

---

## ⚠️ Lưu Ý

1. **Chưa có:**
   - API client (axios, fetch wrapper)
   - Socket client (socket.io-client)
   - State management library (Redux, Zustand)
   - Routing (React Router) - vì là single page app

2. **Đang dùng mock data:**
   - Chưa tích hợp API thật
   - Chưa có WebSocket cho real-time updates

3. **Dependencies:**
   - Một số packages dùng version "*" (latest) - có thể gây breaking changes

---

## 📝 Kết Luận

Đây là một dự án **React + TypeScript + Vite** hiện đại, sử dụng:
- **Radix UI** cho accessibility
- **Tailwind CSS** cho styling
- **Framer Motion** cho animations
- **shadcn/ui pattern** cho component architecture

Stack này phù hợp cho việc xây dựng ứng dụng hiện đại, accessible, và có performance tốt.

