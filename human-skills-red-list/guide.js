// Editorial labels are separate from the live survey totals.
const fields = {
  research:['Research','科研'],software:['Software','软件开发'],writing:['Writing','写作'],
  design:['Design','设计'],education:['Education','教育'],health:['Healthcare','医疗'],
  craft:['Craft & repair','手工与维修'],care:['Care','关怀与陪伴'],other:['Other','其他']
};
const priorities = [
  ['Unclassified','待分类'],['Priority I','一级保护'],['Priority II','二级保护'],['Human presence','亲自在场']
];
const guide = [
  ['research-hypothesis','research',1,
    ['Forming a hypothesis','提出研究假设'],
    ['Turning a puzzling observation into a claim you can test.','从一个反常现象出发，提出一个可以被验证或推翻的解释。'],
    ['Think of the last five times a result surprised you. Who came up with the first explanation you could put to a test?','回想最近五次看到反常结果时，最先提出可检验解释的是谁？']],
  ['debugging','software',2,
    ['Debugging code','排查程序错误'],
    ['Tracing a failure back to the line of code that caused it.','顺着报错信息，一步步定位真正出错的那行代码。'],
    ['For each of your last five bugs, who first identified the likely cause? Running a suggested fix is different from checking why it works.','最近五次修复程序错误，谁先找到了可能的原因？直接运行建议的补丁和独立核查错误原因要分开算。']],
  ['first-draft','writing',2,
    ['Writing a first draft','写出第一稿'],
    ['Finding out what you think by putting it into words.','把模糊的想法写成第一段话，在动笔中理清思路。'],
    ['For the last five pieces you wrote, who drafted the first paragraph that made the argument? Ignore spelling and formatting tools.','回想最近五篇文字，谁先写出了表达核心论点的第一段？拼写和排版工具不计。']],
  ['route-planning','other',0,
    ['Planning a route','规划路线'],
    ['Comparing routes on a map and deciding which way to go.','看地图、比较几条备选路线，再决定怎么走。'],
    ['For your last five trips, who first suggested a route? Count choosing a route yourself with a map or conventional navigation app as human first. If an AI assistant proposed the route, did you check it independently?','最近五次出行，谁先提出走哪条路？借助地图或传统导航软件自己选路线，算「人先做」。如果是 AI 助手先提议，你有独立核对吗？']],
  ['failure-analysis','research',1,
    ['Interpreting failed trials','分析失败实验'],
    ['Deciding what a failed experiment tells you to try next.','辨别失败来自假设、测量还是执行，决定下一步实验。'],
    ['For your last five failed trials, who first decided which assumption to revisit?','最近五次实验失败后，谁先指出要重新检验哪一个前提？']],
  ['literature-review','research',2,
    ['Reading a paper critically','批判性阅读论文'],
    ['Spotting the gap between a claim and the evidence behind it.','读过方法和结果，再判断论文里的证据能否支撑结论。'],
    ['In your last five paper reviews, who first identified a limitation that mattered to the conclusion?','最近五次评阅论文时，谁先指出了会影响结论的局限？']],
  ['visual-concept','design',1,
    ['Sketching a concept','构思视觉草图'],
    ['Choosing the first visual idea that gives a brief its shape.','读完需求，决定用什么画面把核心想法表达出来。'],
    ['For the last five briefs, who proposed the first composition you seriously considered?','最近五次拿到设计需求时，谁先提出了值得认真考虑的构图？']],
  ['feedback','education',3,
    ['Giving personal feedback','给学生写反馈'],
    ['Noticing where a learner got stuck and finding the right words.','看出学生卡住的地方，写出针对这位学生的建议。'],
    ['In your last five pieces of feedback, who first identified what the learner needed? Leave out names, grades and student work.','最近五次给学生写反馈时，谁先识别出学生需要什么帮助？请勿填写姓名、成绩或作业原文。']],
  ['diagnosis','health',1,
    ['Clinical reasoning','临床推理'],
    ['Weighing different explanations for a set of symptoms.','综合症状和病史，比较可能的原因，形成初步判断。'],
    ['In your last five clinical assessments, who formed the first working hypothesis? Report counts only. Never include patient details.','最近五次临床评估时，谁先提出初步判断？只记录次数，严禁提供任何患者信息。']],
  ['repair','craft',2,
    ['Diagnosing a broken tool','判断工具故障'],
    ['Using sound, touch and close inspection to locate a fault.','听声音、看磨损、试手感，判断工具为什么不工作。'],
    ['For the last five repairs, who first located the likely fault? Count physical inspection before AI as human-first.','最近五次修理工具，谁先找到可能出问题的部位？若你在用 AI 前已通过检查做出判断，算作人先判断。']],
  ['listening','care',3,
    ['Listening with care','倾听与回应'],
    ['Hearing what someone needs before deciding how to respond.','听懂对方需要什么，再想好自己要如何回应。'],
    ['Think of your last five conversations about a difficult moment. Who first shaped your response? Never quote private conversations.','回想最近五次在他人遇到困难时的交流，谁先构思了你的回应？请勿引用私人对话。']]
].map(([key,field,tier,title,summary,question])=>({key,field,tier,title,summary,question}));

