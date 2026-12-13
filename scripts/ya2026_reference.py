"""Independent resident tax examples. Run from the repo root with Python 3.
The allowed amounts beyond personal relief (extra) and spouse rebate eligibility
(spouse) are supplied by the reviewer, never derived from production tax code.
Uses cumulative tax at each floor and decimal rounding to the nearest sen.
"""

from decimal import Decimal as D, ROUND_HALF_UP
from pathlib import Path
import json


def rm(x):
    return D(x).quantize(D(".01"), rounding=ROUND_HALF_UP)


def tax(x):
    for floor, base, pct in [
        (2000000, 528400, 30),
        (600000, 136400, 28),
        (400000, 84400, 26),
        (100000, 9400, 25),
        (70000, 3700, 19),
        (50000, 1500, 11),
        (35000, 600, 6),
        (20000, 150, 3),
        (5000, 0, 1),
        (0, 0, 0),
    ]:
        if x >= floor:
            return rm(base + (x - floor) * D(pct) / 100)


rows = []


def case(
    name,
    salary,
    extra=0,
    claims="",
    rental=0,
    commission=0,
    dividend=0,
    other=0,
    interest=0,
    married=False,
    dual=False,
    spouse=False,
    zakat=0,
    monthly=0,
    annual=None,
):
    d = max(0, dividend - 100000)
    g = D(str(salary)) + rental + commission + other + interest + d
    relief = 9000 + D(str(extra))
    ci = max(D(0), g - relief)
    db = rm(ci * d / g) if g else D(0)
    dt = rm(db / 50)
    before = tax(ci - db) + dt
    rebate = (800 if spouse else 400) if ci <= 35000 else 0
    after = max(0, before - rebate - zakat)
    balance = after - (monthly * 12 if annual is None else annual)
    inc = dict(
        employment=salary,
        rental=rental,
        commission=commission,
        dividend=dividend,
        other=other,
        interest=interest,
    )
    c = [
        dict(reliefId=k, amount=float(v))
        for k, v in (x.split("=") for x in ("individual=9000 " + claims).split())
    ]
    arg = dict(
        yearOfAssessment=2026,
        income=inc,
        reliefs=c,
        maritalStatus="married" if married or dual or spouse else "single",
        spouseHasIncome=dual,
        zakatAmount=zakat,
        monthlyPcbPaid=monthly,
    )
    if annual != None:
        arg["annualPcbPaid"] = annual
    expected = dict(
        grossIncome=g,
        totalReliefs=relief,
        chargeableIncome=ci,
        dividendTax=dt,
        taxBeforeRebate=before,
        rebateAmount=rebate,
        taxAfterRebateAndZakat=after,
        balanceTaxPayable=balance,
    )
    rows.append(dict(name=name, input=arg, expected=expected))


