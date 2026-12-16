# 寿险精算互动课堂

[打开互动课堂](https://classroom.aiactuary.cn/) · [问 DeepSeek](https://classroom.aiactuary.cn/#chat/udd) · [学习路线](https://classroom.aiactuary.cn/#path/survival) · [随堂测验](https://classroom.aiactuary.cn/#quiz/udd)

打开本地 [课程目录](docs/index.html)，可学习寿险精算的第 1、4、5、8、9、10、11、12 章。章节沿用讲义编号。65 个知识点均含直觉解释、公式、推导、算例、易错点和练习。点击「全部课程」可返回选课页，目前提供寿险精算一门课。每章单独记录进度，首页可继续上次学习。

| 章节 | 学习内容 | 实验入口 |
|---|---|---|
| 1 | 单生命生存模型 | [比较三种分数年龄假设](docs/index.html#study/udd) |
| 4 | 死亡保险的精算现值 | [死亡与满期给付](docs/index.html#study/present) |
| 5 | 生存年金的精算现值 | [期初与期末年金](docs/index.html#study/stream) |
| 8 | 净保费理论 | [缴费期与年净保费](docs/index.html#study/balance) |
| 9 | 费用负荷保费 | [佣金率与毛保费](docs/index.html#study/gross) |
| 10 | 完全离散险种的净准备金 | [死亡率与年末分摊](docs/index.html#study/future) |
| 11 | 一些完全离散险种的净准备金 | [保费差法](docs/index.html#study/policy) |
| 12 | 完全连续险种的净准备金 | [准备金瞬时变化率](docs/index.html#study/contloss) |

## 先做一个小实验

100 人刚过生日，预计一年后还有 64 人活着。半年时，你预计还有多少人？

进入[分数年龄实验](https://classroom.aiactuary.cn/#study/udd)，将年度死亡概率调到 36%，时间调到 0.5 年。比较三种模型的半年生存概率，再切换到死亡力。试着解释为何三条生存曲线有相同的起点和终点，年中却不同。

## 怎样使用

- **学习路线**会标出当前概念的先修知识，并根据独立答题情况推荐下一步。可以随时跳到其他主题。
- **互动导学**按中英文关键词和精算符号查找自编知识卡。选择「换我来讲」后可对照参考思路自评。离线版只使用本地导学。
- **问 DeepSeek** 仅在 `https://classroom.aiactuary.cn` 提供。可在「互动导学」里选中一张卡，要求提示、推导或变式题。点击「发送提问」后，课堂服务会把本次问题、所选公开知识卡和最近两轮 AI 对话发给 DeepSeek。不要输入个人资料、保单数据或原始课件。请用知识卡和算例复核模型答案。
- **生成讲义**可选学生版或教师版。勾选相同主题、使用相同试卷号，即可导出配套 Markdown 讲义，或通过浏览器打印。
- **随堂测验**提供单题、分组、自适应五题和全章练习。选项由本地程序判分。答错和使用过提示的题会优先进入复习。
- **学习记录**保存在当前浏览器中。可导出 JSON，切换设备或清除站点数据不会自动恢复。请勿在自由回答中填写个人信息。

所有题目和参数均为教学示例。测验记录保存在浏览器内。课堂助教不保存问答正文，限额数据库只记录请求时间及经密钥散列的网络地址。默认每个 IP 每分钟最多 5 次、每天 30 次，全站每天 300 次，按北京时间计算。上游请求失败也占用次数。模型不可用时可以继续使用本地导学。

## 本地预览与检查

静态课堂直接使用 `docs/`，不需要构建服务或 API 密钥。脚本、样式和数学字体均使用相对路径。可先检查课程内容和助教逻辑，再启动本地预览。

~~~sh
node tests/check.cjs
python -B -m unittest discover -s tests
python -m http.server 8080 --bind 127.0.0.1 --directory docs
~~~

打开 [本地预览](http://127.0.0.1:8080/)。课程、章节、知识卡、先修关系和路线分组在 [cards.js](docs/cards.js)。路线的每一组以本组最后一个知识点的序号结尾。题型在 [questions.js](docs/questions.js)。添加新课程时在 courses 数组登记课程与章节，给新卡指定 course 和 chapter，并使用全局唯一的知识点 ID。原有链接仍按工具名和知识点 ID 定位。请检查暂存的文件，避免提交未获准公开的课件、学生记录或本机配置。

数学排版使用 [KaTeX](https://github.com/KaTeX/KaTeX) 0.16.44，附[许可文本](docs/vendor/LICENSE)。
