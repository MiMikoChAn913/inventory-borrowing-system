"""Build the complete D2 preparation PDF from the existing HTML assembler.

The final layout uses ReportLab and embedded Windows Tahoma fonts. No browser,
network access, login, deployment or repository mutation is performed.
"""
from pathlib import Path
from html import escape
import io
import json
import re
import subprocess
import xml.etree.ElementTree as ET
from pypdf import PdfReader, PdfWriter
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import (
    BaseDocTemplate, PageTemplate, Frame, Paragraph, Table, TableStyle,
    PageBreak, Spacer, Preformatted)
from reportlab.platypus.tableofcontents import TableOfContents
from reportlab.graphics.shapes import Drawing, Rect, String, Line, Polygon

ROOT=Path(__file__).resolve().parents[1]
EVIDENCE=ROOT/"docs/deliverables/deliverable-2/evidence"
STATE=json.loads((EVIDENCE/"review-snapshot.json").read_text(encoding="utf-8"))
BUNDLE=Path(r"C:\Program Files\WindowsApps\OpenAI.CodexPrimaryRuntime.v26-1123-915-0_26.1123.915.0_x64__3k8sg7r9htsxt\dependencies")
NODE=BUNDLE/"node/bin/node.exe"
TMP=ROOT/"tmp/pdfs/deliverable2"
TMP.mkdir(parents=True,exist_ok=True)
OUT=ROOT/"output/pdf/deliverable2_sec1_TH039_PREPARATION.pdf"
OUT.parent.mkdir(parents=True,exist_ok=True)
if STATE["status"]!="PREPARATION_NOT_READY":
    raise ValueError("Review renderer and evidence explicitly before changing submission status.")
subprocess.run([str(NODE),str(ROOT/"scripts/build-d2-report.mjs"),str(TMP/"assembled.html")],
               check=True,cwd=ROOT)
html=(TMP/"assembled.html").read_text(encoding="utf-8")
body=re.search(r"<body>(.*)</body>",html,re.S).group(1)
root=ET.fromstring("<root>"+body+"</root>")
pdfmetrics.registerFont(TTFont("D2Tahoma",r"C:\Windows\Fonts\tahoma.ttf"))
pdfmetrics.registerFont(TTFont("D2Tahoma-Bold",r"C:\Windows\Fonts\tahomabd.ttf"))
pdfmetrics.registerFontFamily("D2Tahoma",normal="D2Tahoma",bold="D2Tahoma-Bold",italic="D2Tahoma",boldItalic="D2Tahoma-Bold")
INK=colors.HexColor("#17324d")
GREEN=colors.HexColor("#0a654d")
GRID=colors.HexColor("#c5d5df")
PAGE=landscape(A4)
MARGIN=36
WIDTH=PAGE[0]-2*MARGIN
BODY=ParagraphStyle("body",fontName="D2Tahoma",fontSize=9,leading=12.4,spaceAfter=5,textColor=INK,splitLongWords=True)
H1=ParagraphStyle("h1",parent=BODY,fontName="D2Tahoma-Bold",fontSize=16,leading=21,spaceAfter=12,keepWithNext=True)
H2=ParagraphStyle("h2",parent=BODY,fontName="D2Tahoma-Bold",fontSize=11.5,leading=16,spaceBefore=7,spaceAfter=6,textColor=GREEN,keepWithNext=True)
H3=ParagraphStyle("h3",parent=H2,fontSize=9.5,leading=13)
CELL=ParagraphStyle("cell",parent=BODY,fontSize=8,leading=10.4,spaceAfter=0)
HEAD=ParagraphStyle("head",parent=CELL,fontName="D2Tahoma-Bold",textColor=colors.white)
CODE=ParagraphStyle("code",parent=BODY,fontSize=7.7,leading=10.1,leftIndent=6,rightIndent=6,spaceAfter=8)
NORMALIZE=str.maketrans({"✓":"YES","✔":"PASS","✖":"FAIL","ℹ":"INFO","→":" -> ","–":"-","—":"-","\u2011":"-","\u00a0":" "})
def clean(value):
    value=re.sub(r"\x1b\[[0-?]*[ -/]*[@-~]","",value)
    return value.translate(NORMALIZE)
