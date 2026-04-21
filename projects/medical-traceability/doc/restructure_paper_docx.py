from docx import Document
from docx.oxml import OxmlElement
from docx.text.paragraph import Paragraph


PATH = r"C:\Users\25362\Desktop\医疗溯源\paper_restructure.docx"
OUT = r"C:\Users\25362\Desktop\医疗溯源\医疗溯源_结构重构版.docx"


doc = Document(PATH)


def para_text(p):
    return p.text.strip()


def find_exact(text):
    for p in doc.paragraphs:
        if para_text(p) == text:
            return p
    raise ValueError(text)


def find_index(text):
    for i, p in enumerate(doc.paragraphs):
        if para_text(p) == text:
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
    element = paragraph._element
    element.getparent().remove(element)


def rename_heading(old, new, style=None):
    p = find_exact(old)
    p.text = new
    if style:
        p.style = style
    return p


def update_chapter_titles():
    rename_heading("2 相关技术简介", "2 系统实现技术介绍")
    rename_heading("3 系统需求分析", "3 系统分析")
    rename_heading("3.1 业务场景与问题定义", "3.1 系统需求分析")
    rename_heading("3.5 可行性分析", "3.5 系统可行性分析")

    rename_heading("4.3 模块设计", "4.3 功能模块设计")
    rename_heading("4.4 数据结构设计", "4.4 数据库设计")
    rename_heading("4.4.1 数据模型总体设计", "4.4.1 数据库总体设计")
    rename_heading("4.5 关键数据流设计", "4.5 关键业务流程设计")

    rename_heading("5 系统详细设计与实现", "5 系统实现")
    rename_heading("5.4 后端实现", "5.4 后端功能实现")
    rename_heading("6 系统测试与结果分析", "6 系统测试")
    rename_heading("7 结论与展望", "7 总结与展望")


def fix_frontend_headings_and_content():
    p53 = rename_heading("5.3  前端实现", "5.3 前端功能实现", doc.styles["Heading 2"])
    rename_heading("5.3.1  交互流程实现", "5.3.1 交互流程实现", doc.styles["Heading 3"])
    rename_heading("5.3.2  加密与摘要实现", "5.3.2 加密与摘要实现", doc.styles["Heading 3"])
    p533 = rename_heading("5.3.3  钱包与签名实现", "5.3.4 钱包与签名实现", doc.styles["Heading 3"])

    # 删除 5.3.2 与 5.3.4 之间旧项目残留内容
    start = find_index("5.3.2 加密与摘要实现")
    end = find_index("5.3.4 钱包与签名实现")
    to_delete = []
    for i in range(start + 3, end):
        p = doc.paragraphs[i]
        txt = para_text(p)
        if txt:
            to_delete.append(p)
    for p in reversed(to_delete):
        delete_paragraph(p)

    # 在 5.3.2 后补一个系统界面展示小节
    p532 = find_exact("5.3.2 加密与摘要实现")
    sec = insert_after(p532, "5.3.3 系统界面展示", "Heading 3")
    intro = insert_after(
        sec,
        "为了更直观地体现系统实现效果，本节对关键页面进行集中展示。系统界面主要包括登录与角色选择页面、医生端病历上传页面、患者端授权管理页面、管理员端医生资质管理页面以及 AI 问诊页面。通过这些界面可以清晰展示系统在实际运行中的交互逻辑与业务闭环。",
        "Normal",
    )
    cap = insert_after(intro, "图5-4 登录与角色选择界面", "Caption")
    insert_after(cap, "【插图位置建议】插入登录页面截图，展示医生、患者、管理员三类入口。", "Normal")
    cap = insert_after(cap, "图5-5 医生端病历上传界面", "Caption")
    insert_after(cap, "【插图位置建议】插入病历上传界面截图，突出病历录入、附件上传与加密存证区域。", "Normal")
    cap = insert_after(cap, "图5-6 患者端授权管理界面", "Caption")
    insert_after(cap, "【插图位置建议】插入患者控制台截图，展示授权审批、撤销与日志查看功能。", "Normal")
    cap = insert_after(cap, "图5-7 管理员端医生资质管理界面", "Caption")
    insert_after(cap, "【插图位置建议】插入管理员端页面截图，展示医生录入与吊销功能。", "Normal")
    cap = insert_after(cap, "图5-8 AI 问诊界面", "Caption")
    insert_after(cap, "【插图位置建议】插入 AI 问诊页面截图，体现系统辅助问诊模块。", "Normal")

    # 删除旧项目残留表题
    try:
        delete_paragraph(find_exact("表 5-5 区块链交易记录表"))
    except ValueError:
        pass

    # 5.5 原有图号顺延
    for old, new in [
        ("图5-8 医生上传病历流程界面", "图5-9 医生上传病历流程界面"),
        ("图5-9 患者审批授权流程界面", "图5-10 患者审批授权流程界面"),
        ("图5-10 医生访问病历与审计页面", "图5-11 医生访问病历与审计页面"),
    ]:
        try:
            find_exact(old).text = new
        except ValueError:
            pass


