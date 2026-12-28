# 人类技能濒危名录 · 在线统计

[填写记录](https://zijianchen98.github.io/human-skills-red-list/#submit) · [汇总看板](https://zijianchen98.github.io/human-skills-red-list/#statistics) · [数据服务](https://hsrl-zijianchen.arisenbadge512.chatgpt.site/)

主页由 GitHub Pages 托管。访客直接在名录中填写，不需要 GitHub、ChatGPT 或其他账号。共享数据存放在独立的 Sites 项目 **Human Skills Red List · Participation API** 的 D1 数据库中。GitHub Issues、静态 reports.json 和旧审核脚本已退出统计流程。更新网页无需重建数据表。

## 读数与核验

- 每一份自报覆盖最近十次同类任务。三项是 0 至 10 的整数，合计必须为 10。报告数不等于独立人数。
- 提交成功后页面会请求新的统计图。提交、重试和撤回操作只返回成功状态。其他可见标签页每 15 秒读取一次，切回页面、恢复网络或手动刷新也会请求。请求失败时保留上一次成功的结果并标记。
- 公开网站仅请求服务端绘制的 PNG 百分比图。浏览器不再接收完整的汇总行或逐项次数。旧的公开汇总接口已停用。项目所有者通过独立私有站点下载汇总文件，该入口和密钥不得放入本仓库或客户端。只有一人时仍能通过图表推知其分布。请勿把自报样本解释为人类能力的因果变化。
- POST /v1/reports 只接受单项任务，浏览器生成随机撤回码。相同回执和内容重试只计一次。服务端校验合法的技能和领域组合，在取得来源网络信息时使用临时限流。限流标记独立于报告，每个十分钟窗口使用随机盐，下一窗口有写入时清理过期标记。
- 页脚的[查询收录状态](https://zijianchen98.github.io/human-skills-red-list/?lang=zh#status)使用 POST /v1/status，私码只放在请求体。只返回当前状态、适用的领域和已公开的技能标识，不返回名称原文或次数。待审时可查看领域图，收录后可查看对应条目和技能图。
- 页面不展示姓名、邮箱或账号。服务仅保存回执哈希。用户自行保管私人撤回码，在页脚选择“撤回记录”，将通过 POST /v1/withdraw 移除对应记录。已下载副本不会改变。不要将撤回码写入公开仓库或 URL。

## 维护新技能

新任务的次数立即进入对应领域的 unlisted- 分组，不计作已命名技能。原始提议存放在私有的 reports.suggestion 字段，审核规则也仅在服务端保存。仅维护者在 Sites 的数据库表中查看，禁止公开原文、回执哈希和限流表。请先检查是否重复、是否包含个人信息，再拟定不含身份信息的中英文技能名。

要正式收录新技能，先在主页 human-skills-red-list/guide.js 增加固定键、领域、等级、两种语言的标题和描述。在 plates.svg 中按同一键提供插画，尚无保护等级的用 0。同步在独立服务 worker/reports.ts 的 names 映射中加入同一键和领域。

要将已审核的历史提议计入技能图，维护者在统计服务的 HSRL_REVIEWED_ALIASES 私密配置中维护 JSON 数组，每项由 field、suggestion、key 组成。仅添加经人工确认的领域、完整提议名和对应的公开技能标识，保留其他已审核规则。不得将规则原文或撤回码写入仓库。先部署服务端，再更新前端。统计图、私人汇总和收录状态查询在读取时使用同一套精确匹配规则。未匹配的提议仍归入该领域的未收录组。不要改写原始记录，也不要重复投稿。发布后核对总份数和撤回流程。

## 测试与维护

保留本站域名作为写入来源。后端的 check-local.mjs 仅用于空的本地开发库，模拟并发、失败重试、非法计数、隐私与撤回。正式库不要添加测试数据。服务可用性请从正常浏览器访问项目页核实，检查图表与浏览器网络请求。上线后检查两个语言版本、筛选、回执以及登录权限。

---

## 旧版说明（仅供追溯，以下操作不再更新线上统计）

在仓库根目录使用 Node.js 20 或更新版本即可。以下编号均为示例。脚本只改本地 `human-skills-red-list/reports.json`，不修改 Issue、不提交、不部署。统计随审核后的数据文件上线而更新。

## 审核一条投稿

1. 打开[待处理的公开投稿](https://github.com/zijianchen98/zijianchen98.github.io/issues?q=is%3Aissue%20is%3Aopen%20%22%5BHSRL%5D%22%20in%3Atitle)，检查正文、修改历史和评论。确认作者同意公开，任务具体，三项针对最近十次同一任务。人工比对同一作者的历史投稿，避免重复或重叠。脚本按 Issue 编号去重，无法识别同一批经历的重复投稿。
2. 如有个人、患者、学生或单位敏感信息，暂停收录，先按仓库流程处理公开原帖。请勿将账号、原始正文或快照保存进仓库。公开数据中的 Issue 编号仍能关联至 GitHub 账号。
3. 预览，核对任务含义和数字。审批时重新读取原帖。使用 `human-skills-red-list/guide.js` 或已收录记录中的技能标识。下面以「提出研究假设」为例。

```sh
node _redlist/review.mjs preview 42
node _redlist/review.mjs approve 42 --skill research-hypothesis --confirm
git diff -- human-skills-red-list/reports.json
```

确需新技能时，维护者另拟简短、无个人信息的公开标题和标识。标识用小写字母、数字和分隔词的短横线，最多 64 字符，保留字 `new` 不可用。相同标识必须沿用相同领域和标题。

```sh
node _redlist/review.mjs approve 43 --skill route-planning --title "Planning a route" --confirm
```

公开记录仅含 Issue 编号 `id`、标识 `key`、审核标题 `skill`、领域 `field`、三项次数和原帖创建日 `date`（UTC）。发布前核对差异，特别检查预览后原帖有无变化。确认后按主页原有流程发布数据文件，核验网页及 CSV。

## 投稿格式

在本仓库新建标题以 `[HSRL]` 开头的公开 Issue。正文中放一个带 `json` 标记的代码块。推荐直接使用[页面表单](https://zijianchen98.github.io/human-skills-red-list/#submit)准备。投稿人须知晓全文与 GitHub 账号可见，并同意公开审核后的记录，才可将 `consent` 设为 `true`。

```json
{
  "schema": "hsrl-1",
  "skill": "Forming a hypothesis",
  "field": "research",
  "first": 3,
  "assisted": 4,
  "delegated": 3,
  "note": "",
  "consent": true
}
```

- `skill` 为 2–70 个字符的具体任务。`field` 可选 `research`、`software`、`writing`、`design`、`education`、`health`、`craft`、`care`、`other`。
- 三项填 0–10 的整数，合计 10，每次只选一类。`first` 为自己先做，包括未用 AI。`assisted` 为 AI 先做，自己独立核查依据或推理。`delegated` 为 AI 先做，自己直接接受或仅润色，未独立核查。
- `note` 选填，最多 300 字符。医疗类请留空。备注会出现在原帖，脚本不会导入备注。

## 撤回与更正

请投稿人从原账号在原帖留言。核对请求后，尚未收录的直接停止处理，已收录的按原帖编号移除。此命令离线可用，即使原帖关闭或被删除也可执行。

```sh
node _redlist/review.mjs remove 42 --confirm
git diff -- human-skills-red-list/reports.json
```

更正时请作者先修改原帖并确认授权，保持 Issue 打开。移除旧行后重新预览、审批，一起发布更正。撤回时发布删除结果并核验统计。单独关闭 Issue 不会更新数据。移除记录也无法清除原帖、Git 历史和别人已下载的副本。

## 离线审核和测试

`preview` 和 `approve` 默认只读公开的 GitHub API，无需令牌。两个命令均可追加 `--file /path/to/issue.json`，读取对应的[单条 Issue API 响应](https://api.github.com/repos/zijianchen98/zijianchen98.github.io/issues/42)完整快照。只使用自己从该仓库获取的可信快照，保存在仓库外。脚本核对网址、编号和类型，无法验证本地文件的真实性或时效。发布前务必复查原帖。

```sh
node --test _redlist/review.test.mjs
```

测试使用临时目录和虚拟 Issue，全程离线，不写真实统计。若写入意外中断，先确认没有其他维护者在写入，检查数据及 `reports.pending` 后再移走残留的临时文件，切勿发布临时文件。
