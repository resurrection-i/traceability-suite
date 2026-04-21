from docx import Document
from docx.oxml import OxmlElement
from docx.text.paragraph import Paragraph


PATH = r"C:\Users\25362\Desktop\医疗溯源\template_based_work.docx"
OUT = r"C:\Users\25362\Desktop\医疗溯源\医疗溯源_模板重构版.docx"

doc = Document(PATH)


def t(p):
    return p.text.strip()


def find(text):
    for p in doc.paragraphs:
        if t(p) == text:
            return p
    raise ValueError(text)


def find_idx(text):
    for i, p in enumerate(doc.paragraphs):
        if t(p) == text:
            return i
    raise ValueError(text)


def insert_after(paragraph, text="", style=None):
    new_p = OxmlElement("w:p")
    paragraph._p.addnext(new_p)
    p = Paragraph(new_p, paragraph._parent)
    if text:
        p.add_run(text)
    if style:
        p.style = style
    return p


def delete_paragraph(paragraph):
    paragraph._element.getparent().remove(paragraph._element)


def replace_exact(old, new, style=None):
    p = find(old)
    p.text = new
    if style:
        p.style = style
    return p


# 章节结构向模板靠拢
replace_exact("2 相关技术简介", "2 系统实现技术介绍")
replace_exact("3 系统需求分析", "3 系统分析")
replace_exact("3.1 业务场景与问题定义", "3.1 系统需求分析")
replace_exact("3.5 可行性分析", "3.5 系统可行性分析")

replace_exact("4.3 模块设计", "4.3 功能模块设计")
replace_exact("4.4 数据结构设计", "4.4 数据库设计")
replace_exact("4.4.1 数据模型总体设计", "4.4.1 数据库总体设计")
replace_exact("4.5 关键数据流设计", "4.5 关键业务流程设计")

replace_exact("5 系统详细设计与实现", "5 系统实现")
replace_exact("5.4 后端实现", "5.4 后端功能实现")
replace_exact("6 系统测试与结果分析", "6 系统测试")
replace_exact("7 结论与展望", "7 总结与展望")

# 1.4 章节说明同步
replacements = {
    "第二章为相关技术基础，重点回答“本文依赖哪些关键技术，以及这些技术为何适配本问题”。本章系统介绍区块链与智能合约、以太坊交易机制与 EIP-712 签名标准、IPFS 内容寻址机制、Web Crypto 前端加密能力等内容，阐明其在医疗数据场景中的适用边界与工程约束。":
    "第二章为系统实现技术介绍，主要介绍区块链与智能合约、以太坊交易机制、EIP-712 离线签名、IPFS 分布式存储、Web Crypto 前端密码学能力以及访问控制与审计模型等关键技术，为后续系统分析、设计与实现提供技术支撑。",
    "第三章为系统需求分析，重点回答“系统到底要解决什么业务问题、满足什么能力边界”。本章从角色职责、核心业务链路、功能需求与非功能需求四个维度展开，强调需求并非功能清单的简单堆叠，而是要在安全、效率、可用与成本之间达成可执行平衡。":
    "第三章为系统分析，主要围绕系统需求、角色职责、功能需求、非功能需求以及系统可行性展开，明确系统建设目标和业务边界，为后续设计提供依据。",
    "第四章为系统设计，重点回答“需求如何映射成结构化方案”。本章给出系统总体架构、模块分工、核心数据结构、关键数据流与安全策略，明确链上与链下、前端与后端、在线交易与离线签名之间的职责边界，形成后续实现的设计依据。":
    "第四章为系统设计，重点围绕系统总体架构、功能模块、数据库以及关键业务流程展开，形成从需求到实现之间的结构化设计方案。",
    "第五章为系统详细实现，重点回答“设计如何落实为代码与流程”。本章分别描述智能合约、前端、后端的实现要点，解释关键接口与业务逻辑的落地方式，并对病历上链锚定、授权审批、访问校验等核心链路做端到端实现说明。":
    "第五章为系统实现，重点介绍系统在智能合约、后端服务与前端页面等方面的具体实现过程，并对核心业务流程进行说明。",
    "第六章为系统测试与结果分析，重点回答“方案是否真正可运行、可验证、可复现”。本章从合约测试、接口测试、端到端流程测试和性能观察多个层面评估系统有效性，并对可用性瓶颈与工程风险进行分析，保证研究结论建立在可观测证据基础上。":
    "第六章为系统测试，主要从测试环境、功能测试、接口测试、端到端流程测试和性能观察等方面验证系统是否满足预期目标。",
    "第七章为结论与展望，重点回答“本文解决了什么问题、仍存在哪些限制、后续如何演进”。本章归纳研究成果与贡献，讨论当前系统在真实场景落地中的约束条件，并提出面向联盟链部署、隐私增强、标准对接和试点验证的后续方向。":
    "第七章为总结与展望，对全文工作进行总结，归纳研究成果和贡献，并分析系统不足及后续改进方向。"
}
for p in doc.paragraphs:
    if t(p) in replacements:
        p.text = replacements[t(p)]

