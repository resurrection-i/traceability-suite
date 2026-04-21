from docx import Document


PATH = r"C:\Users\25362\Desktop\医疗溯源\restructured_refine.docx"
OUT = r"C:\Users\25362\Desktop\医疗溯源\医疗溯源_结构重构终版.docx"


doc = Document(PATH)


def text(p):
    return p.text.strip()


def replace_exact(old, new):
    for p in doc.paragraphs:
        if text(p) == old:
            p.text = new
            return True
    return False


replacements = [
    ("图4-1基于区块链的医疗记录存储系统总体架构图", "图4-1 医疗溯源系统总体架构图"),
    ("图4-2 基于区块链的医疗记录存储系统功能模块图", "图4-2 医疗溯源系统功能模块图"),
    ("图4-3 基于区块链的医疗记录存储系统ER图", "图4-3 医疗溯源系统 ER 图"),
    ("表 4-1 用户信息表", "表4-1 用户信息表"),
    ("表 4-2 病历记录表", "表4-2 病历记录表"),
    ("表 5-4 访问日志表", "表4-3 访问日志表"),
    ("图5-2 系统用例图", "图4-4 病历加密存证时序图"),
    ("图5-1 系统部署拓扑图", "图5-1 系统部署拓扑图"),
    ("图5-3 管理员录入医生流程图", "图5-2 医生资质管理流程图"),
    ("图5-4 登录与角色选择界面", "图5-3 登录与角色选择界面"),
    ("图5-5 医生端病历上传界面", "图5-4 医生端病历上传界面"),
    ("图5-6 患者端授权管理界面", "图5-5 患者端授权管理界面"),
    ("图5-7 管理员端医生资质管理界面", "图5-6 管理员端医生资质管理界面"),
    ("图5-8 AI 问诊界面", "图5-7 AI 问诊界面"),
]

for old, new in replacements:
    replace_exact(old, new)

# 统一几个章节标题中的多余空格
replace_exact("5.2.3  授权申请与授权生效逻辑", "5.2.3 授权申请与授权生效逻辑")
replace_exact("5.2.4  离线签名校验逻辑", "5.2.4 离线签名校验逻辑")
replace_exact("5.2.5  权限撤销与访问校验逻辑", "5.2.5 权限撤销与访问校验逻辑")

# 将 5.3 图片占位说明更自然地保留为正文，不再继续修改顺序

doc.save(OUT)
print(OUT)
