from docx import Document
from docx.oxml import OxmlElement
from docx.text.paragraph import Paragraph


PATH = r"C:\Users\25362\Desktop\医疗溯源\paper_working.docx"
OUT = r"C:\Users\25362\Desktop\医疗溯源\paper_working_optimized.docx"


doc = Document(PATH)


def para_text(p):
    return p.text.strip()


def find_by_exact(text):
    for p in doc.paragraphs:
        if para_text(p) == text:
            return p
    raise ValueError(f"Paragraph not found: {text}")


def find_by_contains(text):
    for p in doc.paragraphs:
        if text in para_text(p):
            return p
    raise ValueError(f"Paragraph not found: {text}")


def index_of_exact(text):
    for i, p in enumerate(doc.paragraphs):
        if para_text(p) == text:
            return i
    raise ValueError(f"Paragraph index not found: {text}")


def insert_paragraph_after(paragraph, text="", style=None):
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


def insert_table_after(paragraph, rows):
    table = doc.add_table(rows=1, cols=4)
    table.style = "Table Grid"
    hdr = table.rows[0].cells
    hdr[0].text = "名称"
    hdr[1].text = "类型"
    hdr[2].text = "内容"
    hdr[3].text = "约束"
    for row in rows:
        cells = table.add_row().cells
        for i, value in enumerate(row):
            cells[i].text = value
    paragraph._p.addnext(table._tbl)
    return table


def insert_paragraph_after_table(table, text="", style=None):
    new_p = OxmlElement("w:p")
    table._tbl.addnext(new_p)
    p = Paragraph(new_p, table._parent)
    if text:
        p.add_run(text)
    if style:
        p.style = style
    return p


def cleanup_legacy_paragraphs():
    prefixes = [
        "表 5-1    溯源合约的方法和参数",
        "合约定义了两个核心数据结构：",
        "// 溯源记录结构体",
        "struct TraceRecord {",
        "string batchNo;",
        "string stage;",
        "string dataHash;",
        "address uploader;",
        "uint256 timestamp;",
        "bool exists;",
        "// 批次信息结构体",
        "struct BatchInfo {",
        "string productName;",
        "address producer;",
        "uint256 createTime;",
        "uint256 recordCount;",
        "表 5-2 用户信息表",
        "续表5-2 用户信息表表结构",
        "表 5-3 批次信息表",
        "表 5-4 溯源记录表",
        "续表5-4 溯源记录表表结构",
        "表 5-5 区块链交易记录表",
    ]
    for p in list(doc.paragraphs):
        txt = para_text(p)
        if txt == "}" or any(txt.startswith(prefix) for prefix in prefixes):
            delete_paragraph(p)


def enhance_chapter_44():
    p44 = find_by_exact("4.4 数据结构设计")
    insert_paragraph_after(p44, "4.4.1 数据模型总体设计", "Heading 3")

    er_cap = find_by_contains("图4-3")
    er_cap.text = "图4-3 医疗溯源系统 ER 图"
    insert_paragraph_after(
        er_cap,
        "【插图位置建议】此处插入简化后的 ER 图，建议仅保留 user、medical_record、access_log 三个实体及其主要关系。",
        "Normal",
    )

    p45_idx = index_of_exact("4.5 关键数据流设计")
    anchor = doc.paragraphs[p45_idx - 1]

    sub = insert_paragraph_after(anchor, "4.4.2 用户信息表设计", "Heading 3")
    intro = insert_paragraph_after(
        sub,
        "用户信息表用于存储系统参与主体的基础身份信息，论文中建议重点说明钱包地址、角色、姓名、科室以及是否完成链上注册等字段，以突出身份认证与角色区分机制。",
        "Normal",
    )
    cap = insert_paragraph_after(intro, "表4-1 用户信息表结构", "Caption")
    table = insert_table_after(
        cap,
        [
            ("address", "VARCHAR(42)", "用户钱包地址，作为系统身份唯一标识", "主键，非空，唯一"),
            ("role", "VARCHAR(20)", "用户角色，区分 doctor 与 patient", "非空"),
            ("name", "VARCHAR(100)", "用户姓名或展示名称", "可空"),
            ("department", "VARCHAR(100)", "医生所属科室信息，患者角色可为空", "可空"),
            ("is_registered_onchain", "BOOLEAN", "标识用户是否已完成链上注册", "默认值可设为 FALSE"),
            ("created_at", "DATETIME", "用户记录创建时间", "默认当前时间"),
        ],
    )
    sub = insert_paragraph_after_table(table, "4.4.3 病历记录表设计", "Heading 3")
    intro = insert_paragraph_after(
        sub,
        "病历记录表用于建立链上记录与链下密文对象之间的映射关系，是系统完成病历存证、版本追溯和完整性校验的关键数据载体。",
        "Normal",
    )
    cap = insert_paragraph_after(intro, "表4-2 病历记录表结构", "Caption")
    table = insert_table_after(
        cap,
        [
            ("record_id", "INT", "病历记录唯一编号", "主键，非空，唯一"),
            ("patient", "VARCHAR(42)", "病历所属患者钱包地址", "外键，非空"),
            ("uploader", "VARCHAR(42)", "病历上传医生钱包地址", "外键，非空"),
            ("ipfs_cid", "VARCHAR(100)", "病历密文在 IPFS 中的内容标识", "非空"),
            ("data_hash", "VARCHAR(66)", "病历原文计算得到的摘要值", "非空"),
            ("parent_id", "INT", "上一版本病历记录编号，用于版本追溯", "可空，外键"),
            ("is_valid", "BOOLEAN", "标识当前记录是否为有效版本", "默认值可设为 TRUE"),
            ("chain_timestamp", "INT", "病历写入区块链时的时间戳", "非空"),
        ],
    )
    sub = insert_paragraph_after_table(table, "4.4.4 访问日志表设计", "Heading 3")
    intro = insert_paragraph_after(
        sub,
        "访问日志表用于记录授权申请、授权通过、权限撤销和病历访问等关键行为，是系统审计追踪与责任认定的重要依据。",
        "Normal",
    )
    cap = insert_paragraph_after(intro, "表4-3 访问日志表结构", "Caption")
    insert_table_after(
        cap,
        [
            ("id", "INT", "访问日志唯一编号", "主键，非空，唯一"),
            ("action", "VARCHAR(20)", "日志操作类型，如 grant、revoke、request、view", "非空"),
            ("record_id", "INT", "对应的病历记录编号", "外键，非空"),
            ("patient", "VARCHAR(42)", "患者钱包地址", "外键，非空"),
            ("doctor", "VARCHAR(42)", "医生钱包地址", "外键，非空"),
            ("duration", "INT", "授权持续时间，单位为秒", "可空"),
            ("expiry_time", "INT", "授权或访问权限的失效时间", "可空"),
            ("purpose", "VARCHAR(66)", "授权用途摘要或用途标识", "可空"),
            ("tx_hash", "VARCHAR(66)", "对应链上交易哈希", "可空"),
        ],
    )