def rewrite_structure_summary():
    replacements = {
        "第二章为相关技术基础，重点回答“本文依赖哪些关键技术，以及这些技术为何适配本问题”。本章系统介绍区块链与智能合约、以太坊交易机制与 EIP-712 签名标准、IPFS 内容寻址机制、Web Crypto 前端加密能力等内容，阐明其在医疗数据场景中的适用边界与工程约束。":
            "第二章为系统实现技术介绍，重点回答“本文依赖哪些关键技术，以及这些技术为何适用于医疗溯源场景”。本章主要介绍区块链与智能合约、以太坊交易机制、EIP-712 离线签名、IPFS 分布式存储、Web Crypto 前端密码学能力以及访问控制与审计模型，为后续系统分析、设计与实现奠定技术基础。",
        "第三章为系统需求分析，重点回答“系统到底要解决什么业务问题、满足什么能力边界”。本章从角色职责、核心业务链路、功能需求与非功能需求四个维度展开，强调需求并非功能清单的简单堆叠，而是要在安全、效率、可用与成本之间达成可执行平衡。":
            "第三章为系统分析，重点回答“系统要解决什么问题、面对什么场景以及是否具备实现可行性”。本章围绕业务背景、角色职责、功能需求、非功能需求和系统可行性展开分析，为后续系统设计提供需求依据。",
        "第四章为系统设计，重点回答“需求如何映射成结构化方案”。本章给出系统总体架构、模块分工、核心数据结构、关键数据流与安全策略，明确链上与链下、前端与后端、在线交易与离线签名之间的职责边界，形成后续实现的设计依据。":
            "第四章为系统设计，重点回答“系统应如何组织架构、划分功能模块并完成数据库与业务流程设计”。本章从总体架构、功能模块、数据库设计、关键业务流程以及安全设计等方面展开，为系统实现阶段提供结构化方案。",
        "第五章为系统详细实现，重点回答“设计如何落实为代码与流程”。本章分别描述智能合约、前端、后端的实现要点，解释关键接口与业务逻辑的落地方式，并对病历上链锚定、授权审批、访问校验等核心链路做端到端实现说明。":
            "第五章为系统实现，重点回答“系统设计如何落实为前端、后端与智能合约的具体实现”。本章分别介绍开发环境、智能合约实现、前端功能实现、后端功能实现以及核心业务流程实现，体现系统从设计到落地的完整过程。",
        "第六章为系统测试与结果分析，重点回答“方案是否真正可运行、可验证、可复现”。本章从合约测试、接口测试、端到端流程测试和性能观察多个层面评估系统有效性，并对可用性瓶颈与工程风险进行分析，保证研究结论建立在可观测证据基础上。":
            "第六章为系统测试，重点回答“系统是否满足预期功能并能够稳定运行”。本章从测试目标、测试环境、合约功能测试、后端接口测试、端到端流程测试以及性能观察等方面对系统进行验证。",
        "第七章为结论与展望，重点回答“本文解决了什么问题、仍存在哪些限制、后续如何演进”。本章归纳研究成果与贡献，讨论当前系统在真实场景落地中的约束条件，并提出面向联盟链部署、隐私增强、标准对接和试点验证的后续方向。":
            "第七章为总结与展望，重点对全文工作进行总结，归纳研究结论与主要贡献，并分析系统当前仍存在的不足以及后续可进一步优化和扩展的方向。"
    }
    for p in doc.paragraphs:
        txt = para_text(p)
        if txt in replacements:
            p.text = replacements[txt]


update_chapter_titles()
fix_frontend_headings_and_content()
rewrite_structure_summary()

doc.save(OUT)
print(OUT)