# 第5章重构：前端页面实现单独成节
replace_exact("5.3.3  钱包与签名实现", "5.3.5 钱包与签名实现", doc.styles["Heading 3"])

# 将 5.3 与 5.3.1 / 5.3.2 纠正为标题
replace_exact("5.3  前端实现", "5.3 前端页面实现", doc.styles["Heading 2"])
replace_exact("5.3.1  交互流程实现", "5.3.1 登录与角色选择页面实现", doc.styles["Heading 3"])
replace_exact("5.3.2  加密与摘要实现", "5.3.2 医生端病历上传页面实现", doc.styles["Heading 3"])

# 删除 5.3.2 与 5.3.5 之间旧残留
start = find_idx("5.3.2 医生端病历上传页面实现")
end = find_idx("5.3.5 钱包与签名实现")
targets = []
for i in range(start + 3, end):
    p = doc.paragraphs[i]
    if t(p):
        targets.append(p)
for p in reversed(targets):
    delete_paragraph(p)

# 补充模板式页面实现结构
p532 = find("5.3.2 医生端病历上传页面实现")
sec = insert_after(p532, "5.3.3 患者端授权管理页面实现", "Heading 3")
insert_after(
    sec,
    "患者端页面以授权审批和访问日志管理为核心，主要展示待处理授权申请、活跃授权状态以及访问日志查询等功能。界面设计重点突出授权对象、授权范围、有效期和用途信息，以便患者能够在较低认知负担下完成授权决策。",
    "Normal",
)
cap = insert_after(sec, "图5-5 患者端授权管理界面", "Caption")
insert_after(cap, "【插图位置建议】插入患者端授权管理页面截图。", "Normal")

sec = insert_after(cap, "5.3.4 管理员与 AI 页面实现", "Heading 3")
insert_after(
    sec,
    "除医生端和患者端之外，系统还提供管理员页面和 AI 问诊页面。管理员页面主要用于录入医生信息、吊销医生资格及维护系统基础身份数据；AI 问诊页面则用于辅助用户进行初步咨询和信息交互，体现系统的扩展应用能力。",
    "Normal",
)
cap2 = insert_after(sec, "图5-6 管理员端医生资质管理界面", "Caption")
insert_after(cap2, "【插图位置建议】插入管理员端页面截图。", "Normal")
cap3 = insert_after(cap2, "图5-7 AI 问诊界面", "Caption")
insert_after(cap3, "【插图位置建议】插入 AI 问诊页面截图。", "Normal")

# 更新 5.3.1 / 5.3.2 正文更贴近页面实现
idx = find_idx("5.3.1 登录与角色选择页面实现")
doc.paragraphs[idx + 1].text = "系统登录页面负责完成用户入口分流与身份识别。用户通过连接钱包并选择角色后，可分别进入医生端、患者端或管理员端页面。该页面在交互设计上尽量弱化链上技术细节，强调角色清晰、入口明确和反馈直接。"
doc.paragraphs[idx + 2].text = "在实现上，登录页面结合 MetaMask 钱包连接、网络检测与角色校验逻辑，确保不同身份用户进入各自对应的功能界面，从而为后续业务流程提供统一入口。"
insert_after(doc.paragraphs[idx + 2], "图5-3 登录与角色选择界面", "Caption")
insert_after(doc.paragraphs[idx + 3], "【插图位置建议】插入登录与角色选择页面截图。", "Normal")

idx = find_idx("5.3.2 医生端病历上传页面实现")
doc.paragraphs[idx + 1].text = "医生端病历上传页面是系统核心业务入口之一，主要承担病历录入、附件上传、数据加密和链上存证触发等功能。页面中通常包括患者地址输入、诊断结果填写、治疗方案录入、附件上传以及上传状态反馈等模块。"
doc.paragraphs[idx + 2].text = "在上传流程中，系统先在前端完成 AES-GCM 加密与 SHA-256 摘要计算，再将密文上传至 IPFS，并在用户确认后调用智能合约完成病历上链。这种页面实现方式将安全机制前置到业务流程中，使医生在使用时无需感知复杂底层逻辑。"
insert_after(doc.paragraphs[idx + 2], "图5-4 医生端病历上传界面", "Caption")
insert_after(doc.paragraphs[idx + 3], "【插图位置建议】插入医生端病历上传页面截图。", "Normal")

# 调整 5.5 图号后移
for old, new in [
    ("图5-8 医生上传病历流程界面", "图5-8 医生上传病历流程界面"),
    ("图5-9 患者审批授权流程界面", "图5-9 患者审批授权流程界面"),
    ("图5-10 医生访问病历与审计页面", "图5-10 医生访问病历与审计页面"),
]:
    try:
        find(old).text = new
    except ValueError:
        pass

doc.save(OUT)
print(OUT)