def enhance_chapter_52_and_53():
    usecase_cap = find_by_exact("图5-2 系统用例图")
    usecase_cap.text = "图5-2 智能合约角色与权限关系示意图"
    insert_paragraph_after(
        usecase_cap,
        "【插图位置建议】此处插入 Root、HospitalAdmin、Doctor、Patient 四类角色及其权限边界示意图。",
        "Normal",
    )

    flow_cap = find_by_exact("图5-3 管理员录入医生流程图")
    flow_cap.text = "图5-3 医生资质管理流程图"
    insert_paragraph_after(
        flow_cap,
        "【插图位置建议】此处插入管理员录入医生与吊销医生资格的流程图。",
        "Normal",
    )

    p53 = find_by_exact("5.3  前端实现")
    p53.style = doc.styles["Heading 2"]
    p531 = find_by_exact("5.3.1  交互流程实现")
    p531.style = doc.styles["Heading 3"]
    p532 = find_by_exact("5.3.2  加密与摘要实现")
    p532.style = doc.styles["Heading 3"]

    p533 = find_by_exact("5.3.3  钱包与签名实现")
    p533.text = "5.3.4  钱包与签名实现"
    p533.style = doc.styles["Heading 3"]

    new_sec = insert_paragraph_after(p532, "5.3.3  关键界面展示", "Heading 3")
    intro = insert_paragraph_after(
        new_sec,
        "系统实现部分除介绍前端交互逻辑外，还应集中展示关键界面截图，包括登录与角色选择界面、医生端病历上传界面、患者端授权管理界面以及 AI 问诊界面。通过这些页面截图，能够更直观地体现系统在真实使用场景中的交互流程与可用性。",
        "Normal",
    )

    tail = intro
    for caption, note in [
        ("图5-4 登录与角色选择界面", "【插图位置建议】插入系统登录页截图，展示医生、患者、管理员三类入口。"),
        ("图5-5 医生端病历上传界面", "【插图位置建议】插入医生工作台截图，展示病历填写、附件上传与加密存证区域。"),
        ("图5-6 患者端授权管理界面", "【插图位置建议】插入患者控制台截图，展示待处理申请、活跃授权与访问日志模块。"),
        ("图5-7 AI 问诊界面", "【插图位置建议】插入 AI 问诊页面截图，体现系统辅助咨询功能。"),
    ]:
        cap = insert_paragraph_after(tail, caption, "Caption")
        tail = insert_paragraph_after(cap, note, "Normal")


def enhance_chapter_55():
    mapping = [
        (
            "5.5.1 医生上传病历流程",
            "图5-8 医生上传病历流程界面",
            "【插图位置建议】插入医生上传病历后的关键界面截图，体现附件上传、IPFS 返回和链上记录编号反馈。",
        ),
        (
            "5.5.2 医生申请—患者授权流程",
            "图5-9 患者审批授权流程界面",
            "【插图位置建议】插入患者端待办授权申请截图，展示申请医生、目标记录、授权用途与有效期信息。",
        ),
        (
            "5.5.3 医生访问与审计流程",
            "图5-10 医生访问病历与审计页面",
            "【插图位置建议】插入病历查看结果页或审计日志页截图，突出先授权后访问和日志留痕效果。",
        ),
    ]

    for heading, caption, note in mapping:
        idx = index_of_exact(heading)
        target = doc.paragraphs[idx]
        j = idx + 1
        while j < len(doc.paragraphs):
            pj = doc.paragraphs[j]
            if pj.style.name.startswith("Heading"):
                break
            if para_text(pj):
                target = pj
            j += 1
        cap = insert_paragraph_after(target, caption, "Caption")
        insert_paragraph_after(cap, note, "Normal")


cleanup_legacy_paragraphs()
enhance_chapter_44()
enhance_chapter_52_and_53()
enhance_chapter_55()

doc.save(OUT)
print(OUT)
