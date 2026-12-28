# 人类技能濒危名录 · 维护者手册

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