def text(node):return clean("".join(node.itertext()))
def inline(node):
    result=escape(clean(node.text or ""))
    for child in node:
        value=inline(child)
        tag=child.tag
        if tag in ("strong","b"):value="<b>"+value+"</b>"
        elif tag in ("em","i"):value="<i>"+value+"</i>"
        elif tag=="a":value='<link href="'+escape(child.get("href",""),quote=True)+'" color="#0a654d"><u>'+value+"</u></link>"
        elif tag=="code":value='<font size="7.8">'+value+"</font>"
        result+=value+escape(clean(child.tail or ""))
    return result

def wrapped_code(value):
    lines=[]
    for line in clean(value).expandtabs(2).splitlines():
        while pdfmetrics.stringWidth(line,"D2Tahoma",7.7)>WIDTH-20:
            cut=len(line)
            while cut>1 and pdfmetrics.stringWidth(line[:cut],"D2Tahoma",7.7)>WIDTH-20:cut-=1
            boundary=max(line.rfind(" ",0,cut),line.rfind("/",0,cut))
            if boundary>cut//2:cut=boundary+1
            lines.append(line[:cut])
            line="  "+line[cut:]
        lines.append(line)
    return Preformatted("\n".join(lines),CODE)

def drawing_box(d,x,y,w,h,label):
    d.add(Rect(x,y,w,h,fillColor=colors.HexColor("#eff5f9"),strokeColor=INK))
    d.add(String(x+w/2,y+h/2-4,label,fontName="D2Tahoma",fontSize=10,textAnchor="middle",fillColor=INK))
def arrow(d,x1,y1,x2,y2,label="",lx=0,ly=0):
    d.add(Line(x1,y1,x2,y2,strokeColor=INK,strokeWidth=.8))
    dx,dy=x2-x1,y2-y1
    length=max(1,(dx*dx+dy*dy)**.5)
    ux,uy=dx/length,dy/length
    d.add(Polygon([x2,y2,x2-6*ux-3*uy,y2-6*uy+3*ux,x2-6*ux+3*uy,y2-6*uy-3*ux],fillColor=INK,strokeColor=INK))
    if label:d.add(String(lx,ly,label,fontName="D2Tahoma",fontSize=8,textAnchor="middle",fillColor=INK))
def architecture():
    d=Drawing(WIDTH,245)
    boxes=[(10,180,160,40,"Browser / React"),(290,180,170,40,"Express API"),
           (590,180,160,40,"PostgreSQL"),(290,110,170,40,"Static React build"),
           (10,15,160,40,"GitHub Actions"),(290,15,170,40,"Cloud Run"),
           (590,15,160,40,"Cloud SQL"),(590,100,160,40,"Secret Manager")]
    for b in boxes:drawing_box(d,*b)
    arrow(d,170,200,290,200,"HTTPS / cookie",230,215)
    arrow(d,460,200,590,200,"Prisma transactions",525,215)
    arrow(d,375,180,375,150)
    arrow(d,170,35,290,35,"WIF / image digest",230,50)
    arrow(d,460,35,590,35,"Cloud SQL connector",525,50)
    arrow(d,590,110,460,45,"runtime secrets",530,95)
    return d
