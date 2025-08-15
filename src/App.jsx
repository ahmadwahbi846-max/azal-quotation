
import React, { useEffect, useRef, useState } from "react";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Card, CardContent } from "./components/ui/card";
import jsPDF from "jspdf";
import * as jspdfAutotable from "jspdf-autotable";
const autoTable = (jspdfAutotable && jspdfAutotable.default) || jspdfAutotable;

// helpers
const toNumber = (v) => { const n = typeof v === "string" ? parseFloat(v) : Number(v); return Number.isFinite(n) ? n : 0; };
const itemTotal = (q,p) => toNumber(q) * toNumber(p);
const sectionSubtotal = (items) => items.reduce((s,it)=>s+itemTotal(it.qty,it.price),0);
const computeGrand = (sections, vatRate=0.05) => { const sub = sections.reduce((s,sec)=>s+sectionSubtotal(sec.items),0); const vat=sub*vatRate; return {sub,vat,total:sub+vat}; };
const formatAED = (n) => new Intl.NumberFormat("en-AE",{style:"currency",currency:"AED"}).format(Number.isFinite(n)?n:0);
const guessImgType = (d) => d?.startsWith("data:image/jpeg") ? "JPEG":"PNG";

export default function App(){
  const [quotationNo,setQuotationNo] = useState(1);
  const [date,setDate] = useState(new Date().toISOString().split("T")[0]);
  const [companyInfo,setCompanyInfo] = useState({name:"azal Renovations", phone:"0563161571", email:"ahmadwahbi846@gmail.com", address:""});
  const [clientInfo,setClientInfo] = useState({name:"",attention:"",phone:"",email:"",address:""});
  const [sections,setSections] = useState([{name:"JOINERY WORK",items:[]},{name:"Aluminium & Glass Works",items:[]}]);
  const [newSectionName,setNewSectionName] = useState("");
  const [vatPercent,setVatPercent] = useState(5);
  const [notes,setNotes] = useState("");
  const [terms,setTerms] = useState("");
  const [bank,setBank] = useState({bankName:"",accountName:"",iban:"",swift:""});
  const [logoDataUrl,setLogoDataUrl] = useState(null);
  const [logoAspect,setLogoAspect] = useState(1);
  const [arabicFontName] = useState("CustomArabic");
  const [arabicFontLoaded,setArabicFontLoaded] = useState(false);

  // localStorage
  const STORAGE_KEY="azal-quotation:v1";
  useEffect(()=>{
    try{const raw=localStorage.getItem(STORAGE_KEY); if(!raw) return; const s=JSON.parse(raw);
      setQuotationNo(s.quotationNo??1); setDate(s.date??new Date().toISOString().split("T")[0]);
      setCompanyInfo(s.companyInfo??companyInfo); setClientInfo(s.clientInfo??clientInfo);
      setSections(s.sections?.length?s.sections:sections); setVatPercent(s.vatPercent??5);
      setNotes(s.notes??""); setTerms(s.terms??""); setBank(s.bank??bank);
      setLogoDataUrl(s.logoDataUrl??null); setLogoAspect(s.logoAspect??1);
    }catch(e){console.warn("load failed",e)}
    // eslint-disable-next-line
  },[]);
  const saveRef = useRef(null);
  useEffect(()=>{
    if(saveRef.current) clearTimeout(saveRef.current);
    const payload = { quotationNo,date,companyInfo,clientInfo,sections,vatPercent,notes,terms,bank,logoDataUrl,logoAspect };
    saveRef.current=setTimeout(()=>{ try{localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));}catch(e){} },400);
  },[quotationNo,date,companyInfo,clientInfo,sections,vatPercent,notes,terms,bank,logoDataUrl,logoAspect]);

  const updateCompany=(k,v)=>setCompanyInfo(s=>({...s,[k]:v}));
  const updateClient=(k,v)=>setClientInfo(s=>({...s,[k]:v}));
  const updateBank=(k,v)=>setBank(s=>({...s,[k]:v}));
  const addItem=(i)=>{const n=[...sections]; n[i].items.push({code:"",item:"",unit:"",qty:"",price:""}); setSections(n);};
  const updateItem=(si,ii,k,v)=>{const n=[...sections]; n[si].items[ii][k]=v; setSections(n);};
  const addSection=(name)=>{const nm=(name??newSectionName).trim(); if(!nm) return; setSections(s=>[...s,{name:nm,items:[]}]); setNewSectionName("");};
  const renameSection=(i,name)=>{const n=[...sections]; n[i].name=name; setSections(n);};
  const removeSection=(i)=>{const n=[...sections]; n.splice(i,1); setSections(n);};
  const addPreset=(name)=>addSection(name);

  const onLogoChange=(file)=>{ if(!file) return; const r=new FileReader(); r.onload=e=>{ const d=e.target.result; const img=new Image(); img.onload=()=>{setLogoDataUrl(d); setLogoAspect(img.width>0&&img.height>0?img.width/img.height:1)}; img.src=d; }; r.readAsDataURL(file); };
  const onArabicFontUpload=(file)=>{ if(!file) return; const r=new FileReader(); r.onload=e=>{ const bytes=new Uint8Array(e.target.result); let bin=\"\"; for(let i=0;i<bytes.length;i++) bin+=String.fromCharCode(bytes[i]); const b64=btoa(bin); jsPDF.API.addFileToVFS(\"arabic.ttf\", b64); jsPDF.API.addFont(\"arabic.ttf\",\"CustomArabic\",\"normal\"); setArabicFontLoaded(true); alert(\"Arabic font embedded successfully.\"); }; r.readAsArrayBuffer(file); };
  const removeLogo=()=>{ setLogoDataUrl(null); setLogoAspect(1); };

  // Build PDF and return Blob/Base64
  const buildPDF = () => {
    const auto = autoTable;
    if (typeof auto !== "function") { alert("jspdf-autotable did not load."); return null; }
    const doc=new jsPDF({unit:\"mm\",format:\"a4\"});
    const pageWidth=doc.internal.pageSize.getWidth(); const right=(x)=>pageWidth-x;
    const useArabic=()=>{ if(arabicFontLoaded) doc.setFont(\"CustomArabic\",\"normal\"); };
    const useLatin=()=>{ doc.setFont(\"helvetica\",\"normal\"); };

    // header: logo left fixed, company to right
    const yTop=12, logoH=18, logoW=Math.max(logoH*logoAspect,10);
    if(logoDataUrl){ doc.addImage(logoDataUrl, guessImgType(logoDataUrl), 10,8, logoW,logoH); }
    const textX = logoDataUrl ? 10+logoW+6 : 10;
    useLatin(); doc.setFontSize(16); doc.text(companyInfo.name||\"Company\", textX, yTop);
    doc.setFontSize(10);
    let lineY=yTop+5;
    if(companyInfo.address) doc.text(companyInfo.address, textX, lineY), lineY+=5;
    doc.text(`Phone: ${companyInfo.phone||'-'}`, textX, lineY), lineY+=5;
    doc.text(`Email: ${companyInfo.email||'-'}`, textX, lineY);

    useLatin(); doc.text(`Quotation No: ${quotationNo}`, right(10), yTop, {align:\"right\"});
    doc.text(`Date: ${date}`, right(10), yTop+6, {align:\"right\"});

    let y=28;
    useLatin(); doc.setFontSize(12); doc.text(\"QUOTATION TO:\",10,y); y+=5;
    useLatin(); doc.setFontSize(10);
    if(clientInfo.name) doc.text(clientInfo.name,10,y), y+=5;
    if(clientInfo.attention) doc.text(`Attn: ${clientInfo.attention}`,10,y), y+=5;
    if(clientInfo.address) doc.text(clientInfo.address,10,y), y+=5;
    if(clientInfo.phone) doc.text(`Phone: ${clientInfo.phone}`,10,y), y+=5;
    if(clientInfo.email) doc.text(`Email: ${clientInfo.email}`,10,y), y+=7;

    sections.forEach(section=>{
      useLatin(); doc.setFontSize(12); doc.text(section.name||\"Section\",10,y); y+=4;
      const rows = section.items.length? section.items.map(it=>[it.code||\"\", it.item||\"\", it.unit||\"\", toNumber(it.qty), formatAED(toNumber(it.price)), formatAED(itemTotal(it.qty,it.price))]) : [[\"—\",\"No items\",\"—\",0,formatAED(0),formatAED(0)]];
      auto(doc,{head:[[\"Code\",\"Item\",\"Unit Type\",\"Quantity\",\"Price\",\"Total\"]], body:rows, startY:y, styles:{fontSize:9}, headStyles:{fillColor:[230,230,230]}, columnStyles:{3:{halign:\"right\"},4:{halign:\"right\"},5:{halign:\"right\"}}});
      const end=(doc.lastAutoTable?.finalY??y)+2; const sub=sectionSubtotal(section.items);
      useLatin(); doc.setFontSize(10); doc.text(`Subtotal: ${formatAED(sub)}`, right(10), end, {align:\"right\"});
      y=end+8;
    });

    const vatRate=toNumber(vatPercent)/100; const {sub,vat,total}=computeGrand(sections, vatRate);
    useLatin(); doc.setFontSize(11); doc.text(`Grand Total: ${formatAED(sub)}`, right(10), y, {align:\"right\"}); y+=6;
    doc.text(`VAT (${vatPercent||0}%): ${formatAED(vat)}`, right(10), y, {align:\"right\"}); y+=6;
    doc.setFont(undefined,\"bold\"); doc.text(`Total Incl. VAT: ${formatAED(total)}`, right(10), y, {align:\"right\"}); doc.setFont(undefined,\"normal\"); y+=12;

    // notes/terms
    const wrap=(label,text)=>{ useLatin(); doc.text(label,10,y); y+=4; if(text&&text.trim()){ const lines=doc.splitTextToSize(text, pageWidth-20); doc.text(lines,10,y); y+=lines.length*5+2;} else { doc.text(\"—\",10,y); y+=6; } };
    wrap(\"Notes:\", notes); wrap(\"Terms & Conditions:\", terms);

    // bank
    useLatin(); doc.text(\"Bank Details:\",10,y); y+=4;
    const bankBody = [[\"Bank Name\", bank.bankName||\"—\"],[\"Account Name\",bank.accountName||\"—\"],[\"IBAN\",bank.iban||\"—\"],[\"SWIFT/BIC\",bank.swift||\"—\"]];
    auto(doc,{head:[[\"Field\",\"Value\"]], body:bankBody, startY:y, styles:{fontSize:9}, columnStyles:{0:{cellWidth:50}}, theme:\"grid\"});

    return doc;
  };

  const onDownload = () => {
    const doc = buildPDF();
    if (doc) doc.save(`Quotation_${quotationNo}.pdf`);
  };
  const onPrint = () => {
    const doc = buildPDF();
    if (doc) { doc.autoPrint(); const url=doc.output(\"bloburl\"); window.open(url,\"_blank\"); }
  };
  const onEmail = () => {
    const doc = buildPDF();
    if (!doc) return;
    const subject = encodeURIComponent(`Quotation ${quotationNo} - ${companyInfo.name}`);
    const body = encodeURIComponent(`Dear Sir/Madam,\n\nPlease find attached the quotation.\n\nQuotation No: ${quotationNo}\nDate: ${date}\nCompany: ${companyInfo.name}\n\nBest regards,\n${companyInfo.name}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };
  const onEmailServer = async () => {
    const to = prompt("Recipient email (To):");
    if (!to) return;
    const subject = `Quotation ${quotationNo} - ${companyInfo.name}`;
    const text = `Dear Sir/Madam,\n\nPlease find attached the quotation.\n\nQuotation No: ${quotationNo}\nDate: ${date}\nCompany: ${companyInfo.name}\n\nBest regards,\n${companyInfo.name}`;

    const doc = buildPDF();
    if (!doc) return;

    // Convert to base64
    const blob = doc.output("blob");
    const buf = await blob.arrayBuffer();
    const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));

    try{
      const res = await fetch("http://localhost:3001/api/send-quotation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to,
          subject,
          text,
          filename: `Quotation_${quotationNo}.pdf`, 
          pdfBase64: b64
        })
      });
      const data = await res.json();
      if(!res.ok) throw new Error(data.error || "Email failed");
      alert("Email sent successfully!");
    }catch(e){
      alert("Email failed: " + e.message);
    }
  };

  return (
    <div className="container">
      <h1>Quotation Generator <small>(Email server enabled)</small></h1>
      <Card><CardContent>
        <div className="grid grid-2">
          <Input placeholder="Company Name" value={companyInfo.name} onChange={(e)=>updateCompany('name', e.target.value)} />
          <Input placeholder="Company Phone" value={companyInfo.phone} onChange={(e)=>updateCompany('phone', e.target.value)} />
          <Input placeholder="Company Email" value={companyInfo.email} onChange={(e)=>updateCompany('email', e.target.value)} />
          <Input placeholder="Company Address" value={companyInfo.address} onChange={(e)=>updateCompany('address', e.target.value)} />
          <Input type="number" placeholder="Quotation No" value={quotationNo} onChange={(e)=>setQuotationNo(e.target.value)} />
          <Input type="date" value={date} onChange={(e)=>setDate(e.target.value)} />
          <Input type="number" placeholder="VAT (%)" value={vatPercent} onChange={(e)=>setVatPercent(e.target.value)} />
        </div>

        <div className="grid grid-2" style={{marginTop:12}}>
          <Input placeholder="Client Name" value={clientInfo.name} onChange={(e)=>updateClient('name', e.target.value)} />
          <Input placeholder="Attention (Attn)" value={clientInfo.attention} onChange={(e)=>updateClient('attention', e.target.value)} />
          <Input placeholder="Client Phone" value={clientInfo.phone} onChange={(e)=>updateClient('phone', e.target.value)} />
          <Input placeholder="Client Email" value={clientInfo.email} onChange={(e)=>updateClient('email', e.target.value)} />
          <Input placeholder="Client Address" value={clientInfo.address} onChange={(e)=>updateClient('address', e.target.value)} />
        </div>

        <div className="flex" style={{marginTop:12}}>
          <input type="file" accept="image/png,image/jpeg" onChange={(e)=>{const f=e.target.files?.[0]; if(f){const r=new FileReader(); r.onload=ev=>{ const d=ev.target.result; const img=new Image(); img.onload=()=>{setLogoDataUrl(d); setLogoAspect(img.width>0&&img.height>0?img.width/img.height:1)}; img.src=d; }; r.readAsDataURL(f);} }} />
          {logoDataUrl && <img className="preview" src={logoDataUrl} alt="Logo preview" />}
          {logoDataUrl && <Button variant="secondary" onClick={()=>{setLogoDataUrl(null);setLogoAspect(1);}}>Remove Logo</Button>}
        </div>

        <div className="flex">
          <label className="text-sm">Upload Arabic TTF (optional for Arabic):</label>
          <input type="file" accept=".ttf" onChange={(e)=>{const f=e.target.files?.[0]; if(f) onArabicFontUpload(f);}} />
        </div>

        <div className="flex">
          <Button variant="secondary" onClick={()=>addPreset("JOINERY WORK")}>+ Joinery</Button>
          <Button variant="secondary" onClick={()=>addPreset("Aluminium & Glass Works")}>+ Aluminium & Glass</Button>
          <Button variant="secondary" onClick={()=>addPreset("MEP WORKS")}>+ MEP</Button>
          <Input placeholder="New section (e.g. Painting Works)" value={newSectionName} onChange={(e)=>setNewSectionName(e.target.value)} />
          <Button onClick={()=>addSection()}>+ Add Section</Button>
        </div>

        {sections.map((section, sIndex)=>(
          <div key={sIndex} className="section">
            <div className="flex">
              <Input value={section.name} onChange={(e)=>renameSection(sIndex, e.target.value)} />
              <Button variant="secondary" onClick={()=>removeSection(sIndex)}>Remove</Button>
            </div>
            {section.items.map((item, iIndex)=>{
              const total=itemTotal(item.qty,item.price);
              return (
                <div key={iIndex} className="grid grid-2" style={{gridTemplateColumns:'repeat(6,1fr)'}}>
                  <Input placeholder="Code" value={item.code} onChange={(e)=>updateItem(sIndex,iIndex,'code', e.target.value)} />
                  <Input placeholder="Item" value={item.item} onChange={(e)=>updateItem(sIndex,iIndex,'item', e.target.value)} />
                  <Input placeholder="Unit" value={item.unit} onChange={(e)=>updateItem(sIndex,iIndex,'unit', e.target.value)} />
                  <Input type="number" placeholder="Qty" value={item.qty} onChange={(e)=>updateItem(sIndex,iIndex,'qty', e.target.value)} />
                  <Input type="number" placeholder="Price" value={item.price} onChange={(e)=>updateItem(sIndex,iIndex,'price', e.target.value)} />
                  <Input readOnly value={formatAED(total)} />
                </div>
              );
            })}
            <Button onClick={()=>addItem(sIndex)}>+ Add Item</Button>
          </div>
        ))}

        <div className="grid grid-2" style={{marginTop:12}}>
          <Input placeholder="Bank Name" value={bank.bankName} onChange={(e)=>updateBank('bankName', e.target.value)} />
          <Input placeholder="Account Name" value={bank.accountName} onChange={(e)=>updateBank('accountName', e.target.value)} />
          <Input placeholder="IBAN" value={bank.iban} onChange={(e)=>updateBank('iban', e.target.value)} />
          <Input placeholder="SWIFT/BIC" value={bank.swift} onChange={(e)=>updateBank('swift', e.target.value)} />
        </div>

        <div className="grid">
          <label><div className="label">Notes</div><textarea className="input" style={{minHeight:80}} value={notes} onChange={(e)=>setNotes(e.target.value)} /></label>
          <label><div className="label">Terms & Conditions</div><textarea className="input" style={{minHeight:100}} value={terms} onChange={(e)=>setTerms(e.target.value)} /></label>
        </div>

        <div className="flex" style={{marginTop:12}}>
          <Button onClick={onDownload}>Download PDF</Button>
          <Button variant="secondary" onClick={onPrint}>Print</Button>
          <Button variant="secondary" onClick={onEmail}>Email (Client App)</Button>
          <Button variant="secondary" onClick={onEmailServer}>Email (Attach via Server)</Button>
        </div>
      </CardContent></Card>
    </div>
  );
}