case("毕业后未就业", 0)
case("年末入职两个月", 8000, 880, "epf_employee=880")
case("月薪3000，全年供款", 36000, 4207.8, "epf_employee=3960 socso_eis=247.8")
case("月薪5000，全年供款", 60000, 4350, "epf_employee=6600 socso_eis=415.8")
case("月薪10000，全年供款", 120000, 4350, "epf_employee=13200 socso_eis=499.8")
case(
    "月薪5000，双薪及额外佣金",
    65000,
    4350,
    "epf_employee=7150 socso_eis=400",
    commission=7000,
)
case("兼职佣金收入", 26000, commission=16500)
case("纯佣金收入", 0, commission=88000)
case("退休后收租", 0, rental=48000)
case("受薪兼出租", 96000, rental=28500)
case("净租金与应税利息", 0, rental=52500, interest=2600)
case("薪资与其他普通应税收入", 75000, other=12600)
case("高管年薪50万", 500000)
case("高管年薪70万及花红", 800000)
case("高收入超过最高税阶", 2500000)
case("个人回扣临界", 44000)
case("一次性奖金跨过回扣线", 44001)
case("不足一年工资含角分", 42000.50)
case("薪酬含角分及佣金", 59000.50, commission=1)
case("工资代扣不足", 96000, monthly=300)
case("换工作，以全年实扣覆盖月额", 96000, monthly=300, annual=12000)
case("已停扣，全年实扣为零", 96000, monthly=300, annual=0)
case("应纳税为零，退回预扣", 28000, annual=150)
case("天课冲抵部分税金", 85000, zakat=900)
case("天课高于税额", 60000, zakat=5000, annual=1200)
case("回扣后再扣天课", 43000, zakat=100)
case("单薪家庭配偶无收入", 47000, 4000, "spouse=4000", spouse=True)
case("没有申领配偶减免", 47000, 4000, "epf_employee=4000", married=True)
case("双薪分报误选配偶", 90000, 0, "spouse=4000", dual=True)
case(
    "已婚两名幼儿单薪",
    120000,
    8000,
    "spouse=4000 child_under_18=2000 child_under_18=2000",
    spouse=True,
)
case(
    "双薪两名幼儿同一方申报",
    85000,
    4000,
    "child_under_18=2000 child_under_18=2000",
    dual=True,
)
case("大学生和预科生", 110000, 10000, "child_pre_u=2000 child_18_plus_studying=8000")
case("残障子女就读大学", 98000, 16000, "disabled_child_studying=16000")
case(
    "残障配偶及本人",
    115000,
    17000,
    "disabled_individual=7000 spouse=4000 disabled_spouse=6000",
    spouse=True,
)
case("学习障碍支出超过旧限额", 96000, 8000, "learning_disability=8000")
case(
    "学习障碍与其他医疗共限",
    96000,
    10000,
    "learning_disability=9500 medical_serious_disease=3500",
)
case("体检及心理咨询共限", 76500, 1000, "medical_examination=700 mental_health=650")
case(
    "牙科与疫苗各自封顶",
    85000,
    2000,
    "dental_examination=1500 medical_vaccination=1100",
)
case(
    "生育治疗和重病",
    150000,
    10000,
    "medical_fertility=8400 medical_serious_disease=2800",
)
case("祖父母医疗及体检", 82000, 8000, "parents_medical=7600 parents_screening=1900")
case("技能课程纳入学费总额", 98000, 7000, "education_self=5900 upskilling=3600")
case("数码设备及体育活动", 62000, 3500, "lifestyle=3100 lifestyle_sports=1450")
case("重复填报生活费", 61000, 2500, "lifestyle=1500 lifestyle=2000")
case("EPF与符合条件人寿保费", 145000, 7000, "epf_employee=8600 life_insurance=5000")
case(
    "医药保险及私人退休金",
    88000,
    7000,
    "education_medical_insurance=5600 prs_annuity=4100",
)
case("单亲家庭托儿及教育储蓄", 93000, 11000, "childcare_fees=4800 sspn=11000")
case("首购40万住宅", 95000, 7000, "housing_loan_interest=9600")
case("首购65万住宅", 105000, 5000, "housing_loan_upper=8400")
case("境内符合条件门票和充电设备", 82000, 3500, "tourism=1300 ev_charging=3600")
case("股息恰好免税门槛", 70000, dividend=100000)
case("仅股息，未超过门槛", 0, dividend=90000)
case("仅股息，超额部分课税", 0, dividend=190000)
case("工资和股息等额分摊", 80000, dividend=180000)
case("租金和股息不等额分摊", 0, rental=56000, dividend=150000)
case(
    "佣金租金股息与天课",
    72000,
    4000,
    "epf_employee=5000",
    commission=12000,
    rental=16000,
    dividend=170000,
    zakat=800,
    annual=6000,
)
case("股息影响回扣资格", 40000, dividend=105000)
case("BE示例应课税45500", 54500)
case("子女残障与辅助设备", 96000, 14000, "disabled_child=8000 support_equipment=6600")
case("哺乳设备及托儿", 74000, 3800, "breastfeeding_equipment=800 childcare_fees=4500")
case("退休再就业，预扣多缴", 48000, 3000, "prs_annuity=3000", monthly=100)
case("年薪含角分，25%税阶半仙", 109000.58)
case("年薪含角分，6%税阶半仙", 44002.75)
p = Path("tests/fixtures/ya2026.json")
p.parent.mkdir(exist_ok=True)
p.write_text(
    "[\n"
    + ",\n".join(json.dumps(r, ensure_ascii=False, default=float) for r in rows)
    + "\n]\n"
)
print(len(rows))

report = [
    "# YA 2026 居民个人所得税复算表",
    "",
    "金额单位为 RM。收入合计只含计税收入，股息已扣门槛。税后栏为回扣及天课后的年税额，余额已扣 PCB，负数表示预估多缴。以居民个人、符合资格且有凭证为前提。详见[核查报告](YA2026-deep-audit.md)、[输入与预期值](../tests/fixtures/ya2026.json)。",
    "",
    "|序号|场景|收入合计|减免|应课税|回扣前税|税后|余额|",
    "|---:|---|---:|---:|---:|---:|---:|---:|",
]
for i, row in enumerate(rows, 1):
    report.append(
        f"|{i}|{row['name']}|"
        + "|".join(
            f"{row['expected'][k]:,.2f}"
            for k in [
                "grossIncome",
                "totalReliefs",
                "chargeableIncome",
                "taxBeforeRebate",
                "taxAfterRebateAndZakat",
                "balanceTaxPayable",
            ]
        )
        + "|"
    )
Path("docs/YA2026-cases.md").write_text("\n".join(report) + "\n")