def entity_model(source):
    entities={}
    for name,content in re.findall(r"(?m)^\s*(\w+)\s*\{([^}]+)\}",source):
        entities[name]=[s.strip() for s in content.splitlines() if s.strip()]
    entities.setdefault("SESSION",["USER owns sessions (one to many)"])
    d=Drawing(WIDTH,345)
    positions={"USER":(15,240),"SESSION":(420,270),"ITEM":(15,55),"BORROW_REQUEST":(420,35)}
    for name,(x,y) in positions.items():
        fields=entities.get(name,[])
        height=32+len(fields)*14
        d.add(Rect(x,y,320,height,fillColor=colors.HexColor("#f3f7fa"),strokeColor=INK))
        d.add(Rect(x,y+height-24,320,24,fillColor=INK,strokeColor=INK))
        d.add(String(x+10,y+height-17,name,fontName="D2Tahoma-Bold",fontSize=10,fillColor=colors.white))
        for i,field in enumerate(fields):
            d.add(String(x+10,y+height-40-i*14,clean(field),fontName="D2Tahoma",fontSize=8.2,fillColor=INK))
    arrow(d,335,285,420,285)
    arrow(d,335,260,420,175)
    arrow(d,335,110,420,110)
    d.add(String(15,12,"USER borrows, reviews and confirms requests; ITEM has many requests; USER owns sessions.",fontName="D2Tahoma",fontSize=8,fillColor=INK))
    return d

def make_table(node):
    rows=node.findall("./thead/tr")+node.findall("./tbody/tr")
    if not rows:return None
    n=max(len(list(row)) for row in rows)
    if any(len(row)!=len(rows[0]) for row in rows):
        raise ValueError("Malformed source table: row/header column counts differ")
    headers=[text(c) for c in list(rows[0])]
    weights={2:[25,75],3:[20,30,50],4:[20,22,29,29],5:[15,18,24,22,21],
             6:[16,16,19,24,12,13],7:[10,12,10,16,20,16,16],8:[11,13,6,12,14,24,8,12]}.get(n,[100/n]*n)
    if headers and "Method and path" in headers[0]:weights=[25]+[75/(n-1)]*(n-1)
    if headers==["Command","Version","Tests","Pass","Fail","Skipped"]:weights=[38,24,10,10,9,9]
    values=[]
    for i,row in enumerate(rows):
        cells=[Paragraph(('<font size="7.4">'+inline(c)+'</font>') if i==0 and text(c)=="Implemented" else inline(c),HEAD if i==0 else CELL) for c in row]
        cells+=[""]*(n-len(cells))
        values.append(cells)
    table=Table(values,colWidths=[WIDTH*w/100 for w in weights],repeatRows=1,hAlign="LEFT")
    table.setStyle(TableStyle([
        ("BACKGROUND",(0,0),(-1,0),INK),("ROWBACKGROUNDS",(0,1),(-1,-1),[colors.white,colors.HexColor("#f2f6f9")]),
        ("GRID",(0,0),(-1,-1),.4,GRID),("VALIGN",(0,0),(-1,-1),"TOP"),
        ("LEFTPADDING",(0,0),(-1,-1),5),("RIGHTPADDING",(0,0),(-1,-1),5),
        ("TOPPADDING",(0,0),(-1,-1),2 if n==7 and headers[0]=="Test ID" else 3),
        ("BOTTOMPADDING",(0,0),(-1,-1),2 if n==7 and headers[0]=="Test ID" else 3)]))
    return table

class Report(BaseDocTemplate):
    def beforeDocument(self):self.page_map={}
    def afterFlowable(self,flowable):
        if getattr(flowable,"_nav",None):
            label,key=flowable._nav
            self.canv.bookmarkPage(key)
            self.canv.addOutlineEntry(label,key,0,False)
            self.notify("TOCEntry",(0,label,self.page,key))
            self.page_map[label]=self.page

def footer(c,doc):
    c.saveState();c.setFont("D2Tahoma",7.2);c.setFillColor(colors.HexColor("#506571"))
    c.drawString(MARGIN,18,"TH-039 | Section 1 | PREPARATION - NOT READY | source dea32fd | 29 Nov 2026")
    c.restoreState()

