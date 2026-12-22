# Lei Hou / 侯蕾 — Academic Website

A bilingual (中文 / English), responsive academic homepage in a Morandi editorial style.

## 日常维护（无需写代码）

主页底部的 **MANAGE ↗** 进入 `admin.html`。新版合并部署后，访问：

- [个人主页](https://hhoulei.github.io/)
- [内容管理后台](https://hhoulei.github.io/admin.html)
- [全部论文](https://hhoulei.github.io/publications.html)

管理后台支持个人资料、教育工作经历、研究方向、项目、论文、课程、教学成果、兼职、专利和报告。选择栏目 → 新增条目（或编辑/删除）→ 保存本条。所有修改先保存在本次页面草稿。论文列表按年月排序，代表作填写排序数字（1、2、3…）；其他条目可调整位置。新增 DOI 会检查格式与重复项。IF 和分区仍由本人核验填写（中科院分区统一取大类及各小类中的最高分区，1区优先；TOP 按当年分区表标注），第一/通讯作者成果计数保留手动确认。

### 发布方法 A：表单编辑后直接发布（推荐）

1. 登录 GitHub，访问 [fine-grained tokens](https://github.com/settings/personal-access-tokens/new)。
2. 创建只选 `hhoulei/hhoulei.github.io` 仓库的专用 token，设置合适的有效期。Repository permissions 中只选择 **Contents: Read and write**（Metadata 自带读取权限）；不需要其他权限。
3. 在 `admin.html` 输入令牌，点 **连接 GitHub**。令牌在本次页面内存中使用，仅发送至 api.github.com，不写入仓库或浏览器存储。不要把令牌发送给他人。令牌丢失、过期或不再使用时，应在 GitHub 撤销/重新生成。
4. 保存各条修改后点 **发布全部改动**，确认提交到 main。提交成功不等于 Pages 已部署完成，稍后刷新主页；也可查看 [Actions](https://github.com/hhoulei/hhoulei.github.io/actions)。

网站是公开的，管理界面本身可以被访客打开，但没有有效的仓库写入令牌就无法提交。管理页不使用第三方脚本，且不存储令牌。页面刷新会丢弃未发布草稿。

### 发布方法 B：不使用令牌

在管理页编辑全部内容后，点击 **导出数据文件**，生成 `site-data.js`。然后在 GitHub 登录状态下，用该文件替换仓库根目录的同名文件并提交。已有文件、历史提交可保留。不要把数据文件中的内容复制到其他网页代码中。管理页的“手动替换数据”链接可直接打开该文件的编辑界面。

注意：方式 B 以网页加载时的数据为起点；多人或多设备同时编辑时，应先刷新管理页重新加载最新数据，再编辑，以免覆盖新版本。方式 A 带文件 SHA 版本校验，提交冲突时不会强行覆盖。

## 文件结构

- `site-data.js` — 所有可管理内容的唯一正式数据源（表单生成）
- `site-render.js` — 使用数据更新主页和论文列表
- `admin.html`、`admin.js`、`admin.css` — 管理界面
- `index.html` / `publications.html` — 原有展示页面
- `script.js` — 语言切换、导航、筛选
- `styles.css` — 原主页 CSS
- `publications-data.js` — 原始 44 条论文快照，仅在新数据文件加载失败时作为后备数据，不应再手动更新
- `assets/` — 原图像资源

原首页静态内容保留作为后备。中英文分别录入，英文未填时默认展示中文。本地预览可以运行 `python -m http.server 8000`，浏览器打开 http://localhost:8000/admin.html；此时也可导出文件，但只有有效且具备写入权限的令牌才能发布到线上主分支。
