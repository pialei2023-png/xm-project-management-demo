# 项目管理系统演示

体验工程家具项目从产品清单、供应商跟进、到货验收到收付款的工作流程。

[打开在线演示](https://pialei2023-png.github.io/xm-project-management-demo/)

## 体验路径

在「全部项目」中打开「云栖酒店家具项目」，查看「清单」「收支」「发票」「进度」及「资料」。在清单里选中商品，可试用供应商分配和批量修改到货日期。

项目、单位、金额和家具图片均为虚构演示资料。示例以 2026 年 10 月 13 日为基准。操作只影响当前页面，刷新后恢复初始数据。

## 本地运行

需要 Node.js 20.19+ 或 22.12+。

```sh
npm ci
npm run dev
npm test
npm run build
```

使用 React、Vite 和 Ant Design 图标。GitHub Pages 从 `main` 分支的 `docs/` 提供静态页面。