story=[];nav_id=0;first_heading=True;contents_pending=False
toc=TableOfContents()
toc.levelStyles=[ParagraphStyle("toc",parent=BODY,fontSize=9,leading=12,spaceBefore=0,spaceAfter=0,leftIndent=0,rightIndent=20)]
toc.tableStyle=TableStyle([("TOPPADDING",(0,0),(-1,-1),2),("BOTTOMPADDING",(0,0),(-1,-1),2)])
for node in root:
    tag=node.tag;label=text(node)
    if tag=="h1":
        if not first_heading:story.append(PageBreak())
        heading=Paragraph(inline(node),H1)
        if label.startswith(("Part ","Appendix ","Appendices")):
            nav_id+=1;heading._nav=(label,f"d2-section-{nav_id}")
        story.append(heading);first_heading=False
    elif tag in ("h2","h3","h4","h5","h6"):
        if label=="Contents":
            story.append(PageBreak());contents_pending=True
        story.append(Paragraph(inline(node),H2 if tag=="h2" else H3))
    elif tag=="table":
        if contents_pending:
            story.extend([toc,Spacer(1,10),Paragraph("Rubric: A 5 points; B 25; C 15; D 10; E 15. Total 70. Main parts and all complete appendices are mapped to their actual PDF start pages above.",BODY),PageBreak()])
            contents_pending=False
        else:
            table=make_table(node)
            if table:story.extend([table,Spacer(1,8)])
    elif tag=="p":story.append(Paragraph(inline(node),BODY))
    elif tag in ("ul","ol"):
        for i,item in enumerate(node.findall("li"),1):
            prefix=f"{i}. " if tag=="ol" else "- "
            story.append(Paragraph(prefix+inline(item),BODY))
    elif tag=="pre":
        if label.lstrip().startswith("flowchart LR"):story.append(architecture())
        elif label.lstrip().startswith("erDiagram"):story.append(entity_model(label))
        else:story.append(wrapped_code(label))
        story.append(Spacer(1,8))
    elif tag=="div":continue
    else:raise ValueError("Unhandled document block "+str(tag))

heading=Paragraph("Appendix CI - Independently verified feature-source CI",H1)
heading._nav=("Appendix CI - Independently verified feature-source CI","d2-ci")
story.extend([PageBreak(),heading,Paragraph("Run 46268968707, job 141365306108; source dea32fd9d3fbfc620a38dbe8b6c6f538fa35a06a. CI-only verification, not deployment. Case/count lines are retained; symbols are normalized, ANSI colors stripped and environment sections omitted.",BODY),
              wrapped_code((EVIDENCE/"E-CI-source-summary.log").read_text(encoding="utf-8"))])
raw=TMP/"reportlab.pdf"
doc=Report(str(raw),pagesize=PAGE,leftMargin=MARGIN,rightMargin=MARGIN,
           topMargin=32,bottomMargin=42,title="CPE334 Deliverable 2 preparation TH039 Section 1",
           author="Natsumi Takagi and Ploychanok Imsuwan")
doc.addPageTemplates(PageTemplate(id="report",frames=[Frame(MARGIN,42,WIDTH,PAGE[1]-74,id="main",leftPadding=0,rightPadding=0,topPadding=0,bottomPadding=0)],onPage=footer))
doc.multiBuild(story)
reader=PdfReader(raw)
writer=PdfWriter();writer.clone_document_from_reader(reader)
for i,page in enumerate(writer.pages,1):
    stream=io.BytesIO();c=canvas.Canvas(stream,pagesize=PAGE)
    c.setFont("D2Tahoma",7.2);c.setFillColor(colors.HexColor("#506571"))
    c.drawRightString(PAGE[0]-MARGIN,18,f"{i} / {len(writer.pages)}");c.save()
    page.merge_page(PdfReader(stream).pages[0])
with OUT.open("wb") as target:writer.write(target)
final=PdfReader(OUT)
assert all("PREPARATION - NOT READY" in (p.extract_text() or "") for p in final.pages)
assert not any("Generated in PDF navigation" in (p.extract_text() or "") for p in final.pages)
qa={"output":str(OUT),"pages":len(final.pages),"page_map":doc.page_map,"status":STATE["status"],
    "source_head":STATE["document_source_head"],"sprint3_ci_run":STATE["sprint3"]["ci_run"]}
(TMP/"page-map.json").write_text(json.dumps(qa,ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps(qa,ensure_ascii=False,indent=2))