const methods = [
  [['Why count tasks instead of jobs?','为什么按任务记录？'],
   ['A scientist can still run a lab while rarely forming a hypothesis before consulting AI. By recording a single repeated task, we can ask where people still get to practice. An AI-assisted task may be a chance to learn, too. These reports cannot tell us whether someone has lost a skill.','一个研究者依然可以主持实验室，却很少在咨询 AI 前独立提出假设。记录一个反复发生的具体任务，才看得清一个人还有多少动手思考的机会。借助 AI 也可能带来学习机会，仅凭次数无法判断一个人是否丧失了能力。']],
  [['What do the labels mean?','保护等级是怎么定的？'],
   ['These are editorial proposals. Priority I protects the chance to make a consequential first judgment. Priority II protects the repetitions through which a beginner learns. Human presence marks work where another person’s attention matters in itself. The project owner reviews suggestions and aims to add approved entries within 24 hours. Reports proposing new fields count toward Other during review. None of the labels measures prevalence or predicts extinction.','分类是项目发起人的保护倡议。一级保护关注关键决定前的独立判断，二级保护关注新手靠反复动手获得的能力，亲自在场关注人与人之间的注意和陪伴。新提议由项目发起人审核，争取在提交后 24 小时内更新通过审核的条目。新领域审核期间，相关次数暂计入「其他」。这些标签不代表实际普及率，也不预测技能消失的时间。']],
  [['How do I count my last five attempts?','最近五次怎么数？'],
   ['Pick one task you have done at least five times. Count the last five times you did it, including times you used no AI. Count each once. Human first means you made the first attempt yourself, even if you used AI later. AI first, checked means you independently tested the reasoning or evidence. AI first, unchecked includes accepting or lightly editing an answer. If you cannot recall all five, log the next five before contributing.','选一件做过至少五次的具体任务，按时间倒序记录最近五次，包含完全没用 AI 的情况。每次只能计入一类。人先做指自己先尝试，之后可以用 AI。AI 先做、独立核对指你亲自查证了依据或推理。AI 先做、未独立核对包括直接接受或仅润色。如果记不清最近五次，可以从现在开始记，满五次再提交。']],
  [['What is public? Can I withdraw a report?','哪些信息会公开？如何撤回？'],
   ['No sign-in is needed. Public charts show submission and attempt totals, the number of skills and fields represented, daily submissions in UTC, and rounded shares. Only listed skills with reports count toward skill coverage. The community bulletin groups anonymous submissions by skill. Only approved field and skill names appear. For a single report the chart can reveal its distribution. Only the owner can export aggregate counts. Proposed field and skill names are private. Only labels confirmed by the project owner appear in the registry. Never include personal details. The service stores the field, skill, three counts, UTC date and a hash of your withdrawal code. Temporary network limits help reduce spam. Use the private code in the footer to check the listing status or withdraw your report. Withdrawals update the totals but cannot change past downloads.','无需登录，公开图表显示有效提交份数、任务次数、覆盖的技能和领域数量、每日提交量（按 UTC 日期）及取整后的占比。技能覆盖数只计算已有记录的已收录技能。投稿播报只匿名显示已收录的领域和技能名称，相同技能合并展示。若某组只有一份记录，图表会反映该份记录的分布。仅项目所有者能导出汇总数据。提议的领域和技能原文仅供审核，只公开项目发起人确认的名称，切勿填写个人信息。服务保存领域、技能、三项次数、UTC 日期和撤回码的哈希值，使用临时网络限流减少滥用。请保管好私人撤回码，可在页脚查询收录状态或撤回记录，已下载的旧副本不会随之改变。']]
];

if (typeof module !== 'undefined') module.exports = {fields, guide};
