"use strict";const DAYS_OF_WEEK=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];function toLocalDateStr(dateObj=new Date){const y=dateObj.getFullYear(),m=String(dateObj.getMonth()+1).padStart(2,"0"),d=String(dateObj.getDate()).padStart(2,"0");return`${y}-${m}-${d}`}function formatTime12h(time24){if(!time24)return"";const[hStr,mStr]=time24.split(":");let h=parseInt(hStr,10);const ampm=h>=12?"PM":"AM";return h=h%12||12,`${String(h).padStart(2,"0")}:${mStr} ${ampm}`}function escapeHtml(str){return str==null?"":String(str).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#039;")}function refreshLucideIcons(){try{window.lucide&&typeof window.lucide.createIcons=="function"&&window.lucide.createIcons()}catch{}}function getLiveTimeInfo(){const now=new Date,dateStr=toLocalDateStr(now),formattedDate=now.toLocaleDateString("en-US",{weekday:"long",day:"numeric",month:"long",year:"numeric"}),shortTimestamp=now.toLocaleDateString("en-US",{month:"short",day:"numeric"})+", "+now.toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}),formattedTime=now.toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit",second:"2-digit"});return{now,dateStr,formattedDate,formattedTime,shortTimestamp}}function generateSeedAttendance(subjectCodes,rates){const today=new Date,year=today.getFullYear(),month=today.getMonth(),att={};return subjectCodes.forEach((code,sIdx)=>{att[code]={};const rate=rates[sIdx]!==void 0?rates[sIdx]:.8;for(let mOffset=-1;mOffset<=0;mOffset++){const refDate=new Date(year,month+mOffset,1),rYear=refDate.getFullYear(),rMonth=refDate.getMonth(),maxDay=mOffset===0?today.getDate():new Date(rYear,rMonth+1,0).getDate();for(let d=1;d<=maxDay;d++){const dObj=new Date(rYear,rMonth,d),dow=dObj.getDay();if(dow!==0&&((d+sIdx)%2===0||dow===sIdx%5+1)){const dStr=toLocalDateStr(dObj),hash=(d*11+sIdx*17+(mOffset+2)*5)%100/100;att[code][dStr]=hash<rate?"present":"absent"}}}}),att}function createSeedExams(subjects,offset=0){const makeSubs=(maxMark,baseRatio)=>subjects.map((s,idx)=>{const obtained=Math.min(maxMark,Math.max(1,Math.round(maxMark*(baseRatio+idx%3*.03+offset*.02)))),pct=obtained/maxMark*100;return{code:s.code,name:s.name,max:maxMark,obtained,grade:calculateGradeFromPercentage(pct)}});return[{id:"EX-MT1",type:"Mid-Term Collection",title:"Mid-Term Exam - I",date:"18 Sep 2026",sgpa:(8.4+offset*.2).toFixed(2),subjects:makeSubs(50,.8)},{id:"EX-MT2",type:"Mid-Term Collection",title:"Mid-Term Exam - II",date:"24 Oct 2026",sgpa:(8.6+offset*.2).toFixed(2),subjects:makeSubs(50,.84)},{id:"EX-MTH-NOV",type:"Monthly Test",title:"Monthly Test \u2014 November",date:"25 Nov 2026",sgpa:(8.8+offset*.2).toFixed(2),subjects:makeSubs(25,.86)},{id:"EX-FINAL",type:"Term Finals",title:"Comprehensive Term Examination",date:"28 Nov 2026",sgpa:(8.7+offset*.2).toFixed(2),subjects:makeSubs(100,.83)}]}const emptyDatabase=()=>({admins:[],schools:[],classes:[],teachers:[],students:[],notices:[],lectures:[]});let state={db:emptyDatabase(),screen:"verify",verifiedSchoolId:null,loginTab:"faculty",preferredLoginTab:"faculty",session:null,adminTab:"schools",selectedMainAdminId:null,drawerOpen:!1,notificationsOpen:!1,assignments:[],assignmentsLoaded:!1,assignmentsLoading:!1};async function loadAssignments(force=!1){if(!(state.assignmentsLoading||state.assignmentsLoaded&&!force)){state.assignmentsLoading=!0;try{const response=await fetch("/api/portal-assignments",{cache:"no-store"}),result=await response.json();state.assignments=response.ok&&Array.isArray(result.assignments)?result.assignments:[]}catch{state.assignments=[]}finally{state.assignmentsLoaded=!0,state.assignmentsLoading=!1,state.screen==="portal"&&render()}}}function mapAccountRole(role){return{main_admin:"main",sub_admin:"sub"}[role]||role}function createClientSession(account){const today=new Date;return{role:mapAccountRole(account.role),userId:account.loginId,displayName:account.displayName,mustChangePassword:!!account.mustChangePassword,schoolId:account.schoolId||null,activeView:"dashboard",inspectedStudentAdm:null,inspectedProfile:null,selectedClassId:null,selectedSubjectCode:null,selectedCalendarDate:toLocalDateStr(today),calendarMonth:today.getMonth(),calendarYear:today.getFullYear(),teacherSelectedSubjectCode:null,teacherSelectedExamId:"EX-FINAL"}}async function loadDB(){try{const dataPromise=fetch("/api/portal-data",{cache:"no-store"});const authResponse=await fetch("/api/portal-auth",{cache:"no-store"});if(authResponse.ok){const{account}=await authResponse.json();state.session=createClientSession(account);const[dataResponse]=await Promise.all([dataPromise,loadServices()]);if(!dataResponse.ok)throw new Error("Your portal data could not be loaded.");const{data:data2}=await dataResponse.json();if(state.session=createClientSession(account),state.db=data2,typeof extras<"u"&&Array.isArray(extras.myReadNoticeIds)&&extras.myReadNoticeIds.length&&Array.isArray(state.db?.notices)){const readSet=new Set(extras.myReadNoticeIds);state.db.notices.forEach(n=>{n&&readSet.has(n.id)&&(n.unread=!1)})}state.verifiedSchoolId=account.schoolId||null,state.screen=["main","sub"].includes(state.session.role)?"admin_portal":"portal";return}const response=await dataPromise;if(!response.ok)throw new Error("Portal information is unavailable.");const{data}=await response.json();state.db=data||emptyDatabase()}catch(error){state.db=emptyDatabase(),showToast(error.message||"Unable to connect to the portal.","error")}}function removeCredentialFields(value){return Array.isArray(value)?value.map(removeCredentialFields):!value||typeof value!="object"?value:Object.fromEntries(Object.entries(value).filter(([key])=>!/password|secret|token|credential/i.test(key)).map(([key,child])=>[key,removeCredentialFields(child)]))}async function saveDB(){if(!state.session||!["principal","teacher","accountant"].includes(state.session.role))return!1;try{if(state.session.role==="principal")for(const[role,records]of[["teacher",state.db.teachers],["student",state.db.students]])for(const record of records){if(!record.password)continue;const accountInput={role,loginId:role==="student"?record.adm:record.id,displayName:record.name,password:record.password};let response2=await fetch("/api/portal-accounts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(accountInput)});if(response2.status===409&&(response2=await fetch("/api/portal-accounts",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"reset-password",loginId:accountInput.loginId,password:accountInput.password})})),!response2.ok){const result=await response2.json().catch(()=>({}));throw new Error(result.error||"Unable to create or reset the account.")}delete record.password}const teacherName=state.db.teachers.find(teacher=>teacher.id===state.session.userId)?.name,response=await fetch("/api/portal-data",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({data:removeCredentialFields({classes:state.db.classes,teachers:state.db.teachers,students:state.db.students,lectures:state.db.lectures||[],notices:state.session.role==="teacher"?state.db.notices.filter(notice=>notice.author===teacherName||notice.author===`${teacherName} (Faculty)`):state.db.notices})})});if(!response.ok){const result=await response.json().catch(()=>({}));throw new Error(result.error||"Unable to save school records.")}return!0}catch(error){return showToast(error.message||"Unable to save school records.","error"),!1}}let activeToastTimer=null,lastToastSig="",lastToastAt=0;function classifyToastKind(message,type){const msg=String(message||"").toLowerCase();return/^welcome|^authenticated|signed in/.test(msg)?"auth-login":/signed out|logged out/.test(msg)?"auth-logout":/online test/.test(msg)?"online-test":/homework|assignment/.test(msg)?"assignment":/attendance/.test(msg)?"attendance":/leave/.test(msg)?"leave":/fee|payment|receipt/.test(msg)?"fee":/van|driver|transport/.test(msg)?"transport":/notice/.test(msg)?"notice":/duty|duties/.test(msg)?"duty":/mass add|students? added|enrolled/.test(msg)?"student-add":`${type}:${msg.replace(/[0-9]+/g,"#").trim().slice(0,48)}`}function showToast(message,type="info",kind=""){const container=document.getElementById("toast-container");if(!container)return;const resolvedKind=kind||classifyToastKind(message,type),now=Date.now(),sig=`${resolvedKind}|${String(message||"").trim()}`;if(resolvedKind==="auth-login"){if(window.__esLoginToastSent)return;window.__esLoginToastSent=!0,window.__esLoginAt=now}if(sig===lastToastSig&&now-lastToastAt<4e3)return;lastToastSig=sig,lastToastAt=now,activeToastTimer&&(clearTimeout(activeToastTimer),activeToastTimer=null),container.innerHTML="";const id="toast-"+now+Math.random().toString(36).slice(2,6),colors={success:"bg-emerald-600 text-white border-emerald-700",error:"bg-rose-600 text-white border-rose-700",info:"bg-slate-900 text-white border-slate-800",warning:"bg-amber-500 text-slate-950 border-amber-600"},el=document.createElement("div");el.id=id,el.dataset.toastKind=resolvedKind,el.className=`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold ${colors[type]||colors.info}`,el.innerHTML=`<span class="flex-1 leading-snug">${escapeHtml(message)}</span>`,container.appendChild(el),activeToastTimer=setTimeout(()=>{el.style.opacity="0",el.style.transform="translateY(-6px)",el.style.transition="all 0.22s ease",setTimeout(()=>{el.parentNode&&el.remove()},220)},2600)}function openModal(htmlContent,skipHistory=!1){const root=document.getElementById("modal-root");root&&(!skipHistory&&typeof fxPushOverlayHistory=="function"&&fxPushOverlayHistory("modal"),root.innerHTML=`<div class="bg-white w-full max-w-md sm:max-w-lg md:max-w-xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-100 max-h-[90vh] flex flex-col overflow-hidden animate-in">${htmlContent}</div>`,root.classList.remove("hidden"),root.classList.add("flex"),refreshLucideIcons())}function closeModal(fromPopstate=!1){const root=document.getElementById("modal-root");root&&(!fromPopstate&&typeof fxClearOverlayHistory=="function"&&fxClearOverlayHistory(),root.classList.add("hidden"),root.classList.remove("flex"),root.innerHTML="")}function confirmDeleteModal({entityType,entityName,requiredId,onConfirm,actionLabel="Delete",actionDescription="permanently delete"}){openModal(`
        <div class="p-6">
          <div class="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mb-4">
            <i data-lucide="trash-2" class="w-6 h-6"></i>
          </div>
          <h3 class="text-lg font-extrabold text-slate-900">${escapeHtml(actionLabel)} ${escapeHtml(entityType)}?</h3>
          <p class="text-xs text-slate-600 mt-1.5 leading-relaxed">
            You are about to ${escapeHtml(actionDescription)} <span class="font-bold text-slate-900">${escapeHtml(entityName)}</span>. Confirm this action to continue.
          </p>
          <div class="mt-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
            Confirmation required: Type <strong class="font-mono text-sm select-all bg-white px-2 py-0.5 rounded-lg border border-rose-200">${escapeHtml(requiredId)}</strong> below to confirm ${escapeHtml(actionLabel.toLowerCase())}.
          </div>
          <div class="mt-4">
            <input id="confirm-delete-input" type="text" autocomplete="off" placeholder="Type ${escapeHtml(requiredId)}" class="floating-input font-mono text-sm" />
            <p id="confirm-delete-error" class="text-xs text-rose-600 mt-1.5 hidden">Entered value must exactly match "${escapeHtml(requiredId)}".</p>
          </div>
          <div class="mt-6 flex items-center justify-end gap-2.5">
            <button type="button" onclick="closeModal()" class="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition">Cancel</button>
            <button type="button" id="confirm-delete-btn" disabled class="px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-600 text-white opacity-40 cursor-not-allowed transition">Confirm ${escapeHtml(actionLabel)}</button>
          </div>
        </div>
      `);const input=document.getElementById("confirm-delete-input"),err=document.getElementById("confirm-delete-error"),btn=document.getElementById("confirm-delete-btn");setTimeout(()=>input&&input.focus(),60),input.addEventListener("input",()=>{const matches=input.value.trim()===String(requiredId);btn.disabled=!matches,matches?(btn.className="px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm cursor-pointer transition",err.classList.add("hidden")):btn.className="px-4 py-2.5 rounded-xl text-xs font-bold bg-rose-600 text-white opacity-40 cursor-not-allowed transition"}),btn.onclick=()=>{input.value.trim()===String(requiredId)?(closeModal(),onConfirm()):err.classList.remove("hidden")}}window.__platformBranding={companyName:"EduSphere",logoUrl:""},window.__adminPlatform={loaded:!1,loading:!1,secureUnlocked:!1,securePass:"",secureFolder:null,razorpayGateway:null,logoDraftUrl:null,logoDraftCleared:!1,adminDirectory:[],adminMessages:[],adminNotifications:[],schoolSummaries:{},chatPeerId:null,notifOpen:!1,pricingDrafts:{},databases:[],utilityPanel:null};function getAdminDatabases(){const list=Array.isArray(window.__adminPlatform.databases)?window.__adminPlatform.databases:[];return list.length>0?list:[{id:"default",name:"Primary Database",mongoDbName:"",isDefault:!0,schoolCount:0,createdAt:"",createdBy:"Server"}]}function getDatabaseRecord(id){const key=String(id||"default");return getAdminDatabases().find(db=>db.id===key)||null}function getDatabaseLabel(id){const db=getDatabaseRecord(id);return db?db.name:id||"Primary Database"}function buildDatabaseOptionsHtml(selectedId){const selected=String(selectedId||"default");return getAdminDatabases().map(db=>`
        <option value="${escapeHtml(db.id)}" ${db.id===selected?"selected":""}>${escapeHtml(db.name)}${db.isDefault?" (Primary)":""}</option>
      `).join("")}function getBrandName(){return String(window.__platformBranding?.companyName||"EduSphere").trim()||"EduSphere"}function getBrandLogoUrl(){const url=String(window.__platformBranding?.logoUrl||"").trim();return/^(\/api\/portal-files\?id=[0-9a-f-]{36}|https?:\/\/[^\s"'<>]+)$/i.test(url)?url:""}function getBrandMarkHtml(sizeCls="w-9 h-9",roundedCls="rounded-xl"){const name=getBrandName(),logoUrl=getBrandLogoUrl();return logoUrl?`<img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(name)} logo" class="${sizeCls} ${roundedCls} object-cover bg-white border border-slate-200/80 shadow-sm shrink-0" />`:`<span class="${sizeCls} ${roundedCls} bg-[#0e4f57] text-white inline-flex items-center justify-center font-extrabold text-sm shadow-sm shrink-0" aria-hidden="true">${escapeHtml(name.charAt(0).toUpperCase())}</span>`}function syncDocumentBrandTitle(){const name=getBrandName();document.title=`${name} \u2014 School Automation & Management Portal`}async function loadPlatformBranding(silent=!1){try{const res=await fetch("/api/portal-admin-platform?public=1",{cache:"no-store"});if(!res.ok)return;const data=await res.json();if(data&&data.branding){const prev=JSON.stringify(window.__platformBranding);window.__platformBranding={companyName:String(data.branding.companyName||"EduSphere").trim()||"EduSphere",logoUrl:String(data.branding.logoUrl||"").trim()},syncDocumentBrandTitle(),!silent&&prev!==JSON.stringify(window.__platformBranding)&&render(!0,!0)}}catch{}}async function loadAdminPlatformData(silent=!1){if(!window.__adminPlatform.loading){window.__adminPlatform.loading=!0;try{const res=await fetch("/api/portal-admin-platform",{cache:"no-store"});if(!res.ok)return;const data=await res.json(),prevSig=JSON.stringify([window.__platformBranding,window.__adminPlatform.secureFolder,window.__adminPlatform.razorpayGateway,window.__adminPlatform.adminDirectory,window.__adminPlatform.adminMessages,window.__adminPlatform.adminNotifications,window.__adminPlatform.schoolSummaries,window.__adminPlatform.databases]);if(data.branding&&(window.__platformBranding={companyName:String(data.branding.companyName||"EduSphere").trim()||"EduSphere",logoUrl:String(data.branding.logoUrl||"").trim()},syncDocumentBrandTitle()),window.__adminPlatform.secureFolder=data.secureFolderSummary||null,window.__adminPlatform.razorpayGateway=data.razorpayGateway||null,window.__adminPlatform.adminDirectory=Array.isArray(data.adminDirectory)?data.adminDirectory:[],window.__adminPlatform.adminMessages=Array.isArray(data.adminMessages)?data.adminMessages:[],window.__adminPlatform.adminNotifications=Array.isArray(data.adminNotifications)?data.adminNotifications:[],window.__adminPlatform.schoolSummaries=data.schoolSummaries&&typeof data.schoolSummaries=="object"?data.schoolSummaries:{},window.__adminPlatform.databases=Array.isArray(data.databases)?data.databases:[],state.screen==="admin_portal"&&state.adminTab==="chat"&&!window.__adminPlatform.chatPeerId&&state.session?.role==="sub"&&window.__adminPlatform.adminDirectory.length===1&&(window.__adminPlatform.chatPeerId=window.__adminPlatform.adminDirectory[0].id),state.screen==="admin_portal"&&state.adminTab==="chat"&&window.__adminPlatform.chatPeerId&&state.session?.userId){const openPeerId=window.__adminPlatform.chatPeerId,openKey=adminDmThreadKey(state.session.userId,openPeerId);window.__adminPlatform.adminNotifications.some(n=>n&&n.kind==="chat"&&n.threadKey===openKey)&&(window.__adminPlatform.adminNotifications=window.__adminPlatform.adminNotifications.filter(n=>!(n&&n.kind==="chat"&&n.threadKey===openKey)),fetch("/api/portal-admin-platform",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"clear-admin-chat-notifications",peerId:openPeerId,threadKey:openKey})}).catch(()=>{}))}window.__adminPlatform.loaded=!0;const nextSig=JSON.stringify([window.__platformBranding,window.__adminPlatform.secureFolder,window.__adminPlatform.razorpayGateway,window.__adminPlatform.adminDirectory,window.__adminPlatform.adminMessages,window.__adminPlatform.adminNotifications,window.__adminPlatform.schoolSummaries,window.__adminPlatform.databases]);if(!silent||prevSig!==nextSig){const activeTag=document.activeElement?document.activeElement.tagName:"",isTyping=["INPUT","TEXTAREA","SELECT"].includes(activeTag);(!silent||!isTyping)&&render(!0,!0)}}catch{}finally{window.__adminPlatform.loading=!1}}}function openAdminSchoolView(schoolId){state.selectedSchoolId=schoolId,state.adminTab="school_detail",window.__adminPlatform.notifOpen=!1,render(),loadAdminPlatformData(!0)}function toggleAdminNotifications(forceVal){const next=typeof forceVal=="boolean"?forceVal:!window.__adminPlatform.notifOpen;window.__adminPlatform.notifOpen=next,render(!0,!0),next&&loadAdminPlatformData(!0)}function adminDmThreadKey(idA,idB){return idA<=idB?`adm:${idA}|${idB}`:`adm:${idB}|${idA}`}async function openAdminChatPeer(peerId){const meId=state.session?.userId||"";window.__adminPlatform.chatPeerId=peerId,window.__adminPlatform.notifOpen=!1,state.adminTab="chat";const threadKey=meId&&peerId?adminDmThreadKey(meId,peerId):"";if(threadKey&&(window.__adminPlatform.adminNotifications=(window.__adminPlatform.adminNotifications||[]).filter(n=>!(n.kind==="chat"&&n.threadKey===threadKey))),render(),setTimeout(()=>{const feed=document.getElementById("admin-chat-feed");feed&&(feed.scrollTop=feed.scrollHeight)},30),peerId)try{await fetch("/api/portal-admin-platform",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"clear-admin-chat-notifications",peerId,threadKey})})}catch{}}async function handleSendAdminDm(e){e.preventDefault();const peerId=window.__adminPlatform.chatPeerId,input=document.getElementById("admin-chat-input"),message=String(input?.value||"").trim();if(!(!peerId||!message))try{const res=await fetch("/api/portal-admin-platform",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"send-admin-dm",targetId:peerId,text:message})}),data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to send message.");input&&(input.value=""),await loadAdminPlatformData(!1),setTimeout(()=>{const feed=document.getElementById("admin-chat-feed");feed&&(feed.scrollTop=feed.scrollHeight)},30)}catch(err){showToast(err.message||"Unable to send message.","error")}}function updateSchoolPricingPreview(schoolId,studentCount){const modeEl=document.querySelector('input[name="pricingMode"]:checked'),mode=modeEl?modeEl.value:"fixed",offerInput=document.getElementById("school-offer-price-input"),perStudentInput=document.getElementById("school-per-student-price-input"),offerWrap=document.getElementById("pricing-fixed-wrap"),perWrap=document.getElementById("pricing-per-student-wrap");offerWrap&&offerWrap.classList.toggle("hidden",mode!=="fixed"),perWrap&&perWrap.classList.toggle("hidden",mode!=="per_student");const offerPrice=Math.max(0,Math.round(Number(offerInput?.value||0))),perStudentPrice=Math.max(0,Math.round(Number(perStudentInput?.value||0))),total=mode==="per_student"?studentCount*perStudentPrice:offerPrice,totalEl=document.getElementById("school-pricing-live-total"),formulaEl=document.getElementById("school-pricing-live-formula");totalEl&&(totalEl.textContent=`INR ${total.toLocaleString("en-IN")} / month`),formulaEl&&(formulaEl.textContent=mode==="per_student"?`${studentCount} students \xD7 INR ${perStudentPrice.toLocaleString("en-IN")} per student`:"Fixed monthly offer price"),window.__adminPlatform.pricingDrafts[schoolId]={mode,offerPrice,perStudentPrice}}async function handleSaveSchoolPricing(e,schoolId){e.preventDefault();const fd=new FormData(e.target),mode=String(fd.get("pricingMode")||"fixed")==="per_student"?"per_student":"fixed",offerPrice=Math.max(0,Math.round(Number(fd.get("offerPrice")||0))),perStudentPrice=Math.max(0,Math.round(Number(fd.get("perStudentPrice")||0))),billingDay=Math.min(28,Math.max(1,Math.round(Number(fd.get("billingDay")||1))));try{const res=await fetch("/api/portal-admin-platform",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"save-school-pricing",schoolId,mode,offerPrice,perStudentPrice,billingDay,notifyPrincipal:!0})}),data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to save school pricing.");delete window.__adminPlatform.pricingDrafts[schoolId],await loadAdminPlatformData(!1),showToast("School monthly pricing saved & Principal notified.","success")}catch(err){showToast(err.message||"Unable to save school pricing.","error")}}async function handleSendSubscriptionReminder(schoolId){try{const res=await fetch("/api/portal-admin-platform",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"send-subscription-reminder",schoolId})}),data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to send monthly reminder.");await loadAdminPlatformData(!1),showToast("Monthly subscription reminder sent to Principal notifications.","success")}catch(err){showToast(err.message||"Unable to send monthly reminder.","error")}}function setUtilityPanel(panel){window.__adminPlatform.utilityPanel=["razorpay","company","databases"].includes(panel)?panel:null,render()}async function handleSaveUtilityRazorpay(e){if(e.preventDefault(),!window.__adminPlatform.secureUnlocked||!window.__adminPlatform.securePass){showToast("Unlock the Secure Folder first.","error");return}const fd=new FormData(e.target),sfCur=window.__adminPlatform.secureFolder||{},payload={action:"save-secure-folder",password:window.__adminPlatform.securePass,companyName:String(sfCur.companyName||getBrandName()||"EduSphere").trim()||"EduSphere",mobile:String(sfCur.mobile||"").trim(),upiId:String(sfCur.upiId||"").trim(),paymentGatewayId:String(fd.get("paymentGatewayId")||"").trim(),paymentGatewaySecret:String(fd.get("paymentGatewaySecret")||"").trim(),clearPaymentSecret:fd.get("clearPaymentSecret")==="on"};try{const res=await fetch("/api/portal-admin-platform",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}),data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to save Razorpay API.");window.__adminPlatform.secureFolder=data.secureFolder||window.__adminPlatform.secureFolder,await loadAdminPlatformData(!0),showToast("Razorpay API keys saved.","success"),render()}catch(err){showToast(err.message||"Unable to save Razorpay API.","error")}}async function handleAddPlatformDatabase(e){e.preventDefault();const fd=new FormData(e.target),name=String(fd.get("name")||"").trim(),mongoDbName=String(fd.get("mongoDbName")||"").trim().toLowerCase();if(name.length<2){showToast("Enter a database name (at least 2 characters).","error");return}const submitBtn=e.target.querySelector('button[type="submit"]');submitBtn&&(submitBtn.disabled=!0,submitBtn.textContent="Adding Database...");try{const res=await fetch("/api/portal-admin-platform",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"add-database",name,mongoDbName})}),data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to add database.");await loadAdminPlatformData(!0),e.target.reset(),showToast(data.warning?data.warning:`Database "${data.database?.name||name}" added. Existing databases were kept intact.`,data.warning?"info":"success"),render()}catch(err){showToast(err.message||"Unable to add database.","error"),submitBtn&&(submitBtn.disabled=!1,submitBtn.textContent="+ Add Database")}}async function handleAssignSchoolDatabase(e,schoolId){e.preventDefault();const fd=new FormData(e.target),databaseId=String(fd.get("databaseId")||"default");try{const res=await fetch("/api/portal-schools",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"assign-database",schoolId,databaseId})}),data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to assign database.");const dataResponse=await fetch("/api/portal-data",{cache:"no-store"});dataResponse.ok&&(state.db=(await dataResponse.json()).data),await loadAdminPlatformData(!0),showToast(`School assigned to ${getDatabaseLabel(data.databaseId||databaseId)}.`,"success"),render()}catch(err){showToast(err.message||"Unable to assign database.","error")}}async function handleUnlockAdminSecureFolder(e){e.preventDefault();const fd=new FormData(e.target),password=String(fd.get("password")||"").trim();if(password)try{const res=await fetch("/api/portal-admin-platform",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"unlock-secure-folder",password})}),data=await res.json();if(!res.ok)throw new Error(data.error||"Incorrect Secure Folder password.");window.__adminPlatform.secureUnlocked=!0,window.__adminPlatform.securePass=password,window.__adminPlatform.secureFolder=data.secureFolder||window.__adminPlatform.secureFolder,window.__adminPlatform.logoDraftUrl=null,window.__adminPlatform.logoDraftCleared=!1,window.__adminPlatform.paymentQrDraftUrl=null,window.__adminPlatform.paymentQrDraftCleared=!1,showToast("Admin Secure Folder unlocked.","success"),render()}catch(err){showToast(err.message||"Incorrect Secure Folder password.","error")}}function lockAdminSecureFolder(){window.__adminPlatform.secureUnlocked=!1,window.__adminPlatform.securePass="",window.__adminPlatform.logoDraftUrl=null,window.__adminPlatform.logoDraftCleared=!1,window.__adminPlatform.paymentQrDraftUrl=null,window.__adminPlatform.paymentQrDraftCleared=!1,render()}function isAllowedImageFile(file){if(!file)return"Choose an image file to upload.";const ext=(file.name||"").includes(".")?String(file.name).split(".").pop().toLowerCase().trim():"",type=String(file.type||"").toLowerCase(),okExt=!ext||["png","jpg","jpeg"].includes(ext),okMime=!type||["image/png","image/jpeg","image/jpg"].includes(type);return!okExt||!okMime||!ext&&!type?"Only .png, .jpg, or .jpeg image files are allowed.":file.size===0||file.size>4*1024*1024?"Image must be non-empty and 4 MB or smaller.":null}async function handleUploadPlatformLogo(e){const file=e.target?.files?.[0];if(!file)return;const err=isAllowedImageFile(file);if(err){showToast(err,"error"),e.target.value="";return}try{const fd=new FormData;fd.append("file",file),fd.append("imageOnly","1");const res=await fetch("/api/portal-files",{method:"POST",body:fd}),data=await res.json();if(!res.ok||!data.url)throw new Error(data.error||"Unable to upload company logo.");window.__adminPlatform.logoDraftUrl=data.url,window.__adminPlatform.logoDraftCleared=!1,showToast("Logo uploaded. Click Save Secure Folder to apply across all portals.","info"),render()}catch(err2){showToast(err2.message||"Unable to upload company logo.","error")}finally{e.target.value=""}}function removePlatformLogoDraft(){window.__adminPlatform.logoDraftUrl="",window.__adminPlatform.logoDraftCleared=!0,render()}async function handleUploadAdminPaymentQr(e){const file=e.target?.files?.[0];if(!file)return;const err=isAllowedImageFile(file);if(err){showToast(err,"error"),e.target.value="";return}try{const fd=new FormData;fd.append("file",file),fd.append("imageOnly","1");const res=await fetch("/api/portal-files",{method:"POST",body:fd}),data=await res.json();if(!res.ok||!data.url)throw new Error(data.error||"Unable to upload payment QR code.");window.__adminPlatform.paymentQrDraftUrl=data.url,window.__adminPlatform.paymentQrDraftCleared=!1,showToast("Payment QR uploaded. Click Save Secure Folder Settings to publish.","info"),render()}catch(err2){showToast(err2.message||"Unable to upload payment QR code.","error")}finally{e.target.value=""}}function removeAdminPaymentQrDraft(){window.__adminPlatform.paymentQrDraftUrl="",window.__adminPlatform.paymentQrDraftCleared=!0,render()}async function handleSaveAdminSecureFolder(e){if(e.preventDefault(),!window.__adminPlatform.secureUnlocked||!window.__adminPlatform.securePass){showToast("Unlock the Secure Folder first.","error");return}const fd=new FormData(e.target),sfCur=window.__adminPlatform.secureFolder||{},companyName=String(fd.get("companyName")||"").trim()||"EduSphere",mobile=String(fd.get("mobile")||"").trim(),upiId=String(fd.get("upiId")||"").trim(),paymentGatewayId=fd.has("paymentGatewayId")?String(fd.get("paymentGatewayId")||"").trim():String(sfCur.paymentGatewayId||""),paymentGatewaySecret=fd.has("paymentGatewaySecret")?String(fd.get("paymentGatewaySecret")||"").trim():"",clearPaymentSecret=fd.get("clearPaymentSecret")==="on",payload={action:"save-secure-folder",password:window.__adminPlatform.securePass,companyName,mobile,upiId,paymentGatewayId,paymentGatewaySecret,clearPaymentSecret,clearLogo:!!window.__adminPlatform.logoDraftCleared,clearPaymentQr:!!window.__adminPlatform.paymentQrDraftCleared};!window.__adminPlatform.logoDraftCleared&&window.__adminPlatform.logoDraftUrl&&(payload.logoUrl=window.__adminPlatform.logoDraftUrl),!window.__adminPlatform.paymentQrDraftCleared&&window.__adminPlatform.paymentQrDraftUrl&&(payload.paymentQrUrl=window.__adminPlatform.paymentQrDraftUrl);try{const res=await fetch("/api/portal-admin-platform",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}),data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to save Secure Folder.");data.branding&&(window.__platformBranding={companyName:String(data.branding.companyName||"EduSphere").trim()||"EduSphere",logoUrl:String(data.branding.logoUrl||"").trim()},syncDocumentBrandTitle()),window.__adminPlatform.secureFolder=data.secureFolder||window.__adminPlatform.secureFolder,window.__adminPlatform.logoDraftUrl=null,window.__adminPlatform.logoDraftCleared=!1,window.__adminPlatform.paymentQrDraftUrl=null,window.__adminPlatform.paymentQrDraftCleared=!1,await loadAdminPlatformData(!0),showToast("Secure Folder & Company Branding saved across all portals.","success"),render()}catch(err){showToast(err.message||"Unable to save Secure Folder.","error")}}async function handleTestAdminRazorpay(btnEl){const orig=btnEl?btnEl.textContent:"";btnEl&&(btnEl.disabled=!0,btnEl.textContent="Testing Razorpay...");try{const res=await fetch("/api/portal-razorpay",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"test-admin-connection"})}),data=await res.json().catch(()=>({}));if(!res.ok||!data.ok)throw new Error(data.error||"Unable to verify Admin Razorpay connection.");showToast(`${data.message} (${data.keyIdMask||""})`,"success")}catch(err){showToast(err.message||"Admin Razorpay connection failed.","error")}finally{btnEl&&(btnEl.disabled=!1,btnEl.textContent=orig)}}async function handleChangeAdminSecureFolderPassword(e){e.preventDefault();const fd=new FormData(e.target),currentPassword=String(fd.get("currentPassword")||"").trim(),newPassword=String(fd.get("newPassword")||"").trim(),confirmPassword=String(fd.get("confirmPassword")||"").trim();if(newPassword.length<4){showToast("New Secure Folder password must be at least 4 characters.","error");return}if(newPassword!==confirmPassword){showToast("New password and confirm password do not match.","error");return}try{const res=await fetch("/api/portal-admin-platform",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"change-secure-folder-password",currentPassword,newPassword})}),data=await res.json();if(!res.ok)throw new Error(data.error||"Unable to update Secure Folder password.");window.__adminPlatform.securePass=newPassword,e.target.reset(),showToast("Admin Secure Folder password updated.","success")}catch(err){showToast(err.message||"Unable to update Secure Folder password.","error")}}function getQrIllustrationSvg(){return`
        <svg viewBox="0 0 320 210" class="w-60 sm:w-64 h-auto mx-auto select-none" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="102" cy="68" r="24" fill="#FDE047" opacity="0.85"/>
          <rect x="42" y="88" width="44" height="84" rx="4" fill="#E2E8F0"/>
          <rect x="94" y="64" width="52" height="108" rx="4" fill="#DBEAFE"/>
          <rect x="174" y="74" width="54" height="98" rx="4" fill="#DBEAFE"/>
          <rect x="236" y="96" width="42" height="76" rx="4" fill="#E2E8F0"/>
          <path d="M52 46C52 41.5 55.5 38 60 38C61.2 34 65 31 69.5 31C75 31 79.5 35.5 79.5 41C82.5 41.5 85 44 85 47C85 50.3 82.3 53 79 53H58C54.7 53 52 50.3 52 46Z" fill="#E0F2FE"/>
          <path d="M232 54C232 50.5 234.8 48 238 48C239 45 242 43 245.5 43C249.8 43 253.2 46.5 253.2 50.8C255.6 51.2 257.5 53.2 257.5 55.6C257.5 58.2 255.4 60.2 252.8 60.2H236.8C234.2 60.2 232 58.2 232 54Z" fill="#E0F2FE"/>
          <rect x="118" y="18" width="84" height="148" rx="14" fill="#1E40AF"/>
          <rect x="122" y="22" width="76" height="140" rx="11" fill="url(#phoneGrad)"/>
          <rect x="148" y="27" width="24" height="4" rx="2" fill="#93C5FD"/>
          <rect x="135" y="46" width="50" height="50" rx="6" fill="#FFFFFF"/>
          <rect x="140" y="51" width="14" height="14" rx="2" stroke="#1E293B" stroke-width="2.5"/>
          <rect x="144" y="55" width="6" height="6" fill="#1E293B"/>
          <rect x="166" y="51" width="14" height="14" rx="2" stroke="#1E293B" stroke-width="2.5"/>
          <rect x="170" y="55" width="6" height="6" fill="#1E293B"/>
          <rect x="140" y="77" width="14" height="14" rx="2" stroke="#1E293B" stroke-width="2.5"/>
          <rect x="144" y="81" width="6" height="6" fill="#1E293B"/>
          <rect x="159" y="53" width="4" height="4" fill="#1E293B"/>
          <rect x="159" y="62" width="4" height="8" fill="#1E293B"/>
          <rect x="167" y="71" width="12" height="4" fill="#1E293B"/>
          <rect x="160" y="79" width="6" height="11" fill="#1E293B"/>
          <rect x="172" y="81" width="8" height="9" fill="#1E293B"/>
          <circle cx="106" cy="64" r="10" fill="#FDBA74"/>
          <path d="M97 60C97 53 103 50 110 51C115 52 117 56 116 61C112 58 103 58 97 60Z" fill="#FACC15"/>
          <path d="M89 82C89 76 94 73 106 73C118 73 123 76 123 82L126 116H88L89 82Z" fill="#3730A3"/>
          <rect x="94" y="116" width="10" height="54" rx="3" fill="#FACC15"/>
          <rect x="108" y="116" width="10" height="54" rx="3" fill="#EAB308"/>
          <path d="M91 170H104V175H88C88 172 89.5 170 91 170Z" fill="#1E293B"/>
          <path d="M108 170H121C122.5 170 124 172 124 175H108V170Z" fill="#1E293B"/>
          <circle cx="212" cy="63" r="10" fill="#FDBA74"/>
          <path d="M203 59C203 52 211 49 218 52C223 54 224 61 221 66C219 61 210 59 203 59Z" fill="#1E1B4B"/>
          <path d="M196 81C196 75 202 72 212 72C222 72 227 76 227 82L225 116H198L196 81Z" fill="#4338CA"/>
          <path d="M198 83L177 77" stroke="#4338CA" stroke-width="8" stroke-linecap="round"/>
          <circle cx="176" cy="77" r="4" fill="#FDBA74"/>
          <rect x="201" y="116" width="10" height="54" rx="3" fill="#FACC15"/>
          <rect x="214" y="116" width="10" height="54" rx="3" fill="#EAB308"/>
          <path d="M197 170H211V175H194C194 172 195.5 170 197 170Z" fill="#1E293B"/>
          <path d="M214 170H227C228.5 170 230 172 230 175H214V170Z" fill="#1E293B"/>
          <path d="M35 174C35 164 46 158 58 162C64 154 78 156 82 165C90 164 96 169 96 174H35Z" fill="#0F766E"/>
          <path d="M224 174C224 166 233 161 243 164C249 156 263 158 267 166C275 165 282 169 282 174H224Z" fill="#0F766E"/>
          <line x1="24" y1="175" x2="296" y2="175" stroke="#CBD5E1" stroke-width="2" stroke-linecap="round"/>
          <defs>
            <linearGradient id="phoneGrad" x1="122" y1="22" x2="198" y2="162" gradientUnits="userSpaceOnUse">
              <stop stop-color="#93C5FD"/>
              <stop offset="1" stop-color="#3B82F6"/>
            </linearGradient>
          </defs>
        </svg>
      `}function getGradCapSvg(){return`
        <svg viewBox="0 0 120 104" class="w-24 h-20 mx-auto select-none" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M60 12L108 34L60 56L12 34L60 12Z" fill="#2196F3"/>
          <path d="M60 12L108 34L60 56V12Z" fill="#1976D2"/>
          <path d="M32 45V64C32 71 44.5 77 60 77C75.5 77 88 71 88 64V45L60 58L32 45Z" fill="#1E88E5"/>
          <path d="M60 58L88 45V64C88 71 75.5 77 60 77V58Z" fill="#1565C0"/>
          <rect x="93" y="40" width="4" height="24" rx="2" fill="#475569"/>
          <circle cx="95" cy="67" r="6" fill="#2196F3"/>
          <path d="M89 79C89 74.5 91.7 71 95 71C98.3 71 101 74.5 101 79C101 84.5 95 90 95 90C95 90 89 84.5 89 79Z" fill="#FBC02D"/>
        </svg>
      `}function renderVerifyScreen(){const brandName=getBrandName();return`
        <div class="es-login">
          <div class="es-login__frame">
            <div class="es-login__stack animate-in">
              <header class="es-login__hero">
                <div class="es-login__brand">
                  ${getBrandMarkHtml("w-10 h-10","rounded-2xl")}
                  <span class="es-login__brand-rule" aria-hidden="true"></span>
                  <span class="es-login__brand-name">${escapeHtml(brandName)}</span>
                </div>
                <h1 class="es-login__title">The Future of Education Starts Here.</h1>
                <p class="es-login__tagline">Learn Better. Manage Smarter. Grow Together.</p>
                <svg class="es-login__swoosh" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                  <path d="M4 9C52 3 142 1 196 6" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" />
                </svg>
              </header>

              <div class="es-login__band" aria-hidden="true">
                <img src="/login-school.webp" alt="" width="1400" height="295" decoding="async" />
              </div>

              <section class="es-login__card" aria-label="Verify your school">
                <button type="button" onclick="openQrSimulator()" class="es-login__qr">
                  <i data-lucide="scan" class="es-login__qr-icon" aria-hidden="true"></i>
                  <span>Scan QR</span>
                  <i data-lucide="chevron-right" class="es-login__chevron" aria-hidden="true"></i>
                </button>

                <div class="es-login__or"><span>OR</span></div>

                <form onsubmit="handleVerifySchool(event)">
                  <label for="school-id-input" class="es-login__label">
                    <i data-lucide="school" class="es-login__label-icon" aria-hidden="true"></i>
                    School / Institute ID
                  </label>
                  <div class="es-login__field">
                    <i data-lucide="school" class="es-login__field-icon" aria-hidden="true"></i>
                    <input
                      id="school-id-input"
                      type="text"
                      required
                      autocomplete="off"
                      autocapitalize="characters"
                      spellcheck="false"
                      placeholder="Enter your School / Institute ID"
                      class="es-login__input"
                    />
                  </div>
                  <p id="verify-inline-error" class="es-login__error hidden" role="alert"></p>

                  <button type="submit" class="es-login__verify">
                    <i data-lucide="shield-check" class="es-login__verify-icon" aria-hidden="true"></i>
                    <span>Verify</span>
                    <i data-lucide="chevron-right" class="es-login__chevron" aria-hidden="true"></i>
                  </button>
                </form>
              </section>

              <p class="es-login__powered">Powered by <strong>${escapeHtml(brandName)}</strong></p>
            </div>
          </div>
          <img class="es-login__foliage" src="/login-foliage.webp" alt="" aria-hidden="true" width="1000" height="333" decoding="async" />
        </div>
      `}function openQrSimulator(){const approvedSchools=state.db.schools.filter(s=>s.status==="approved");openModal(`
        <div class="p-6">
          <div class="flex items-center justify-between mb-4">
            <h3 class="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <span class="p-1.5 rounded-xl bg-blue-50 text-brand">
                <i data-lucide="qr-code" class="w-5 h-5"></i>
              </span>
              Select Institute QR Code
            </h3>
            <button onclick="closeModal()" class="p-1.5 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-800">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>
          <p class="text-xs text-slate-500 mb-4">Tap an approved institute below to scan and verify its School ID:</p>
          <div class="space-y-2 max-h-64 overflow-y-auto no-scrollbar">
            ${approvedSchools.map(s=>`
              <button type="button" onclick="simulateQrSelect('${escapeHtml(s.id)}')" class="w-full text-left p-3.5 rounded-2xl border border-slate-200 hover:border-brand hover:bg-blue-50/50 transition flex items-center justify-between">
                <div>
                  <div class="text-xs font-extrabold text-slate-900">${escapeHtml(s.name)}</div>
                  <div class="text-[11px] text-slate-500 mt-0.5">School ID: <span class="font-mono font-bold text-brand">${escapeHtml(s.id)}</span></div>
                </div>
                <span class="text-xs font-bold text-brand">Select \u2192</span>
              </button>
            `).join("")}
          </div>
        </div>
      `)}function simulateQrSelect(schoolId){closeModal();const input=document.getElementById("school-id-input");input&&(input.value=schoolId),verifySchoolCode(schoolId)}function handleVerifySchool(e){e.preventDefault();const rawId=document.getElementById("school-id-input").value.trim();verifySchoolCode(rawId)}function verifySchoolCode(rawId){const code=rawId.toLowerCase(),errEl=document.getElementById("verify-inline-error");if(errEl&&errEl.classList.add("hidden"),!code){errEl&&(errEl.textContent="Please enter a valid School / Institute ID.",errEl.classList.remove("hidden")),showToast("Please enter a valid School / Institute ID.","error");return}if(code==="@admn"){state.screen="admin_login",showToast("Central Admin Gateway unlocked.","info"),render();return}const school=state.db.schools.find(s=>s.id.toLowerCase()===code);if(!school){const msg=`Invalid School ID "${rawId}". No matching institute found in database.`;errEl&&(errEl.textContent=msg,errEl.classList.remove("hidden")),showToast(msg,"error");return}if(school.status!=="approved"){const msg=`School "${school.name}" is awaiting Main Admin approval.`;errEl&&(errEl.textContent=msg,errEl.classList.remove("hidden")),showToast(msg,"warning");return}openModal(`
        <div class="p-6 text-center">
          <div class="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <i data-lucide="check" class="w-8 h-8"></i>
          </div>
          <span class="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-extrabold uppercase tracking-wider mb-2">
            Institute Verified
          </span>
          <h3 class="text-lg font-extrabold text-slate-900">Verified: Belongs to</h3>
          <p class="text-base font-extrabold text-brand mt-1">${escapeHtml(school.name)}</p>
          <p class="text-xs text-slate-500 mt-1">School ID: <span class="font-mono font-bold text-slate-700">${escapeHtml(school.id)}</span></p>
          <button type="button" onclick="proceedToSchoolLogin('${escapeHtml(school.id)}')" class="w-full mt-6 bg-brand hover:bg-brand-hover text-white font-bold text-sm py-3.5 rounded-xl shadow-btn transition">
            OK / Continue
          </button>
        </div>
      `)}function proceedToSchoolLogin(schoolId){closeModal(),state.verifiedSchoolId=schoolId,state.loginTab=state.preferredLoginTab||"faculty",state.screen="school_login",render()}function toggleLoginPassword(inputId,button){const input=document.getElementById(inputId);if(!input)return;const isVisible=input.type==="password";input.type=isVisible?"text":"password",button.setAttribute("aria-label",isVisible?"Hide password":"Show password"),button.setAttribute("aria-pressed",String(isVisible));const icon=button.querySelector("i");icon&&(icon.setAttribute("data-lucide",isVisible?"eye-off":"eye"),refreshLucideIcons())}function renderSchoolLoginScreen(){const school=state.db.schools.find(s=>s.id===state.verifiedSchoolId);if(!school)return state.screen="verify",renderVerifyScreen();const isFaculty=state.loginTab==="faculty";return`
        <div class="flex-1 min-h-0 es-page-scroll flex flex-col bg-white sm:bg-slate-100">
          <header class="w-full max-w-md mx-auto flex items-center justify-between px-5 pt-5 pb-2">
            <div class="flex items-center gap-2.5 min-w-0">
              ${getBrandMarkHtml("w-8 h-8","rounded-xl")}
              <div class="min-w-0">
                <h1 class="text-base font-extrabold text-slate-900 leading-tight truncate">${escapeHtml(getBrandName())}</h1>
                <p class="text-[11px] font-semibold text-slate-400 leading-tight">School Login</p>
              </div>
            </div>
            <button type="button" onclick="changeInstitute()" class="inline-flex items-center gap-1 text-sm font-bold text-brand hover:text-brand-hover transition shrink-0">
              <i data-lucide="chevron-left" class="w-4 h-4"></i>
              Change Institute
            </button>
          </header>

          <div class="flex-1 flex flex-col justify-center px-4 py-4 sm:py-8">
            <div class="w-full max-w-md mx-auto bg-white sm:rounded-[32px] sm:shadow-card sm:border sm:border-slate-200/80 px-6 py-7 sm:p-9 animate-in">
              <div class="mb-3">
                ${getGradCapSvg()}
              </div>

              <div class="text-center sm:text-left mb-7">
                <h2 class="text-lg sm:text-xl font-extrabold text-slate-900 uppercase tracking-tight leading-snug">
                  ${escapeHtml(school.name)}
                </h2>
                <p class="text-xs text-slate-500 mt-1 flex items-center justify-center sm:justify-start gap-1.5">
                  <span class="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
                  Verified School Code: <span class="font-mono font-bold text-slate-700">${escapeHtml(school.id)}</span>
                </p>
              </div>

              <div class="flex items-center justify-center gap-4 mb-7">
                <button
                  type="button"
                  onclick="switchLoginTab('faculty')"
                  class="px-7 py-2.5 rounded-xl text-sm font-bold transition ${isFaculty?"bg-brand text-white shadow-btn":"text-slate-500 hover:text-slate-800"}"
                >
                  Faculty
                </button>
                <div class="h-6 w-px bg-slate-200"></div>
                <button
                  type="button"
                  onclick="switchLoginTab('student')"
                  class="px-7 py-2.5 rounded-xl text-sm font-bold transition ${isFaculty?"text-slate-500 hover:text-slate-800":"bg-brand text-white shadow-btn"}"
                >
                  Student
                </button>
              </div>

              <form onsubmit="handleSchoolLogin(event)" class="space-y-5">
                <div class="floating-group">
                  <label for="school-user-id" class="floating-label">
                    ${isFaculty?"Faculty / Principal ID":"Admission Number (adm)"}
                  </label>
                  <input
                    id="school-user-id"
                    type="text"
                    required
                    autocomplete="off"
                    placeholder="${isFaculty?"Enter Faculty or Principal ID":"Enter Student Admission Number"}"
                    class="floating-input"
                  />
                </div>

                <div class="floating-group">
                  <label for="school-user-pass" class="floating-label">Password</label>
                  <div class="relative">
                    <input
                      id="school-user-pass"
                      type="password"
                      required
                      autocomplete="current-password"
                      placeholder="Enter Password"
                      class="floating-input pr-12"
                    />
                    <button type="button" onclick="toggleLoginPassword('school-user-pass', this)" aria-label="Show password" aria-pressed="false" class="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                      <i data-lucide="eye" class="h-4 w-4" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>

                <p id="login-inline-error" class="text-xs text-rose-600 font-semibold hidden"></p>

                <label class="flex items-center gap-2.5 cursor-pointer select-none pt-1">
                  <input type="checkbox" checked required class="w-4 h-4 rounded border-slate-300 text-brand focus:ring-brand" />
                  <span class="text-xs text-slate-600">
                    By continuing you agree to our <span class="text-brand font-semibold">Privacy Policy</span>
                  </span>
                </label>

                <button type="submit" class="w-full bg-brand hover:bg-brand-hover active:scale-[0.99] text-white font-bold text-[15px] py-3.5 rounded-xl shadow-btn transition">
                  Login
                </button>
              </form>
            </div>
          </div>
        </div>
      `}function changeInstitute(){state.verifiedSchoolId=null,state.screen="verify",render()}function switchLoginTab(tab){["faculty","student"].includes(tab)&&(state.loginTab=tab,state.preferredLoginTab=tab,render())}async function handleSchoolLogin(e){e.preventDefault();const userId=document.getElementById("school-user-id").value.trim(),password=document.getElementById("school-user-pass").value,errEl=document.getElementById("login-inline-error");if(errEl&&errEl.classList.add("hidden"),!!state.verifiedSchoolId)try{const response=await fetch("/api/portal-auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({loginId:userId,password,schoolId:state.verifiedSchoolId,accountType:state.loginTab})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to sign in.");state.session=createClientSession(result.account);const[dataResponse]=await Promise.all([fetch("/api/portal-data",{cache:"no-store"}),loadServices()]),dataResult=await dataResponse.json();if(!dataResponse.ok)throw new Error(dataResult.error||"Unable to load your school portal.");if(state.session=createClientSession(result.account),state.db=dataResult.data,typeof extras<"u"&&Array.isArray(extras.myReadNoticeIds)&&extras.myReadNoticeIds.length&&Array.isArray(state.db?.notices)){const readSet=new Set(extras.myReadNoticeIds);state.db.notices.forEach(n=>{n&&readSet.has(n.id)&&(n.unread=!1)})}state.verifiedSchoolId=result.account.schoolId,state.drawerOpen=!1,state.notificationsOpen=!1,state.screen="portal",state.replaceUrl=!0,showToast(`Welcome, ${result.account.displayName}`,"success"),render(),typeof fxEnsurePortalHistoryGuard=="function"&&fxEnsurePortalHistoryGuard()}catch(error){const message=error.message||"Unable to sign in.";errEl&&(errEl.textContent=message,errEl.classList.remove("hidden")),showToast(message,"error")}}function renderAdminLoginScreen(){const brandName=getBrandName();return`
        <div class="flex-1 min-h-0 es-page-scroll flex flex-col bg-white sm:bg-slate-100">
          <header class="w-full max-w-md mx-auto flex items-center justify-between px-5 pt-5 pb-2">
            <div class="flex items-center gap-2.5 min-w-0">
              ${getBrandMarkHtml("w-8 h-8","rounded-xl")}
              <h1 class="text-lg font-extrabold text-slate-900 truncate">${escapeHtml(brandName)}</h1>
            </div>
            <button type="button" onclick="changeInstitute()" class="inline-flex items-center gap-1 text-sm font-bold text-brand hover:text-brand-hover transition shrink-0">
              <i data-lucide="chevron-left" class="w-4 h-4"></i>
              Back to Verify
            </button>
          </header>

          <div class="flex-1 flex flex-col justify-center px-4 py-6">
            <div class="w-full max-w-md mx-auto bg-white sm:rounded-[32px] sm:shadow-card sm:border sm:border-slate-200/80 px-6 py-8 sm:p-9 animate-in">
              <div class="flex justify-center mb-4">
                ${getBrandLogoUrl()?getBrandMarkHtml("w-16 h-16","rounded-2xl"):'<div class="w-16 h-16 rounded-2xl bg-blue-50 text-brand flex items-center justify-center"><i data-lucide="shield-check" class="w-9 h-9"></i></div>'}
              </div>
              <div class="text-center mb-7">
                <span class="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-brand font-mono text-xs font-extrabold mb-1.5">@admn</span>
                <h2 class="text-xl font-extrabold text-slate-900">${escapeHtml(brandName)} Admin Portal</h2>
                <p class="text-xs text-slate-500 mt-1">Main Admin &amp; Sub Admin Authentication</p>
              </div>

              <form onsubmit="handleAdminLogin(event)" class="space-y-5">
                <div class="floating-group">
                  <label for="admin-id-input" class="floating-label">Admin ID</label>
                  <input id="admin-id-input" type="text" required autocomplete="off" placeholder="Enter Admin ID" class="floating-input" />
                </div>

                <div class="floating-group">
                  <label for="admin-pass-input" class="floating-label">Password</label>
                  <div class="relative">
                    <input id="admin-pass-input" type="password" required autocomplete="current-password" placeholder="Enter Password" class="floating-input pr-12" />
                    <button type="button" onclick="toggleLoginPassword('admin-pass-input', this)" aria-label="Show password" aria-pressed="false" class="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                      <i data-lucide="eye" class="h-4 w-4" aria-hidden="true"></i>
                    </button>
                  </div>
                </div>

                <button type="submit" class="w-full bg-brand hover:bg-brand-hover active:scale-[0.99] text-white font-bold text-[15px] py-3.5 rounded-xl shadow-btn transition">
                  Sign In to Admin Console
                </button>
              </form>
            </div>
          </div>
        </div>
      `}async function handleAdminLogin(e){e.preventDefault();const id=document.getElementById("admin-id-input").value.trim(),pass=document.getElementById("admin-pass-input").value;try{const response=await fetch("/api/portal-auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({loginId:id,password:pass,accountType:"admin"})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to sign in.");state.session=createClientSession(result.account);const dataResponse=await fetch("/api/portal-data",{cache:"no-store"}),dataResult=await dataResponse.json();if(!dataResponse.ok)throw new Error(dataResult.error||"Unable to load the admin portal.");state.session=createClientSession(result.account),state.db=dataResult.data,state.adminTab="schools",state.selectedMainAdminId=null,state.selectedSchoolId=null,state.screen="admin_portal",window.__adminPlatform.loaded=!1,window.__adminPlatform.secureUnlocked=!1,window.__adminPlatform.securePass="",await loadAdminPlatformData(!0),showToast(`Authenticated as ${result.account.displayName}`,"success"),render()}catch(error){showToast(error.message||"Invalid Admin ID or Password.","error")}}function setAdminTab(tab){const role=state.session?.role,safeTab=(role==="main"?new Set(["schools","school_detail","requests","sub_admins","add_school","chat","settings"]):new Set(["schools","school_detail","my_submissions","add_school","chat","settings"])).has(tab)?tab:"schools";if(state.adminTab=safeTab,state.selectedMainAdminId=null,safeTab!=="school_detail"&&(state.selectedSchoolId=null),window.__adminPlatform.notifOpen=!1,safeTab!=="settings"&&(window.__adminPlatform.utilityPanel=null),safeTab==="chat"&&(!window.__adminPlatform.chatPeerId&&role==="sub"&&(window.__adminPlatform.adminDirectory||[]).length===1&&(window.__adminPlatform.chatPeerId=window.__adminPlatform.adminDirectory[0].id),window.__adminPlatform.chatPeerId)){openAdminChatPeer(window.__adminPlatform.chatPeerId),loadAdminPlatformData(!0);return}render(),["schools","chat","settings","school_detail","requests","sub_admins"].includes(safeTab)&&loadAdminPlatformData(!0)}function renderAdminPortal(){const currentAdmin=state.db.admins.find(a=>a.id===state.session.userId);if(!currentAdmin)return logout();!window.__adminPlatform.loaded&&!window.__adminPlatform.loading&&loadAdminPlatformData(!1);const role=currentAdmin.role,roleLabels={main:"Main Admin Console",sub:"Sub Admin Console"},approvedCount=state.db.schools.filter(s=>s.status==="approved").length,pendingCount=state.db.schools.filter(s=>s.status==="pending"&&role==="main").length,adminNotifs=Array.isArray(window.__adminPlatform.adminNotifications)?window.__adminPlatform.adminNotifications:[],unreadAdminNotifs=adminNotifs.filter(n=>!n.read),chatUnreadCount=adminNotifs.filter(n=>n.kind==="chat").length,brandName=getBrandName(),tabs=[{id:"schools",label:"School",icon:"building-2"},...role==="sub"?[{id:"my_submissions",label:"My Submissions",icon:"file-check"}]:[],...role==="main"?[{id:"sub_admins",label:"Sub Admins",icon:"users"}]:[],{id:"add_school",label:"Add School",icon:"plus-circle"},{id:"chat",label:chatUnreadCount>0?`Chat (${chatUnreadCount})`:"Chat",icon:"message-square"},{id:"settings",label:"Utility",icon:"wrench"}];return`
        <div class="h-[100dvh] max-h-[100dvh] w-full flex flex-col bg-slate-50 overflow-hidden">
          <!-- Admin Site Header: Left = Company Logo + Name, Right = Notification Bell + Logout -->
          <header class="shrink-0 z-40 shadow-md">
            <div class="bg-gradient-to-r from-[#0a3c42] via-[#0e4f57] to-[#13666f] text-white">
              <div class="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                  ${getBrandMarkHtml("w-10 h-10","rounded-xl ring-2 ring-white/20 shadow-sm shrink-0")}
                  <span class="font-extrabold text-white text-base sm:text-lg tracking-tight truncate">${escapeHtml(brandName)}</span>
                </div>
                <div class="flex items-center gap-2 relative shrink-0">
                  <button type="button" onclick="toggleAdminNotifications()" aria-label="Admin Notifications" class="relative p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 transition">
                    <i data-lucide="bell" class="w-4 h-4"></i>
                    ${unreadAdminNotifs.length>0?`<span class="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center ring-2 ring-[#0e4f57]">${unreadAdminNotifs.length}</span>`:""}
                  </button>
                  <button type="button" onclick="logout()" class="px-3.5 py-2 rounded-xl bg-rose-500/90 hover:bg-rose-500 text-white text-xs font-extrabold shadow-sm inline-flex items-center gap-1.5 transition">
                    <i data-lucide="log-out" class="w-3.5 h-3.5"></i>
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            </div>

            <nav class="bg-white border-b border-slate-200" aria-label="Admin Portal Navigation">
              <div class="max-w-6xl mx-auto px-4 sm:px-6 flex gap-1 overflow-x-auto no-scrollbar">
                ${tabs.map(t=>{const isActive=state.adminTab===t.id||t.id==="schools"&&(state.adminTab==="school_detail"||state.adminTab==="requests");return`
                    <button
                      type="button"
                      onclick="setAdminTab('${t.id}')"
                      class="inline-flex items-center gap-1.5 px-3.5 py-3 text-xs sm:text-sm font-bold whitespace-nowrap border-b-2 transition ${isActive?"border-[#0e4f57] text-[#0e4f57] bg-teal-50/40":"border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50"}"
                    >
                      <i data-lucide="${t.icon}" class="w-3.5 h-3.5"></i>
                      <span>${escapeHtml(t.label)}</span>
                    </button>
                  `}).join("")}
              </div>
            </nav>
          </header>

          ${window.__adminPlatform.notifOpen?`
            <div class="fixed inset-0 z-50 bg-slate-900/30" onclick="toggleAdminNotifications(false)"></div>
            <section role="dialog" aria-label="Admin Notifications" class="fixed right-4 top-16 z-50 w-80 sm:w-96 max-w-[calc(100vw-2rem)] max-h-[70vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in">
              <div class="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                <div class="flex items-center gap-2">
                  <h3 class="text-sm font-extrabold text-slate-900">Notifications</h3>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${unreadAdminNotifs.length>0?"bg-rose-100 text-rose-600":"bg-emerald-100 text-emerald-700"}">
                    ${unreadAdminNotifs.length>0?`${unreadAdminNotifs.length} New`:"All Clear"}
                  </span>
                </div>
                <button type="button" onclick="toggleAdminNotifications(false)" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
                  <i data-lucide="x" class="w-4 h-4"></i>
                </button>
              </div>
              <div class="divide-y divide-slate-100 overflow-y-auto flex-1 p-2">
                ${adminNotifs.length===0?'<p class="py-8 text-center text-xs text-slate-400">No unread notifications.</p>':adminNotifs.map(n=>`
                  <button type="button" onclick="${n.kind==="chat"&&n.senderId?`openAdminChatPeer('${escapeHtml(n.senderId)}')`:"toggleAdminNotifications(false)"}" class="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 flex items-start gap-2.5 transition">
                    <span class="w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.read?"bg-slate-200":"bg-rose-500"}"></span>
                    <div class="min-w-0 flex-1">
                      <p class="text-xs font-extrabold text-slate-900 truncate">${escapeHtml(n.title||"New message")}</p>
                      <p class="text-[11px] text-slate-600 line-clamp-2 mt-0.5">${escapeHtml(n.body||"")}</p>
                      <span class="inline-flex items-center gap-1 text-[10px] font-bold text-brand mt-1">${n.kind==="chat"?"Tap to open chat (auto-clears)":escapeHtml(n.date||"")}</span>
                    </div>
                  </button>
                `).join("")}
              </div>
            </section>
          `:""}

          <main id="admin-main-scroll" class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
            <div class="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 pb-16 animate-in">
              ${renderAdminTabContent(currentAdmin)}
            </div>
          </main>
        </div>
      `}function renderAdminTabContent(currentAdmin){const role=currentAdmin.role;if((role==="main"?new Set(["schools","school_detail","requests","sub_admins","add_school","chat","settings"]):new Set(["schools","school_detail","my_submissions","add_school","chat","settings"])).has(state.adminTab)||(state.adminTab="schools"),state.adminTab==="schools"){const schools=state.db.schools.filter(s=>s.status==="approved"),pendingCount=state.db.schools.filter(s=>s.status==="pending").length;return`
          <div class="space-y-5">
            <div class="bg-white rounded-3xl shadow-card border border-slate-100 overflow-hidden">
              <div class="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 class="text-lg font-extrabold text-slate-900">Registered Schools Directory</h2>
                  <p class="text-xs text-slate-500 mt-0.5">Select View next to any school to inspect details, student count, and monthly pricing.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  ${role==="main"?`
                    <button type="button" onclick="setAdminTab('requests')" class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold shadow-sm transition">
                      <i data-lucide="clipboard-check" class="w-3.5 h-3.5"></i>
                      <span>New Requests</span>
                      ${pendingCount>0?`<span class="min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-white text-[10px] font-extrabold inline-flex items-center justify-center">${pendingCount}</span>`:""}
                    </button>
                  `:""}
                  <button onclick="setAdminTab('add_school')" class="px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-bold shadow-sm transition">
                    + Register New School
                  </button>
                </div>
              </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-slate-50 border-b border-slate-200/80 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    <th class="py-3.5 px-5">School ID</th>
                    <th class="py-3.5 px-5">School Name</th>
                    <th class="py-3.5 px-5">Database</th>
                    <th class="py-3.5 px-5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 text-sm">
                  ${schools.length===0?'<tr><td colspan="4" class="py-8 text-center text-slate-400">No approved schools found.</td></tr>':""}
                  ${schools.map(s=>`
                    <tr class="hover:bg-blue-50/40 transition">
                      <td class="py-3.5 px-5 font-mono font-extrabold text-brand whitespace-nowrap">${escapeHtml(s.id)}</td>
                      <td class="py-3.5 px-5 font-extrabold text-slate-900">${escapeHtml(s.name)}</td>
                      <td class="py-3.5 px-5 whitespace-nowrap">
                        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold">
                          <i data-lucide="database" class="w-3 h-3"></i>${escapeHtml(getDatabaseLabel(s.databaseId))}
                        </span>
                      </td>
                      <td class="py-3.5 px-5 text-right whitespace-nowrap">
                        <button type="button" onclick="openAdminSchoolView('${escapeHtml(s.id)}')" class="px-4 py-2 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-bold shadow-sm transition">
                          View
                        </button>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
            </div>
          </div>
        `}if(state.adminTab==="school_detail"){const s=state.db.schools.find(x=>x.id===state.selectedSchoolId);if(!s)return state.adminTab="schools",renderAdminTabContent(currentAdmin);const summary=window.__adminPlatform.schoolSummaries?.[s.id]||{},mainAdm=state.db.admins.find(a=>a.id===s.addedByMainId),subAdm=state.db.admins.find(a=>a.id===s.addedBySubId),stuCount=typeof summary.studentCount=="number"?summary.studentCount:state.db.students.filter(st=>st.schoolId===s.id).length,teaCount=typeof summary.teacherCount=="number"?summary.teacherCount:state.db.teachers.filter(t=>t.schoolId===s.id).length,clsCount=typeof summary.classCount=="number"?summary.classCount:state.db.classes.filter(c=>c.schoolId===s.id).length,savedPricing=summary.pricing||{mode:"fixed",offerPrice:4999,perStudentPrice:50,billingDay:1},draft=window.__adminPlatform.pricingDrafts?.[s.id]||{},activeMode=draft.mode||savedPricing.mode||"fixed",activeOffer=typeof draft.offerPrice=="number"?draft.offerPrice:Number(savedPricing.offerPrice??4999),activePerStudent=typeof draft.perStudentPrice=="number"?draft.perStudentPrice:Number(savedPricing.perStudentPrice??50),activeBillingDay=Number(savedPricing.billingDay||1),calculatedMonthly=activeMode==="per_student"?stuCount*activePerStudent:activeOffer,monthStatus=summary.currentMonthStatus||"due",monthLabelText=summary.currentMonthLabel||new Date().toLocaleDateString("en-IN",{month:"long",year:"numeric"}),canEditPricing=role==="main";return`
          <div class="space-y-6">
            <div class="flex flex-wrap items-center justify-between gap-3">
              <button type="button" onclick="setAdminTab('schools')" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-brand text-xs font-extrabold text-slate-700 hover:text-brand shadow-sm transition">
                <i data-lucide="arrow-left" class="w-4 h-4"></i> Back to Registered Schools
              </button>
              <span class="px-3 py-1 rounded-full text-xs font-extrabold ${monthStatus==="paid"?"bg-emerald-100 text-emerald-800":"bg-amber-100 text-amber-800"}">
                ${escapeHtml(monthLabelText)}: ${monthStatus==="paid"?"Paid":"Monthly Payment Due"}
              </span>
            </div>

            <div class="bg-white rounded-3xl shadow-card border border-slate-100 p-6 space-y-5">
              <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
                  <span class="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-brand font-mono text-xs font-extrabold">${escapeHtml(s.id)}</span>
                  <h2 class="text-xl font-extrabold text-slate-900 mt-1.5">${escapeHtml(s.name)}</h2>
                  <p class="text-xs text-slate-500 mt-1">${escapeHtml(s.address||"Address not provided")}</p>
                </div>
                <div class="grid grid-cols-3 gap-2.5 shrink-0">
                  <div class="px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-center">
                    <div class="text-[10px] font-bold uppercase text-slate-400">Students</div>
                    <div class="text-lg font-extrabold text-slate-900 mt-0.5">${stuCount}</div>
                  </div>
                  <div class="px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-center">
                    <div class="text-[10px] font-bold uppercase text-slate-400">Teachers</div>
                    <div class="text-lg font-extrabold text-slate-900 mt-0.5">${teaCount}</div>
                  </div>
                  <div class="px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200/70 text-center">
                    <div class="text-[10px] font-bold uppercase text-slate-400">Classes</div>
                    <div class="text-lg font-extrabold text-slate-900 mt-0.5">${clsCount}</div>
                  </div>
                </div>
              </div>

              <div class="grid gap-4 md:grid-cols-2">
                <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5 text-xs">
                  <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Principal &amp; Contact</div>
                  <div class="text-sm font-extrabold text-slate-900">${escapeHtml(s.principalName||"Not assigned")}</div>
                  <div class="text-slate-600">Principal ID: <code class="font-mono font-bold text-brand">${escapeHtml(s.principalId||"\u2014")}</code></div>
                  <div class="text-slate-600">Phone: <strong class="text-slate-800">${escapeHtml(s.phone||"\u2014")}</strong></div>
                  <div class="text-slate-600">Email: <strong class="text-slate-800">${escapeHtml(s.email||"\u2014")}</strong></div>
                </div>
                <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5 text-xs">
                  <div class="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Onboarding Audit Trail</div>
                  <div class="text-slate-600">Main Admin: <strong class="text-slate-800">${escapeHtml(mainAdm?`${mainAdm.name} (${mainAdm.id})`:s.addedByMainId||"Direct")}</strong></div>
                  ${s.addedBySubId?`<div class="text-slate-600">Sub Admin: <strong class="text-emerald-700">${escapeHtml(subAdm?`${subAdm.name} (${subAdm.id})`:s.addedBySubId)}</strong></div>`:'<div class="text-slate-500">Added directly by Main Admin</div>'}
                  <div class="text-slate-600">Status: <strong class="text-emerald-700 uppercase">${escapeHtml(s.status||"approved")}</strong></div>
                  <div class="text-slate-600">Assigned Database: <strong class="text-slate-800">${escapeHtml(getDatabaseLabel(s.databaseId))}</strong></div>
                  ${canEditPricing?`
                    <form onsubmit="handleAssignSchoolDatabase(event, '${escapeHtml(s.id)}')" class="pt-2 flex flex-wrap items-center gap-2">
                      <label class="sr-only" for="school-database-select">Assign database</label>
                      <select id="school-database-select" name="databaseId" class="flex-1 min-w-[160px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700">
                        ${buildDatabaseOptionsHtml(s.databaseId||"default")}
                      </select>
                      <button type="submit" class="px-3.5 py-2 rounded-xl bg-[#0e4f57] hover:bg-teal-900 text-white text-xs font-extrabold transition">
                        Save Database
                      </button>
                    </form>
                  `:""}
                </div>
              </div>
            </div>

            <div class="bg-white rounded-3xl shadow-card border border-slate-100 p-6 space-y-5">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 class="text-base font-extrabold text-slate-900">Monthly Offer Price &amp; Student-Based Pricing</h3>
                  <p class="text-xs text-slate-500 mt-0.5">Choose either a fixed monthly offer price or automatic calculation using Total Students \xD7 Per-Student Price. Principal receives an automatic monthly reminder in Notifications.</p>
                </div>
                ${canEditPricing?`
                  <button type="button" onclick="handleSendSubscriptionReminder('${escapeHtml(s.id)}')" class="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold transition shrink-0">
                    Send Monthly Reminder Now
                  </button>
                `:""}
              </div>

              <form onsubmit="handleSaveSchoolPricing(event, '${escapeHtml(s.id)}')" class="space-y-5">
                <div class="grid gap-3 sm:grid-cols-2">
                  <label class="flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition ${activeMode==="fixed"?"border-brand bg-blue-50/50 ring-2 ring-brand/20":"border-slate-200 hover:border-slate-300"}">
                    <input type="radio" name="pricingMode" value="fixed" ${activeMode==="fixed"?"checked":""} ${canEditPricing?"":"disabled"} onchange="updateSchoolPricingPreview('${escapeHtml(s.id)}', ${stuCount})" class="mt-1 accent-brand" />
                    <div>
                      <div class="text-sm font-extrabold text-slate-900">Fixed Monthly Offer Price</div>
                      <p class="text-xs text-slate-500 mt-0.5">Set a flat monthly offer price for this school.</p>
                    </div>
                  </label>
                  <label class="flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition ${activeMode==="per_student"?"border-brand bg-blue-50/50 ring-2 ring-brand/20":"border-slate-200 hover:border-slate-300"}">
                    <input type="radio" name="pricingMode" value="per_student" ${activeMode==="per_student"?"checked":""} ${canEditPricing?"":"disabled"} onchange="updateSchoolPricingPreview('${escapeHtml(s.id)}', ${stuCount})" class="mt-1 accent-brand" />
                    <div>
                      <div class="text-sm font-extrabold text-slate-900">Per-Student Calculation</div>
                      <p class="text-xs text-slate-500 mt-0.5">Total Students (${stuCount}) \xD7 Price per Student / month.</p>
                    </div>
                  </label>
                </div>

                <div class="grid gap-4 sm:grid-cols-2">
                  <div id="pricing-fixed-wrap" class="floating-group ${activeMode!=="fixed"?"hidden":""}">
                    <label for="school-offer-price-input" class="floating-label">Monthly Offer Price (INR)</label>
                    <input id="school-offer-price-input" name="offerPrice" type="number" min="0" step="1" value="${activeOffer}" ${canEditPricing?"":"disabled"} oninput="updateSchoolPricingPreview('${escapeHtml(s.id)}', ${stuCount})" class="floating-input font-mono" />
                  </div>
                  <div id="pricing-per-student-wrap" class="floating-group ${activeMode!=="per_student"?"hidden":""}">
                    <label for="school-per-student-price-input" class="floating-label">Price Per Student / Month (INR)</label>
                    <input id="school-per-student-price-input" name="perStudentPrice" type="number" min="0" step="1" value="${activePerStudent}" ${canEditPricing?"":"disabled"} oninput="updateSchoolPricingPreview('${escapeHtml(s.id)}', ${stuCount})" class="floating-input font-mono" />
                  </div>
                  <div class="floating-group">
                    <label for="school-billing-day-input" class="floating-label">Monthly Reminder Day (1\u201328)</label>
                    <input id="school-billing-day-input" name="billingDay" type="number" min="1" max="28" value="${activeBillingDay}" ${canEditPricing?"":"disabled"} class="floating-input font-mono" />
                  </div>
                </div>

                <div class="p-4 rounded-2xl bg-teal-50/70 border border-teal-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div class="text-[11px] font-extrabold uppercase tracking-wider text-teal-800">Calculated Monthly Subscription</div>
                    <div id="school-pricing-live-formula" class="text-xs text-teal-700 mt-0.5">
                      ${activeMode==="per_student"?`${stuCount} students \xD7 INR ${activePerStudent.toLocaleString("en-IN")} per student`:"Fixed monthly offer price"}
                    </div>
                  </div>
                  <div id="school-pricing-live-total" class="text-xl font-extrabold text-[#0e4f57] font-mono">
                    INR ${calculatedMonthly.toLocaleString("en-IN")} / month
                  </div>
                </div>

                ${canEditPricing?`
                  <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                    <div class="flex flex-wrap items-center gap-2">
                      ${s.principalId?`
                        <button type="button" onclick="deletePrincipalPrompt('${escapeHtml(s.id)}')" class="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold transition">
                          Reset/Remove Principal
                        </button>
                      `:'<span class="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-500 text-xs font-bold">Principal Removed</span>'}
                      <button type="button" onclick="deleteSchoolPrompt('${escapeHtml(s.id)}')" class="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold transition">
                        Suspend School
                      </button>
                    </div>
                    <button type="submit" class="px-6 py-3 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs sm:text-sm font-bold shadow-btn transition">
                      Save Pricing &amp; Notify Principal
                    </button>
                  </div>
                `:""}
              </form>
            </div>
          </div>
        `}if(state.adminTab==="chat"){const peers=Array.isArray(window.__adminPlatform.adminDirectory)?window.__adminPlatform.adminDirectory:[],allMsgs=Array.isArray(window.__adminPlatform.adminMessages)?window.__adminPlatform.adminMessages:[],adminNotifs=Array.isArray(window.__adminPlatform.adminNotifications)?window.__adminPlatform.adminNotifications:[],activePeerId=window.__adminPlatform.chatPeerId,activePeer=peers.find(p=>p.id===activePeerId)||null,roleTag=r=>r==="main"||r==="main_admin"?"Main Admin":"Sub Admin",threadKey=activePeer?adminDmThreadKey(currentAdmin.id,activePeer.id):"",threadMsgs=activePeer?allMsgs.filter(m=>m.threadKey===threadKey).slice(-120):[];return`
          <div class="grid gap-5 lg:grid-cols-12">
            <aside class="lg:col-span-4 bg-white rounded-3xl shadow-card border border-slate-100 p-4 flex flex-col max-h-[72vh]">
              <div class="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                  <h2 class="text-base font-extrabold text-slate-900">Admin 1-to-1 Chat</h2>
                  <p class="text-[11px] text-slate-500">${role==="sub"?"Send direct 1-to-1 messages to Main Admin":"Message Sub Admins &amp; peer Main Admins 1-to-1"}</p>
                </div>
                <button type="button" onclick="loadAdminPlatformData(false)" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600" title="Refresh">
                  <i data-lucide="refresh-cw" class="w-4 h-4"></i>
                </button>
              </div>
              <div class="mt-3 space-y-2 overflow-y-auto flex-1 pr-0.5">
                ${peers.length===0?'<p class="text-xs text-slate-400 text-center py-8">No other admin accounts available yet.</p>':peers.map(peer=>{const key=adminDmThreadKey(currentAdmin.id,peer.id),peerMsgs=allMsgs.filter(m=>m.threadKey===key),last=peerMsgs.length?peerMsgs[peerMsgs.length-1]:null,hasUnread=adminNotifs.some(n=>n.kind==="chat"&&n.threadKey===key),isSel=activePeer&&activePeer.id===peer.id;return`
                    <button type="button" onclick="openAdminChatPeer('${escapeHtml(peer.id)}')" class="w-full text-left p-3 rounded-2xl border transition flex items-center justify-between gap-2.5 ${isSel?"border-brand bg-blue-50/70 ring-2 ring-brand/20":"border-slate-200/80 hover:bg-slate-50"}">
                      <div class="min-w-0 flex-1">
                        <div class="flex items-center gap-1.5">
                          <span class="font-extrabold text-sm text-slate-900 truncate">${escapeHtml(peer.name)}</span>
                          ${hasUnread?'<span class="w-2 h-2 rounded-full bg-rose-500 shrink-0"></span>':""}
                        </div>
                        <div class="flex items-center gap-1.5 mt-0.5">
                          <span class="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">${escapeHtml(roleTag(peer.role))}</span>
                          <span class="text-[11px] font-mono text-slate-400 truncate">${escapeHtml(peer.id)}</span>
                        </div>
                        ${last?`<p class="text-[11px] text-slate-500 truncate mt-1">${last.senderId===currentAdmin.id?"You: ":""}${escapeHtml(last.text)}</p>`:""}
                      </div>
                      <i data-lucide="chevron-right" class="w-4 h-4 text-slate-300 shrink-0"></i>
                    </button>
                  `}).join("")}
              </div>
            </aside>

            <section class="lg:col-span-8 bg-white rounded-3xl shadow-card border border-slate-100 p-4 sm:p-5 flex flex-col min-h-[420px] max-h-[72vh]">
              ${activePeer?`
                <div class="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 shrink-0">
                  <div class="min-w-0">
                    <h3 class="text-base font-extrabold text-slate-900 truncate">${escapeHtml(activePeer.name)}</h3>
                    <p class="text-xs text-slate-500">${escapeHtml(roleTag(activePeer.role))} \u2022 <span class="font-mono">${escapeHtml(activePeer.id)}</span></p>
                  </div>
                  <button type="button" onclick="loadAdminPlatformData(false)" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700">Refresh</button>
                </div>
                <div id="admin-chat-feed" class="flex-1 overflow-y-auto py-4 space-y-2.5 px-1">
                  ${threadMsgs.length===0?`<p class="text-center text-xs text-slate-400 py-10">No messages yet. Say hello to ${escapeHtml(activePeer.name)}.</p>`:threadMsgs.map(m=>{const mine=m.senderId===currentAdmin.id,tStr=new Date(m.createdAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}),dStr=new Date(m.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"});return`
                      <div class="flex ${mine?"justify-end":"justify-start"}">
                        <div class="max-w-[82%] rounded-2xl px-3.5 py-2.5 ${mine?"bg-[#0e4f57] text-white rounded-br-sm":"bg-slate-100 text-slate-900 rounded-bl-sm"}">
                          <p class="text-[13px] leading-relaxed whitespace-pre-wrap break-words">${escapeHtml(m.text)}</p>
                          <time class="block text-[10px] mt-1 tabular-nums ${mine?"text-teal-100/90 text-right":"text-slate-400"}">${escapeHtml(dStr)} \xB7 ${escapeHtml(tStr)}</time>
                        </div>
                      </div>
                    `}).join("")}
                </div>
                <form onsubmit="handleSendAdminDm(event)" class="pt-3 border-t border-slate-100 flex items-end gap-2 shrink-0">
                  <textarea id="admin-chat-input" rows="2" maxlength="1200" required placeholder="Type a 1-to-1 message to ${escapeHtml(activePeer.name)}..." class="flex-1 px-3.5 py-2.5 rounded-2xl border border-slate-200 focus:border-brand focus:outline-none text-sm resize-none"></textarea>
                  <button type="submit" class="px-5 py-3 rounded-2xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shadow-sm transition shrink-0">Send</button>
                </form>
              `:`
                <div class="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                  <div class="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-3 text-slate-400">
                    <i data-lucide="message-square" class="w-7 h-7"></i>
                  </div>
                  <h3 class="text-sm font-extrabold text-slate-700">Select an Admin to start chatting</h3>
                  <p class="text-xs text-slate-500 mt-1 max-w-xs">All conversations are 1-to-1 private between admins. Unread message notifications clear automatically once you open the chat.</p>
                </div>
              `}
            </section>
          </div>
        `}if(state.adminTab==="requests"){const pending=state.db.schools.filter(s=>s.status==="pending"&&role==="main");return`
          <div class="space-y-4">
            <button type="button" onclick="setAdminTab('schools')" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-brand text-xs font-extrabold text-slate-700 hover:text-brand shadow-sm transition">
              <i data-lucide="arrow-left" class="w-4 h-4"></i> Back to School
            </button>
          <div class="bg-white rounded-3xl shadow-card border border-slate-100 p-6">
            <h2 class="text-lg font-extrabold text-slate-900">New School Requests (${pending.length})</h2>
            <p class="text-xs text-slate-500 mt-0.5 mb-5">Schools submitted by Sub Admins require your approval and Activate the pre-provisioned principal account.</p>

            ${pending.length===0?`
              <div class="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                <p class="text-sm font-semibold text-slate-500">No pending school requests at the moment.</p>
              </div>
            `:`
              <div class="grid gap-4 md:grid-cols-2">
                ${pending.map(s=>{const sub=state.db.admins.find(a=>a.id===s.addedBySubId);return`
                    <div class="p-5 rounded-2xl border border-amber-200 bg-amber-50/30 flex flex-col justify-between gap-4">
                      <div>
                        <div class="flex items-center justify-between gap-2 mb-2">
                          <span class="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold">PENDING APPROVAL</span>
                          <span class="font-mono text-xs font-extrabold text-brand">ID: ${escapeHtml(s.id)}</span>
                        </div>
                        <h3 class="text-base font-extrabold text-slate-900">${escapeHtml(s.name)}</h3>
                        <p class="text-xs text-slate-600 mt-1">${escapeHtml(s.address)}</p>
                        <div class="mt-3 pt-3 border-t border-amber-200/60 space-y-1 text-xs text-slate-700">
                          <div><strong>Principal:</strong> ${escapeHtml(s.principalName)} (<span class="font-mono">${escapeHtml(s.principalId)}</span>)</div>
                          <div><strong>Account status:</strong> Initial password is protected and never displayed.</div>
                          <div><strong>Contact:</strong> ${escapeHtml(s.phone)} | ${escapeHtml(s.email)}</div>
                          <div><strong>Submitted By Sub Admin:</strong> <span class="text-emerald-700 font-bold">${escapeHtml(sub?`${sub.name} (${sub.id})`:s.addedBySubId)}</span></div>
                        </div>
                      </div>
                      <div class="flex items-center gap-2 pt-2">
                        <button onclick="openApproveSchoolModal('${escapeHtml(s.id)}')" class="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 rounded-xl shadow-sm transition">
                          Approve and activate
                        </button>
                        <button onclick="deleteSchoolPrompt('${escapeHtml(s.id)}', 'reject')" class="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold transition">
                          Reject
                        </button>
                      </div>
                    </div>
                  `}).join("")}
              </div>
            `}
          </div>
          </div>
        `}if(state.adminTab==="my_submissions"){const mine=state.db.schools.filter(s=>s.addedBySubId===currentAdmin.id);return`
          <div class="bg-white rounded-3xl shadow-card border border-slate-100 p-6">
            <div class="flex items-center justify-between mb-5">
              <div>
                <h2 class="text-lg font-extrabold text-slate-900">My School Submissions</h2>
                <p class="text-xs text-slate-500">Track approval status of schools submitted to Main Admin (<span class="font-mono font-bold">${escapeHtml(currentAdmin.parentMainId)}</span>).</p>
              </div>
              <button onclick="setAdminTab('add_school')" class="px-4 py-2 rounded-xl bg-brand text-white text-xs font-bold">+ Submit School</button>
            </div>
            <div class="space-y-3">
              ${mine.length===0?`<p class="text-sm text-slate-400 py-8 text-center">You haven't submitted any schools yet.</p>`:""}
              ${mine.map(s=>{const stBadge=s.status==="approved"?{cls:"bg-emerald-100 text-emerald-800",label:"APPROVED & LIVE"}:s.status==="rejected"?{cls:"bg-rose-100 text-rose-700",label:"REJECTED"}:s.status==="suspended"?{cls:"bg-slate-200 text-slate-700",label:"SUSPENDED"}:{cls:"bg-amber-100 text-amber-800",label:"PENDING MAIN ADMIN APPROVAL"};return`
                <div class="p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="font-mono text-xs font-extrabold text-brand">${escapeHtml(s.id)}</span>
                      <span class="font-extrabold text-slate-900 text-sm">${escapeHtml(s.name)}</span>
                    </div>
                    <p class="text-xs text-slate-500 mt-0.5">Principal: ${escapeHtml(s.principalName||"\u2014")} \u2022 ${escapeHtml(s.address)}</p>
                  </div>
                  <span class="px-3 py-1 rounded-full text-xs font-extrabold self-start sm:self-center ${stBadge.cls}">
                    ${stBadge.label}
                  </span>
                </div>
              `}).join("")}
            </div>
          </div>
        `}if(state.adminTab==="sub_admins"&&role==="main"){const mySubs=state.db.admins.filter(a=>a.role==="sub"&&(!a.parentMainId||a.parentMainId===currentAdmin.id));return`
          <div class="grid gap-6 lg:grid-cols-12">
            <div class="lg:col-span-5 bg-white rounded-3xl shadow-card border border-slate-100 p-6 self-start">
              <h3 class="text-base font-extrabold text-slate-900 mb-1">Add New Sub Admin</h3>
              <p class="text-xs text-slate-500 mb-4">Sub Admins created here submit school requests directly to your approval queue.</p>
              <form onsubmit="handleCreateSubByMain(event)" class="space-y-4">
                <div class="floating-group">
                  <label class="floating-label">Sub Admin Full Name</label>
                  <input name="name" type="text" required placeholder="e.g., Priya Verma" class="floating-input text-sm" />
                </div>
                <div class="floating-group">
                  <label class="floating-label">Sub Admin ID</label>
                  <input name="id" type="text" required placeholder="e.g., sub03" class="floating-input text-sm font-mono" />
                </div>
                <div class="floating-group">
                  <label class="floating-label">Initial Password</label>
                  <input name="password" type="password" minlength="4" required placeholder="Set Password" class="floating-input text-sm font-mono" />
                </div>
                <button type="submit" class="w-full bg-brand hover:bg-brand-hover text-white font-bold text-sm py-3 rounded-xl shadow-btn transition">
                  Create Sub Admin
                </button>
              </form>
            </div>

            <div class="lg:col-span-7 bg-white rounded-3xl shadow-card border border-slate-100 p-6">
              <h3 class="text-base font-extrabold text-slate-900 mb-1">My Sub Admins (${mySubs.length})</h3>
              <p class="text-xs text-slate-500 mb-4">Rename, chat 1-to-1, or remove Sub Admins under your supervision.</p>
              ${mySubs.length===0?'<p class="text-sm text-slate-400 py-8 text-center">No Sub Admins created yet.</p>':`
                <div class="space-y-3">
                  ${mySubs.map(sub=>`
                    <div class="p-4 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <div class="min-w-0">
                        <div class="font-extrabold text-slate-900 text-sm truncate">${escapeHtml(sub.name)}</div>
                        <div class="text-xs text-slate-600 mt-1">
                          ID: <code class="font-mono font-bold text-brand">${escapeHtml(sub.id)}</code> \u2022
                          Password: <code class="font-mono font-bold bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded">Securely managed account</code>
                        </div>
                      </div>
                      <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" onclick="openAdminChatPeer('${escapeHtml(sub.id)}')" class="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#0e4f57] text-xs font-bold transition">
                          Chat
                        </button>
                        <button type="button" onclick="openEditAdminModal('${escapeHtml(sub.id)}')" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition">
                          Edit
                        </button>
                        <button type="button" onclick="deleteAdminPrompt('${escapeHtml(sub.id)}')" class="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold transition">
                          Remove
                        </button>
                      </div>
                    </div>
                  `).join("")}
                </div>
              `}
            </div>
          </div>
        `}if(state.adminTab==="add_school"){const isSub=role==="sub";return`
          <div class="max-w-2xl mx-auto bg-white rounded-3xl shadow-card border border-slate-100 p-6 sm:p-8">
            <div class="mb-6">
              <span class="inline-block px-2.5 py-1 rounded-full text-[11px] font-extrabold mb-2 ${isSub?"bg-amber-100 text-amber-800":"bg-emerald-100 text-emerald-800"}">
                ${isSub?"SUBMITS FOR MAIN ADMIN APPROVAL":"DIRECT INSTANT APPROVAL"}
              </span>
              <h2 class="text-xl font-extrabold text-slate-900">Register New School / Institute</h2>
              <p class="text-xs text-slate-500 mt-1">
                ${isSub?"Your submission will be routed to your Main Admin for review before portal access is enabled.":"Create a verified school entry and configure its Principal login credentials."}
              </p>
            </div>

            <form onsubmit="handleAddSchool(event)" class="space-y-4">
              <div class="grid gap-4 sm:grid-cols-2">
                <div class="floating-group">
                  <label class="floating-label">Unique School ID</label>
                  <input name="id" type="text" required placeholder="e.g., bih04" class="floating-input font-mono" />
                </div>
                <div class="floating-group">
                  <label class="floating-label">School / Institute Name</label>
                  <input name="name" type="text" required placeholder="e.g., Patna Public School" class="floating-input" />
                </div>
              </div>

              <div class="floating-group">
                <label class="floating-label">Full School Address</label>
                <input name="address" type="text" required placeholder="Street, City, State, PIN" class="floating-input" />
              </div>

              <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
                <label class="block text-xs font-extrabold uppercase tracking-wider text-slate-500" for="add-school-database">
                  Assign Database
                </label>
                <select id="add-school-database" name="databaseId" required class="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500">
                  ${buildDatabaseOptionsHtml("default")}
                </select>
                <p class="text-[11px] text-slate-500">
                  Choose which database keeps this school&apos;s records. Main Admin can add databases from Utility &rarr; Database Management.
                </p>
              </div>

              <div class="grid gap-4 sm:grid-cols-2">
                <div class="floating-group">
                  <label class="floating-label">Official Phone Number</label>
                  <input name="phone" type="tel" inputmode="numeric" maxlength="15" pattern="[0-9]{7,15}" required placeholder="9876543210" class="floating-input" />
                </div>
                <div class="floating-group">
                  <label class="floating-label">Official School Email</label>
                  <input name="email" type="email" required placeholder="admin@school.edu.in" class="floating-input" />
                </div>
              </div>

              <div class="pt-3 border-t border-slate-100">
                <h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-3">Principal Credentials</h4>
                <div class="grid gap-4 sm:grid-cols-3">
                  <div class="floating-group">
                    <label class="floating-label">Principal Name</label>
                    <input name="principalName" type="text" required placeholder="Dr. S. K. Verma" class="floating-input" />
                  </div>
                  <div class="floating-group">
                    <label class="floating-label">Principal Login ID</label>
                    <input name="principalId" type="text" required placeholder="prin_bih04" class="floating-input font-mono" />
                  </div>
                  <div class="floating-group">
                    <label class="floating-label">Principal Password</label>
                    <input name="principalPassword" type="password" minlength="4" required placeholder="Set Password" class="floating-input font-mono" />
                  </div>
                </div>
              </div>

              <div class="pt-4 flex items-center justify-end gap-3">
                <button type="button" onclick="setAdminTab('schools')" class="px-4 py-2.5 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
                <button type="submit" class="px-6 py-3 rounded-xl bg-brand hover:bg-brand-hover text-white text-sm font-bold shadow-btn transition">
                  ${isSub?"Submit School Request":"Save & Activate School"}
                </button>
              </div>
            </form>
          </div>
        `}if(state.adminTab==="settings"){const canSecureFolder=role==="main",sf=window.__adminPlatform.secureFolder||{},rzpGw=window.__adminPlatform.razorpayGateway||null,unlocked=window.__adminPlatform.secureUnlocked,previewLogo=window.__adminPlatform.logoDraftCleared?"":window.__adminPlatform.logoDraftUrl||sf.logoUrl||getBrandLogoUrl(),currentCompanyName=sf.companyName||getBrandName(),utilityPanel=["razorpay","company","databases"].includes(window.__adminPlatform.utilityPanel)?window.__adminPlatform.utilityPanel:null,databases=getAdminDatabases(),utilityTiles=[{id:"razorpay",title:"Razorpay API",desc:rzpGw?.configured?`Gateway active (${rzpGw.mode==="test"?"Test Mode":rzpGw.mode==="live"?"Live Mode":"Configured"}) \u2022 ${rzpGw.keyIdMask||"Key saved"}`:"Add your Razorpay API Key ID & Security Key for subscription payments.",icon:"credit-card",badge:rzpGw?.configured?"Configured":"Not configured",badgeTone:rzpGw?.configured?"bg-emerald-100 text-emerald-800":"bg-amber-100 text-amber-800"},{id:"company",title:"Company Credentials",desc:`Branding, logo, mobile, UPI ID, payment QR and secure folder password for ${currentCompanyName}.`,icon:"building-2",badge:"Secure Folder",badgeTone:"bg-teal-100 text-[#0e4f57]"},{id:"databases",title:"Database Management",desc:`${databases.length} ${databases.length===1?"database":"databases"} registered. Add a new database without removing existing ones and assign it while adding a school.`,icon:"database",badge:`${databases.length} ${databases.length===1?"Database":"Databases"}`,badgeTone:"bg-sky-100 text-sky-800"}];return`
          <div class="grid gap-6 ${canSecureFolder?"lg:grid-cols-12":"max-w-md mx-auto"}">
            ${canSecureFolder?`
              <div class="lg:col-span-7 bg-white rounded-3xl shadow-card border border-slate-100 p-6 sm:p-8 space-y-5">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-50 text-[#0e4f57] text-[11px] font-extrabold uppercase mb-1.5">
                      <i data-lucide="shield-check" class="w-3.5 h-3.5"></i> Secure Folder
                    </div>
                    <h2 class="text-lg font-extrabold text-slate-900">Admin Utility</h2>
                    <p class="text-xs text-slate-500 mt-0.5">Razorpay API, Company Credentials and Database Management. Unlock the secure folder to open these tools.</p>
                  </div>
                  ${unlocked?`
                    <button type="button" onclick="lockAdminSecureFolder()" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold shrink-0">
                      Lock Folder
                    </button>
                  `:""}
                </div>

                ${unlocked?utilityPanel==="razorpay"?`
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <button type="button" onclick="setUtilityPanel(null)" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold">
                      <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Back to Utility
                    </button>
                    <span class="px-2.5 py-1 rounded-full text-[10.5px] font-extrabold bg-sky-100 text-sky-800">Razorpay API</span>
                  </div>

                  <form onsubmit="handleSaveUtilityRazorpay(event)" class="space-y-4">
                    <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3.5">
                      <div>
                        <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">Razorpay Payment Gateway (Principal Subscriptions)</h3>
                        <p class="text-[11px] text-slate-500 mt-0.5">Accept school monthly subscription payments via Razorpay using your API Key ID &amp; Security Key.</p>
                      </div>

                      <div class="rounded-2xl border ${rzpGw?.configured?"border-emerald-200 bg-emerald-50/70":"border-amber-200 bg-amber-50/70"} p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div class="min-w-0">
                          <div class="font-extrabold ${rzpGw?.configured?"text-emerald-900":"text-amber-900"}">
                            ${rzpGw?.configured?`Razorpay Gateway Active (${rzpGw.mode==="test"?"Test Mode":rzpGw.mode==="live"?"Live Mode":"Configured"})`:"Razorpay Gateway Not Configured Yet"}
                          </div>
                          <p class="text-[11px] ${rzpGw?.configured?"text-emerald-700":"text-amber-700"} mt-0.5">
                            ${rzpGw?.configured?`Key: ${escapeHtml(rzpGw.keyIdMask||"Configured")} \u2022 Source: ${rzpGw.source==="secure-folder"?"Admin Secure Folder":"Server Environment"}.`:"Enter your Razorpay API Key ID & Security Key below so Principals can pay subscriptions."}
                          </p>
                        </div>
                        <button type="button" onclick="handleTestAdminRazorpay(this)" class="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-brand text-xs font-extrabold text-slate-800 hover:text-brand shadow-sm transition shrink-0">
                          Test Razorpay Gateway
                        </button>
                      </div>

                      <div class="grid gap-4 sm:grid-cols-2">
                        <div class="floating-group">
                          <label class="floating-label">Razorpay API Key ID</label>
                          <input name="paymentGatewayId" type="text" maxlength="160" value="${escapeHtml(sf.paymentGatewayId||"")}" placeholder="rzp_test_... or rzp_live_..." class="floating-input font-mono bg-white" />
                        </div>
                        <div class="floating-group">
                          <label class="floating-label">Razorpay Security Key (Key Secret)</label>
                          <input name="paymentGatewaySecret" type="password" autocomplete="new-password" maxlength="240" placeholder="${sf.hasPaymentSecret?`Saved (${escapeHtml(sf.paymentSecretMask||sf.paymentGatewaySecretMask||"\u2022\u2022\u2022\u2022")}) \u2014 leave blank to keep`:"Enter Razorpay Security Key"}" class="floating-input font-mono bg-white" />
                        </div>
                      </div>
                      ${sf.hasPaymentSecret?`
                        <label class="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                          <input type="checkbox" name="clearPaymentSecret" class="rounded accent-rose-600" />
                          <span>Remove saved Razorpay Security Key</span>
                        </label>
                      `:""}
                    </div>

                    <button type="submit" class="w-full bg-brand hover:bg-brand-hover text-white font-bold text-sm py-3 rounded-xl shadow-btn transition">
                      Save Razorpay API
                    </button>
                  </form>
                `:utilityPanel==="databases"?`
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <button type="button" onclick="setUtilityPanel(null)" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold">
                      <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Back to Utility
                    </button>
                    <span class="px-2.5 py-1 rounded-full text-[10.5px] font-extrabold bg-sky-100 text-sky-800">Database Management</span>
                  </div>

                  <div class="space-y-3">
                    ${databases.map(db=>`
                      <div class="p-4 rounded-2xl border ${db.isDefault?"border-teal-200 bg-teal-50/40":"border-slate-200 bg-white"} space-y-1.5">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                          <div class="flex items-center gap-2 min-w-0">
                            <span class="w-8 h-8 rounded-xl bg-[#0e4f57]/10 text-[#0e4f57] inline-flex items-center justify-center shrink-0">
                              <i data-lucide="database" class="w-4 h-4"></i>
                            </span>
                            <div class="min-w-0">
                              <div class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(db.name)}</div>
                              <div class="text-[11px] text-slate-500 font-mono truncate">MongoDB: ${escapeHtml(db.mongoDbName||"\u2014")}</div>
                            </div>
                          </div>
                          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                            ${db.isDefault?'<span class="px-2 py-0.5 rounded-full bg-teal-100 text-[#0e4f57] text-[10px] font-extrabold">Primary</span>':""}
                            <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-extrabold">${Number(db.schoolCount||0)} ${Number(db.schoolCount||0)===1?"school":"schools"}</span>
                          </div>
                        </div>
                        <div class="text-[11px] text-slate-500">
                          Database ID: <code class="font-mono font-bold text-slate-700">${escapeHtml(db.id)}</code>
                          ${db.createdBy?` \u2022 Added by ${escapeHtml(db.createdBy)}`:""}
                          ${db.createdAt?` \u2022 ${escapeHtml(String(db.createdAt).slice(0,10))}`:""}
                        </div>
                      </div>
                    `).join("")}
                  </div>

                  <p class="text-[11px] text-slate-500">
                    Existing databases are never deleted or overwritten \u2014 adding a new one keeps every previous database intact. Assign a database while adding a school, or change it from a school&apos;s detail page.
                  </p>

                  <form onsubmit="handleAddPlatformDatabase(event)" class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                    <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-600">Add New Database</h3>
                    <div class="floating-group">
                      <label class="floating-label">Database Name</label>
                      <input name="name" type="text" required minlength="2" maxlength="60" placeholder="e.g., Bihar Cluster 2" class="floating-input bg-white" />
                    </div>
                    <div class="floating-group">
                      <label class="floating-label">MongoDB Database Name (optional)</label>
                      <input name="mongoDbName" type="text" maxlength="48" placeholder="e.g., edusphere_bihar_2" class="floating-input font-mono bg-white" />
                    </div>
                    <p class="text-[11px] text-slate-500">Leave the MongoDB name blank to generate it from the database name. Use lowercase letters, numbers, dashes or underscores.</p>
                    <button type="submit" class="w-full bg-brand hover:bg-brand-hover text-white font-bold text-sm py-3 rounded-xl shadow-btn transition">
                      + Add Database
                    </button>
                  </form>
                `:utilityPanel==="company"?`
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <button type="button" onclick="setUtilityPanel(null)" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold">
                      <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Back to Utility
                    </button>
                    <span class="px-2.5 py-1 rounded-full text-[10.5px] font-extrabold bg-teal-100 text-[#0e4f57]">Company Credentials</span>
                  </div>
                  <form onsubmit="handleSaveAdminSecureFolder(event)" class="space-y-5">
                    <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4">
                      <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Company Branding (Shown on Every Portal)</h3>
                      <div class="flex flex-wrap items-center gap-4">
                        <div class="w-16 h-16 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                          ${previewLogo?`<img src="${escapeHtml(previewLogo)}" alt="Company logo preview" class="w-full h-full object-cover" />`:`<span class="text-xl font-extrabold text-[#0e4f57]">${escapeHtml(currentCompanyName.charAt(0).toUpperCase())}</span>`}
                        </div>
                        <div class="flex-1 min-w-[200px] space-y-2">
                          <label class="block text-xs font-bold text-slate-700" for="platform-logo-upload">Upload Company Logo (PNG, JPG, JPEG, max 4 MB)</label>
                          <div class="flex flex-wrap items-center gap-2">
                            <input id="platform-logo-upload" type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" onchange="handleUploadPlatformLogo(event)" class="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-brand file:text-white hover:file:bg-brand-hover" />
                            ${previewLogo?'<button type="button" onclick="removePlatformLogoDraft()" class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold">Remove Logo</button>':""}
                          </div>
                        </div>
                      </div>
                      <div class="floating-group">
                        <label class="floating-label">Company Name</label>
                        <input name="companyName" type="text" required maxlength="80" value="${escapeHtml(currentCompanyName)}" placeholder="e.g., EduSphere" class="floating-input bg-white" />
                      </div>
                    </div>

                    <div class="grid gap-4 sm:grid-cols-2">
                      <div class="floating-group">
                        <label class="floating-label">Admin Mobile Number</label>
                        <input name="mobile" type="tel" inputmode="numeric" maxlength="15" pattern="[0-9]{7,15}" value="${escapeHtml(String(sf.mobile||"").replace(/\D/g,""))}" placeholder="9876543210" class="floating-input" />
                      </div>
                      <div class="floating-group">
                        <label class="floating-label">Admin UPI ID</label>
                        <input name="upiId" type="text" maxlength="120" value="${escapeHtml(sf.upiId||"")}" placeholder="company@upi" class="floating-input font-mono" />
                      </div>
                    </div>

                    ${(()=>{const previewQr=window.__adminPlatform.paymentQrDraftCleared?"":window.__adminPlatform.paymentQrDraftUrl||sf.paymentQrUrl||"";return`
                        <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                          <div class="flex items-center justify-between gap-2">
                            <div>
                              <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-600">Admin Payment QR Code</h3>
                              <p class="text-[11px] text-slate-500 mt-0.5">Upload your UPI / Bank Payment QR image (.png, .jpg, .jpeg, max 4 MB). Shown to Principals on their Subscription page.</p>
                            </div>
                            ${previewQr?'<span class="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">QR Uploaded</span>':'<span class="text-[11px] text-slate-400 font-semibold">Optional</span>'}
                          </div>
                          <div class="flex flex-wrap items-center gap-4">
                            <div class="w-20 h-20 rounded-2xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 p-1">
                              ${previewQr?`<img src="${escapeHtml(previewQr)}" alt="Admin Payment QR Code" class="w-full h-full object-contain" />`:'<div class="flex flex-col items-center text-slate-400"><i data-lucide="qr-code" class="w-6 h-6"></i><span class="text-[9px] font-bold mt-1">No QR</span></div>'}
                            </div>
                            <div class="flex-1 min-w-[200px] space-y-2">
                              <label class="block text-xs font-bold text-slate-700" for="admin-payment-qr-upload">Upload Payment QR Image (PNG, JPG, JPEG)</label>
                              <div class="flex flex-wrap items-center gap-2">
                                <input id="admin-payment-qr-upload" type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" onchange="handleUploadAdminPaymentQr(event)" class="text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#0e4f57] file:text-white hover:file:bg-teal-900" />
                                ${previewQr?'<button type="button" onclick="removeAdminPaymentQrDraft()" class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-bold">Remove QR</button>':""}
                              </div>
                            </div>
                          </div>
                        </div>
                      `})()}

                    <button type="submit" class="w-full bg-brand hover:bg-brand-hover text-white font-bold text-sm py-3 rounded-xl shadow-btn transition">
                      Save Company Credentials
                    </button>
                  </form>

                  <div class="pt-5 border-t border-slate-100">
                    <h3 class="text-sm font-extrabold text-slate-900 mb-3">Change Secure Folder Password</h3>
                    <form onsubmit="handleChangeAdminSecureFolderPassword(event)" class="grid gap-3 sm:grid-cols-3">
                      <input name="currentPassword" type="password" required placeholder="Current Password" class="floating-input text-xs font-mono" />
                      <input name="newPassword" type="password" minlength="4" required placeholder="New Password" class="floating-input text-xs font-mono" />
                      <input name="confirmPassword" type="password" minlength="4" required placeholder="Confirm New" class="floating-input text-xs font-mono" />
                      <button type="submit" class="sm:col-span-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition">
                        Update Secure Folder Password
                      </button>
                    </form>
                  </div>
                `:`
                  <div class="grid gap-3">
                    ${utilityTiles.map(tile=>`
                      <button
                        type="button"
                        onclick="setUtilityPanel('${tile.id}')"
                        class="w-full text-left p-4 rounded-2xl border border-slate-200 bg-slate-50/70 hover:border-brand hover:bg-teal-50/50 transition flex items-center gap-4"
                      >
                        <span class="w-11 h-11 rounded-2xl bg-[#0e4f57] text-white inline-flex items-center justify-center shrink-0 shadow-sm">
                          <i data-lucide="${tile.icon}" class="w-5 h-5"></i>
                        </span>
                        <span class="min-w-0 flex-1">
                          <span class="flex flex-wrap items-center gap-2">
                            <span class="text-sm font-extrabold text-slate-900">${escapeHtml(tile.title)}</span>
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${tile.badgeTone}">${escapeHtml(tile.badge)}</span>
                          </span>
                          <span class="block text-xs text-slate-500 mt-1 leading-relaxed">${escapeHtml(tile.desc)}</span>
                        </span>
                        <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
                      </button>
                    `).join("")}
                  </div>
                `:`
                  <form onsubmit="handleUnlockAdminSecureFolder(event)" class="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4">
                    <div class="flex items-center gap-3">
                      <span class="w-10 h-10 rounded-xl bg-[#0e4f57]/10 text-[#0e4f57] flex items-center justify-center shrink-0">
                        <i data-lucide="lock" class="w-5 h-5"></i>
                      </span>
                      <div>
                        <p class="text-sm font-extrabold text-slate-900">Enter Secure Folder Password</p>
                        <p class="text-xs text-slate-500">Default password is <code class="font-mono font-bold text-slate-800">9900</code> unless changed.</p>
                      </div>
                    </div>
                    <div class="floating-group">
                      <label class="floating-label">Secure Folder Password</label>
                      <input name="password" type="password" required autocomplete="off" placeholder="Enter password (default 9900)" class="floating-input font-mono bg-white" />
                    </div>
                    <button type="submit" class="w-full bg-[#0e4f57] hover:bg-teal-900 text-white font-bold text-sm py-3 rounded-xl shadow-sm transition">
                      Unlock Secure Folder
                    </button>
                  </form>
                `}
              </div>
            `:""}

            <div class="${canSecureFolder?"lg:col-span-7 self-start":""} bg-white rounded-3xl shadow-card border border-slate-100 p-5 sm:p-6">
              <div class="flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <h2 class="text-base font-extrabold text-slate-900">Admin Account</h2>
                  <p class="text-xs text-slate-500 mt-0.5">Admin ID: <code class="font-mono font-bold text-brand">${escapeHtml(currentAdmin.id)}</code></p>
                </div>
                <button type="button" onclick="fxOpenOwnPasswordModal()" class="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-extrabold transition shadow-sm">
                  <i data-lucide="key-round" class="w-3.5 h-3.5"></i>Reset Password
                </button>
              </div>
            </div>
          </div>
        `}return""}function selectMainAdmin(mainId){state.selectedMainAdminId=mainId,render()}function inspectSchoolModal(schoolId){const s=state.db.schools.find(x=>x.id===schoolId);if(!s)return;const role=state.session.role,mainAdm=state.db.admins.find(a=>a.id===s.addedByMainId),subAdm=state.db.admins.find(a=>a.id===s.addedBySubId),stuCount=state.db.students.filter(st=>st.schoolId===s.id).length,teaCount=state.db.teachers.filter(t=>t.schoolId===s.id).length;openModal(`
        <div class="p-6">
          <div class="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <span class="px-2.5 py-0.5 rounded-full bg-blue-50 text-brand font-mono text-xs font-extrabold">${escapeHtml(s.id)}</span>
              <h3 class="text-lg font-extrabold text-slate-900 mt-1">${escapeHtml(s.name)}</h3>
            </div>
            <button onclick="closeModal()" class="p-1.5 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-800">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>
          <div class="py-4 space-y-3 text-sm">
            <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1.5">
              <div class="text-xs font-extrabold uppercase text-slate-400">Principal Information</div>
              <div class="font-extrabold text-slate-900">${escapeHtml(s.principalName)}</div>
              <div class="text-xs text-slate-600">Principal ID: <code class="font-mono font-bold text-brand">${escapeHtml(s.principalId)}</code></div>
              ${role!=="sub"?`
                <div class="text-xs text-slate-600">Principal account: password is never displayed.</div>
              `:""}
            </div>
            <div class="space-y-1.5 text-xs text-slate-600">
              <div><strong class="text-slate-800">Address:</strong> ${escapeHtml(s.address)}</div>
              <div><strong class="text-slate-800">Phone:</strong> ${escapeHtml(s.phone)}</div>
              <div><strong class="text-slate-800">Email:</strong> ${escapeHtml(s.email)}</div>
              <div><strong class="text-slate-800">Stats:</strong> ${teaCount} Teachers \u2022 ${stuCount} Students</div>
              <div><strong class="text-slate-800">Added By Main Admin:</strong> ${escapeHtml(mainAdm?`${mainAdm.name} (${mainAdm.id})`:s.addedByMainId||"Direct")}</div>
              ${s.addedBySubId?`<div><strong class="text-slate-800">Submitted By Sub Admin:</strong> ${escapeHtml(subAdm?`${subAdm.name} (${subAdm.id})`:s.addedBySubId)}</div>`:""}
            </div>
          </div>
          <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            ${role==="main"?`
              <button onclick="closeModal(); deletePrincipalPrompt('${escapeHtml(s.id)}')" class="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold">
                Reset/Remove Principal
              </button>
            `:"<div></div>"}
            <button onclick="closeModal()" class="px-5 py-2 rounded-xl bg-brand text-white text-xs font-bold">Close</button>
          </div>
        </div>
      `)}function deletePrincipalPrompt(schoolId){const s=state.db.schools.find(x=>x.id===schoolId);s&&confirmDeleteModal({entityType:"Principal Account",entityName:`${s.principalName} (${s.principalId})`,requiredId:s.principalId,actionLabel:"Deactivate",actionDescription:"deactivate access for",onConfirm:async()=>{try{const response=await fetch("/api/portal-schools",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"remove-principal",schoolId})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to deactivate principal.");const dataResponse=await fetch("/api/portal-data",{cache:"no-store"});dataResponse.ok&&(state.db=(await dataResponse.json()).data),await loadAdminPlatformData(!0),showToast(`Principal access for ${s.name} deactivated.`,"success"),render()}catch(error){showToast(error.message||"Unable to deactivate principal.","error")}}})}function openApproveSchoolModal(schoolId){const s=state.db.schools.find(x=>x.id===schoolId);s&&openModal(`
        <div class="p-6">
          <h3 class="text-lg font-extrabold text-slate-900">Approve school access</h3>
          <p class="text-xs text-slate-500 mt-1 mb-4">Approve <strong>${escapeHtml(s.name)}</strong> (${escapeHtml(s.id)}) and activate its principal account.</p>
          <form onsubmit="confirmApproveSchool(event, '${escapeHtml(s.id)}')" class="space-y-4">
            <div class="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
              Principal login: <span class="font-mono font-bold">${escapeHtml(s.principalId)}</span>
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm">Approve School</button>
            </div>
          </form>
        </div>
      `)}async function confirmApproveSchool(e,schoolId){e.preventDefault();const school=state.db.schools.find(item=>item.id===schoolId);if(school)try{const response=await fetch("/api/portal-schools",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"approve",schoolId})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to approve school.");const dataResponse=await fetch("/api/portal-data",{cache:"no-store"});dataResponse.ok&&(state.db=(await dataResponse.json()).data),await loadAdminPlatformData(!0),closeModal(),showToast(`School "${school.name}" approved and activated.`,"success"),render()}catch(error){showToast(error.message||"Unable to approve school.","error")}}function deleteSchoolPrompt(schoolId,action="suspend"){const school=state.db.schools.find(item=>item.id===schoolId);if(!school)return;const isReject=action==="reject";confirmDeleteModal({entityType:isReject?"School Request":"School Access",entityName:`${school.name} (${school.id})`,requiredId:school.id,actionLabel:isReject?"Reject":"Suspend",actionDescription:isReject?"reject the registration for":"suspend access to",onConfirm:async()=>{try{const response=await fetch("/api/portal-schools",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,schoolId})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to update school status.");const dataResponse=await fetch("/api/portal-data",{cache:"no-store"});dataResponse.ok&&(state.db=(await dataResponse.json()).data),state.adminTab==="school_detail"&&state.selectedSchoolId===schoolId&&(state.selectedSchoolId=null,state.adminTab="schools"),await loadAdminPlatformData(!0),showToast(isReject?`School request "${school.id}" rejected.`:`School "${school.id}" access suspended. Records are retained.`,"success"),render()}catch(error){showToast(error.message||"Unable to update school status.","error")}}})}async function handleAddSchool(e){e.preventDefault();const fd=new FormData(e.target),id=String(fd.get("id")||"").trim().toLowerCase();if(id==="admn"||state.db.schools.some(s=>s.id.toLowerCase()===id)){showToast(`School ID "${id}" is already taken or reserved.`,"error");return}const currentAdmin=state.db.admins.find(a=>a.id===state.session.userId);if(!currentAdmin)return;const isSub=currentAdmin.role==="sub",rawPhone=String(fd.get("phone")||"").trim(),phone=rawPhone.replace(/\D/g,""),email=String(fd.get("email")||"").trim().toLowerCase();if(/[a-zA-Z]/.test(rawPhone)||!/^\d{7,15}$/.test(phone)){showToast("Official phone number must contain only numbers (7\u201315 digits).","error");return}if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){showToast("Please enter a valid school email address.","error");return}try{const response=await fetch("/api/portal-schools",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({schoolId:id,schoolName:String(fd.get("name")||"").trim().toUpperCase(),address:String(fd.get("address")||"").trim(),phone,email,principalName:String(fd.get("principalName")||"").trim(),principalLoginId:String(fd.get("principalId")||"").trim(),principalPassword:String(fd.get("principalPassword")||""),databaseId:String(fd.get("databaseId")||"default")})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to register school.");const dataResponse=await fetch("/api/portal-data",{cache:"no-store"});dataResponse.ok&&(state.db=(await dataResponse.json()).data),await loadAdminPlatformData(!0),e.target.reset(),showToast(isSub?"School submitted for approval.":"School added and activated.","success"),state.adminTab=isSub?"my_submissions":"schools",render()}catch(error){showToast(error.message||"Unable to register school.","error")}}async function handleCreateAdmin(e,targetRole){e.preventDefault();const fd=new FormData(e.target),loginId=String(fd.get("id")||"").trim();try{const response=await fetch("/api/portal-accounts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({loginId,displayName:String(fd.get("name")||"").trim(),password:String(fd.get("password")||""),role:targetRole==="main"?"main_admin":"sub_admin",managerLoginId:targetRole==="sub"?String(fd.get("parentMainId")||"").trim():null})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to create admin account.");const dataResponse=await fetch("/api/portal-data",{cache:"no-store"});dataResponse.ok&&(state.db=(await dataResponse.json()).data),await loadAdminPlatformData(!0),e.target.reset(),showToast(`${targetRole==="main"?"Main":"Sub"} admin account created.`,"success"),render()}catch(error){showToast(error.message||"Unable to create admin account.","error")}}async function handleCreateSubByMain(e){e.preventDefault();const fd=new FormData(e.target);try{const response=await fetch("/api/portal-accounts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({loginId:String(fd.get("id")||"").trim(),displayName:String(fd.get("name")||"").trim(),password:String(fd.get("password")||""),role:"sub_admin"})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to create sub-admin account.");const dataResponse=await fetch("/api/portal-data",{cache:"no-store"});dataResponse.ok&&(state.db=(await dataResponse.json()).data),await loadAdminPlatformData(!0),e.target.reset(),showToast("Sub-admin account created.","success"),render()}catch(error){showToast(error.message||"Unable to create sub-admin account.","error")}}function openEditAdminModal(adminId){const adm=state.db.admins.find(a=>a.id===adminId);adm&&openModal(`
        <div class="p-6">
          <h3 class="text-lg font-extrabold text-slate-900 mb-4">Edit Admin (${escapeHtml(adm.id)})</h3>
          <form onsubmit="saveEditAdmin(event, '${escapeHtml(adm.id)}')" class="space-y-4">
            <div class="floating-group">
              <label class="floating-label">Admin Name</label>
              <input id="edit-adm-name" type="text" required value="${escapeHtml(adm.name)}" class="floating-input text-sm" />
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100">Cancel</button>
              <button type="submit" class="px-5 py-2.5 rounded-xl bg-brand text-white text-xs font-bold">Save Changes</button>
            </div>
          </form>
        </div>
      `)}async function saveEditAdmin(e,adminId){if(e.preventDefault(),!!state.db.admins.find(a=>a.id===adminId))try{const response=await fetch("/api/portal-accounts",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"rename",loginId:adminId,displayName:document.getElementById("edit-adm-name").value.trim()})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to update account.");const dataResponse=await fetch("/api/portal-data",{cache:"no-store"});dataResponse.ok&&(state.db=(await dataResponse.json()).data),await loadAdminPlatformData(!0),closeModal(),showToast("Admin profile updated.","success"),render()}catch(error){showToast(error.message||"Unable to update account.","error")}}function deleteAdminPrompt(adminId){const adm=state.db.admins.find(a=>a.id===adminId);adm&&confirmDeleteModal({entityType:adm.role==="main"?"Main Admin":"Sub Admin",entityName:`${adm.name} (${adm.id})`,requiredId:adm.id,onConfirm:async()=>{try{const response=await fetch(`/api/portal-accounts?loginId=${encodeURIComponent(adminId)}`,{method:"DELETE"}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to deactivate account.");const dataResponse=await fetch("/api/portal-data",{cache:"no-store"});dataResponse.ok&&(state.db=(await dataResponse.json()).data),window.__adminPlatform.chatPeerId===adminId&&(window.__adminPlatform.chatPeerId=null),await loadAdminPlatformData(!0),showToast(`Admin "${adminId}" deactivated.`,"success"),render()}catch(error){showToast(error.message||"Unable to deactivate account.","error")}}})}function openRequiredPasswordChange(){openModal(`
        <div class="p-6">
          <div class="w-12 h-12 rounded-2xl bg-blue-50 text-brand flex items-center justify-center mb-4">
            <i data-lucide="shield-check" class="w-6 h-6"></i>
          </div>
          <h2 class="text-lg font-extrabold text-slate-900">Create your password</h2>
          <p class="text-sm text-slate-600 mt-1 mb-5">For account security, set a new password before continuing.</p>
          <form onsubmit="updateOwnPassword(event)" class="space-y-4">
            <div class="floating-group">
              <label class="floating-label" for="required-new-password">New password</label>
              <input id="required-new-password" name="newPassword" type="password" minlength="4" autocomplete="new-password" required class="floating-input" />
            </div>
            <div class="floating-group">
              <label class="floating-label" for="required-confirm-password">Confirm password</label>
              <input id="required-confirm-password" name="confirmPassword" type="password" minlength="4" autocomplete="new-password" required class="floating-input" />
            </div>
            <button type="submit" class="w-full bg-brand hover:bg-brand-hover text-white font-bold text-sm py-3 rounded-xl shadow-btn">Save password and continue</button>
          </form>
        </div>
      `),refreshLucideIcons()}async function updateOwnPassword(e){e.preventDefault();const form=new FormData(e.target),hasCurrent=form.has("currentPassword"),currentPass=String(form.get("currentPassword")||""),newPass=String(form.get("newPassword")||""),confirmPass=form.get("confirmPassword");if(hasCurrent&&!currentPass){showToast("Enter your current password.","error");return}if(confirmPass!==null&&newPass!==confirmPass){showToast("The passwords do not match.","error");return}try{const response=await fetch("/api/portal-auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"change-password",...hasCurrent?{currentPassword:currentPass}:{},password:newPass})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to change password.");if(e.target.reset(),state.session?.mustChangePassword){const authResponse=await fetch("/api/portal-auth",{cache:"no-store"}),authResult=await authResponse.json(),dataResponse=await fetch("/api/portal-data",{cache:"no-store"}),dataResult=await dataResponse.json();if(!authResponse.ok||!dataResponse.ok)throw new Error(dataResult.error||"Unable to load your portal.");state.session=createClientSession(authResult.account),state.db=dataResult.data,await loadServices(),state.verifiedSchoolId=authResult.account.schoolId||null,state.screen=["main","sub"].includes(state.session.role)?"admin_portal":"portal",state.replaceUrl=!0,closeModal(!0),render(),state.screen==="portal"&&typeof fxEnsurePortalHistoryGuard=="function"&&fxEnsurePortalHistoryGuard()}showToast("Password updated securely.","success")}catch(error){showToast(error.message||"Unable to change password.","error")}}function handleAdminPasswordChange(e){updateOwnPassword(e)}function fxProfilePasswordStrip(description="Reset your login password."){const s=state.session||{};return s.inspectedStudentAdm||s.inspectedProfile?'<div class="bg-white rounded-2xl px-4 py-3 border border-slate-200/70 shadow-soft flex items-center gap-2 text-[11px] font-semibold text-amber-800"><i data-lucide="lock" class="w-3.5 h-3.5 shrink-0"></i>Read-only preview: password reset is disabled.</div>':`<div class="bg-white rounded-2xl px-4 py-3 border border-slate-200/80 shadow-soft flex items-center justify-between gap-3">
        <div class="min-w-0">
          <h2 class="text-sm font-extrabold text-slate-900">Login Password</h2>
          <p class="text-[11px] text-slate-500">${escapeHtml(description)}</p>
        </div>
        <button type="button" onclick="fxOpenOwnPasswordModal()" class="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-extrabold transition shadow-sm">
          <i data-lucide="key-round" class="w-3.5 h-3.5"></i>Reset Password
        </button>
      </div>`}async function logout(){try{await fetch("/api/portal-auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"logout"})})}finally{window.__esLoginToastSent=!1,window.__adminPlatform.loaded=!1,window.__adminPlatform.secureUnlocked=!1,window.__adminPlatform.securePass="",window.__adminPlatform.adminMessages=[],window.__adminPlatform.adminNotifications=[],window.__adminPlatform.chatPeerId=null,window.__adminPlatform.notifOpen=!1,state.session=null,state.assignments=[],state.assignmentsLoaded=!1,state.verifiedSchoolId=null,state.selectedSchoolId=null,state.drawerOpen=!1,state.notificationsOpen=!1,state.screen="verify",state.db=emptyDatabase();const response=await fetch("/api/portal-data",{cache:"no-store"});response.ok&&(state.db=(await response.json()).data),showToast("Logged out successfully.","info"),render()}}async function switchPortalAccountType(accountType){if(["faculty","student"].includes(accountType)){closeModal();try{if(!(await fetch("/api/portal-auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"logout"})})).ok)throw new Error("Unable to sign out of the current portal.");state.session=null,state.assignments=[],state.assignmentsLoaded=!1,state.verifiedSchoolId=null,state.preferredLoginTab=accountType,state.loginTab=accountType,state.drawerOpen=!1,state.notificationsOpen=!1,state.screen="verify",state.db=emptyDatabase();const dataResponse=await fetch("/api/portal-data",{cache:"no-store"});dataResponse.ok&&(state.db=(await dataResponse.json()).data),render()}catch(error){state.session||render(),showToast(error instanceof Error?error.message:"Unable to switch portals.","error")}}}function getSchoolClasses(schoolId){return state.db.classes.filter(c=>c.schoolId===schoolId)}function getSchoolStudents(schoolId){return state.db.students.filter(s=>s.schoolId===schoolId)}function getSchoolTeachers(schoolId){return state.db.teachers.filter(t=>t.schoolId===schoolId)}function getSchoolLectures(schoolId){return state.db.lectures.filter(l=>l.schoolId===schoolId)}function getSubjectsForClass(classId){const cls=state.db.classes.find(c=>c.id===classId);return cls&&Array.isArray(cls.subjects)&&cls.subjects.length>0?cls.subjects:[]}function calculateGradeFromPercentage(pct){return pct>=88?"O":pct>=78?"A+":pct>=68?"A":pct>=58?"B+":pct>=48?"B":pct>=40?"C":"F"}function calculateSubjectStats(student,subjectCode){const subMap=student.subjectAttendance&&student.subjectAttendance[subjectCode]||{};let attended=0,totalHeld=0;Object.values(subMap).forEach(status=>{status==="present"?(attended++,totalHeld++):status==="absent"&&totalHeld++});const percentage=totalHeld>0?String(Math.round(attended/totalHeld*100)):"0";return{attended,totalHeld,percentage:parseFloat(percentage),percentageStr:percentage}}function calculateStudentAttendanceStats(student){let attendedCount=0,totalEvaluated=0;const dailyAttendance=calculateSubjectStats(student,"DAILY");dailyAttendance.totalHeld?(attendedCount=dailyAttendance.attended,totalEvaluated=dailyAttendance.totalHeld):getSubjectsForClass(student.classId).forEach(sub=>{const st=calculateSubjectStats(student,sub.code);attendedCount+=st.attended,totalEvaluated+=st.totalHeld});const pctNum=totalEvaluated>0?attendedCount/totalEvaluated*100:0,percentage=String(Math.round(pctNum)),targetThreshold=pctNum<60?60:75;let classesNeeded=0;if(pctNum<targetThreshold&&totalEvaluated>0){const targetRatio=targetThreshold/100;classesNeeded=Math.max(1,Math.ceil((targetRatio*totalEvaluated-attendedCount)/(1-targetRatio)))}return{attendedCount,totalEvaluated,pctNum,percentage,targetThreshold,classesNeeded}}function getVisibleNoticesForSession(){const{role,userId,schoolId,inspectedStudentAdm,inspectedProfile}=state.session,schoolNotices=state.db.notices.filter(n=>n.schoolId===schoolId);if(role==="student"||!!inspectedStudentAdm||inspectedProfile?.role==="student"){const adm=inspectedStudentAdm||(inspectedProfile?.role==="student"?inspectedProfile.id:userId),stu=state.db.students.find(s=>s.schoolId===schoolId&&s.adm===adm),stuClassId=stu?stu.classId:"";return schoolNotices.filter(n=>!n.targetAudience||n.targetAudience==="ALL"||n.targetAudience===stuClassId)}return schoolNotices}function getAudienceLabel(targetAudience){if(!targetAudience||targetAudience==="ALL")return"Whole School";const cls=state.db.classes.find(c=>c.id===targetAudience);return cls?`${cls.name} (${cls.section})`:"Specific Class"}function getUnreadNoticeCount(){return getVisibleNoticesForSession().filter(n=>n.unread).length}function markAllNoticesRead(){let changed=!1;getVisibleNoticesForSession().forEach(n=>{n.unread&&(n.unread=!1,changed=!0)}),changed&&saveDB()}function navigatePortal(view,replaceOnly=!1){(state.session?.inspectedStudentAdm?"student":state.session?.inspectedProfile?.role||state.session?.role)==="teacher"&&typeof fxIsTeacherLocked=="function"&&fxIsTeacherLocked()&&view!=="dashboard"&&view!=="messages"&&(showToast("Profile locked. Only Console chat with Principal is available.","error","teacher-locked"),view="dashboard");const prevView=state.session?state.session.activeView:null;if(view==="ledger"&&typeof FX<"u"&&(FX.preserveFeeHistory||(FX.feeHistory=!1),FX.preserveFeeHistory=!1),state.session.activeView=view,view==="notices"&&markAllNoticesRead(),state.drawerOpen=!1,state.notificationsOpen=!1,state.replaceUrl=!!replaceOnly,render(),["dashboard","fees","attendance","ledger","receipt-tools","teacher-fees","principal-fees","receipt-verification"].includes(view)&&typeof syncPortalRealtime=="function"&&syncPortalRealtime(),prevView!==view){const scroller=document.getElementById("portal-main-scroll");scroller&&scroller.scrollTo({top:0,behavior:"smooth"})}}function toggleDrawer(open){const next=typeof open=="boolean"?open:!state.drawerOpen;state.drawerOpen=next,next&&typeof fxPushOverlayHistory=="function"&&fxPushOverlayHistory("drawer"),!next&&typeof fxClearOverlayHistory=="function"&&fxClearOverlayHistory(),render()}function fxTogglePortalMenu(){if(window.innerWidth>=1024){const zone=document.getElementById("es-desktop-nav-zone");state.drawerOpen?(state.drawerOpen=!1,zone&&zone.classList.remove("is-hover-open","is-drawer-open"),render()):zone&&zone.classList.contains("is-hover-open")?zone.classList.remove("is-hover-open"):(state.drawerOpen=!0,zone&&zone.classList.add("is-drawer-open"),render());return}toggleDrawer(!state.drawerOpen)}function toggleNotifications(open){const next=typeof open=="boolean"?open:!state.notificationsOpen;state.notificationsOpen=next,next&&typeof fxPushOverlayHistory=="function"&&fxPushOverlayHistory("notifications"),!next&&typeof fxClearOverlayHistory=="function"&&fxClearOverlayHistory(),render(),next&&typeof loadExtras=="function"&&loadExtras().then(()=>render(!0,!0)).catch(()=>{})}function inspectPortalProfile(targetRole,targetId,targetName){closeModal(!0);const normalizedRole=String(targetRole||"").toLowerCase();if(!["student","teacher","librarian","accountant"].includes(normalizedRole)||!targetId)return;typeof fxClearAllModuleSubViews=="function"&&fxClearAllModuleSubViews(),state.drawerOpen=!1,state.notificationsOpen=!1,state.session.inspectedStudentAdm=normalizedRole==="student"?targetId:null,state.session.inspectedProfile={role:normalizedRole,id:targetId,name:targetName||targetId},state.session.activeView="dashboard",render();const scroller=document.getElementById("portal-main-scroll");scroller&&scroller.scrollTo({top:0,behavior:"smooth"}),showToast(`Viewing live ${{student:"Student",teacher:"Teacher",librarian:"Librarian",accountant:"Accountant"}[normalizedRole]||"User"} Portal: ${targetName||targetId}`,"info")}function exitProfileInspection(){const baseRole=state.session?.role==="teacher"?"Teacher":"Principal";state.session.inspectedStudentAdm=null,state.session.inspectedProfile=null,state.session.activeView="dashboard",render(),showToast(`Returned to ${baseRole} Portal`,"info")}function inspectStudentPortal(adm){const stu=state.db.students.find(s=>s.schoolId===state.session?.schoolId&&s.adm===adm);inspectPortalProfile("student",adm,stu?stu.name:adm)}function exitStudentInspection(){exitProfileInspection()}function renderPostLoginPortal(){const{role,userId,schoolId,inspectedStudentAdm,inspectedProfile,activeView}=state.session,school=state.db.schools.find(s=>s.id===schoolId);if(!school)return logout();const effectiveRole=inspectedStudentAdm?"student":inspectedProfile?.role||role,effectiveUserId=inspectedStudentAdm||(inspectedProfile?inspectedProfile.id:userId),isStudentMode=effectiveRole==="student",unreadCount=getUnreadNoticeCount(),visibleNotices=getVisibleNoticesForSession(),rawNotes=typeof extras<"u"&&Array.isArray(extras.notifications)?extras.notifications:[],seenNoteKinds=new Set,personalNotes=rawNotes.filter(n=>{if(!n)return!1;const key=n.kind==="chat"?`chat:${n.threadKey||n.id}`:n.kind==="subscription_reminder"?`sub:${n.month||n.id}`:String(n.title||"Alert").trim().toLowerCase();return seenNoteKinds.has(key)?!1:(seenNoteKinds.add(key),!0)});let displayName="",displaySub="",initials="",avatarPhotoUrl="";if(effectiveRole==="principal")displayName=school.principalName,displaySub=`Principal \u2022 ${school.id}`,initials=school.principalName.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase(),avatarPhotoUrl=school.principalPhotoUrl||typeof extras<"u"&&extras?.principalPhotoUrl||"";else if(effectiveRole==="teacher"){const teacher=state.db.teachers.find(t=>t.schoolId===school.id&&t.id===effectiveUserId);if(!teacher&&!inspectedProfile)return logout();displayName=teacher?teacher.name:inspectedProfile?.name||effectiveUserId,displaySub=`Faculty (${effectiveUserId}) \u2022 ${school.id}`,initials=displayName.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase()}else if(effectiveRole==="librarian"||effectiveRole==="accountant")displayName=(inspectedProfile&&inspectedProfile.role===effectiveRole?inspectedProfile.name:"")||state.session.displayName||effectiveUserId,displaySub=`${effectiveRole==="librarian"?"Librarian":"Accountant"} (${effectiveUserId}) \u2022 ${school.id}`,initials=displayName.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase();else{const stu=state.db.students.find(s=>s.schoolId===school.id&&s.adm===effectiveUserId);if(!stu&&!inspectedStudentAdm&&!inspectedProfile)return logout();displayName=stu?stu.name:inspectedProfile?.name||effectiveUserId,displaySub=`ADM: ${effectiveUserId} \u2022 ${stu?stu.studentClass:"Student"}`,initials=(stu?.initials||displayName.slice(0,2)).toUpperCase(),avatarPhotoUrl=stu?.photoUrl||""}const inspectedStudent=inspectedStudentAdm?state.db.students.find(s=>s.schoolId===school.id&&s.adm===inspectedStudentAdm):null,isInspecting=!!(inspectedStudent||inspectedProfile),inspectLabel=inspectedStudent?`Student: ${escapeHtml(inspectedStudent.name)} (${escapeHtml(inspectedStudent.adm)})`:inspectedProfile?`${escapeHtml(inspectedProfile.role.charAt(0).toUpperCase()+inspectedProfile.role.slice(1))}: ${escapeHtml(displayName)} (${escapeHtml(inspectedProfile.id)})`:"",isLockedTeacher=typeof fxIsCurrentProfileLocked=="function"?fxIsCurrentProfileLocked():effectiveRole==="teacher"&&typeof fxIsTeacherLocked=="function"&&fxIsTeacherLocked(),inspectLockBtn=(()=>{if(!isInspecting||role!=="principal")return"";if(inspectedStudent||inspectedProfile?.role==="student"){const targetAdm=inspectedStudent?.adm||inspectedProfile?.id,locked=!!(inspectedStudent||state.db.students.find(s=>s.schoolId===school.id&&s.adm===targetAdm))?.locked;return`<button type="button" onclick="fxToggleStudentLock('${escapeHtml(targetAdm)}', ${locked?"false":"true"})" class="shrink-0 px-2.5 py-1 rounded-lg font-bold text-[11px] transition flex items-center gap-1 ${locked?"bg-emerald-500 hover:bg-emerald-600 text-white":"bg-rose-500/90 hover:bg-rose-600 text-white"}" title="${locked?"Unlock Student Profile":"Lock Student Profile"}"><i data-lucide="${locked?"lock-open":"lock"}" class="w-3 h-3"></i> ${locked?"Unlock":"Lock"}</button>`}if(inspectedProfile?.role==="teacher"){const locked=!!state.db.teachers.find(t=>t.schoolId===school.id&&t.id===inspectedProfile.id)?.locked;return`<button type="button" onclick="fxToggleTeacherLock('${escapeHtml(inspectedProfile.id)}', ${locked?"false":"true"})" class="shrink-0 px-2.5 py-1 rounded-lg font-bold text-[11px] transition flex items-center gap-1 ${locked?"bg-emerald-500 hover:bg-emerald-600 text-white":"bg-rose-500/90 hover:bg-rose-600 text-white"}" title="${locked?"Unlock Teacher Profile":"Lock Teacher Profile"}"><i data-lucide="${locked?"lock-open":"lock"}" class="w-3 h-3"></i> ${locked?"Unlock":"Lock"}</button>`}if(inspectedProfile&&(inspectedProfile.role==="accountant"||inspectedProfile.role==="librarian")){const locked=typeof fxIsStaffProLocked=="function"&&fxIsStaffProLocked(inspectedProfile.id);return`<button type="button" onclick="fxToggleStaffProLock('${escapeHtml(inspectedProfile.id)}', ${locked?"false":"true"})" class="shrink-0 px-2.5 py-1 rounded-lg font-bold text-[11px] transition flex items-center gap-1 ${locked?"bg-emerald-500 hover:bg-emerald-600 text-white":"bg-rose-500/90 hover:bg-rose-600 text-white"}" title="${locked?"Unlock Staff Profile":"Lock Staff Profile"}"><i data-lucide="${locked?"lock-open":"lock"}" class="w-3 h-3"></i> ${locked?"Unlock":"Lock"}</button>`}return""})(),sidebarAvatarHtml=avatarPhotoUrl?`<img src="${escapeHtml(avatarPhotoUrl)}" alt="${escapeHtml(displayName)}" class="w-11 h-11 rounded-2xl object-cover border-2 border-white/30 bg-white shrink-0" onerror="this.outerHTML='<div class=\\'w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center font-extrabold text-base\\'>${escapeHtml(initials)}</div>'">`:`<div class="w-11 h-11 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center font-extrabold text-base shrink-0">${escapeHtml(initials)}</div>`,railAvatarHtml=avatarPhotoUrl?`<img src="${escapeHtml(avatarPhotoUrl)}" alt="${escapeHtml(displayName)}" class="w-10 h-10 rounded-xl object-cover border border-teal-900/15 bg-white shrink-0" onerror="this.outerHTML='<div class=\\'w-10 h-10 rounded-xl bg-[#0e4f57] text-white flex items-center justify-center font-extrabold text-xs\\'>${escapeHtml(initials)}</div>'">`:`<div class="w-10 h-10 rounded-xl bg-[#0e4f57] text-white flex items-center justify-center font-extrabold text-xs shrink-0">${escapeHtml(initials)}</div>`;return`
        <div class="h-[100dvh] w-full flex flex-col es-stage">
          <!-- Responsive Full-Screen App Shell -->
          <div class="relative w-full h-[100dvh] min-h-0 max-h-[100dvh] es-phone flex flex-col lg:flex-row overflow-hidden">

            <!-- Slide-Over Left Navigation Drawer Backdrop (Mobile & Tablet) -->
            ${state.drawerOpen?`
              <div onclick="toggleDrawer(false)" class="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px] z-40 lg:hidden transition-opacity"></div>
            `:""}

            <!-- Mobile/Tablet Slide-Over Drawer -->
            <aside class="lg:hidden fixed top-0 left-0 z-50 h-full w-[285px] bg-white shadow-2xl transform transition-transform duration-300 ease-out flex flex-col justify-between overflow-y-auto no-scrollbar ${state.drawerOpen?"translate-x-0":"-translate-x-full"}">
              <div>
                <div class="p-5 es-drawer-head text-white">
                  <div class="flex items-center justify-between mb-3">
                    ${sidebarAvatarHtml}
                    <button onclick="toggleDrawer(false)" class="p-2 rounded-xl hover:bg-white/10 text-slate-300" aria-label="Close menu">
                      <i data-lucide="x" class="w-5 h-5"></i>
                    </button>
                  </div>
                  <h2 class="font-extrabold text-base truncate">${escapeHtml(displayName)}</h2>
                  <p class="text-xs text-slate-300 mt-0.5 truncate">${escapeHtml(displaySub)}</p>
                  <p class="text-[10px] font-bold uppercase tracking-wider text-indigo-300 mt-1.5 truncate">${escapeHtml(school.name)}</p>
                </div>
                <nav class="p-3 space-y-1">${renderDrawerNav(isStudentMode,effectiveRole,activeView,unreadCount)}</nav>
              </div>
              <div class="p-4 border-t border-slate-100 space-y-2">
                ${isInspecting?`
                  <button onclick="exitProfileInspection()" class="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition">
                    <i data-lucide="arrow-left" class="w-4 h-4"></i> Return to ${role==="teacher"?"Teacher":"Principal"}
                  </button>
                `:""}
                <button onclick="logout()" class="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold transition">
                  <i data-lucide="log-out" class="w-4 h-4"></i> Logout Session
                </button>
              </div>
            </aside>

            <!-- Desktop Left Icon Rail + Hover-to-Expand Full Side Menu -->
            <div id="es-desktop-nav-zone" class="es-desktop-nav-zone ${state.drawerOpen?"is-drawer-open":""}" onmouseleave="this.classList.remove('is-hover-open')">
              <div class="es-icon-rail" aria-label="Quick navigation bar">
                <button type="button" onclick="navigatePortal('profile')" title="${escapeHtml(displayName)}" aria-label="${escapeHtml(displayName)} profile" class="shrink-0 rounded-xl focus:outline-none">
                  ${railAvatarHtml}
                </button>
                <nav class="es-icon-rail__list" aria-label="Feature shortcuts">
                  ${typeof renderDesktopIconRail=="function"?renderDesktopIconRail(isStudentMode,effectiveRole,activeView,unreadCount):""}
                </nav>
                <div class="flex flex-col items-center gap-1.5 pt-2 border-t border-[color:var(--es-line)] w-full shrink-0">
                  ${isInspecting?`
                    <button type="button" onclick="exitProfileInspection()" title="Return to ${role==="teacher"?"Teacher":"Principal"}" aria-label="Return to ${role==="teacher"?"Teacher":"Principal"}" class="es-rail-btn text-teal-700 hover:bg-teal-50">
                      <i data-lucide="arrow-left" class="w-[19px] h-[19px]"></i>
                    </button>
                  `:""}
                  <button type="button" onclick="logout()" title="Logout Session" aria-label="Logout Session" class="es-rail-btn text-rose-600 hover:bg-rose-50 hover:text-rose-700">
                    <i data-lucide="log-out" class="w-[19px] h-[19px]"></i>
                  </button>
                </div>
              </div>

              <!-- Hover-Revealed Full Side Menu (Desktop) -->
              <aside class="es-hover-drawer no-scrollbar ${state.drawerOpen?"es-hover-drawer--open":""}" aria-label="Full navigation menu">
                <div>
                  <div class="p-5 es-drawer-head text-white">
                    <div class="flex items-center justify-between mb-3">
                      ${sidebarAvatarHtml}
                      <span class="px-2 py-0.5 rounded-lg bg-white/15 text-[10px] font-bold uppercase tracking-wider text-teal-100">${escapeHtml(effectiveRole)}</span>
                    </div>
                    <h2 class="font-extrabold text-base truncate">${escapeHtml(displayName)}</h2>
                    <p class="text-xs text-slate-300 mt-0.5 truncate">${escapeHtml(displaySub)}</p>
                    <p class="text-[10px] font-bold uppercase tracking-wider text-indigo-300 mt-1.5 truncate">${escapeHtml(school.name)}</p>
                  </div>
                  <nav class="p-3 space-y-1">${renderDrawerNav(isStudentMode,effectiveRole,activeView,unreadCount)}</nav>
                </div>
                <div class="p-4 border-t border-slate-100 space-y-2">
                  ${isInspecting?`
                    <button onclick="exitProfileInspection()" class="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition">
                      <i data-lucide="arrow-left" class="w-4 h-4"></i> Return to ${role==="teacher"?"Teacher":"Principal"}
                    </button>
                  `:""}
                  <button onclick="logout()" class="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold transition">
                    <i data-lucide="log-out" class="w-4 h-4"></i> Logout Session
                  </button>
                </div>
              </aside>
            </div>

            <!-- Main Content Column -->
            <div class="relative flex-1 min-w-0 flex flex-col h-full overflow-hidden">
              <!-- Principal / Teacher Inspection Banner -->
              ${isInspecting?`
                <div class="bg-indigo-950 text-white px-4 py-2.5 flex items-center justify-between gap-2 text-xs z-30 shrink-0">
                  <div class="flex items-center gap-2 truncate min-w-0">
                    <span class="w-2 h-2 rounded-full bg-amber-400 animate-pulse shrink-0"></span>
                    <span class="truncate">Viewing live ${inspectLabel}</span>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    ${inspectLockBtn}
                    <button onclick="exitProfileInspection()" class="shrink-0 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-bold text-[11px] transition flex items-center gap-1">
                      <i data-lucide="arrow-left" class="w-3 h-3"></i> Return to ${role==="teacher"?"Teacher":"Principal"}
                    </button>
                  </div>
                </div>
              `:""}

              <!-- Notifications Popover -->
              ${!isLockedTeacher&&state.notificationsOpen?`
                <section role="dialog" aria-modal="true" aria-labelledby="portal-notifications-title" class="absolute inset-0 z-30 bg-white flex flex-col p-5 sm:p-6 animate-in">
                  <div class="flex items-center justify-between pb-4 border-b border-slate-100 shrink-0">
                    <div class="flex items-center gap-2">
                      <h3 id="portal-notifications-title" class="font-extrabold text-lg text-slate-800">Notifications</h3>
                      <span class="px-2 py-0.5 text-[10px] font-bold rounded-full ${unreadCount>0?"bg-rose-100 text-rose-600":"bg-emerald-100 text-emerald-700"}">
                        ${unreadCount>0?`${unreadCount} New`:"All Read"}
                      </span>
                    </div>
                    <div class="flex items-center gap-2">
                      <button onclick="markAllNoticesRead(); toggleNotifications(false)" class="text-[11px] font-bold text-indigo-600 hover:underline">Mark all read</button>
                      <button type="button" onclick="toggleNotifications(false)" aria-label="Close notifications" class="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition">
                        <i data-lucide="x" class="w-5 h-5"></i>
                      </button>
                    </div>
                  </div>
                  <div class="divide-y divide-slate-100 flex-1 overflow-y-auto no-scrollbar py-2">
                    ${personalNotes.length===0&&visibleNotices.length===0?'<p class="py-8 text-center text-sm text-slate-400">No notifications available.</p>':""}
                    ${personalNotes.slice(0,25).map(n=>{const isChatNote=n.kind==="chat",isSubReminder=n.kind==="subscription_reminder",isAbsentNote=n.actionView==="attendance"||n.title==="Attendance Alert"||/marked absent/i.test(String(n.body||"")),rowClick=isChatNote?`fxOpenChatNotification('${escapeHtml(n.id)}')`:`openPersonalNotificationModal('${escapeHtml(n.id)}')`,metaLabel=isChatNote?"Chat Message \u2022 Clears when opened":isSubReminder?"Monthly Subscription Reminder":"Personal Alert";return`
                      <div onclick="${rowClick}" class="py-2.5 flex items-start gap-2.5 cursor-pointer hover:bg-slate-50 rounded-xl px-1.5 transition">
                        <span class="w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.read?"bg-slate-200":"bg-rose-500"}"></span>
                        <div class="min-w-0 flex-1">
                          <p class="text-xs font-bold text-slate-800 truncate">${escapeHtml(n.title||"Alert")}</p>
                          <p class="text-[11px] text-slate-600 line-clamp-2 mt-0.5">${escapeHtml(n.body||"")}</p>
                          ${isChatNote?`<button type="button" onclick="event.stopPropagation(); fxOpenChatNotification('${escapeHtml(n.id)}')" class="mt-2 inline-flex items-center px-2.5 py-1 rounded-lg bg-[#0e4f57] text-white text-[11px] font-bold hover:bg-teal-900 transition">Open Chat</button>`:""}
                          ${isSubReminder?`<button type="button" onclick="event.stopPropagation(); toggleNotifications(false); navigatePortal('principal-subscription')" class="mt-2 inline-flex items-center px-2.5 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold hover:bg-amber-700 transition">View Subscription</button>`:""}
                          ${isAbsentNote?`<button type="button" onclick="event.stopPropagation(); markAllNoticesRead(); toggleNotifications(false); navigatePortal('attendance')" class="mt-2 inline-flex items-center px-2.5 py-1 rounded-lg bg-teal-600 text-white text-[11px] font-bold hover:bg-teal-700 transition">View Attendance</button>`:""}
                          <span class="block text-[10px] text-slate-400 mt-1">${escapeHtml(n.date||"")} &bull; ${metaLabel}</span>
                        </div>
                      </div>
                    `}).join("")}
                    ${visibleNotices.map(n=>`
                      <div onclick="openNoticeDetailModal(${escapeHtml(JSON.stringify(String(n.id)))})" class="py-2.5 flex items-start gap-2.5 cursor-pointer hover:bg-slate-50 rounded-xl px-1.5 transition">
                        <span class="w-2 h-2 rounded-full mt-1.5 shrink-0 ${n.unread?"bg-rose-500":"bg-slate-200"}"></span>
                        <div class="min-w-0 flex-1">
                          <p class="text-xs font-bold text-slate-800 truncate">${escapeHtml(n.title)}</p>
                          <p class="text-[11px] text-slate-500 line-clamp-1 mt-0.5">${escapeHtml(n.body)}</p>
                          <span class="text-[10px] text-slate-400">${escapeHtml(n.date)} \u2022 ${escapeHtml(getAudienceLabel(n.targetAudience))}</span>
                        </div>
                      </div>
                    `).join("")}
                  </div>
                  <button onclick="navigatePortal('notices')" class="w-full mt-3 py-3 text-center text-sm font-bold text-indigo-600 hover:bg-indigo-50 rounded-xl transition shrink-0">
                    Open Notices Board
                  </button>
                </section>
              `:""}

              <!-- Top Header Bar -->
              <header class="sticky top-0 z-20 es-header px-5 lg:px-7 py-3 flex items-center justify-between shrink-0">
                <button onclick="fxTogglePortalMenu()" onmouseenter="const z=document.getElementById('es-desktop-nav-zone');if(z&&window.innerWidth>=1024)z.classList.add('is-hover-open')" class="p-2 -ml-2 rounded-xl hover:bg-white/60 active:scale-95 transition text-[color:var(--es-teal-900)]" aria-label="Open Menu" title="Hover or click for side menu">
                  <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="7" x2="21" y2="7"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="17" x2="21" y2="17"></line></svg>
                </button>
                <button onclick="if(typeof fxClearAllModuleSubViews==='function')fxClearAllModuleSubViews();navigatePortal('dashboard')" class="es-logo focus:outline-none" title="Portal Home" aria-label="${escapeHtml(getBrandName())} home">
                  ${getBrandLogoUrl()?`<img src="${escapeHtml(getBrandLogoUrl())}" alt="${escapeHtml(getBrandName())}" class="w-9 h-9 rounded-full object-cover bg-white border border-teal-900/15 shrink-0" />`:`<span class="es-logo__mark" aria-hidden="true">${escapeHtml(getBrandName().charAt(0).toLowerCase())}</span>`}
                  <span class="text-left"><span class="es-logo__name">${escapeHtml(getBrandName())}</span><span class="es-logo__school">${escapeHtml(school.name)}</span></span>
                </button>
                <div class="flex items-center gap-1.5 -mr-1.5 shrink-0">
                  ${isLockedTeacher?'<span class="px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-[11px] font-extrabold inline-flex items-center gap-1"><i data-lucide="lock" class="w-3 h-3"></i>Locked</span>':`<button onclick="toggleNotifications()" class="relative p-2 rounded-xl hover:bg-white/60 active:scale-95 transition text-[color:var(--es-teal-900)]" aria-label="Notifications" title="Notifications">
                    <i data-lucide="bell" class="w-6 h-6"></i>
                    ${unreadCount>0?'<span class="absolute top-1.5 right-1.5 w-3 h-3 rounded-full bg-rose-500 ring-2 ring-[#d6f0ee]"></span>':""}
                  </button>`}
                  ${typeof fxRenderHeaderProfileButton=="function"?fxRenderHeaderProfileButton(school):""}
                </div>
              </header>

              <!-- Main Scrollable Viewport -->
              <main id="portal-main-scroll" onmouseenter="const z=document.getElementById('es-desktop-nav-zone');if(z)z.classList.remove('is-hover-open')" class="flex-1 overflow-y-auto no-scrollbar px-4 sm:px-6 lg:px-8 pt-4 lg:pt-6 pb-24 lg:pb-8">
                <div class="w-full max-w-none space-y-5">
                  ${renderSubTabs(isStudentMode,effectiveRole,activeView)}
                  ${renderPortalActiveView(school)}
                </div>
              </main>

              <!-- Bottom Navigation Bar (Mobile & Tablet) -->
              ${renderPortalBottomNav(isStudentMode,effectiveRole,activeView,unreadCount)}
            </div>
          </div>
        </div>
      `}function renderPortalActiveView(school){const{role,userId,inspectedStudentAdm,inspectedProfile,activeView}=state.session,effectiveRole=inspectedStudentAdm?"student":inspectedProfile?.role||role,effectiveUserId=inspectedStudentAdm||(inspectedProfile?inspectedProfile.id:userId);if(effectiveRole==="student"){const student=state.db.students.find(s=>s.schoolId===school.id&&s.adm===effectiveUserId);if(!student)return"";switch(activeView){case"assignments":return renderStudentAssignmentsView(school,student);case"attendance":return renderStudentAttendanceView(school,student);case"subject-calendar":return renderSubjectMonthlyCalendarView(school,student);case"timetable":return renderStudentTimetableView(school,student);case"results":return renderStudentResultsView(student);case"fees":return renderStudentFeesView(school,student);case"library":return renderStudentLibraryView(student);case"notices":return renderNoticesBoardView(school);case"messages":return renderClassMessagesView(school);case"profile":return renderStudentProfileView(school,student);default:return renderStudentDashboardView(school,student)}}if(effectiveRole==="teacher"){const teacher=state.db.teachers.find(t=>t.schoolId===school.id&&t.id===effectiveUserId);if(!teacher)return"";switch(activeView){case"teacher-assignments":return renderTeacherAssignmentsView(school,teacher);case"teacher-lectures":return renderTeacherLecturesView(school,teacher);case"teacher-attendance":return renderTeacherAttendanceView(school,teacher);case"teacher-students":return renderTeacherStudentsView(school,teacher);case"teacher-results":return renderTeacherResultsView(school,teacher);case"notices":return renderNoticesBoardView(school);case"messages":return renderClassMessagesView(school);case"settings":return renderTeacherSettingsView(school,teacher);default:return renderTeacherDashboardView(school,teacher)}}if(effectiveRole==="librarian"||effectiveRole==="accountant")return activeView==="settings"?renderServiceSettings():activeView==="notices"?renderNoticesBoardView(school):activeView==="dashboard"?effectiveRole==="librarian"?renderLibrarianDashboard(school):renderAccountantDashboard(school):renderServiceDashboard(effectiveRole);if(effectiveRole==="principal")switch(activeView){case"principal-staff":return renderPrincipalTeachersView(school);case"principal-classes":return renderPrincipalClassesView(school);case"class-students":return renderPrincipalClassStudentsView(school);case"principal-teachers":return renderPrincipalTeachersView(school);case"principal-fees":return renderPrincipalFeesView(school);case"principal-subscription":return typeof renderPrincipalSubscriptionView=="function"?renderPrincipalSubscriptionView(school):"";case"notices":return renderNoticesBoardView(school);case"messages":return renderClassMessagesView(school);case"settings":return renderPrincipalSettingsView(school);default:return renderPrincipalDashboardView(school)}return""}function openSubjectCalendar(subjectCode){state.session.selectedSubjectCode=subjectCode,state.session.activeView="subject-calendar",render()}function changeSubjectCalendarMonth(delta){let m=state.session.calendarMonth+delta,y=state.session.calendarYear;m<0&&(m=11,y--),m>11&&(m=0,y++),state.session.calendarMonth=m,state.session.calendarYear=y,render(),typeof fxRevealCalendarIfPartial=="function"&&requestAnimationFrame(()=>fxRevealCalendarIfPartial("es-student-attendance-calendar"))}function renderStudentAttendanceView(school,student){const{shortTimestamp}=getLiveTimeInfo(),attStats=calculateStudentAttendanceStats(student),isBelow75=attStats.pctNum<75,subjects=[{code:"DAILY",name:"Daily Attendance",faculty:"Class teacher"}];return`
        <div class="space-y-4 animate-in">
          <div class="flex items-center justify-between">
            <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white px-3.5 py-2 rounded-full border border-slate-200/80 shadow-soft transition">
              <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Back to Dashboard
            </button>
            <span class="text-[11px] italic text-slate-400 font-medium">As on ${shortTimestamp}</span>
          </div>

          <div class="bg-sageCard rounded-[26px] p-5 flex items-center justify-between shadow-soft">
            <div>
              <span class="text-[11px] font-extrabold uppercase tracking-wider text-sageIcon">OVERALL ATTENDANCE</span>
              <h1 class="text-[32px] leading-tight font-extrabold text-slate-900 mt-1 tracking-tight">${attStats.percentage}%</h1>
              <p class="text-xs font-medium text-slate-600 mt-1">${attStats.attendedCount} / ${attStats.totalEvaluated} Total Classes Attended</p>
            </div>
            <div class="w-14 h-14 rounded-2xl bg-sageIcon text-white flex items-center justify-center shadow-sm shrink-0">
              <i data-lucide="calendar-check-2" class="w-7 h-7"></i>
            </div>
          </div>

          ${isBelow75?`
            <div class="bg-[#FFFBEB] border border-[#FDE68A] rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-[#92400E] leading-relaxed">
              <i data-lucide="info" class="w-4 h-4 text-[#D97706] shrink-0 mt-0.5"></i>
              <p>Your current aggregate is below the <strong>75%</strong> institutional threshold. Attend the next <strong>${attStats.classesNeeded} consecutive classes</strong> to reach ${attStats.targetThreshold}%.</p>
            </div>
          `:`
            <div class="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-start gap-2.5 text-xs text-emerald-800 leading-relaxed">
              <i data-lucide="check-circle-2" class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"></i>
              <p>Great standing! Your aggregate attendance is above the <strong>75%</strong> institutional requirement.</p>
            </div>
          `}

          <div class="space-y-3 pt-1">
            <div class="flex items-center justify-between px-0.5">
              <h2 class="text-xs font-extrabold uppercase tracking-wider text-slate-500">DAILY ATTENDANCE</h2>
              <span class="text-[11px] font-bold text-indigo-600">Tap to view the calendar</span>
            </div>

            ${subjects.map(sub=>{const st=calculateSubjectStats(student,sub.code),barColor=st.percentage>=75?"bg-emerald-500":st.percentage>=54?"bg-amber-500":"bg-rose-500",barWidth=Math.min(100,Math.max(4,st.percentage));return`
                <button onclick="openSubjectCalendar('${escapeHtml(sub.code)}')" class="w-full bg-white rounded-3xl p-4 border border-slate-200/80 shadow-soft hover:border-sageIcon/70 active:scale-[0.99] transition text-left group">
                  <div class="flex items-start justify-between gap-2">
                    <div>
                      <span class="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-[10px] font-extrabold text-slate-600">${escapeHtml(sub.code)}</span>
                      <h3 class="text-sm font-extrabold text-slate-900 mt-1.5 group-hover:text-indigo-900 transition">${escapeHtml(sub.name)}</h3>
                      <p class="text-[11px] text-slate-400 font-medium mt-0.5">${escapeHtml(sub.faculty)}</p>
                    </div>
                    <div class="text-right shrink-0 flex items-center gap-1">
                      <span class="text-sm font-extrabold text-slate-900">${st.percentageStr}%</span>
                      <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform"></i>
                    </div>
                  </div>

                  <div class="w-full h-2 bg-slate-100 rounded-full overflow-hidden mt-3">
                    <div class="h-full rounded-full ${barColor} transition-all duration-300" style="width: ${barWidth}%"></div>
                  </div>

                  <div class="flex items-center justify-between text-[11px] text-slate-500 font-medium mt-2.5">
                    <span>Attended: <strong class="text-slate-800">${st.attended}</strong></span>
                    <span>Total Held: <strong class="text-slate-800">${st.totalHeld}</strong></span>
                  </div>
                </button>
              `}).join("")}
          </div>
        </div>
      `}function renderSubjectMonthlyCalendarView(school,student){const classSubjects=getSubjectsForClass(student.classId),subCode=state.session.selectedSubjectCode||"DAILY",subject=subCode==="DAILY"?{code:"DAILY",name:"Daily Attendance",faculty:"Class teacher"}:classSubjects.find(s=>s.code===subCode);if(!subject)return renderStudentAttendanceView(school,student);const subAttendanceMap=student.subjectAttendance&&student.subjectAttendance[subject.code]||{},overallSubStats=calculateSubjectStats(student,subject.code),{dateStr:todayStr}=getLiveTimeInfo(),year=state.session.calendarYear,month=state.session.calendarMonth,monthName=new Date(year,month,1).toLocaleDateString("en-US",{month:"long",year:"numeric"}),firstDayOfWeek=new Date(year,month,1).getDay(),daysInMonth=new Date(year,month+1,0).getDate();let monthPresent=0,monthAbsent=0,calendarCells="";for(let i=0;i<firstDayOfWeek;i++)calendarCells+='<div class="h-11"></div>';for(let day=1;day<=daysInMonth;day++){const dObj=new Date(year,month,day),dStr=toLocalDateStr(dObj),isSunday=dObj.getDay()===0,isToday=dStr===todayStr,status=subAttendanceMap[dStr]||null;status==="present"?monthPresent++:status==="absent"&&monthAbsent++;let cellClass="bg-white border border-slate-100 text-slate-600 font-semibold",statusIndicator="";status==="present"?(cellClass="bg-white border-2 border-emerald-500 text-emerald-700 font-extrabold",statusIndicator='<span class="text-[8px] font-extrabold uppercase tracking-tighter text-emerald-600">P</span>'):status==="absent"?(cellClass="bg-white border-2 border-rose-500 text-rose-600 font-extrabold",statusIndicator='<span class="text-[8px] font-extrabold uppercase tracking-tighter text-rose-600">A</span>'):isSunday&&(cellClass="bg-slate-50/60 border border-transparent text-slate-300 font-medium"),isToday&&!status?cellClass="bg-white border-2 border-indigo-600 text-indigo-700 font-extrabold":isToday&&status&&(cellClass+=" ring-2 ring-indigo-500/40 ring-offset-1"),calendarCells+=`
          <div class="h-11 rounded-xl flex flex-col items-center justify-center text-xs transition ${cellClass}">
            <span>${day}</span>
            ${statusIndicator}
          </div>
        `}const monthTotal=monthPresent+monthAbsent,monthPct=monthTotal>0?String(Math.round(monthPresent/monthTotal*100)):"0";return`
        <div class="space-y-4 animate-in">
          <div class="flex items-center justify-between">
            <button onclick="navigatePortal('attendance')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-white px-3.5 py-2 rounded-full border border-slate-200/80 shadow-soft">
              <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Attendance
            </button>
            <span class="px-2.5 py-1 rounded-full bg-sageCard text-sageIcon text-[11px] font-extrabold">${escapeHtml(subject.code)}</span>
          </div>

          <div class="bg-sageCard rounded-3xl p-4 flex items-center justify-between">
            <div class="min-w-0 pr-2">
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-sageIcon">Daily Attendance Calendar</span>
              <h1 class="text-base font-extrabold text-slate-900 mt-0.5 leading-snug">${escapeHtml(subject.name)}</h1>
              <p class="text-xs text-slate-600 mt-0.5">${escapeHtml(subject.faculty)} \u2022 Overall: <strong>${overallSubStats.percentageStr}%</strong></p>
            </div>
            <div class="w-12 h-12 rounded-2xl bg-sageIcon text-white flex items-center justify-center font-extrabold text-sm shrink-0 shadow">
              ${monthPct}%
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2.5 text-center">
            <div class="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-soft">
              <span class="text-base font-extrabold text-emerald-600">${monthPresent}</span>
              <span class="text-[10px] font-bold uppercase text-slate-400 block mt-0.5">Present</span>
            </div>
            <div class="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-soft">
              <span class="text-base font-extrabold text-rose-600">${monthAbsent}</span>
              <span class="text-[10px] font-bold uppercase text-slate-400 block mt-0.5">Absent</span>
            </div>
            <div class="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-soft">
              <span class="text-base font-extrabold text-slate-900">${monthTotal}</span>
              <span class="text-[10px] font-bold uppercase text-slate-400 block mt-0.5">Classes Held</span>
            </div>
          </div>

          <div id="es-student-attendance-calendar" class="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-soft">
            <div class="flex items-center justify-between mb-3">
              <button onclick="changeSubjectCalendarMonth(-1)" class="p-2 rounded-xl hover:bg-slate-100 text-slate-600">
                <i data-lucide="chevron-left" class="w-4 h-4"></i>
              </button>
              <h2 class="text-sm font-extrabold text-slate-900">${monthName}</h2>
              <button onclick="changeSubjectCalendarMonth(1)" class="p-2 rounded-xl hover:bg-slate-100 text-slate-600">
                <i data-lucide="chevron-right" class="w-4 h-4"></i>
              </button>
            </div>

            <div class="grid grid-cols-7 text-center text-[10px] font-extrabold uppercase text-slate-400 mb-2">
              <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
            </div>

            <div class="grid grid-cols-7 gap-1.5">
              ${calendarCells}
            </div>

            <div class="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-center gap-4 text-[10px] font-semibold text-slate-500">
              <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-md bg-white border-2 border-emerald-500"></span> Present</span>
              <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-md bg-white border-2 border-rose-500"></span> Absent</span>
              <span class="flex items-center gap-1.5"><span class="w-3 h-3 rounded-md bg-white border-2 border-indigo-600"></span> Today</span>
            </div>
          </div>
        </div>
      `}function renderStudentTimetableView(school,student){const classLectures=state.db.lectures.filter(l=>l.schoolId===school.id&&l.classId===student.classId);return`
        <div class="space-y-4 animate-in">
          <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
            <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Dashboard
          </button>

          <div class="bg-indigo-950 text-white rounded-3xl p-5">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-300">Class Schedule \u2022 ${escapeHtml(student.studentClass)}</span>
            <h1 class="text-lg font-extrabold mt-0.5">Weekly Lecture Timetable</h1>
            <p class="text-xs text-slate-300 mt-1">${classLectures.length} Scheduled Lectures</p>
          </div>

          <div class="space-y-2.5">
            ${classLectures.length===0?`
              <div class="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 border border-slate-200/70">No lectures scheduled for this class yet.</div>
            `:classLectures.map(lec=>`
              <div class="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-soft flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded-md bg-sageCard text-sageIcon text-[10px] font-extrabold">${escapeHtml(lec.day)}</span>
                    <span class="text-[11px] font-bold text-slate-500">${formatTime12h(lec.start24)} - ${formatTime12h(lec.end24)}</span>
                  </div>
                  <h3 class="text-sm font-extrabold text-slate-900 mt-1.5 truncate">${escapeHtml(lec.name)}</h3>
                  <p class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(lec.code)} \u2022 ${escapeHtml(lec.faculty)} \u2022 ${escapeHtml(lec.room)}</p>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      `}function openExamDetailModal(adm,examId){const student=state.db.students.find(s=>s.schoolId===state.session.schoolId&&s.adm===adm);if(!student)return;const exam=student.exams.find(e=>e.id===examId);if(!exam)return;const totalMax=exam.subjects.reduce((acc,s)=>acc+s.max,0),totalObt=exam.subjects.reduce((acc,s)=>acc+s.obtained,0),pct=totalMax>0?String(Math.round(totalObt/totalMax*100)):"0";openModal(`
        <div class="p-5 flex flex-col max-h-[85vh]">
          <div class="flex items-start justify-between pb-3 border-b border-slate-100">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-lavenderCard text-lavenderIcon">${escapeHtml(exam.type)}</span>
              <h3 class="text-base font-extrabold text-slate-900 mt-1.5">${escapeHtml(exam.title)}</h3>
              <p class="text-xs text-slate-500 mt-0.5">Held on ${escapeHtml(exam.date)} \u2022 ${escapeHtml(student.name)}</p>
            </div>
            <button onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>
          <div class="overflow-y-auto no-scrollbar py-3 space-y-3 flex-1">
            <div class="grid grid-cols-3 gap-2 bg-lavenderCard/60 p-3 rounded-2xl text-center">
              <div>
                <span class="text-[10px] font-bold uppercase text-slate-500 block">Total Marks</span>
                <span class="text-sm font-extrabold text-slate-900">${totalObt} / ${totalMax}</span>
              </div>
              <div>
                <span class="text-[10px] font-bold uppercase text-slate-500 block">Percentage</span>
                <span class="text-sm font-extrabold text-lavenderIcon">${pct}%</span>
              </div>
              <div>
                <span class="text-[10px] font-bold uppercase text-slate-500 block">Subjects</span>
                <span class="text-sm font-extrabold text-slate-900">${exam.subjects.length}</span>
              </div>
            </div>
            <div class="divide-y divide-slate-100 border border-slate-100 rounded-2xl overflow-hidden">
              ${exam.subjects.map(sub=>`
                <div class="p-3 flex items-center justify-between gap-2 bg-white">
                  <div class="min-w-0">
                    <span class="text-[10px] font-extrabold text-lavenderIcon">${escapeHtml(sub.code)}</span>
                    <p class="text-xs font-bold text-slate-800 truncate">${escapeHtml(sub.name)}</p>
                  </div>
                  <div class="flex items-center gap-2.5 shrink-0">
                    <span class="text-xs font-extrabold text-slate-800">${sub.obtained}<span class="text-slate-400 font-medium">/${sub.max}</span></span>
                    <span class="w-7 h-7 rounded-lg bg-lavenderCard text-lavenderIcon font-extrabold text-xs flex items-center justify-center">${escapeHtml(sub.grade)}</span>
                  </div>
                </div>
              `).join("")}
            </div>
          </div>
        </div>
      `)}function renderStudentResultsView(student){return`
        <div class="space-y-4 animate-in">
          <div class="flex items-center justify-between">
            <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
              <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Dashboard
            </button>
            <span class="text-xs font-bold text-lavenderIcon">Tap any test for marks</span>
          </div>

          <div class="bg-lavenderCard rounded-3xl p-5 flex items-center justify-between">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-lavenderIcon">Academic Assessments</span>
              <h1 class="text-xl font-extrabold text-slate-900 mt-0.5">Exam & Test Results</h1>
              <p class="text-xs text-slate-600 mt-1">Mid-Terms, Monthly Tests & Finals</p>
            </div>
            <div class="w-12 h-12 rounded-2xl bg-lavenderIcon text-white flex items-center justify-center shadow">
              <i data-lucide="award" class="w-6 h-6"></i>
            </div>
          </div>

          <div class="space-y-2.5">
            ${(student.exams||[]).map(exam=>{const totalMax=exam.subjects.reduce((a,s)=>a+s.max,0),totalObt=exam.subjects.reduce((a,s)=>a+s.obtained,0),pct=totalMax>0?String(Math.round(totalObt/totalMax*100)):"0";return`
                <button onclick="openExamDetailModal('${escapeHtml(student.adm)}', '${escapeHtml(exam.id)}')" class="w-full bg-white rounded-2xl p-4 border border-slate-200/80 shadow-soft hover:border-lavenderIcon/50 active:scale-[0.99] transition flex items-center justify-between gap-3 text-left group">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-xl bg-lavenderCard text-lavenderIcon flex items-center justify-center shrink-0 font-extrabold text-xs">
                      ${pct}%
                    </div>
                    <div class="min-w-0">
                      <span class="text-[10px] font-extrabold uppercase tracking-wider text-lavenderIcon">${escapeHtml(exam.type)}</span>
                      <h3 class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(exam.title)}</h3>
                      <p class="text-[11px] text-slate-400 mt-0.5">${escapeHtml(exam.date)} \u2022 ${totalObt}/${totalMax} Marks</p>
                    </div>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span class="px-2 py-1 rounded-lg bg-slate-100 text-[11px] font-bold text-slate-700">${totalObt}/${totalMax}</span>
                    <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform"></i>
                  </div>
                </button>
              `}).join("")}
          </div>
        </div>
      `}function renderStudentFeesView(school,student){if(typeof renderStudentServiceFees=="function")return`<div class="space-y-4 animate-in">
          <button type="button" onclick="navigatePortal('dashboard')" class="es-chip"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Dashboard</button>
          <section class="es-card p-4 flex items-center justify-between gap-3"><div class="min-w-0"><h1 class="text-[17px] font-extrabold text-[color:var(--es-ink)]">Fees &amp; Payments</h1><p class="text-[12px] text-[color:var(--es-ink-soft)] mt-0.5">${escapeHtml(student.name)} &bull; ${escapeHtml(student.studentClass||"Student")} &bull; ADM ${escapeHtml(student.adm)}</p></div><span class="es-stat__icon"><i data-lucide="wallet" class="w-5 h-5"></i></span></section>
          ${renderStudentServiceFees(student)}
        </div>`;const dueAmount=String(student.dueAmount||"INR 0").trim();return`<div class="space-y-4 animate-in">
        <button type="button" onclick="navigatePortal('dashboard')" class="es-chip"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Dashboard</button>
        <section class="es-card p-5 space-y-2">
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-teal-700">Student account</span>
          <h1 class="text-xl font-extrabold text-slate-900">Fees &amp; Payments</h1>
          <p class="text-xs text-slate-600">${escapeHtml(student.name)} &bull; ${escapeHtml(student.studentClass||"Student")} &bull; ADM ${escapeHtml(student.adm)}</p>
          <p class="text-sm font-extrabold text-teal-800 pt-2">Current due: ${escapeHtml(dueAmount)}</p>
        </section>
      </div>`}function renderStudentProfileView(school,student){const cls=state.db.classes.find(c=>c.id===student.classId);return`
        <div class="space-y-4 animate-in">
          <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
            <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Dashboard
          </button>

          <div class="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-5 shadow-lg">
            <div class="flex items-center gap-4">
              <div class="relative shrink-0">
                <img src="${escapeHtml(student.photoUrl)}" alt="${escapeHtml(student.name)}" onerror="this.src='https://placehold.co/120x120/4f46e5/ffffff?text=${escapeHtml(student.initials||"ST")}'" class="w-16 h-16 rounded-2xl object-cover border-2 border-white/25">
                ${!state.session.inspectedStudentAdm&&!state.session.inspectedProfile?`<label class="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-xl bg-teal-500 hover:bg-teal-400 text-white flex items-center justify-center shadow-md cursor-pointer border-2 border-slate-900" title="Upload profile photo">
                  <i data-lucide="camera" class="w-3.5 h-3.5"></i>
                  <input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" class="sr-only" onchange="fxUploadStudentOwnPhoto(this)">
                </label>`:""}
              </div>
              <div class="min-w-0">
                <div class="mb-1 flex items-center gap-2"><img src="/school-logo.png" alt="${escapeHtml(school.name)} logo" class="h-7 w-7 rounded-lg bg-white object-contain p-0.5"><span class="truncate text-xs font-bold text-slate-200">${escapeHtml(school.name)} \xB7 ${escapeHtml(school.id)}</span></div>
                <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">Active Student</span>
                <h1 class="text-lg font-extrabold mt-1 truncate">${escapeHtml(student.name)}</h1>
                ${!state.session.inspectedStudentAdm&&!state.session.inspectedProfile?'<label class="inline-flex items-center gap-1 mt-1 text-[11px] font-bold text-teal-300 hover:text-teal-200 cursor-pointer"><i data-lucide="upload" class="w-3 h-3"></i> Change photo (PNG/JPG)<input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" class="sr-only" onchange="fxUploadStudentOwnPhoto(this)"></label>':""}
              </div>
            </div>
            <div class="mt-4 pt-4 border-t border-white/10 grid grid-cols-3 gap-2 text-xs">
              <div>
                <span class="text-[10px] text-slate-400 block">Admission No</span>
                <span class="font-bold font-mono">${escapeHtml(student.adm)}</span>
              </div>
              <div>
                <span class="text-[10px] text-slate-400 block">Class</span>
                <span class="font-bold">${escapeHtml(student.studentClass)}</span>
              </div>
              <div>
                <span class="text-[10px] text-slate-400 block">Joined On</span>
                <span class="font-bold">${escapeHtml(student.doj)}</span>
              </div>
            </div>
          </div>

          <div class="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-soft space-y-2.5 text-xs">
            <div class="flex justify-between py-1.5 border-b border-slate-100">
              <span class="text-slate-500">Roll No</span>
              <span class="font-bold text-slate-800 font-mono">${escapeHtml(student.rollNo||"Not Assigned")}</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-slate-100">
              <span class="text-slate-500">Class Incharge</span>
              <span class="font-bold text-slate-800">${escapeHtml(cls?cls.classIncharge:"Assigned")}</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-slate-100">
              <span class="text-slate-500">Father's Name</span>
              <span class="font-bold text-slate-800">${escapeHtml(student.fatherName||"Not Provided")}</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-slate-100">
              <span class="text-slate-500">Mother's Name</span>
              <span class="font-bold text-slate-800">${escapeHtml(student.motherName||"Not Provided")}</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-slate-100">
              <span class="text-slate-500">Blood Group</span>
              <span class="font-bold text-slate-800">${escapeHtml(student.bloodGroup||"Not Provided")}</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-slate-100">
              <span class="text-slate-500">Date of Birth</span>
              <span class="font-bold text-slate-800 tabular-nums">${escapeHtml(student.dob||"Not Provided")}</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-slate-100">
              <span class="text-slate-500">Date of Joining</span>
              <span class="font-bold text-slate-800 tabular-nums">${escapeHtml(student.doj||"Not Provided")}</span>
            </div>
            <div class="flex justify-between gap-4 py-1.5 border-b border-slate-100">
              <span class="text-slate-500 shrink-0">Address</span>
              <span class="font-bold text-slate-800 text-right">${escapeHtml(student.address||"Not Provided")}</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-slate-100">
              <span class="text-slate-500">Van Assigned</span>
              <span class="font-bold text-slate-800">${escapeHtml(student.vanAssigned||typeof extras<"u"&&extras?.transport?.[student.adm]?.vanName||"Not Assigned")}</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-slate-100">
              <span class="text-slate-500">Average Attendance</span>
              <span class="font-bold text-emerald-700 tabular-nums">${escapeHtml(student.averageAttendance||`${calculateStudentAttendanceStats(student).percentage}%`)}</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-slate-100">
              <span class="text-slate-500">Average Marks</span>
              <span class="font-bold text-indigo-700 tabular-nums">${escapeHtml(student.averageMarks||"Not Updated")}</span>
            </div>
            <div class="flex justify-between py-1.5 border-b border-slate-100">
              <span class="text-slate-500">Email</span>
              <span class="font-bold text-slate-800">${escapeHtml(student.email||"Not Provided")}</span>
            </div>
            <div class="flex justify-between py-1.5">
              <span class="text-slate-500">Phone</span>
              <span class="font-bold text-slate-800">${escapeHtml(student.phone||"Not Provided")}</span>
            </div>
          </div>

          ${fxProfilePasswordStrip("Reset your student portal password.")}
        </div>
      `}function getTeacherAssignments(){return(Array.isArray(state.assignments)?state.assignments:[]).filter(a=>!a.dueDate||assignmentDaysLeft(a.dueDate)>=-1)}function isHomeworkDone(assignmentId){return!!(typeof extras<"u"&&extras&&extras.homeworkDone&&extras.homeworkDone[assignmentId])}function canStudentToggleHomework(){return state.session?.role==="student"&&!state.session?.inspectedProfile&&!state.session?.inspectedStudentAdm}async function toggleHomeworkDone(assignmentId,keepOpen=!1){if(!canStudentToggleHomework()){showToast("Read-only preview mode.","error");return}const nextDone=!isHomeworkDone(assignmentId);try{const res=await fetch("/api/portal-extras",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"toggle-homework-status",assignmentId,done:nextDone})}),data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||"Unable to update homework status.");typeof extras<"u"&&extras&&((!extras.homeworkDone||typeof extras.homeworkDone!="object")&&(extras.homeworkDone={}),data.done?extras.homeworkDone[assignmentId]=!0:delete extras.homeworkDone[assignmentId]),render(),keepOpen&&openAssignmentDetails(assignmentId,!0),showToast(data.done?"Homework marked as Completed.":"Homework marked as Pending.","success")}catch(err){showToast(err.message||"Unable to update homework status.","error")}}function assignmentDaysLeft(dueDate){const due=new Date(dueDate+"T00:00:00"),today=new Date;return today.setHours(0,0,0,0),Math.round((due-today)/864e5)}function formatDueShort(dueDate){const d=new Date(dueDate+"T00:00:00");return isNaN(d)?dueDate:d.toLocaleDateString("en-GB",{day:"numeric",month:"short"})}function formatHomeworkGroupDate(dateStr){const left=assignmentDaysLeft(dateStr),d=new Date(dateStr+"T00:00:00"),formatted=isNaN(d)?dateStr:d.toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"});return left===0?`Today \u2022 ${formatted}`:left===1?`Tomorrow \u2022 ${formatted}`:left===-1?`Yesterday \u2022 ${formatted}`:formatted}function assignmentSubjectIcon(name){const n=String(name||"").toLowerCase();return/math|algebra|geometry|calc/.test(n)?"calculator":/scien|physic|chem|bio|lab/.test(n)?"flask-conical":/hist|civic|social|geograph/.test(n)?"landmark":/engl|lang|hindi|kannada|liter/.test(n)?"languages":/comput|program|it\b/.test(n)?"laptop":"book-open"}function assignmentDueBadge(a){const left=assignmentDaysLeft(a.dueDate);return left<0?'<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">Past due</span>':left===0?'<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">Due today</span>':left===1?'<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-bold">Due tomorrow</span>':`<span class="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[10px] font-bold">${left} days left</span>`}function renderAssignmentRow(a,canDelete){const isStudent=state.session?.role==="student"&&!canDelete,done=isStudent&&isHomeworkDone(a.id),pubDate=(a.createdAt||"").slice(0,10),statusBadge=isStudent?done?'<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">Completed</span>':'<span class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-extrabold">Pending</span>':"";return`
        <div onclick="openAssignmentDetails('${escapeHtml(a.id)}')" role="button" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openAssignmentDetails('${escapeHtml(a.id)}')}" class="flex items-center gap-3 py-3 border-b border-slate-100 last:border-0 cursor-pointer hover:bg-slate-50/80 -mx-2 px-2 rounded-xl transition">
          <div class="w-11 h-11 rounded-2xl ${done?"bg-emerald-50 text-emerald-700":"bg-teal-50 text-teal-700"} flex items-center justify-center shrink-0">
            <i data-lucide="${done?"check-circle-2":assignmentSubjectIcon(a.subjectName)}" class="w-5 h-5"></i>
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-[11px] font-extrabold text-teal-700">${escapeHtml(a.subjectName)}</span>
              ${statusBadge}
            </div>
            <p class="text-[13px] font-extrabold ${done?"text-slate-500 line-through":"text-slate-800"} truncate mt-0.5">${escapeHtml(a.title)}</p>
            <p class="text-[11px] text-slate-500 truncate">${pubDate?`Published ${escapeHtml(formatDueShort(pubDate))} &bull; `:""}Due ${escapeHtml(formatDueShort(a.dueDate))}${a.teacherName?" &bull; "+escapeHtml(a.teacherName):""}</p>
          </div>
          <div class="flex flex-col items-end gap-1.5 shrink-0">
            <span class="px-2.5 py-1 rounded-lg border border-teal-200 bg-teal-50/70 text-teal-700 text-[11px] font-bold">Open</span>
            ${canDelete?`<button type="button" onclick="event.stopPropagation();deleteAssignment('${escapeHtml(a.id)}')" class="text-[10px] font-bold text-rose-600 hover:underline">Remove</button>`:""}
          </div>
        </div>`}function openAssignmentDetails(id,fromToggle=!1){const a=getTeacherAssignments().find(x=>x.id===id);if(!a)return;const isStudent=state.session?.role==="student",done=isStudent&&isHomeworkDone(a.id),canToggle=canStudentToggleHomework(),pubDate=(a.createdAt||a.dueDate||"").slice(0,10);!fromToggle&&typeof fxPushOverlayHistory=="function"&&fxPushOverlayHistory("assignment"),openModal(`
        <div class="p-5">
          <div class="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-100">
            <button type="button" onclick="portalStepBack()" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl transition">
              <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Back
            </button>
            <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
          <div class="pb-3 border-b border-slate-100">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 text-[10px] font-extrabold">${escapeHtml(a.subjectName)}</span>
              ${isStudent?`<span class="px-2 py-0.5 rounded-full ${done?"bg-emerald-100 text-emerald-700":"bg-amber-100 text-amber-700"} text-[10px] font-extrabold">${done?"Completed":"Pending"}</span>`:""}
            </div>
            <h3 class="text-base font-extrabold text-slate-900 mt-1.5">${escapeHtml(a.title)}</h3>
            <p class="text-[11px] text-slate-500 mt-0.5">By ${escapeHtml(a.teacherName)}${pubDate?` &bull; Published ${escapeHtml(formatDueShort(pubDate))}`:""}</p>
          </div>
          <div class="pt-3 space-y-3">
            <div class="flex items-center gap-2 flex-wrap">
              ${assignmentDueBadge(a)}
              ${pubDate?`<span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">Published ${escapeHtml(formatDueShort(pubDate))}</span>`:""}
              <span class="text-[11px] font-bold text-slate-600">Due ${escapeHtml(formatDueShort(a.dueDate))}</span>
              ${a.maxMarks?`<span class="text-[11px] font-bold text-slate-600">&bull; ${a.maxMarks} marks</span>`:""}
            </div>
            <p class="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">${a.description?escapeHtml(a.description):"No additional instructions were provided."}</p>
            ${a.attachmentUrl?`<a href="${escapeHtml(a.attachmentUrl)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold"><i data-lucide="paperclip" class="w-3.5 h-3.5"></i> Open attachment</a>`:""}
            ${isStudent?`
              <div class="pt-3 border-t border-slate-100 space-y-2">
                <div class="flex items-center justify-between text-[11px] font-bold">
                  <span class="text-slate-500">Status</span>
                  <span class="${done?"text-emerald-700":"text-amber-700"}">${done?"Completed (tap again for Pending)":"Pending (tap below to complete)"}</span>
                </div>
                <button type="button" id="homework-done-toggle-btn" aria-pressed="${done?"true":"false"}" ${canToggle?"":"disabled"} onclick="toggleHomeworkDone('${escapeHtml(a.id)}', true)" class="w-full py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition ${canToggle?done?"bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm":"bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200":"opacity-50 cursor-not-allowed bg-slate-100 text-slate-500"}">
                  <i data-lucide="${done?"check-circle-2":"circle"}" class="w-4 h-4"></i>
                  <span>${done?"Completed \u2713 (Tap for Pending)":"Mark Completed"}</span>
                </button>
              </div>`:""}
          </div>
        </div>`,!0),refreshLucideIcons()}function renderStudentAssignmentsView(school,student){const all=getTeacherAssignments(),filter=state.session.assignmentFilter||"all",classSubjectNames=getSubjectsForClass(student.classId).map(s=>s.name).filter(Boolean),assignedSubjectNames=all.map(a=>a.subjectName).filter(Boolean),subjectNames=[...new Set([...classSubjectNames,...assignedSubjectNames])],activeSubject=state.session.assignmentSubject&&subjectNames.includes(state.session.assignmentSubject)?state.session.assignmentSubject:"all",subjectScoped=activeSubject==="all"?all:all.filter(a=>a.subjectName===activeSubject),pendingCount=subjectScoped.filter(a=>!isHomeworkDone(a.id)).length,completedCount=subjectScoped.filter(a=>isHomeworkDone(a.id)).length,pastCount=subjectScoped.filter(a=>a.dueDate&&assignmentDaysLeft(a.dueDate)<0).length,list=subjectScoped.filter(a=>filter==="pending"?!isHomeworkDone(a.id):filter==="completed"?isHomeworkDone(a.id):filter==="past"?!!(a.dueDate&&assignmentDaysLeft(a.dueDate)<0):!0),todayStr=toLocalDateStr(),groupsMap=new Map;list.forEach(a=>{const d=String(a.dueDate||(a.createdAt?a.createdAt.slice(0,10):todayStr)).slice(0,10);groupsMap.has(d)||groupsMap.set(d,[]),groupsMap.get(d).push(a)});const upcomingDates=[...groupsMap.keys()].filter(d=>d>=todayStr).sort((a,b)=>a.localeCompare(b)),pastDates=[...groupsMap.keys()].filter(d=>d<todayStr).sort((a,b)=>b.localeCompare(a)),orderedDates=[...upcomingDates,...pastDates],subjectTabsHtml=`
        <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Filter homework by subject">
          <button type="button" role="tab" aria-selected="${activeSubject==="all"}" onclick="setAssignmentSubject('all')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition shrink-0 whitespace-nowrap ${activeSubject==="all"?"bg-teal-600 border-teal-600 text-white shadow-sm":"bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}">All Subjects (${all.length})</button>
          ${subjectNames.map(subName=>{const count=all.filter(a=>a.subjectName===subName).length,on=activeSubject===subName;return`<button type="button" role="tab" aria-selected="${on}" onclick="setAssignmentSubject('${escapeHtml(subName)}')" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition shrink-0 whitespace-nowrap ${on?"bg-teal-600 border-teal-600 text-white shadow-sm":"bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}">${escapeHtml(subName)}${count?` (${count})`:""}</button>`}).join("")}
        </div>`,dateSectionsHtml=orderedDates.length?orderedDates.map(dateStr=>{const items=groupsMap.get(dateStr)||[];return`
              <section class="bg-white rounded-2xl border border-slate-200/80 shadow-soft p-4">
                <div class="flex items-center justify-between gap-2 pb-2 mb-1 border-b border-slate-100">
                  <h2 class="text-sm font-extrabold text-slate-800 flex items-center gap-1.5">
                    <i data-lucide="calendar" class="w-4 h-4 text-teal-600"></i>
                    <span>${escapeHtml(formatHomeworkGroupDate(dateStr))}</span>
                  </h2>
                  <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold tabular-nums">${items.length} ${items.length===1?"task":"tasks"}</span>
                </div>
                ${items.map(a=>renderAssignmentRow(a,!1)).join("")}
              </section>`}).join(""):`<section class="bg-white rounded-2xl border border-slate-200/80 shadow-soft p-6 text-center">
            <p class="text-xs font-semibold text-slate-500">${filter==="completed"?"No completed homework yet. Tap any homework item to mark Completed.":filter==="pending"?"No pending homework! Everything is complete.":filter==="past"?"No past homework found.":"No homework assigned yet."}</p>
          </section>`;return`
        <div class="space-y-4 animate-in">
          <button type="button" onclick="portalStepBack()" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
            <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Dashboard
          </button>
          <div class="flex items-start justify-between gap-3 flex-wrap">
            <div class="min-w-0">
              <h1 class="text-[17px] font-extrabold text-slate-900">Homework & Assignments</h1>
              <p class="text-xs text-slate-500 mt-0.5">${escapeHtml(student.studentClass)} &bull; Filter by subject or status &bull; Tap to view &amp; mark Completed</p>
            </div>
            <label class="shrink-0">
              <span class="sr-only">Filter homework status</span>
              <select id="student-homework-status-filter" aria-label="Filter homework" onchange="setAssignmentFilter(this.value)" class="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-extrabold text-slate-700 shadow-soft focus:outline-none focus:ring-2 focus:ring-teal-500">
                <option value="all" ${filter==="all"?"selected":""}>All (${subjectScoped.length})</option>
                <option value="pending" ${filter==="pending"?"selected":""}>Pending (${pendingCount})</option>
                <option value="completed" ${filter==="completed"?"selected":""}>Complete (${completedCount})</option>
                <option value="past" ${filter==="past"?"selected":""}>Past (${pastCount})</option>
              </select>
            </label>
          </div>
          ${subjectTabsHtml}
          ${state.assignmentsLoaded?"":'<p class="text-xs text-slate-400">Loading homework...</p>'}
          ${dateSectionsHtml}
        </div>`}function setAssignmentFilter(status){state.session.assignmentFilter=status||"all",render()}function setAssignmentSubject(subjectName){state.session.assignmentSubject=subjectName||"all",render()}function renderTeacherAssignmentsView(school,teacher){const list=getTeacherAssignments(),cls=getSchoolClasses(school.id).find(c=>c.id===teacher.assignedClassId);return`
        <div class="space-y-4 animate-in">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h1 class="text-[17px] font-extrabold text-slate-900">Homework & Assignments</h1>
              <p class="text-xs text-slate-500 mt-0.5">${cls?escapeHtml(cls.name+" ("+cls.section+")"):"No class assigned"} &bull; visible to students instantly</p>
            </div>
            <button onclick="openPublishAssignmentModal()" class="px-3.5 py-2 rounded-xl bg-teal-600 text-white text-xs font-extrabold flex items-center gap-1 hover:bg-teal-700 shrink-0">
              <i data-lucide="plus" class="w-4 h-4"></i> Publish
            </button>
          </div>
          <section class="bg-white rounded-2xl border border-slate-200/80 shadow-soft p-4">
            ${list.length?list.map(a=>renderAssignmentRow(a,!0)).join(""):'<p class="text-xs text-slate-400 py-4 text-center">You have not published any assignments yet.</p>'}
          </section>
        </div>`}function openPublishAssignmentModal(){const targetTeacherId=state.session?.inspectedProfile?.role==="teacher"?state.session.inspectedProfile.id:state.session.userId,teacher=state.db.teachers.find(t=>t.schoolId===state.session.schoolId&&t.id===targetTeacherId),classes=teacher?getSchoolClasses(state.session.schoolId).filter(item=>item.id===teacher.assignedClassId):[],classId=(classes[0]||{}).id,subjects=classId?getSubjectsForClass(classId):[];if(!subjects.length){showToast("You need an assigned class with subjects before publishing.","error");return}const tomorrow=new Date(Date.now()+864e5).toISOString().slice(0,10);openModal(`
        <div class="p-5">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 class="text-base font-extrabold text-slate-900">Publish Assignment</h3>
            <button onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
          <form onsubmit="submitAssignment(event)" class="pt-3 space-y-3">
            <div>
              <label for="asg-class" class="block text-xs font-bold text-slate-700 mb-1">Class</label>
              <select id="asg-class" required onchange="updateAssignmentSubjects()" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50">
                ${classes.map(item=>`<option value="${escapeHtml(item.id)}" ${item.id===classId?"selected":""}>${escapeHtml(item.name)} (${escapeHtml(item.section||"")})</option>`).join("")}
              </select>
            </div>
            <div>
              <label for="asg-subject" class="block text-xs font-bold text-slate-700 mb-1">Subject</label>
              <select id="asg-subject" required class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50">
                ${subjects.map(s=>`<option value="${escapeHtml(s.code)}">${escapeHtml(s.name)}</option>`).join("")}
              </select>
            </div>
            <div>
              <label for="asg-title" class="block text-xs font-bold text-slate-700 mb-1">Title</label>
              <input id="asg-title" type="text" required maxlength="160" placeholder="e.g., Chapter 5 exercises" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
            </div>
            <div>
              <label for="asg-desc" class="block text-xs font-bold text-slate-700 mb-1">Instructions</label>
              <textarea id="asg-desc" rows="4" maxlength="4000" placeholder="What should students do?" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"></textarea>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="asg-due" class="block text-xs font-bold text-slate-700 mb-1">Due date</label>
                <input id="asg-due" type="date" required value="${tomorrow}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
              </div>
              <div>
                <label for="asg-marks" class="block text-xs font-bold text-slate-700 mb-1">Max marks (optional)</label>
                <input id="asg-marks" type="number" min="1" max="1000" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
              </div>
            </div>
            <div>
              <label for="asg-link" class="block text-xs font-bold text-slate-700 mb-1">Attachment link (optional)</label>
              <input id="asg-link" type="url" placeholder="https://..." class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
            </div>
            <button id="asg-submit" type="submit" class="w-full py-2.5 rounded-xl bg-teal-600 text-white text-xs font-extrabold hover:bg-teal-700">Publish to students</button>
          </form>
        </div>`),refreshLucideIcons()}function updateAssignmentSubjects(){const classId=document.getElementById("asg-class")?.value,select=document.getElementById("asg-subject");if(!select)return;const subjects=getSubjectsForClass(classId);select.innerHTML=subjects.map(subject=>`<option value="${escapeHtml(subject.code)}">${escapeHtml(subject.name)}</option>`).join("")}async function submitAssignment(event){event.preventDefault();const btn=document.getElementById("asg-submit");btn.disabled=!0,btn.textContent="Publishing...";try{const response=await fetch("/api/portal-assignments",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({classId:document.getElementById("asg-class").value,subjectCode:document.getElementById("asg-subject").value,title:document.getElementById("asg-title").value,description:document.getElementById("asg-desc").value,dueDate:document.getElementById("asg-due").value,maxMarks:document.getElementById("asg-marks").value,attachmentUrl:document.getElementById("asg-link").value})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Could not publish the assignment.");state.assignments=[result.assignment,...state.assignments],closeModal(),render(),showToast("Assignment published to students.","success")}catch(e){btn.disabled=!1,btn.textContent="Publish to students",showToast(e.message,"error")}}function deleteAssignment(id){const asg=getTeacherAssignments().find(a=>a.id===id);confirmDeleteModal({entityType:"Assignment",entityName:asg?asg.title:id,requiredId:"DELETE",onConfirm:async()=>{const response=await fetch("/api/portal-assignments?id="+encodeURIComponent(id),{method:"DELETE"}),result=await response.json();if(!response.ok){showToast(result.error||"Could not remove assignment.","error");return}state.assignments=state.assignments.filter(a=>a.id!==id),render(),showToast("Assignment removed.","info")}})}function renderStudentHomeworkPanel(){const upcoming=getTeacherAssignments().filter(a=>assignmentDaysLeft(a.dueDate)>=0).sort((x,y)=>x.dueDate.localeCompare(y.dueDate));return{dueThisWeek:upcoming.filter(a=>assignmentDaysLeft(a.dueDate)<=7).length,upcoming}}function markTeacherSelfAttendance(){if(typeof fxVerifyStaffLocationAttendance=="function"){fxVerifyStaffLocationAttendance(!1);return}showToast("Staff attendance is automatically verified using school campus location.","info")}function renderTeacherLecturesView(school,teacher){const hasClass=!!teacher?.assignedClassId,schoolClasses=getSchoolClasses(school.id),selectedCls=hasClass?schoolClasses.find(c=>c.id===teacher.assignedClassId):null,schoolLectures=getSchoolLectures(school.id).filter(lec=>hasClass&&lec.classId===teacher.assignedClassId||teacher?.id&&lec.teacherId===teacher.id||teacher?.name&&lec.faculty===teacher.name);return`
        <div class="space-y-4 animate-in">
          <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
            <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Teacher Dashboard
          </button>

          <div class="bg-sageCard rounded-3xl p-4 space-y-2">
            <div class="flex items-center justify-between">
              <div>
                <span class="text-[10px] font-extrabold uppercase tracking-wider text-sageIcon">Read-Only Schedule</span>
                <h1 class="text-lg font-extrabold text-slate-900">${selectedCls?`${escapeHtml(selectedCls.name)}${selectedCls.section?` (${escapeHtml(selectedCls.section)})`:""} Timetable`:"Scheduled Lectures"}</h1>
                <p class="text-[11px] text-slate-600 mt-0.5">Timetables are designed exclusively by the Principal &amp; Accountant.</p>
              </div>
              <div class="w-10 h-10 rounded-2xl bg-sageIcon text-white flex items-center justify-center">
                <i data-lucide="clock" class="w-5 h-5"></i>
              </div>
            </div>
          </div>

          <div class="space-y-2.5">
            <h2 class="text-xs font-extrabold uppercase tracking-wider text-slate-500 px-1">Scheduled Lectures (${schoolLectures.length})</h2>
            ${schoolLectures.length?schoolLectures.map(lec=>`
              <div class="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-soft flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded-md bg-sageCard text-sageIcon text-[10px] font-extrabold">${escapeHtml(lec.day)}</span>
                    <span class="text-[11px] font-bold text-slate-600">${formatTime12h(lec.start24)} \u2013 ${formatTime12h(lec.end24)}</span>
                  </div>
                  <h3 class="text-xs font-extrabold text-slate-900 mt-1 truncate">${lec.code?`${escapeHtml(lec.code)}: `:""}${escapeHtml(lec.name)}</h3>
                  <p class="text-[10px] text-slate-400 mt-0.5">${escapeHtml(lec.room)} \u2022 ${escapeHtml(lec.faculty)}</p>
                </div>
              </div>
            `).join(""):'<div class="bg-white rounded-2xl p-5 border border-slate-200/80 text-center text-xs text-slate-500">No lectures scheduled yet. Contact the Principal or Accountant to update the timetable.</div>'}
          </div>
        </div>
      `}function addTeacherLecture(e){e.preventDefault();const effRole=state.session?.inspectedProfile?.role||state.session?.role;if(effRole!=="principal"&&effRole!=="accountant"){showToast("Only the Principal and Accountant can design timetables.","error");return}}function deleteLecturePrompt(lecId){const effRole=state.session?.inspectedProfile?.role||state.session?.role;if(effRole!=="principal"&&effRole!=="accountant"){showToast("Only the Principal and Accountant can modify timetables.","error");return}const lec=state.db.lectures.find(l=>l.id===lecId);lec&&confirmDeleteModal({entityType:"Lecture Slot",entityName:`${lec.name||lec.code} (${lec.day})`,requiredId:lec.id,onConfirm:()=>{state.db.lectures=state.db.lectures.filter(l=>l.id!==lecId),saveDB(),showToast("Lecture slot removed.","success"),render()}})}function renderTeacherAttendanceView(school,teacher){const{dateStr:todayStr}=getLiveTimeInfo(),selectedDate=state.session.selectedCalendarDate||todayStr,isSameDay=selectedDate===todayStr,schoolClasses=getSchoolClasses(school.id),activeCls=schoolClasses.find(c=>c.id===(state.session.selectedClassId||teacher.assignedClassId))||schoolClasses[0],selectedSubCode="DAILY",classStudents=activeCls?getSchoolStudents(school.id).filter(s=>s.classId===activeCls.id):[];return`
        <div class="space-y-4 animate-in">
          <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
            <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Teacher Dashboard
          </button>

          <div class="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-soft space-y-3.5">
            <div class="flex items-center justify-between">
              <div>
                <h1 class="text-base font-extrabold text-slate-900">Daily Attendance Register</h1>
                <p class="text-[11px] text-slate-500">Mark the whole class once per day, then submit to lock the record.</p>
              </div>
              ${isSameDay?`
                <span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">Today (Open)</span>
              `:`
                <span class="px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold flex items-center gap-1"><i data-lucide="lock" class="w-3 h-3"></i> Locked</span>
              `}
            </div>

            ${isSameDay?"":`
              <div class="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold flex items-center gap-2">
                <i data-lucide="lock" class="w-4 h-4 shrink-0"></i>
                <span>Attendance can only be marked on today's date (${todayStr}).</span>
              </div>
            `}

            <div class="divide-y divide-slate-100">
              ${classStudents.length===0?'<p class="py-6 text-center text-xs text-slate-400">No students enrolled in this class.</p>':""}
              ${classStudents.map(stu=>{const currentMark=(stu.subjectAttendance&&stu.subjectAttendance[selectedSubCode]||{})[selectedDate]||null,subStats=calculateSubjectStats(stu,selectedSubCode);return`
                  <div class="py-3 flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5 min-w-0">
                      <img src="${escapeHtml(stu.photoUrl)}" alt="${escapeHtml(stu.name)}" onerror="this.src='https://placehold.co/80x80/4f46e5/ffffff?text=${escapeHtml(stu.initials||"ST")}'" class="w-10 h-10 rounded-xl object-cover shrink-0">
                      <div class="min-w-0">
                        <h4 class="text-xs font-extrabold text-slate-900 truncate">${escapeHtml(stu.name)}</h4>
                        <p class="text-[10px] text-slate-500">ADM: ${escapeHtml(stu.adm)} \u2022 Attendance: <strong>${subStats.percentageStr}%</strong></p>
                      </div>
                    </div>

                    <div class="flex items-center gap-1.5 shrink-0">
                      <button ${isSameDay?"":"disabled"} onclick="markStudentSubjectAttendance('${escapeHtml(stu.adm)}', '${escapeHtml(selectedSubCode)}', 'present')" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition ${isSameDay?currentMark==="present"?"bg-emerald-600 text-white shadow-sm":"bg-emerald-50 text-emerald-700 hover:bg-emerald-100":"opacity-40 cursor-not-allowed bg-slate-100 text-slate-400"}">
                        Present
                      </button>
                      <button ${isSameDay?"":"disabled"} onclick="markStudentSubjectAttendance('${escapeHtml(stu.adm)}', '${escapeHtml(selectedSubCode)}', 'absent')" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition ${isSameDay?currentMark==="absent"?"bg-rose-600 text-white shadow-sm":"bg-rose-50 text-rose-700 hover:bg-rose-100":"opacity-40 cursor-not-allowed bg-slate-100 text-slate-400"}">
                        Absent
                      </button>
                    </div>
                  </div>
                `}).join("")}
            </div>
          </div>
        </div>
      `}function markStudentSubjectAttendance(adm,subjectCode,status){const{dateStr:todayStr}=getLiveTimeInfo();if((state.session.selectedCalendarDate||todayStr)!==todayStr){showToast("Attendance can only be marked on the same day.","error");return}const stu=state.db.students.find(s=>s.schoolId===state.session.schoolId&&s.adm===adm);!stu||!subjectCode||(stu.subjectAttendance||(stu.subjectAttendance={}),stu.subjectAttendance[subjectCode]||(stu.subjectAttendance[subjectCode]={}),stu.subjectAttendance[subjectCode][todayStr]=status,saveDB(),render(),showToast(`${stu.name} marked ${status.toUpperCase()} for ${subjectCode}`,"success"))}function renderTeacherStudentsView(school,teacher){const allSchoolStudents=getSchoolStudents(school.id),schoolStudents=teacher?.assignedClassId?allSchoolStudents.filter(s=>s.classId===teacher.assignedClassId):allSchoolStudents;return`
        <div class="space-y-4 animate-in">
          <button type="button" onclick="portalStepBack()" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
            <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Teacher Dashboard
          </button>

          <div class="bg-lavenderCard rounded-3xl p-4 flex items-center justify-between">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-lavenderIcon">Class Students</span>
              <h1 class="text-lg font-extrabold text-slate-900 mt-0.5">Students Directory (${schoolStudents.length})</h1>
              <p class="text-xs text-slate-600 mt-0.5">Tap any student to fill full details, van, attendance/marks &amp; reset password</p>
            </div>
            <div class="w-11 h-11 rounded-2xl bg-lavenderIcon text-white flex items-center justify-center shadow">
              <i data-lucide="users" class="w-5 h-5"></i>
            </div>
          </div>

          <div class="space-y-2.5">
            ${schoolStudents.map(stu=>{const vanName=stu.vanAssigned||typeof extras<"u"&&extras?.transport?.[stu.adm]?.vanName||"",isPrincipalActor=state.session?.role==="principal";return`
              <div class="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-soft flex items-center justify-between gap-2.5">
                <div onclick="openStudentDetailsModal('${escapeHtml(stu.adm)}')" class="flex items-center gap-3 min-w-0 flex-1 cursor-pointer">
                  <div class="relative shrink-0">
                    <img src="${escapeHtml(stu.photoUrl)}" alt="${escapeHtml(stu.name)}" onerror="this.src='https://placehold.co/100x100/55419d/ffffff?text=${escapeHtml(stu.initials||"ST")}'" class="w-12 h-12 rounded-2xl object-cover ring-2 ring-lavenderIcon/30">
                  </div>
                  <div class="min-w-0">
                    <h3 class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(stu.name)}</h3>
                    <p class="text-[11px] text-slate-500">ADM: <strong class="font-mono text-brand">${escapeHtml(stu.adm)}</strong>${stu.rollNo?` &bull; Roll: <strong class="font-mono">${escapeHtml(stu.rollNo)}</strong>`:""} &bull; ${escapeHtml(stu.studentClass)}</p>
                    <p class="text-[10px] text-slate-500 truncate mt-0.5">${stu.fatherName?`F: ${escapeHtml(stu.fatherName)} &bull; `:""}${stu.bloodGroup?`${escapeHtml(stu.bloodGroup)} &bull; `:""}${vanName?`Van: ${escapeHtml(vanName)}`:`DOJ: ${escapeHtml(stu.doj)}`}</p>
                  </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button type="button" onclick="openEditStudentModal('${escapeHtml(stu.adm)}')" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition" title="Edit Student Details & Password" aria-label="Edit ${escapeHtml(stu.name)}">
                    <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                  </button>
                  ${isPrincipalActor?`<button type="button" onclick="deleteStudentPrompt('${escapeHtml(stu.adm)}')" class="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition" title="Remove Student" aria-label="Delete ${escapeHtml(stu.name)}">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>`:""}
                  <button type="button" onclick="inspectStudentPortal('${escapeHtml(stu.adm)}')" class="p-2 rounded-xl bg-sageCard hover:opacity-90 text-sageIcon transition" title="Open Live Student Portal" aria-label="Open live portal for ${escapeHtml(stu.name)}">
                    <i data-lucide="chevron-right" class="w-4 h-4"></i>
                  </button>
                </div>
              </div>
            `}).join("")}
          </div>
        </div>
      `}async function handleStudentPhotoFileUpload(input,previewImgId,urlInputId){const file=input.files&&input.files[0];if(!file)return;const err=isAllowedImageFile(file);if(err){showToast(err,"error"),input.value="";return}showToast("Uploading photo...","info","stu-photo");try{const fd=new FormData;fd.append("file",file),fd.append("imageOnly","1");const res=await fetch("/api/portal-files",{method:"POST",body:fd}),data=await res.json().catch(()=>({}));if(!res.ok||!data.url)throw new Error(data.error||"Unable to upload photo.");const img=document.getElementById(previewImgId),inp=document.getElementById(urlInputId);img&&(img.src=data.url),inp&&(inp.value=data.url),showToast("Photo uploaded. Click Save to apply.","success","stu-photo")}catch(error){showToast(error.message||"Unable to upload photo.","error","stu-photo")}finally{input.value=""}}function openStudentDetailsModal(adm){const stu=state.db.students.find(s=>s.schoolId===state.session.schoolId&&s.adm===adm);if(!stu)return;const attStats=calculateStudentAttendanceStats(stu),vanName=stu.vanAssigned||typeof extras<"u"&&extras?.transport?.[stu.adm]?.vanName||"",curGender=String(stu.gender||typeof extras<"u"&&extras?.genders?.[stu.adm]||"").trim(),effRole=state.session?.inspectedProfile?.role||state.session?.role,isPrincipal=effRole==="principal",canEdit=isPrincipal||effRole==="accountant"||effRole==="teacher",canLiveView=isPrincipal||effRole==="teacher",locked=!!stu.locked,detailRow=(label,val)=>`
        <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
          <span class="block text-[10px] font-bold uppercase text-slate-400">${escapeHtml(label)}</span>
          <strong class="text-xs text-slate-900 mt-0.5 block break-words">${escapeHtml(val||"\u2014")}</strong>
        </div>`;openModal(`
        <div class="p-5 flex flex-col max-h-[90vh]">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
            <div class="flex items-center gap-3 min-w-0">
              <img src="${escapeHtml(stu.photoUrl)}" alt="${escapeHtml(stu.name)}" onerror="this.src='https://placehold.co/100x100/79a854/ffffff?text=${escapeHtml(stu.initials||"ST")}'" class="w-14 h-14 rounded-2xl object-cover border-2 border-white shadow shrink-0">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sageCard text-sageIcon">Student Profile Details</span>
                  ${locked?'<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white">Locked</span>':'<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Active</span>'}
                </div>
                <h3 class="text-base font-extrabold text-slate-900 mt-0.5 truncate">${escapeHtml(stu.name)}</h3>
                <p class="text-[11px] text-slate-500">ADM <strong class="font-mono text-brand">${escapeHtml(stu.adm)}</strong>${stu.rollNo?` &bull; Roll <strong class="font-mono">${escapeHtml(stu.rollNo)}</strong>`:""} &bull; ${escapeHtml(stu.studentClass||"\u2014")}</p>
              </div>
            </div>
            <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600" aria-label="Close">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>
          <div class="overflow-y-auto no-scrollbar py-3.5 space-y-2.5 flex-1">
            <div class="grid grid-cols-2 gap-2">
              ${detailRow("Father's Name",stu.fatherName)}
              ${detailRow("Mother's Name",stu.motherName)}
              ${detailRow("Gender",curGender?curGender.charAt(0).toUpperCase()+curGender.slice(1):"\u2014")}
              ${detailRow("Blood Group",stu.bloodGroup)}
              ${detailRow("Date of Birth",stu.dob)}
              ${detailRow("Date of Joining",stu.doj)}
              ${detailRow("Phone Number",stu.phone)}
              ${detailRow("Email Address",stu.email)}
              ${detailRow("Van Assigned",vanName||"None")}
              ${detailRow("Attendance",stu.averageAttendance||(attStats.total>0?`${attStats.percentage}% (${attStats.present}/${attStats.total})`:"0% (No records yet)"))}
            </div>
            ${stu.averageMarks?detailRow("Average Marks",stu.averageMarks):""}
            ${detailRow("Home Address",stu.address)}
          </div>
          <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0 flex-wrap">
            <div class="flex items-center gap-1.5 flex-wrap">
              ${isPrincipal?`<button type="button" onclick="fxToggleStudentLock('${escapeHtml(stu.adm)}', ${locked?"false":"true"}).then(() => openStudentDetailsModal('${escapeHtml(stu.adm)}'))" class="px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${locked?"bg-emerald-600 text-white":"bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200"}"><i data-lucide="${locked?"lock-open":"lock"}" class="w-3.5 h-3.5"></i>${locked?"Unlock":"Lock"}</button>`:""}
              ${canEdit?`<button type="button" onclick="closeModal();openEditStudentModal('${escapeHtml(stu.adm)}')" class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5"><i data-lucide="pencil" class="w-3.5 h-3.5"></i>Edit</button>`:""}
              ${canLiveView?`<button type="button" onclick="fxOpenResetPasswordModal('${escapeHtml(stu.adm)}','${escapeHtml(stu.name||stu.adm)}','Student')" class="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold inline-flex items-center gap-1.5"><i data-lucide="key-round" class="w-3.5 h-3.5"></i>Reset Password</button>`:""}
              ${canLiveView?`<button type="button" onclick="closeModal(true);inspectStudentPortal('${escapeHtml(stu.adm)}')" class="px-3 py-2 rounded-xl bg-sageCard hover:opacity-90 text-sageIcon text-xs font-bold inline-flex items-center gap-1.5"><i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>Dashboard</button>`:""}
            </div>
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-brand text-white text-xs font-bold">Close</button>
          </div>
        </div>
      `)}function openTeacherDetailsModal(teacherId){const t=state.db.teachers.find(item=>item.schoolId===state.session.schoolId&&item.id===teacherId);if(!t)return;const cls=state.db.classes.find(c=>c.schoolId===state.session.schoolId&&c.id===t.assignedClassId),initials=String(t.name||"TR").split(/\s+/).filter(Boolean).map(p=>p[0]).join("").toUpperCase().slice(0,2)||"TR",isPrincipal=(state.session?.inspectedProfile?.role||state.session?.role)==="principal",locked=!!t.locked,detailRow=(label,val)=>`
        <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
          <span class="block text-[10px] font-bold uppercase text-slate-400">${escapeHtml(label)}</span>
          <strong class="text-xs text-slate-900 mt-0.5 block break-words">${escapeHtml(val||"\u2014")}</strong>
        </div>`,genderVal=t.gender||typeof extras<"u"&&extras?.genders?.[t.id]||"",genderLabel=genderVal?genderVal.charAt(0).toUpperCase()+genderVal.slice(1):"\u2014";openModal(`
        <div class="p-5 flex flex-col max-h-[88vh]">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-12 h-12 rounded-2xl bg-lavenderIcon text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-sm">${escapeHtml(initials)}</div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-lavenderCard text-lavenderIcon">Faculty Bio-Data</span>
                  ${locked?'<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white">Locked</span>':'<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Active</span>'}
                </div>
                <h3 class="text-base font-extrabold text-slate-900 mt-0.5 truncate">${escapeHtml(t.name)}</h3>
              </div>
            </div>
            <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600" aria-label="Close">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>
          <div class="overflow-y-auto no-scrollbar py-3.5 space-y-2.5 flex-1">
            <div class="grid grid-cols-2 gap-2">
              ${detailRow("Full Name",t.name)}
              ${detailRow("Teacher ID",t.id)}
              ${detailRow("Gender",genderLabel)}
              ${detailRow("Blood Group",t.bloodGroup)}
              ${detailRow("Date of Birth",t.dob)}
              ${detailRow("Date of Joining",t.joinedAt)}
              ${detailRow("Designation",t.designation||"Teacher")}
              ${detailRow("Subject",t.subject)}
              ${detailRow("Assigned Class",cls?`${cls.name}${cls.section?" ("+cls.section+")":""}`:"Not assigned")}
              ${detailRow("Portal Status",locked?"Locked by Principal":"Active")}
              ${detailRow("Phone Number",t.phone)}
              ${detailRow("Email Address",t.email)}
              ${detailRow("Qualification",t.qualification)}
            </div>
            ${detailRow("Home Address",t.address)}
          </div>
          <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0 flex-wrap">
            <div class="flex items-center gap-1.5 flex-wrap">
              ${isPrincipal?`<button type="button" onclick="fxToggleTeacherLock('${escapeHtml(t.id)}', ${locked?"false":"true"}).then(() => openTeacherDetailsModal('${escapeHtml(t.id)}'))" class="px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${locked?"bg-emerald-600 text-white":"bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200"}"><i data-lucide="${locked?"lock-open":"lock"}" class="w-3.5 h-3.5"></i>${locked?"Unlock":"Lock"}</button>`:""}
              ${isPrincipal?`<button type="button" onclick="closeModal();openEditTeacherModal('${escapeHtml(t.id)}')" class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5"><i data-lucide="pencil" class="w-3.5 h-3.5"></i>Edit</button>`:""}
              ${isPrincipal?`<button type="button" onclick="fxOpenResetPasswordModal('${escapeHtml(t.id)}','${escapeHtml(t.name||t.id)}','Teacher')" class="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold inline-flex items-center gap-1.5"><i data-lucide="key-round" class="w-3.5 h-3.5"></i>Reset Password</button>`:""}
              ${isPrincipal?`<button type="button" onclick="closeModal(true);${typeof fxOpenTeacherPreview=="function"?`fxOpenTeacherPreview('${escapeHtml(t.id)}')`:`inspectPortalProfile('teacher','${escapeHtml(t.id)}','${escapeHtml(t.name)}')`}" class="px-3 py-2 rounded-xl bg-sageCard hover:opacity-90 text-sageIcon text-xs font-bold inline-flex items-center gap-1.5"><i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>Dashboard</button>`:""}
            </div>
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-brand text-white text-xs font-bold">Close</button>
          </div>
        </div>
      `)}function openEditStudentModal(adm){const stu=state.db.students.find(s=>s.schoolId===state.session.schoolId&&s.adm===adm);if(!stu)return;const drivers=typeof extras<"u"&&Array.isArray(extras.drivers)?extras.drivers:[],currentVan=stu.vanAssigned||typeof extras<"u"&&extras?.transport?.[stu.adm]?.vanName||"",computedAtt=`${calculateStudentAttendanceStats(stu).percentage}%`,effRole=state.session?.inspectedProfile?.role||state.session?.role,isPrincipal=effRole==="principal",canResetPass=effRole==="principal"||effRole==="teacher",canEditPhoto=effRole==="principal"||effRole==="accountant",curGender=String(stu.gender||typeof extras<"u"&&extras?.genders?.[stu.adm]||"").toLowerCase();openModal(`
        <div class="p-5 flex flex-col max-h-[90vh]">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-lavenderCard text-lavenderIcon">Student Profile Editor</span>
              <h3 class="text-base font-extrabold text-slate-900 mt-1">Edit Details${canResetPass?" &amp; Password":""} (ADM: ${escapeHtml(stu.adm)})</h3>
            </div>
            <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600" aria-label="Close">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>

          <div class="overflow-y-auto no-scrollbar py-3 space-y-4 flex-1">
            <form onsubmit="saveEditedStudentDetails(event, '${escapeHtml(stu.adm)}')" class="space-y-3">
              <div class="flex items-center gap-3.5 bg-slate-50 p-3 rounded-2xl border border-slate-200/70">
                <img id="edit-stu-photo-preview" src="${escapeHtml(stu.photoUrl)}" alt="${escapeHtml(stu.name)}" onerror="this.src='https://placehold.co/100x100/4f46e5/ffffff?text=${escapeHtml(stu.initials||"ST")}'" class="w-16 h-16 rounded-2xl object-cover border-2 border-white shadow shrink-0">
                <div class="flex-1 min-w-0">
                  ${canEditPhoto?`
                    <label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-lavenderIcon text-white text-xs font-bold cursor-pointer hover:opacity-95 shadow-sm">
                      <i data-lucide="upload" class="w-3.5 h-3.5"></i> Upload New Photo (PNG/JPG)
                      <input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" class="hidden" onchange="handleStudentPhotoFileUpload(this, 'edit-stu-photo-preview', 'edit-stu-photo-url')">
                    </label>
                    <p class="text-[10px] text-slate-400 mt-1.5">Only .png, .jpg, or .jpeg files (max 4 MB) or paste URL below</p>
                  `:`
                    <p class="text-xs font-extrabold text-slate-700">Student Profile Photo</p>
                    <p class="text-[11px] text-slate-500 mt-0.5">Teachers cannot upload or modify a student's profile photo. Only the student or school administration can change it.</p>
                  `}
                </div>
              </div>

              ${canEditPhoto?`<div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-photo-url">Photo URL</label>
                <input id="edit-stu-photo-url" type="text" value="${escapeHtml(stu.photoUrl)}" oninput="document.getElementById('edit-stu-photo-preview').src = this.value" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50">
              </div>`:""}

              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-name">Full Name</label>
                  <input id="edit-stu-name" type="text" required maxlength="140" value="${escapeHtml(stu.name)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-roll">Roll No</label>
                  <input id="edit-stu-roll" type="text" maxlength="40" value="${escapeHtml(stu.rollNo||"")}" placeholder="e.g. 12" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold font-mono">
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-father">Father's Name</label>
                  <input id="edit-stu-father" type="text" maxlength="140" value="${escapeHtml(stu.fatherName||"")}" placeholder="Enter father's name" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-mother">Mother's Name</label>
                  <input id="edit-stu-mother" type="text" maxlength="140" value="${escapeHtml(stu.motherName||"")}" placeholder="Enter mother's name" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                </div>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-gender">Gender</label>
                  <select id="edit-stu-gender" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white">
                    <option value="">Select</option>
                    <option value="male" ${curGender==="male"?"selected":""}>Male</option>
                    <option value="female" ${curGender==="female"?"selected":""}>Female</option>
                    <option value="other" ${curGender==="other"?"selected":""}>Other</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-blood">Blood Group</label>
                  <input id="edit-stu-blood" list="es-blood-groups" type="text" maxlength="20" value="${escapeHtml(stu.bloodGroup||"")}" placeholder="e.g. O+" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                  <datalist id="es-blood-groups">
                    <option value="A+"><option value="A-"><option value="B+"><option value="B-">
                    <option value="O+"><option value="O-"><option value="AB+"><option value="AB-">
                  </datalist>
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-dob">Date of Birth</label>
                  <input id="edit-stu-dob" type="date" value="${escapeHtml(stu.dob||"")}" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs">
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-doj">Date of Joining</label>
                  <input id="edit-stu-doj" type="date" required value="${escapeHtml(stu.doj||"")}" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs">
                </div>
              </div>

              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-address">Address</label>
                <textarea id="edit-stu-address" rows="2" maxlength="320" placeholder="Enter home address" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">${escapeHtml(stu.address||"")}</textarea>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-van">Van Assigned</label>
                  <input id="edit-stu-van" list="es-school-vans" type="text" maxlength="140" value="${escapeHtml(currentVan)}" placeholder="Select or type van" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                  <datalist id="es-school-vans">
                    ${drivers.map(d=>`<option value="${escapeHtml(d.vanName||d.vehicle||d.name)}">${escapeHtml(d.name)} (${escapeHtml(d.vehicle||"")})</option>`).join("")}
                  </datalist>
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-avg-att">Average Attendance</label>
                  <input id="edit-stu-avg-att" type="text" maxlength="30" value="${escapeHtml(stu.averageAttendance||"")}" placeholder="Auto: ${escapeHtml(computedAtt)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-avg-marks">Average Marks</label>
                  <input id="edit-stu-avg-marks" type="text" maxlength="30" value="${escapeHtml(stu.averageMarks||"")}" placeholder="e.g. 85% or 425/500" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-email">Email Address</label>
                  <input id="edit-stu-email" type="email" maxlength="160" value="${escapeHtml(stu.email||"")}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1" for="edit-stu-phone">Phone Number</label>
                  <input id="edit-stu-phone" type="tel" inputmode="numeric" maxlength="15" pattern="[0-9]{7,15}" placeholder="9876543210" value="${escapeHtml(String(stu.phone||"").replace(/\D/g,""))}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
                </div>
              </div>

              <div class="pt-2 flex items-center gap-2">
                <button id="edit-stu-save-btn" type="submit" class="flex-1 py-2.5 rounded-xl bg-lavenderIcon text-white text-xs font-bold shadow hover:opacity-95">
                  Save Student Details
                </button>
                ${canResetPass?`<button type="button" onclick="fxOpenResetPasswordModal('${escapeHtml(stu.adm)}','${escapeHtml(stu.name||stu.adm)}','Student')" class="px-3 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold shrink-0">
                  Reset Password
                </button>`:""}
                ${canResetPass?`<button type="button" onclick="inspectStudentPortal('${escapeHtml(stu.adm)}')" class="px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">
                  Portal
                </button>`:""}
                ${isPrincipal?`<button type="button" onclick="closeModal(); deleteStudentPrompt('${escapeHtml(stu.adm)}')" class="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600" title="Delete Student">
                  <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>`:""}
              </div>
            </form>

            ${isPrincipal?`<div class="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-3">
              <div>
                <h4 class="text-xs font-extrabold text-slate-900">Student Profile Lock</h4>
                <p class="text-[11px] text-slate-500">${stu.locked?"Locked \u2014 student can only message Principal.":"Active \u2014 student has full portal access."}</p>
              </div>
              <button type="button" onclick="fxToggleStudentLock('${escapeHtml(stu.adm)}', ${stu.locked?"false":"true"}).then(() => openEditStudentModal('${escapeHtml(stu.adm)}'))" class="px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 ${stu.locked?"bg-emerald-600 text-white":"bg-rose-600 text-white"}">
                ${stu.locked?"Unlock":"Lock"}
              </button>
            </div>`:""}

          </div>
        </div>
      `)}async function saveEditedStudentDetails(e,adm){e.preventDefault();const stu=state.db.students.find(s=>s.schoolId===state.session.schoolId&&s.adm===adm);if(!stu)return;const effRole=state.session?.inspectedProfile?.role||state.session?.role,canEditPhoto=effRole==="principal"||effRole==="accountant",saveBtn=document.getElementById("edit-stu-save-btn"),payload={action:"update-student-profile",adm:stu.adm,name:document.getElementById("edit-stu-name")?.value.trim()||"",rollNo:document.getElementById("edit-stu-roll")?.value.trim()||"",fatherName:document.getElementById("edit-stu-father")?.value.trim()||"",motherName:document.getElementById("edit-stu-mother")?.value.trim()||"",gender:document.getElementById("edit-stu-gender")?.value||"",bloodGroup:document.getElementById("edit-stu-blood")?.value.trim()||"",dob:document.getElementById("edit-stu-dob")?.value||"",doj:document.getElementById("edit-stu-doj")?.value||"",address:document.getElementById("edit-stu-address")?.value.trim()||"",vanAssigned:document.getElementById("edit-stu-van")?.value.trim()||"",averageAttendance:document.getElementById("edit-stu-avg-att")?.value.trim()||"",averageMarks:document.getElementById("edit-stu-avg-marks")?.value.trim()||"",email:(document.getElementById("edit-stu-email")?.value.trim()||"").toLowerCase(),phone:(document.getElementById("edit-stu-phone")?.value.trim()||"").replace(/\D/g,""),...canEditPhoto?{photoUrl:document.getElementById("edit-stu-photo-url")?.value.trim()||""}:{}};if(payload.phone&&!/^\d{7,15}$/.test(payload.phone)){showToast("Phone number must contain only numbers (7\u201315 digits).","error");return}if(payload.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(payload.email)){showToast("Please enter a valid email address.","error");return}const drivers=typeof extras<"u"&&Array.isArray(extras.drivers)?extras.drivers:[],matchedDriver=payload.vanAssigned?drivers.find(d=>String(d.vanName||"").toLowerCase()===payload.vanAssigned.toLowerCase()||String(d.vehicle||"").toLowerCase()===payload.vanAssigned.toLowerCase()):null;matchedDriver&&(payload.vanDriverId=matchedDriver.id),saveBtn&&(saveBtn.disabled=!0,saveBtn.textContent="Saving...");try{const res=await fetch("/api/portal-extras",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}),data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||"Unable to save student details.");payload.name&&(stu.name=payload.name,stu.initials=payload.name.split(/\s+/).filter(Boolean).map(p=>p[0]).join("").toUpperCase().slice(0,2)||"ST"),stu.rollNo=payload.rollNo,stu.fatherName=payload.fatherName,stu.motherName=payload.motherName,stu.bloodGroup=payload.bloodGroup,stu.dob=payload.dob,payload.doj&&(stu.doj=payload.doj),stu.address=payload.address,stu.vanAssigned=payload.vanAssigned,stu.averageAttendance=payload.averageAttendance,stu.averageMarks=payload.averageMarks,stu.email=payload.email,stu.phone=payload.phone,payload.photoUrl&&(stu.photoUrl=payload.photoUrl),await Promise.all([loadDB(),typeof loadExtras=="function"?loadExtras():Promise.resolve()]),closeModal(),render(),showToast(`Updated profile for ${stu.name}`,"success")}catch(err){saveBtn&&(saveBtn.disabled=!1,saveBtn.textContent="Save Student Details"),showToast(err.message||"Unable to save student details.","error")}}function renderTeacherResultsView(school,teacher){return`
        <div class="space-y-4 animate-in">
          <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
            <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Teacher Dashboard
          </button>

          <div class="bg-skyCard rounded-3xl p-4 flex items-center justify-between">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-skyIcon">Marks & Grades</span>
              <h1 class="text-lg font-extrabold text-slate-900 mt-0.5">Student Results Entry</h1>
              <p class="text-xs text-slate-600 mt-0.5">Tap any student to fill or edit subject marks</p>
            </div>
            <div class="w-11 h-11 rounded-2xl bg-skyIcon text-white flex items-center justify-center shadow">
              <i data-lucide="file-spreadsheet" class="w-5 h-5"></i>
            </div>
          </div>

          <div class="space-y-2.5">
            ${getSchoolStudents(school.id).map(stu=>{const latestExam=stu.exams&&stu.exams[stu.exams.length-1];return`
                <button onclick="openTeacherEditStudentMarksModal('${escapeHtml(stu.adm)}')" class="w-full bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-soft hover:border-skyIcon active:scale-[0.99] transition flex items-center justify-between gap-3 text-left group">
                  <div class="flex items-center gap-3 min-w-0">
                    <img src="${escapeHtml(stu.photoUrl)}" alt="${escapeHtml(stu.name)}" onerror="this.src='https://placehold.co/80x80/4ea5bd/ffffff?text=${escapeHtml(stu.initials||"ST")}'" class="w-11 h-11 rounded-2xl object-cover shrink-0">
                    <div class="min-w-0">
                      <h3 class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(stu.name)}</h3>
                      <p class="text-[11px] text-slate-500">ADM: ${escapeHtml(stu.adm)} \u2022 ${escapeHtml(stu.studentClass)} \u2022 Marks: <strong>${latestExam?`${latestExam.subjects.reduce((sum,subject)=>sum+Number(subject.obtained||0),0)}/${latestExam.subjects.reduce((sum,subject)=>sum+Number(subject.max||0),0)}`:"Not entered"}</strong></p>
                    </div>
                  </div>
                  <span class="px-3 py-1.5 rounded-xl bg-skyCard text-skyIcon text-xs font-bold shrink-0 group-hover:bg-skyIcon group-hover:text-white transition">
                    Fill / Edit Marks
                  </span>
                </button>
              `}).join("")}
          </div>
        </div>
      `}function openTeacherEditStudentMarksModal(adm,examId){const stu=state.db.students.find(s=>s.schoolId===state.session.schoolId&&s.adm===adm);if(!stu)return;if(!stu.exams||stu.exams.length===0){const classSubs=getSubjectsForClass(stu.classId)||[];stu.exams=[{id:"EXAM-"+Date.now(),title:"Unit Assessment 1",type:"Unit Test",term:"Term 1",date:toLocalDateStr(),sgpa:"0.00",subjects:classSubs.map(sub=>({code:sub.code,name:sub.name,max:100,obtained:0,grade:"F"}))}]}const selectedExamId=examId||state.session.teacherSelectedExamId||stu.exams[stu.exams.length-1].id,exam=stu.exams.find(e=>e.id===selectedExamId)||stu.exams[stu.exams.length-1];state.session.teacherSelectedExamId=exam.id,openModal(`
        <div class="p-5 flex flex-col max-h-[88vh]">
          <div class="flex items-start justify-between pb-3 border-b border-slate-100">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-skyCard text-skyIcon">Marks Entry & Edit</span>
              <h3 class="text-base font-extrabold text-slate-900 mt-1">${escapeHtml(stu.name)} (ADM: ${escapeHtml(stu.adm)})</h3>
            </div>
            <button onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>

          <div class="py-2.5 border-b border-slate-100">
            <label class="block text-[10px] font-extrabold uppercase text-slate-400 mb-1">Select Examination / Test</label>
            <select onchange="openTeacherEditStudentMarksModal('${escapeHtml(stu.adm)}', this.value)" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50">
              ${stu.exams.map(ex=>`<option value="${escapeHtml(ex.id)}" ${ex.id===exam.id?"selected":""}>${escapeHtml(ex.title)} (${escapeHtml(ex.type)})</option>`).join("")}
            </select>
          </div>

          <form onsubmit="saveTeacherStudentMarks(event, '${escapeHtml(stu.adm)}', '${escapeHtml(exam.id)}')" class="overflow-y-auto no-scrollbar py-3 space-y-2.5 flex-1">
            ${exam.subjects.map((sub,idx)=>`
              <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <span class="text-[10px] font-extrabold text-skyIcon">${escapeHtml(sub.code)}</span>
                  <p class="text-xs font-bold text-slate-800 truncate">${escapeHtml(sub.name)}</p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <input type="number" min="0" max="${sub.max}" step="1" required id="mark-input-${idx}" value="${sub.obtained}" class="w-16 px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white text-center text-xs font-extrabold text-slate-900 focus:border-skyIcon focus:outline-none">
                  <span class="text-xs font-bold text-slate-400">/ ${sub.max}</span>
                </div>
              </div>
            `).join("")}

            <button type="submit" class="w-full mt-2 py-3 rounded-xl bg-skyIcon hover:opacity-95 text-white text-xs font-bold shadow-md transition">
              Save & Publish Marks
            </button>
          </form>
        </div>
      `)}function saveTeacherStudentMarks(e,adm,examId){e.preventDefault();const stu=state.db.students.find(s=>s.schoolId===state.session.schoolId&&s.adm===adm);if(!stu)return;const exam=stu.exams.find(ex=>ex.id===examId);if(!exam)return;let totalObt=0,totalMax=0;exam.subjects.forEach((sub,idx)=>{const inp=document.getElementById(`mark-input-${idx}`),val=Math.max(0,Math.min(sub.max,parseInt(inp.value,10)||0));sub.obtained=val;const pct=val/sub.max*100;sub.grade=calculateGradeFromPercentage(pct),totalObt+=val,totalMax+=sub.max});const overallPct=totalMax>0?totalObt/totalMax*100:0;exam.sgpa=Math.min(10,Math.max(4,overallPct/10+.3)).toFixed(2),saveDB(),closeModal(),render(),showToast(`Saved ${exam.title} marks for ${stu.name}`,"success")}function renderTeacherSettingsView(school,teacher){const inspecting=!!state.session?.inspectedProfile,cls=state.db.classes.find(c=>c.schoolId===school.id&&c.id===teacher.assignedClassId),genderRaw=teacher.gender||typeof extras<"u"&&extras?.genders?.[teacher.id]||"",genderLabel=genderRaw?genderRaw.charAt(0).toUpperCase()+genderRaw.slice(1):"\u2014",initials=String(teacher.name||"TR").split(/\s+/).filter(Boolean).map(p=>p[0]).join("").toUpperCase().slice(0,2)||"TR",bioCell=(label,value)=>`
        <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
          <span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">${escapeHtml(label)}</span>
          <strong class="text-xs text-slate-900 mt-0.5 block break-words">${escapeHtml(value||"\u2014")}</strong>
        </div>`;return`
        <div class="space-y-4 animate-in">
          <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
            <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Teacher Dashboard
          </button>

          <section class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-soft space-y-4">
            <div class="flex items-center gap-3.5">
              <div class="w-14 h-14 rounded-2xl bg-[#0e4f57] text-white font-extrabold text-base flex items-center justify-center shrink-0 shadow-sm">${escapeHtml(initials)}</div>
              <div class="min-w-0">
                <span class="text-[10px] font-extrabold uppercase tracking-wider text-teal-700">Faculty Profile &amp; Bio-Data</span>
                <h2 class="text-base font-extrabold text-slate-900 truncate">${escapeHtml(teacher.name)}</h2>
                <p class="text-xs text-slate-500 mt-0.5 truncate">${escapeHtml(teacher.designation||"Faculty")} &bull; ${escapeHtml(teacher.subject||"General")} &bull; <span class="font-mono font-bold text-slate-700">${escapeHtml(teacher.id)}</span></p>
              </div>
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              ${bioCell("Full Name",teacher.name)}
              ${bioCell("Faculty ID",teacher.id)}
              ${bioCell("Gender",genderLabel)}
              ${bioCell("Blood Group",teacher.bloodGroup)}
              ${bioCell("Date of Birth",teacher.dob)}
              ${bioCell("Date of Joining",teacher.joinedAt)}
              ${bioCell("Phone Number",teacher.phone)}
              ${bioCell("Email Address",teacher.email)}
              ${bioCell("Qualification",teacher.qualification)}
              ${bioCell("Designation",teacher.designation||"Faculty")}
              ${bioCell("Subject",teacher.subject)}
              ${bioCell("Assigned Class",cls?`${cls.name}${cls.section?` (${cls.section})`:""}`:"Not assigned")}
            </div>
            ${bioCell("Residential Address",teacher.address)}
          </section>

          <div class="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-soft">
            ${inspecting?`
              <h2 class="text-sm font-extrabold text-slate-900 mb-2">Faculty Password Settings</h2>
              <div class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong>Read-Only Preview:</strong> Password updates are disabled while inspecting this teacher's portal.
              </div>
            `:`
              <div class="flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <h2 class="text-sm font-extrabold text-slate-900">Login Password</h2>
                  <p class="text-[11px] text-slate-500 mt-0.5">Reset your faculty login password.</p>
                </div>
                <button type="button" onclick="fxOpenOwnPasswordModal()" class="shrink-0 px-3.5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shadow-btn transition">
                  Reset Password
                </button>
              </div>
            `}
          </div>
        </div>
      `}function openClassStudents(classId){state.session.selectedClassId=classId,state.session.activeView="class-students",render()}function renderPrincipalClassesView(school){const schoolClasses=getSchoolClasses(school.id),schoolStudents=getSchoolStudents(school.id),isAccountant=(state.session?.inspectedProfile?.role||state.session?.role)==="accountant";return`
        <div class="space-y-4 animate-in">
          <div class="flex items-center justify-between gap-2">
            <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
              <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Dashboard
            </button>
            <div class="flex items-center gap-1.5 flex-wrap justify-end">
              <button onclick="fxOpenP2AModal()" class="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-95">
                <i data-lucide="camera" class="w-3.5 h-3.5"></i> Quick Add (P2A)
              </button>
              <button onclick="navigatePortal('${isAccountant?"accountant-mass-add":"principal-mass-add"}')" class="px-3 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-95">
                <i data-lucide="file-spreadsheet" class="w-3.5 h-3.5"></i> Mass Add
              </button>
              <button onclick="openAddClassModal()" class="px-3.5 py-2 rounded-xl bg-sageIcon text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-95">
                <i data-lucide="plus" class="w-3.5 h-3.5"></i> Add Class
              </button>
            </div>
          </div>

          <div class="bg-sageCard rounded-3xl p-4 flex items-center justify-between">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-sageIcon">Academic Classes</span>
              <h1 class="text-lg font-extrabold text-slate-900 mt-0.5">School Classes (${schoolClasses.length})</h1>
              <p class="text-xs text-slate-600 mt-0.5">Tap any class to view &amp; manage its students</p>
            </div>
            <div class="w-11 h-11 rounded-2xl bg-sageIcon text-white flex items-center justify-center shadow">
              <i data-lucide="building-2" class="w-5 h-5"></i>
            </div>
          </div>

          <div class="space-y-2.5">
            ${schoolClasses.map(cls=>{const clsStudents=schoolStudents.filter(s=>s.classId===cls.id),avgAtt=clsStudents.length>0?(clsStudents.reduce((acc,s)=>acc+calculateStudentAttendanceStats(s).pctNum,0)/clsStudents.length).toFixed(0):"0.0",sessionTag=cls.sessionStart||cls.sessionEnd?`${cls.sessionStart||"\u2014"} to ${cls.sessionEnd||"\u2014"}`:"";return`
                <div class="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-soft">
                  <div class="flex items-start justify-between gap-2">
                    <div onclick="openClassStudents('${escapeHtml(cls.id)}')" class="cursor-pointer flex-1 min-w-0">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="px-2 py-0.5 rounded-md bg-sageCard text-sageIcon text-[10px] font-extrabold">${escapeHtml(cls.room)}</span>
                        <span class="text-[10px] font-bold text-slate-400">Incharge: ${escapeHtml(cls.classIncharge)}</span>
                        ${sessionTag?`<span class="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 text-[10px] font-bold">Session: ${escapeHtml(sessionTag)}</span>`:""}
                      </div>
                      <h3 class="text-sm font-extrabold text-slate-900 mt-1.5">${escapeHtml(cls.name)} (${escapeHtml(cls.section)})</h3>
                      <p class="text-xs text-slate-500 mt-0.5">Students: <strong class="text-slate-800">${clsStudents.length}</strong> \u2022 Avg Attendance: <strong class="text-sageIcon">${avgAtt}%</strong></p>
                    </div>
                    <div class="flex items-center gap-1 shrink-0">
                      <button onclick="openEditClassModal('${escapeHtml(cls.id)}')" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600" title="Edit Class">
                        <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                      </button>
                      ${isAccountant?"":`<button onclick="deleteClassPrompt('${escapeHtml(cls.id)}')" class="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600" title="Delete Class">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>`}
                      <button onclick="openClassStudents('${escapeHtml(cls.id)}')" class="p-2 rounded-xl bg-sageCard text-sageIcon">
                        <i data-lucide="chevron-right" class="w-4 h-4"></i>
                      </button>
                    </div>
                  </div>
                </div>
              `}).join("")}
          </div>
        </div>
      `}function openAddClassModal(){const schoolTeachers=getSchoolTeachers(state.session.schoolId),curYear=new Date().getFullYear(),defaultStart=`${curYear}-04`,defaultEnd=`${curYear+1}-03`;openModal(`
        <div class="p-5">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 class="text-base font-extrabold text-slate-900">Create New Class</h3>
            <button onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
          <form onsubmit="saveNewClass(event)" class="pt-3 space-y-3">
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Class Name</label>
                <input id="new-cls-name" type="text" required placeholder="e.g., Class 9" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Section</label>
                <input id="new-cls-sec" type="text" required placeholder="e.g., Section B" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Room / Block</label>
                <input id="new-cls-room" type="text" required value="Room 102" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Class Incharge</label>
                <input id="new-cls-incharge" type="text" required value="${schoolTeachers[0]?escapeHtml(schoolTeachers[0].name):"Assigned Faculty"}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Session Start Month</label>
                <input id="new-cls-session-start" type="month" required value="${defaultStart}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Session End Month</label>
                <input id="new-cls-session-end" type="month" required value="${defaultEnd}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-sageIcon text-white text-xs font-bold shadow">Create Class</button>
          </form>
        </div>
      `)}function saveNewClass(e){e.preventDefault();const name=document.getElementById("new-cls-name").value.trim(),section=document.getElementById("new-cls-sec").value.trim(),room=document.getElementById("new-cls-room").value.trim(),classIncharge=document.getElementById("new-cls-incharge").value.trim(),sessionStart=document.getElementById("new-cls-session-start").value.trim(),sessionEnd=document.getElementById("new-cls-session-end").value.trim();if(sessionStart&&sessionEnd&&sessionEnd<sessionStart){showToast("Session end month must be after session start month.","error");return}const existingCls=getSchoolClasses(state.session.schoolId)[0],baseSubs=existingCls?JSON.parse(JSON.stringify(existingCls.subjects)):[{id:"SUB-"+Date.now()+"1",code:"MTH09",name:"Mathematics",faculty:classIncharge,room},{id:"SUB-"+Date.now()+"2",code:"SCI09",name:"General Science",faculty:classIncharge,room}];state.db.classes.push({id:"CLS-"+Date.now(),schoolId:state.session.schoolId,name,section,room,classIncharge,sessionStart,sessionEnd,totalFee:0,installmentsCount:0,subjects:baseSubs}),saveDB().then(()=>{typeof loadServices=="function"&&loadServices(!0).catch(()=>{})}),closeModal(),render(),showToast(`Created ${name} (${section})`,"success")}function openEditClassModal(classId){const cls=state.db.classes.find(c=>c.id===classId&&c.schoolId===state.session.schoolId);cls&&openModal(`
        <div class="p-5 flex flex-col max-h-[88vh]">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 class="text-base font-extrabold text-slate-900">Edit Class Details & Subjects</h3>
            <button onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
          <div class="overflow-y-auto no-scrollbar py-3 space-y-3 flex-1">
            <form onsubmit="saveEditedClass(event, '${escapeHtml(cls.id)}')" class="space-y-3">
              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Class Name</label>
                  <input id="edit-cls-name" type="text" required value="${escapeHtml(cls.name)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Section</label>
                  <input id="edit-cls-sec" type="text" required value="${escapeHtml(cls.section)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
              </div>
              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Room / Block</label>
                  <input id="edit-cls-room" type="text" required value="${escapeHtml(cls.room)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Class Incharge</label>
                  <input id="edit-cls-incharge" type="text" required value="${escapeHtml(cls.classIncharge)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
              </div>
              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Session Start Month</label>
                  <input id="edit-cls-session-start" type="month" value="${escapeHtml(cls.sessionStart||"")}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Session End Month</label>
                  <input id="edit-cls-session-end" type="month" value="${escapeHtml(cls.sessionEnd||"")}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
              </div>
              <button type="submit" class="w-full py-2.5 rounded-xl bg-sageIcon text-white text-xs font-bold shadow">Update Class</button>
            </form>

            <div class="pt-3 border-t border-slate-100">
              <h4 class="text-xs font-extrabold uppercase text-slate-500 mb-2">Subjects (${(cls.subjects||[]).length})</h4>
              <div class="space-y-1.5 mb-3">
                ${(cls.subjects||[]).map(sub=>`
                  <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <span class="font-mono font-extrabold text-brand">${escapeHtml(sub.code)}</span>
                      <span class="font-bold text-slate-800 ml-1.5">${escapeHtml(sub.name)}</span>
                    </div>
                    <button type="button" onclick="closeModal(); deleteSubjectPrompt('${escapeHtml(cls.id)}', '${escapeHtml(sub.code)}')" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                  </div>
                `).join("")}
              </div>

              <form onsubmit="addSubjectToClass(event, '${escapeHtml(cls.id)}')" class="grid grid-cols-3 gap-2">
                <input name="code" type="text" required placeholder="Code (e.g. HIS10)" class="px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-mono">
                <input name="name" type="text" required placeholder="Subject Name" class="px-2.5 py-2 rounded-xl border border-slate-200 text-xs">
                <button type="submit" class="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold">+ Subject</button>
              </form>
            </div>
          </div>
        </div>
      `)}function saveEditedClass(e,classId){e.preventDefault();const cls=state.db.classes.find(c=>c.id===classId&&c.schoolId===state.session.schoolId);if(!cls)return;cls.name=document.getElementById("edit-cls-name").value.trim(),cls.section=document.getElementById("edit-cls-sec").value.trim(),cls.room=document.getElementById("edit-cls-room").value.trim(),cls.classIncharge=document.getElementById("edit-cls-incharge").value.trim();const sStart=document.getElementById("edit-cls-session-start")?.value.trim()||"",sEnd=document.getElementById("edit-cls-session-end")?.value.trim()||"";if(sStart&&sEnd&&sEnd<sStart){showToast("Session end month must be after session start month.","error");return}cls.sessionStart=sStart,cls.sessionEnd=sEnd,saveDB(),closeModal(),render(),showToast(`Updated ${cls.name}`,"success")}function addSubjectToClass(e,classId){e.preventDefault();const cls=state.db.classes.find(c=>c.id===classId&&c.schoolId===state.session.schoolId);if(!cls)return;const fd=new FormData(e.target),code=fd.get("code").trim().toUpperCase(),name=fd.get("name").trim();if(cls.subjects||(cls.subjects=[]),cls.subjects.some(s=>s.code===code)){showToast(`Subject code "${code}" already exists in this class.`,"error");return}cls.subjects.push({id:"SUB-"+Date.now(),code,name,faculty:cls.classIncharge,room:cls.room}),saveDB(),openEditClassModal(classId),showToast(`Subject ${code} added.`,"success")}function deleteSubjectPrompt(classId,subjectCode){const cls=state.db.classes.find(c=>c.id===classId);if(!cls)return;const sub=(cls.subjects||[]).find(s=>s.code===subjectCode);sub&&confirmDeleteModal({entityType:"Subject",entityName:`${sub.name} (${sub.code})`,requiredId:sub.code,onConfirm:()=>{cls.subjects=cls.subjects.filter(s=>s.code!==subjectCode),saveDB(),showToast(`Subject "${subjectCode}" removed.`,"success"),render()}})}function deleteClassPrompt(classId){const cls=state.db.classes.find(c=>c.id===classId);cls&&confirmDeleteModal({entityType:"Class",entityName:`${cls.name} (${cls.section})`,requiredId:cls.id,onConfirm:()=>{state.db.classes=state.db.classes.filter(c=>c.id!==classId),saveDB(),showToast(`Class "${cls.name}" deleted.`,"success"),render()}})}function renderPrincipalClassStudentsView(school){const schoolClasses=getSchoolClasses(school.id),cls=schoolClasses.find(c=>c.id===state.session.selectedClassId)||schoolClasses[0];if(!cls)return renderPrincipalClassesView(school);const clsStudents=getSchoolStudents(school.id).filter(s=>s.classId===cls.id);return`
        <div class="space-y-4 animate-in">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <button onclick="navigatePortal('principal-classes')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
              <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Classes
            </button>
            <div class="flex items-center gap-1.5">
              <button onclick="fxOpenP2AModal('${escapeHtml(cls.id)}')" class="px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-95">
                <i data-lucide="camera" class="w-3.5 h-3.5"></i> Quick Add (P2A)
              </button>
              <button onclick="openAddStudentToClassModal('${escapeHtml(cls.id)}')" class="px-3.5 py-2 rounded-xl bg-sageIcon text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-95">
                <i data-lucide="user-plus" class="w-3.5 h-3.5"></i> Add Student
              </button>
            </div>
          </div>

          <div class="bg-sageCard rounded-3xl p-4">
            <span class="text-[10px] font-extrabold uppercase tracking-wider text-sageIcon">${escapeHtml(cls.room)} \u2022 Incharge: ${escapeHtml(cls.classIncharge)}</span>
            <h1 class="text-lg font-extrabold text-slate-900 mt-0.5">${escapeHtml(cls.name)} (${escapeHtml(cls.section)})</h1>
            <p class="text-xs text-slate-600 mt-0.5">${clsStudents.length} Enrolled Students \u2022 Tap a student to inspect portal</p>
          </div>

          <div class="space-y-2.5">
            ${clsStudents.length===0?`
              <div class="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 border border-slate-200/70">No students enrolled in this class yet. Tap "+ Add Student" to enroll.</div>
            `:clsStudents.map(stu=>{const attStats=calculateStudentAttendanceStats(stu),effRole=state.session?.inspectedProfile?.role||state.session?.role,isPrin=effRole==="principal",canEditStu=isPrin||effRole==="accountant",vanLabel=stu.vanAssigned||typeof extras<"u"&&extras?.transport?.[stu.adm]?.vanName||"",stuLocked=!!stu.locked;return`
                <div class="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-soft flex items-center justify-between gap-2.5">
                  <button type="button" onclick="openStudentDetailsModal('${escapeHtml(stu.adm)}')" class="flex items-center gap-3 min-w-0 flex-1 text-left">
                    <img src="${escapeHtml(stu.photoUrl)}" alt="${escapeHtml(stu.name)}" onerror="this.src='https://placehold.co/80x80/79a854/ffffff?text=${escapeHtml(stu.initials||"ST")}'" class="w-11 h-11 rounded-2xl object-cover shrink-0">
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <h3 class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(stu.name)}</h3>
                        ${stuLocked?'<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[9px] font-extrabold shrink-0"><i data-lucide="lock" class="w-2.5 h-2.5"></i>Locked</span>':""}
                      </div>
                      <p class="text-[11px] text-slate-500 truncate">ADM: <strong class="font-mono text-brand">${escapeHtml(stu.adm)}</strong>${stu.rollNo?` \u2022 Roll: <strong class="font-mono">${escapeHtml(stu.rollNo)}</strong>`:""} \u2022 DOJ: ${escapeHtml(stu.doj||"\u2014")}</p>
                      <p class="text-[10px] text-slate-600 mt-0.5 truncate">
                        ${stu.fatherName?`F: ${escapeHtml(stu.fatherName)} \u2022 `:""}${stu.bloodGroup?`${escapeHtml(stu.bloodGroup)} \u2022 `:""}${vanLabel?`Van: ${escapeHtml(vanLabel)} \u2022 `:""}Att: <strong>${attStats.percentage}%</strong>
                      </p>
                    </div>
                  </button>
                  <div class="flex items-center gap-1.5 shrink-0">
                    ${isPrin?`<button type="button" onclick="fxToggleStudentLock('${escapeHtml(stu.adm)}', ${stuLocked?"false":"true"})" class="p-2 rounded-xl transition ${stuLocked?"bg-rose-600 hover:bg-rose-700 text-white":"bg-amber-50 hover:bg-amber-100 text-amber-700"}" title="${stuLocked?"Unlock Student Profile":"Lock Student Profile"}" aria-label="${stuLocked?"Unlock":"Lock"} ${escapeHtml(stu.name)}">
                      <i data-lucide="${stuLocked?"lock":"lock-open"}" class="w-3.5 h-3.5"></i>
                    </button>`:""}
                    ${canEditStu?`<button type="button" onclick="openEditStudentModal('${escapeHtml(stu.adm)}')" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition" title="Edit Student Details & Password" aria-label="Edit ${escapeHtml(stu.name)}">
                      <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                    </button>`:""}
                    ${isPrin?`<button type="button" onclick="deleteStudentPrompt('${escapeHtml(stu.adm)}')" class="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition" title="Remove Student" aria-label="Delete ${escapeHtml(stu.name)}">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>`:""}
                    ${isPrin?`<button type="button" onclick="inspectStudentPortal('${escapeHtml(stu.adm)}')" class="p-2 rounded-xl bg-sageCard hover:opacity-90 text-sageIcon transition" title="Open Live Student Portal" aria-label="Open live portal for ${escapeHtml(stu.name)}">
                      <i data-lucide="chevron-right" class="w-4 h-4"></i>
                    </button>`:""}
                  </div>
                </div>
              `}).join("")}
          </div>
        </div>
      `}function openAddStudentToClassModal(classId){const cls=state.db.classes.find(c=>c.id===classId&&c.schoolId===state.session.schoolId);if(!cls)return;const{dateStr}=getLiveTimeInfo(),clsStudents=getSchoolStudents(state.session.schoolId).filter(s=>s.classId===cls.id),suggestedAdm=String(Math.floor(1e3+Math.random()*8999)),suggestedRoll=String(clsStudents.length+1).padStart(2,"0"),drivers=typeof extras<"u"&&Array.isArray(extras.drivers)?extras.drivers:[];openModal(`
        <div class="p-5 flex flex-col max-h-[88vh]">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-sageCard text-sageIcon">${escapeHtml(cls.name)}${cls.section?` (${escapeHtml(cls.section)})`:""}</span>
              <h3 class="text-base font-extrabold text-slate-900 mt-1">Enroll New Student \u2014 Full Details</h3>
            </div>
            <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
          <form onsubmit="saveNewStudentToClass(event, '${escapeHtml(cls.id)}')" class="pt-3 space-y-3 overflow-y-auto no-scrollbar flex-1 pr-0.5">
            <div class="flex items-center gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200/70">
              <img id="new-stu-photo-preview" src="https://placehold.co/100x100/79A854/ffffff?text=ST" alt="Student photo" class="w-14 h-14 rounded-2xl object-cover border-2 border-white shadow shrink-0">
              <div class="flex-1 min-w-0">
                <label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sageIcon text-white text-xs font-bold cursor-pointer hover:opacity-95 shadow-sm">
                  <i data-lucide="upload" class="w-3.5 h-3.5"></i> Upload Photo (PNG/JPG)
                  <input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" class="hidden" onchange="handleStudentPhotoFileUpload(this, 'new-stu-photo-preview', 'new-stu-photo-url')">
                </label>
                <input id="new-stu-photo-url" type="text" placeholder="Or paste photo URL" oninput="if(this.value)document.getElementById('new-stu-photo-preview').src=this.value" class="mt-1.5 w-full px-2.5 py-1.5 rounded-xl border border-slate-200 text-[11px] bg-white">
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-name">Student Full Name *</label>
                <input id="new-stu-name" type="text" required maxlength="140" placeholder="e.g., Kabir Verma" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-roll">Roll No *</label>
                <input id="new-stu-roll" type="text" required maxlength="40" value="${escapeHtml(suggestedRoll)}" placeholder="e.g., 01" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold">
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-adm">Admission Number (ADM) *</label>
                <input id="new-stu-adm" type="text" required maxlength="60" value="${suggestedAdm}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-pass">Initial Password *</label>
                <input id="new-stu-pass" type="password" minlength="4" required placeholder="Min 4 characters" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold">
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-father">Father's Name *</label>
                <input id="new-stu-father" type="text" required maxlength="140" placeholder="Enter father's full name" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-mother">Mother's Name *</label>
                <input id="new-stu-mother" type="text" required maxlength="140" placeholder="Enter mother's full name" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
              </div>
            </div>

            <div class="grid grid-cols-3 gap-2">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-gender">Gender *</label>
                <select id="new-stu-gender" required class="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white">
                  <option value="">Select</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-blood">Blood Group *</label>
                <input id="new-stu-blood" list="es-new-blood-groups" type="text" required maxlength="20" placeholder="e.g. O+" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                <datalist id="es-new-blood-groups">
                  <option value="A+"><option value="A-"><option value="B+"><option value="B-">
                  <option value="O+"><option value="O-"><option value="AB+"><option value="AB-">
                </datalist>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Class</label>
                <input type="text" disabled value="${escapeHtml(cls.name)}${cls.section?`-${escapeHtml(cls.section)}`:""}" class="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50 text-slate-500">
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-dob">Date of Birth *</label>
                <input id="new-stu-dob" type="date" required class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-doj">Date of Joining *</label>
                <input id="new-stu-doj" type="date" required value="${dateStr}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-phone">Phone Number *</label>
                <input id="new-stu-phone" type="tel" inputmode="numeric" required maxlength="15" pattern="[0-9]{7,15}" placeholder="9876543210" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-email">Email Address *</label>
                <input id="new-stu-email" type="email" required maxlength="160" placeholder="student@school.edu.in" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
              </div>
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-address">Home Address *</label>
              <textarea id="new-stu-address" rows="2" required maxlength="320" placeholder="Enter full residential address" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"></textarea>
            </div>

            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1" for="new-stu-van">Van Assigned</label>
              <input id="new-stu-van" list="es-new-school-vans" type="text" maxlength="140" placeholder="Select or leave blank" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
              <datalist id="es-new-school-vans">
                ${drivers.map(d=>`<option value="${escapeHtml(d.vanName||d.vehicle||d.name)}">${escapeHtml(d.name)} (${escapeHtml(d.vehicle||"")})</option>`).join("")}
              </datalist>
            </div>

            <button type="submit" class="w-full py-2.5 rounded-xl bg-sageIcon text-white text-xs font-bold shadow hover:opacity-95">Enroll Student</button>
          </form>
        </div>
      `)}async function saveNewStudentToClass(e,classId){e.preventDefault();const cls=state.db.classes.find(c=>c.id===classId&&c.schoolId===state.session.schoolId);if(!cls)return;const name=document.getElementById("new-stu-name")?.value.trim()||"",rollNo=document.getElementById("new-stu-roll")?.value.trim()||"",adm=document.getElementById("new-stu-adm")?.value.trim()||"",password=document.getElementById("new-stu-pass")?.value.trim()||"",fatherName=document.getElementById("new-stu-father")?.value.trim()||"",motherName=document.getElementById("new-stu-mother")?.value.trim()||"",gender=document.getElementById("new-stu-gender")?.value||"",bloodGroup=document.getElementById("new-stu-blood")?.value.trim()||"",dob=document.getElementById("new-stu-dob")?.value||"",doj=document.getElementById("new-stu-doj")?.value||"",phone=(document.getElementById("new-stu-phone")?.value.trim()||"").replace(/\D/g,""),email=(document.getElementById("new-stu-email")?.value.trim()||"").toLowerCase(),address=document.getElementById("new-stu-address")?.value.trim()||"",vanAssigned=document.getElementById("new-stu-van")?.value.trim()||"",averageAttendance="",averageMarks="",photoUrlInput=document.getElementById("new-stu-photo-url")?.value.trim()||"";if(!name||!rollNo||!adm||!fatherName||!motherName||!gender||!bloodGroup||!dob||!doj||!phone||!email||!address){showToast("Please fill all required student details before enrolling.","error");return}if(!/^\d{7,15}$/.test(phone)){showToast("Phone number must contain only numbers (7\u201315 digits).","error");return}if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){showToast("Please enter a valid email address.","error");return}if(state.db.students.some(s=>s.schoolId===state.session.schoolId&&s.adm.toLowerCase()===adm.toLowerCase())){showToast(`Admission Number "${adm}" already exists in this school.`,"error");return}const submitBtn=e.target.querySelector('button[type="submit"]');submitBtn&&(submitBtn.disabled=!0,submitBtn.textContent="Enrolling...");try{const res=await fetch("/api/portal-accounts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({role:"student",loginId:adm,displayName:name,password})}),payload=await res.json().catch(()=>({}));if(!res.ok)throw new Error(payload.error||"Unable to create student account.");const initials=name.split(" ").filter(Boolean).map(p=>p[0]).join("").toUpperCase().slice(0,2)||"ST",subCodes=(cls.subjects||[]).map(s=>s.code),emptyAttendance={DAILY:{}};subCodes.forEach(code=>{code&&(emptyAttendance[code]={})});const photoUrl=photoUrlInput||`https://placehold.co/160x160/79A854/ffffff?text=${encodeURIComponent(initials)}`,createdAt=new Date().toISOString();state.db.students.push({adm,schoolId:state.session.schoolId,classId:cls.id,name,rollNo,studentClass:cls.name,fatherName,motherName,gender,bloodGroup,dob,doj,createdAt,phone,email,address,vanAssigned,averageAttendance:"",averageMarks:"",initials,photoUrl,dueAmount:"INR 0.00",lastFeeSync:"Enrolled Today",subjectAttendance:emptyAttendance,exams:[],receipts:[]}),await saveDB();const drivers=typeof extras<"u"&&Array.isArray(extras.drivers)?extras.drivers:[],matchedDriver=vanAssigned?drivers.find(d=>String(d.vanName||"").toLowerCase()===vanAssigned.toLowerCase()||String(d.vehicle||"").toLowerCase()===vanAssigned.toLowerCase()):null;if(await fetch("/api/portal-extras",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"update-student-profile",adm,name,rollNo,fatherName,motherName,gender,bloodGroup,dob,doj,phone,email,address,vanAssigned,vanDriverId:matchedDriver?matchedDriver.id:"",averageAttendance,averageMarks,photoUrl})}).catch(()=>{}),typeof loadServices=="function"&&loadServices(!0).catch(()=>{}),typeof loadExtras=="function"&&loadExtras().catch(()=>{}),closeModal(),render(),showToast(`Enrolled ${name} (ADM: ${adm}, Roll: ${rollNo}) in ${cls.name}`,"success"),typeof fxOpenEnrollmentWhatsAppModal=="function"){const school=(state.db.schools||[]).find(s=>s.id===state.session.schoolId);fxOpenEnrollmentWhatsAppModal({name,fatherName,rollNo,adm,password,className:`${cls.name}${cls.section?` (${cls.section})`:""}`,phone,schoolName:school?.name||"",portalUrl:`${window.location.origin}/`})}}catch(err){showToast(err.message||"Unable to enroll student.","error"),submitBtn&&(submitBtn.disabled=!1,submitBtn.textContent="Enroll Student")}}function deleteStudentPrompt(adm){const stu=state.db.students.find(s=>s.schoolId===state.session.schoolId&&s.adm===adm);stu&&confirmDeleteModal({entityType:"Student",entityName:`${stu.name} (ADM: ${stu.adm})`,requiredId:stu.adm,onConfirm:async()=>{try{const response=await fetch(`/api/portal-accounts?loginId=${encodeURIComponent(adm)}`,{method:"DELETE"}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to deactivate student.");state.db.students=state.db.students.filter(s=>!(s.schoolId===state.session.schoolId&&s.adm===adm)),await saveDB(),showToast(`Student "${stu.name}" deactivated.`,"success"),render()}catch(error){showToast(error.message||"Unable to deactivate student.","error")}}})}function renderPrincipalTeachersView(school){const schoolTeachers=getSchoolTeachers(school.id);return`
        <div class="space-y-4 animate-in">
          <div class="flex items-center justify-between">
            <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
              <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Dashboard
            </button>
            <button onclick="openAddTeacherModal()" class="px-3.5 py-2 rounded-xl bg-lavenderIcon text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-95">
              <i data-lucide="user-plus" class="w-3.5 h-3.5"></i> Add Teacher
            </button>
          </div>

          <div class="bg-lavenderCard rounded-3xl p-4 flex items-center justify-between">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-lavenderIcon">Faculty Management</span>
              <h1 class="text-lg font-extrabold text-slate-900 mt-0.5">School Teachers (${schoolTeachers.length})</h1>
              <p class="text-xs text-slate-600 mt-0.5">Teacher IDs, subjects, and securely managed access</p>
            </div>
            <div class="w-11 h-11 rounded-2xl bg-lavenderIcon text-white flex items-center justify-center shadow">
              <i data-lucide="graduation-cap" class="w-5 h-5"></i>
            </div>
          </div>

          <div class="space-y-2.5">
            ${schoolTeachers.map(t=>`
              <div class="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-soft flex items-center justify-between gap-3">
                <div onclick="openTeacherDetailsModal('${escapeHtml(t.id)}')" class="min-w-0 flex-1 cursor-pointer">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="px-2 py-0.5 rounded-md bg-lavenderCard text-lavenderIcon text-[10px] font-mono font-extrabold">${escapeHtml(t.id)}</span>
                    <span class="text-[10px] text-slate-400 font-bold">Joined ${escapeHtml(t.joinedAt)}</span>
                    ${t.locked?'<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-extrabold"><i data-lucide="lock" class="w-3 h-3"></i>Locked</span>':""}
                  </div>
                  <h3 data-teacher-id="${escapeHtml(t.id)}" class="text-sm font-extrabold text-slate-900 mt-1 truncate">${escapeHtml(t.name)}</h3>
                  <p class="text-xs text-slate-500 truncate">${escapeHtml(t.designation)} \u2022 ${escapeHtml(t.subject)}</p>
                  <p class="text-[11px] text-slate-600 mt-1">
                    Password: <code class="font-mono font-bold bg-amber-50 text-amber-900 px-1.5 py-0.5 rounded border border-amber-200">Securely managed account</code>
                  </p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <button type="button" onclick="fxToggleTeacherLock('${escapeHtml(t.id)}', ${t.locked?"false":"true"})" class="p-2 rounded-xl transition ${t.locked?"bg-rose-600 hover:bg-rose-700 text-white":"bg-amber-50 hover:bg-amber-100 text-amber-700"}" title="${t.locked?"Unlock Teacher Profile":"Lock Teacher Profile"}">
                    <i data-lucide="${t.locked?"lock":"lock-open"}" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button" onclick="openEditTeacherModal('${escapeHtml(t.id)}')" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition" title="Edit Teacher">
                    <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button" onclick="deleteTeacherPrompt('${escapeHtml(t.id)}')" class="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition" title="Remove Teacher">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                  <button type="button" onclick="inspectPortalProfile('teacher','${escapeHtml(t.id)}','${escapeHtml(t.name)}')" class="p-2 rounded-xl bg-sageCard hover:opacity-90 text-sageIcon transition" title="Open Live Teacher Portal">
                    <i data-lucide="chevron-right" class="w-4 h-4"></i>
                  </button>
                </div>
              </div>
            `).join("")}
          </div>
        </div>
      `}function openAddTeacherModal(){const schoolClasses=getSchoolClasses(state.session.schoolId),suggestedId="t"+Math.floor(100+Math.random()*899),{dateStr}=getLiveTimeInfo();openModal(`
        <div class="p-5 flex flex-col max-h-[88vh]">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-lavenderCard text-lavenderIcon">Staff \u2014 Full Details</span>
              <h3 class="text-base font-extrabold text-slate-900 mt-0.5">Add New Teacher</h3>
            </div>
            <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
          <form onsubmit="saveNewTeacher(event)" class="pt-3 space-y-3 overflow-y-auto no-scrollbar flex-1 pr-0.5">
            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Full Name *</label>
              <input id="new-tea-name" type="text" required maxlength="140" placeholder="e.g., Dr. Kavita Sharma" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Unique Teacher ID *</label>
                <input id="new-tea-id" type="text" required maxlength="120" value="${suggestedId}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Initial Password *</label>
                <input id="new-tea-pass" type="password" minlength="4" maxlength="256" required placeholder="Choose a secure password" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold">
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Gender *</label>
                <select id="new-tea-gender" required class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50">
                  <option value="">Select Gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Blood Group</label>
                <select id="new-tea-blood" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50">
                  <option value="">Select (Optional)</option>
                  ${["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(bg=>`<option value="${bg}">${bg}</option>`).join("")}
                </select>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Designation *</label>
                <input id="new-tea-desig" type="text" required maxlength="100" value="Subject Faculty" placeholder="e.g., Senior Faculty" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Subject *</label>
                <input id="new-tea-sub" type="text" required maxlength="100" placeholder="e.g., Mathematics" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Assigned Class <span class="text-slate-400 font-normal">(Optional)</span></label>
                <select id="new-tea-cls" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50">
                  <option value="">Not Assigned (Optional)</option>
                  ${schoolClasses.map(c=>`<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}${c.section?` (${escapeHtml(c.section)})`:""}</option>`).join("")}
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Date of Birth</label>
                <input id="new-tea-dob" type="date" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Date of Joining *</label>
                <input id="new-tea-joined" type="date" required value="${escapeHtml(dateStr)}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Qualification <span class="text-slate-400 font-normal">(Optional)</span></label>
                <input id="new-tea-qual" type="text" maxlength="140" placeholder="e.g., M.Sc., B.Ed." class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Phone Number *</label>
                <input id="new-tea-phone" type="tel" inputmode="numeric" required maxlength="15" pattern="[0-9]{7,15}" placeholder="9876543210" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Email Address *</label>
                <input id="new-tea-email" type="email" required maxlength="160" placeholder="teacher@school.edu.in" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
            </div>
            <div>
              <label class="block text-[11px] font-bold text-slate-700 mb-1">Home Address *</label>
              <textarea id="new-tea-address" rows="2" required maxlength="320" placeholder="Full residential address" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"></textarea>
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-lavenderIcon text-white text-xs font-bold shadow hover:opacity-95">Add Teacher</button>
          </form>
        </div>
      `)}async function saveNewTeacher(e){e.preventDefault();const{dateStr}=getLiveTimeInfo(),name=document.getElementById("new-tea-name")?.value.trim()||"",id=document.getElementById("new-tea-id")?.value.trim()||"",password=document.getElementById("new-tea-pass")?.value.trim()||"",gender=document.getElementById("new-tea-gender")?.value||"",bloodGroup=document.getElementById("new-tea-blood")?.value||"",dob=document.getElementById("new-tea-dob")?.value||"",designation=document.getElementById("new-tea-desig")?.value.trim()||"Subject Faculty",subject=document.getElementById("new-tea-sub")?.value.trim()||"",assignedClassId=document.getElementById("new-tea-cls")?.value||"",joinedAt=document.getElementById("new-tea-joined")?.value||dateStr,phone=(document.getElementById("new-tea-phone")?.value.trim()||"").replace(/\D/g,""),email=(document.getElementById("new-tea-email")?.value.trim()||"").toLowerCase(),qualification=document.getElementById("new-tea-qual")?.value.trim()||"",address=document.getElementById("new-tea-address")?.value.trim()||"";if(!name||!id||!password||!gender||!subject||!phone||!email||!address){showToast("Please fill all required teacher details (name, ID, password, gender, subject, phone, email, address).","error");return}if(!/^\d{7,15}$/.test(phone)){showToast("Phone number must contain only numbers (7\u201315 digits).","error");return}if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){showToast("Please enter a valid email address.","error");return}const school=state.db.schools.find(s=>s.id===state.session.schoolId);if(school&&String(school.principalId||"").toLowerCase()===id.toLowerCase()||state.db.teachers.some(t=>t.schoolId===state.session.schoolId&&t.id.toLowerCase()===id.toLowerCase())){showToast(`Faculty ID "${id}" is already in use in this school.`,"error");return}const submitBtn=e.target.querySelector('button[type="submit"]');submitBtn&&(submitBtn.disabled=!0,submitBtn.textContent="Adding...");try{const res=await fetch("/api/portal-accounts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({role:"teacher",loginId:id,displayName:name,password})}),payload=await res.json().catch(()=>({}));if(!res.ok)throw new Error(payload.error||"Unable to create teacher login account.");state.db.teachers.unshift({id,schoolId:state.session.schoolId,name,gender,bloodGroup,dob,designation,subject,assignedClassId,email,phone,address,qualification,joinedAt,createdAt:new Date().toISOString(),selfAttendance:{}}),await saveDB(),typeof extraAction=="function"&&["male","female"].includes(gender)&&await extraAction({action:"set-gender",loginId:id,gender}).catch(()=>{}),typeof loadServices=="function"&&loadServices(!0).catch(()=>{}),closeModal(),render(),showToast(`Added teacher ${name} (${id}) with full details.`,"success")}catch(err){showToast(err.message||"Unable to add teacher.","error"),submitBtn&&(submitBtn.disabled=!1,submitBtn.textContent="Add Teacher")}}function openEditTeacherModal(teacherId){const t=state.db.teachers.find(x=>x.schoolId===state.session.schoolId&&x.id===teacherId);if(!t)return;const schoolClasses=getSchoolClasses(state.session.schoolId),locked=!!t.locked,currentGender=t.gender||typeof extras<"u"&&extras?.genders?.[t.id]||"";openModal(`
        <div class="p-5 flex flex-col max-h-[88vh]">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-lavenderCard text-lavenderIcon">Teacher Profile Editor</span>
              <h3 class="text-base font-extrabold text-slate-900 mt-1">${escapeHtml(t.name)} (${escapeHtml(t.id)})</h3>
            </div>
            <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600"><i data-lucide="x" class="w-4 h-4"></i></button>
          </div>
          <div class="overflow-y-auto no-scrollbar py-3 space-y-4 flex-1">
            <form onsubmit="saveEditedTeacher(event, '${escapeHtml(t.id)}')" class="space-y-3">
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Full Name</label>
                <input id="edit-tea-name" type="text" required value="${escapeHtml(t.name||"")}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
              </div>
              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Gender</label>
                  <select id="edit-tea-gender" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50">
                    <option value="">Select Gender</option>
                    <option value="male" ${currentGender==="male"?"selected":""}>Male</option>
                    <option value="female" ${currentGender==="female"?"selected":""}>Female</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Blood Group</label>
                  <select id="edit-tea-blood" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50">
                    <option value="">Not Set</option>
                    ${["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(bg=>`<option value="${bg}" ${t.bloodGroup===bg?"selected":""}>${bg}</option>`).join("")}
                  </select>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Date of Birth</label>
                  <input id="edit-tea-dob" type="date" value="${escapeHtml(t.dob||"")}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Date of Joining</label>
                  <input id="edit-tea-joined" type="date" value="${escapeHtml(t.joinedAt||"")}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
              </div>
              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Designation</label>
                  <input id="edit-tea-desig" type="text" required value="${escapeHtml(t.designation||"Subject Faculty")}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Subject</label>
                  <input id="edit-tea-sub" type="text" required value="${escapeHtml(t.subject||"")}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
              </div>
              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Assigned Class <span class="text-slate-400 font-normal">(Optional)</span></label>
                  <select id="edit-tea-cls" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50">
                    <option value="">Not Assigned (Optional)</option>
                    ${schoolClasses.map(c=>`<option value="${escapeHtml(c.id)}" ${t.assignedClassId===c.id?"selected":""}>${escapeHtml(c.name)}${c.section?` (${escapeHtml(c.section)})`:""}</option>`).join("")}
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Phone Number</label>
                  <input id="edit-tea-phone" type="tel" inputmode="numeric" maxlength="15" pattern="[0-9]{7,15}" placeholder="9876543210" value="${escapeHtml(String(t.phone||"").replace(/\D/g,""))}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
              </div>
              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Email Address</label>
                  <input id="edit-tea-email" type="email" value="${escapeHtml(t.email||"")}" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
                <div>
                  <label class="block text-[11px] font-bold text-slate-700 mb-1">Qualification</label>
                  <input id="edit-tea-qual" type="text" maxlength="140" value="${escapeHtml(t.qualification||"")}" placeholder="e.g., M.Sc., B.Ed." class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">
                </div>
              </div>
              <div>
                <label class="block text-[11px] font-bold text-slate-700 mb-1">Home Address</label>
                <textarea id="edit-tea-address" rows="2" maxlength="320" placeholder="Full residential address" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold">${escapeHtml(t.address||"")}</textarea>
              </div>
              <div class="flex items-center gap-2">
                <button type="submit" class="flex-1 py-2.5 rounded-xl bg-lavenderIcon text-white text-xs font-bold shadow">Save Teacher Details</button>
                <button type="button" onclick="fxOpenResetPasswordModal('${escapeHtml(t.id)}','${escapeHtml(t.name||t.id)}','Teacher')" class="px-3 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold shrink-0">Reset Password</button>
              </div>
            </form>

            <div class="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-3">
              <div>
                <h4 class="text-xs font-extrabold text-slate-900">Profile Access Status</h4>
                <p class="text-[11px] text-slate-500">${locked?"Locked \u2014 teacher can only message Principal.":"Active \u2014 teacher has full portal access."}</p>
              </div>
              <button type="button" onclick="fxToggleTeacherLock('${escapeHtml(t.id)}', ${locked?"false":"true"}).then(() => openEditTeacherModal('${escapeHtml(t.id)}'))" class="px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 ${locked?"bg-emerald-600 text-white":"bg-rose-600 text-white"}">
                ${locked?"Unlock":"Lock"}
              </button>
            </div>
          </div>
        </div>
      `)}async function saveEditedTeacher(e,teacherId){e.preventDefault();const t=state.db.teachers.find(x=>x.schoolId===state.session.schoolId&&x.id===teacherId);if(!t)return;const newName=document.getElementById("edit-tea-name").value.trim(),gender=document.getElementById("edit-tea-gender")?.value||"";t.name=newName||t.name,t.gender=gender,t.bloodGroup=document.getElementById("edit-tea-blood")?.value||"",t.dob=document.getElementById("edit-tea-dob")?.value||"",t.joinedAt=document.getElementById("edit-tea-joined")?.value||t.joinedAt,t.designation=document.getElementById("edit-tea-desig").value.trim()||t.designation,t.subject=document.getElementById("edit-tea-sub").value.trim()||t.subject,t.assignedClassId=document.getElementById("edit-tea-cls").value||"";const nextPhone=document.getElementById("edit-tea-phone").value.trim().replace(/\D/g,""),nextEmail=document.getElementById("edit-tea-email").value.trim().toLowerCase();if(nextPhone&&!/^\d{7,15}$/.test(nextPhone)){showToast("Phone number must contain only numbers (7\u201315 digits).","error");return}if(nextEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(nextEmail)){showToast("Please enter a valid email address.","error");return}t.phone=nextPhone,t.email=nextEmail,t.qualification=document.getElementById("edit-tea-qual")?.value.trim()||"",t.address=document.getElementById("edit-tea-address")?.value.trim()||"";try{await fetch("/api/portal-accounts",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"rename",loginId:teacherId,displayName:t.name})}).catch(()=>{}),await saveDB(),typeof extraAction=="function"&&["male","female"].includes(gender)&&await extraAction({action:"set-gender",loginId:teacherId,gender}).catch(()=>{}),typeof loadServices=="function"&&loadServices(!0).catch(()=>{}),closeModal(),render(),showToast(`Updated teacher ${t.name}`,"success")}catch(err){showToast(err.message||"Unable to save teacher details.","error")}}function deleteTeacherPrompt(teacherId){const t=state.db.teachers.find(x=>x.schoolId===state.session.schoolId&&x.id===teacherId);t&&confirmDeleteModal({entityType:"Teacher",entityName:`${t.name} (${t.id})`,requiredId:t.id,onConfirm:async()=>{try{const response=await fetch(`/api/portal-accounts?loginId=${encodeURIComponent(teacherId)}`,{method:"DELETE"}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to deactivate teacher.");state.db.teachers=state.db.teachers.filter(x=>!(x.schoolId===state.session.schoolId&&x.id===teacherId)),await saveDB(),showToast(`Teacher "${t.name}" deactivated.`,"success"),render()}catch(error){showToast(error.message||"Unable to deactivate teacher.","error")}}})}function renderPrincipalFeesView(school){const schoolClasses=getSchoolClasses(school.id),schoolStudents=getSchoolStudents(school.id),allFees=typeof serviceData<"u"&&Array.isArray(serviceData.fees)?serviceData.fees:[],paidFees=allFees.filter(f=>f.paid),unpaidFees=allFees.filter(f=>!f.paid),collectedTotal=paidFees.reduce((sum,f)=>sum+(Number(f.amount)||0),0),pendingTotal=unpaidFees.reduce((sum,f)=>sum+(Number(f.amount)||0),0),receiptGroups=new Map;paidFees.forEach(fee=>{const key=fee.receiptNo||`${fee.studentAdm}:${fee.month}:${fee.paidAt||fee.id}`,entry=receiptGroups.get(key)||{receiptNo:fee.receiptNo||"",studentAdm:fee.studentAdm,month:fee.month,paidAt:fee.paidAt||"",paidBy:fee.paidBy||fee.paymentMethod||"Accountant",amount:0};entry.amount+=Number(fee.amount)||0,String(fee.paidAt||"")>String(entry.paidAt||"")&&(entry.paidAt=fee.paidAt),receiptGroups.set(key,entry)});const recentReceipts=[...receiptGroups.values()].sort((a,b)=>String(b.paidAt||"").localeCompare(String(a.paidAt||""))).slice(0,8),studentNameOf=adm=>{const st=schoolStudents.find(s=>s.adm===adm);return st?`${st.name} (${st.studentClass||st.adm})`:adm};return`
        <div class="space-y-4 animate-in">
          <div class="flex items-center justify-between gap-2">
            <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
              <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Dashboard
            </button>
            <button type="button" onclick="navigatePortal('receipt-verification')" class="px-3 py-2 rounded-xl bg-teal-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm hover:opacity-95">
              <i data-lucide="badge-check" class="w-3.5 h-3.5"></i> Verify Receipt
            </button>
          </div>

          <div class="bg-blushCard rounded-3xl p-4 flex items-center justify-between">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-blushIcon">Fee Structure &amp; Live Collection</span>
              <h1 class="text-lg font-extrabold text-slate-900 mt-0.5">Class Fees &amp; School Sync</h1>
              <p class="text-xs text-slate-600 mt-0.5">Live synced with student payments and accountant ledger for ${escapeHtml(school.name)}</p>
            </div>
            <div class="w-11 h-11 rounded-2xl bg-blushIcon text-white flex items-center justify-center shadow">
              <i data-lucide="wallet" class="w-5 h-5"></i>
            </div>
          </div>

          <section class="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-soft space-y-3">
            <div class="flex items-center justify-between gap-2">
              <h2 class="text-sm font-extrabold text-slate-900">School Fee Sync Summary</h2>
              <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">${recentReceipts.length} recent receipt${recentReceipts.length===1?"":"s"}</span>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div class="rounded-2xl bg-emerald-50 border border-emerald-100 p-3">
                <p class="text-[10px] font-bold uppercase text-emerald-700">Collected in School</p>
                <p class="text-base font-extrabold text-emerald-900 mt-0.5 tabular-nums">INR ${collectedTotal.toLocaleString("en-IN")}</p>
              </div>
              <div class="rounded-2xl bg-rose-50 border border-rose-100 p-3">
                <p class="text-[10px] font-bold uppercase text-rose-700">Pending Dues</p>
                <p class="text-base font-extrabold text-rose-900 mt-0.5 tabular-nums">INR ${pendingTotal.toLocaleString("en-IN")}</p>
              </div>
            </div>
            ${recentReceipts.length?`
              <div class="space-y-1.5 pt-1">
                <p class="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500">Latest Marked Paid Across School</p>
                <div class="divide-y divide-slate-100">
                  ${recentReceipts.map(r=>`
                    <div class="py-2 flex items-center justify-between gap-2 text-xs">
                      <div class="min-w-0 flex-1">
                        <p class="font-bold text-slate-900 truncate">${escapeHtml(studentNameOf(r.studentAdm))}</p>
                        <p class="text-[11px] text-slate-500 truncate">${escapeHtml(r.month||"")} &bull; ${escapeHtml(r.paidBy)}${r.receiptNo?" &bull; "+escapeHtml(r.receiptNo):""}</p>
                      </div>
                      <span class="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold tabular-nums shrink-0">INR ${r.amount.toLocaleString("en-IN")} Paid</span>
                    </div>
                  `).join("")}
                </div>
              </div>
            `:'<p class="text-xs text-slate-400">No student payments recorded yet.</p>'}
          </section>

          <section class="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 class="text-sm font-extrabold text-slate-900">School Letterhead &amp; Signatures</h2>
              <p class="text-xs text-slate-500 mt-0.5">Upload official school letterhead and Principal / Accountant signatures for receipts and documents.</p>
              <div class="flex flex-wrap gap-2 mt-2 text-[10px] font-bold text-slate-600">
                <span class="px-2 py-0.5 rounded-full bg-slate-100">${serviceData?.receiptAssets?.letterheadUrl?"Letterhead uploaded":"No letterhead"}</span>
                <span class="px-2 py-0.5 rounded-full bg-slate-100">${serviceData?.receiptAssets?.principalSignatureUrl?"Principal signature uploaded":"No Principal signature"}</span>
                <span class="px-2 py-0.5 rounded-full bg-slate-100">${serviceData?.receiptAssets?.accountantSignatureUrl?"Accountant signature uploaded":"No Accountant signature"}</span>
              </div>
            </div>
            <button type="button" onclick="fxOpenReceiptSettings()" class="shrink-0 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-extrabold transition">
              Upload Letterhead &amp; Signatures
            </button>
          </section>

          <div class="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-soft space-y-3">
            ${(()=>{const selectedClass=schoolClasses.find(c=>c.id===state.session.principalFeeClassId)||schoolClasses[0]||null;if(!selectedClass)return'<p class="text-xs text-slate-400 text-center py-4">No classes created in this school yet.</p>';const classStudents=schoolStudents.filter(s=>s.classId===selectedClass.id),baseItems=Array.isArray(serviceData?.baseFees?.[selectedClass.id])?serviceData.baseFees[selectedClass.id]:[];return`
                <div class="flex items-center justify-between gap-2.5 flex-wrap border-b border-slate-100 pb-3">
                  <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0 flex-1" role="tablist" aria-label="Select class for fees">
                    ${schoolClasses.map(cls=>{const active=cls.id===selectedClass.id,stuCount=schoolStudents.filter(s=>s.classId===cls.id).length;return`<button type="button" role="tab" aria-selected="${active}" onclick="selectPrincipalFeeClass('${escapeHtml(cls.id)}')" class="px-3 py-2 rounded-xl text-xs font-extrabold border transition shrink-0 whitespace-nowrap ${active?"bg-teal-700 border-teal-700 text-white shadow-sm":"bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"}">${escapeHtml(cls.name)} (${escapeHtml(cls.section)}) &bull; ${stuCount}</button>`}).join("")}
                  </div>
                  <button type="button" id="principal-set-base-fees-btn" onclick="fxOpenBaseFees('${escapeHtml(selectedClass.id)}')" class="ml-auto shrink-0 px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm transition whitespace-nowrap">
                    <i data-lucide="sliders-horizontal" class="w-3.5 h-3.5"></i> Set Base Fees
                  </button>
                </div>
                <div class="rounded-2xl bg-slate-50 border border-slate-200/70 px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap">
                  <div class="min-w-0">
                    <p class="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Class Base Fee Plan &bull; ${escapeHtml(selectedClass.name)} (${escapeHtml(selectedClass.section)})</p>
                    <p class="text-xs font-bold text-slate-800 mt-0.5 truncate">${baseItems.length?baseItems.map(i=>`${escapeHtml(i.category)}: INR ${Number(i.amount||0).toLocaleString("en-IN")}`).join(" \u2022 "):"No base fees set yet for this class"}</p>
                  </div>
                  <span class="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-extrabold text-slate-600 shrink-0">${classStudents.length} student${classStudents.length===1?"":"s"}</span>
                </div>
                ${classStudents.length?`
                  <div class="divide-y divide-slate-100">
                    ${classStudents.map(stu=>{const stuFees=allFees.filter(f=>f.studentAdm===stu.adm),paidAmt=stuFees.filter(f=>f.paid).reduce((s,f)=>s+(Number(f.amount)||0),0),dueAmt=stuFees.filter(f=>!f.paid).reduce((s,f)=>s+(Number(f.amount)||0),0),statusLabel=stuFees.length?dueAmt>0?paidAmt>0?"Partial":"Due":"Paid":"No fees",statusCls=stuFees.length?dueAmt>0?"bg-amber-100 text-amber-800":"bg-emerald-100 text-emerald-800":"bg-slate-100 text-slate-600";return`
                        <div class="py-2.5 flex items-center justify-between gap-3">
                          <div class="min-w-0 flex-1">
                            <p class="text-xs font-extrabold text-slate-900 truncate">${escapeHtml(stu.name)}</p>
                            <p class="text-[11px] text-slate-500 tabular-nums truncate">ADM ${escapeHtml(stu.adm)} &bull; Paid INR ${paidAmt.toLocaleString("en-IN")} &bull; Due INR ${dueAmt.toLocaleString("en-IN")}</p>
                          </div>
                          <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${statusCls}">${statusLabel}</span>
                        </div>`}).join("")}
                  </div>
                `:'<p class="text-xs text-slate-400 text-center py-4">No students enrolled in this class yet.</p>'}
              `})()}
          </div>
        </div>
      `}function selectPrincipalFeeClass(classId){state.session.principalFeeClassId=classId,render()}function renderPrincipalSettingsView(school){const schoolTeachers=getSchoolTeachers(school.id),schoolStudents=getSchoolStudents(school.id),principalPhoto=school.principalPhotoUrl||typeof extras<"u"&&extras?.principalPhotoUrl||"",prinInitials=String(school.principalName||"PR").split(/\s+/).filter(Boolean).map(w=>w[0]).join("").slice(0,2).toUpperCase()||"PR";return`
        <div class="space-y-4 animate-in">

          <!-- Principal Profile Photo -->
          <section class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-soft">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div class="flex items-center gap-4 min-w-0">
                <div class="relative shrink-0">
                  ${principalPhoto?`<img src="${escapeHtml(principalPhoto)}" alt="${escapeHtml(school.principalName)}" class="w-20 h-20 rounded-2xl object-cover border-2 border-teal-200 shadow-sm bg-white" onerror="this.outerHTML='<div class=\\'w-20 h-20 rounded-2xl bg-[#0e4f57] text-white font-extrabold text-xl flex items-center justify-center\\'>${escapeHtml(prinInitials)}</div>'">`:`<div class="w-20 h-20 rounded-2xl bg-[#0e4f57] text-white font-extrabold text-xl flex items-center justify-center shadow-sm">${escapeHtml(prinInitials)}</div>`}
                </div>
                <div class="min-w-0">
                  <span class="text-[10px] font-extrabold uppercase tracking-wider text-teal-700">Principal Profile</span>
                  <h2 class="text-base font-extrabold text-slate-900 truncate">${escapeHtml(school.principalName)}</h2>
                  <p class="text-xs text-slate-500 mt-0.5 truncate">ID: <span class="font-mono font-bold text-slate-700">${escapeHtml(school.principalId)}</span> &bull; ${escapeHtml(school.name)}</p>
                  <p class="text-[11px] text-slate-400 mt-1">Allowed formats: .png, .jpg, .jpeg (max 4 MB)</p>
                </div>
              </div>
              <div class="flex flex-wrap items-center gap-2 shrink-0">
                <label class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-extrabold cursor-pointer transition shadow-sm">
                  <i data-lucide="camera" class="w-4 h-4"></i>
                  <span>${principalPhoto?"Change Photo":"Upload Photo"}</span>
                  <input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" class="sr-only" onchange="fxUploadPrincipalPhoto(this)" />
                </label>
                ${principalPhoto?'<button type="button" onclick="fxRemovePrincipalPhoto()" class="px-3.5 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-extrabold transition">Remove</button>':""}
              </div>
            </div>
          </section>

          <section class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-soft space-y-3">
            <div>
              <h2 class="text-base font-extrabold text-slate-900">Principal Bio-Data</h2>
              <p class="text-xs text-slate-500 mt-0.5">Personal faculty bio-data including contact info, gender, blood group, and residential address.</p>
            </div>
            ${(()=>{const pp=typeof extras<"u"&&extras?.principalProfile&&typeof extras.principalProfile=="object"?extras.principalProfile:{},pGender=pp.gender||typeof extras<"u"&&extras?.genders?.[school.principalId]||"";return`
                <form onsubmit="fxSavePrincipalBioData(event)" class="grid gap-3 sm:grid-cols-2">
                  <div class="floating-group">
                    <label class="floating-label">Full Name</label>
                    <input type="text" disabled value="${escapeHtml(school.principalName)}" class="floating-input bg-slate-50" />
                  </div>
                  <div class="floating-group">
                    <label class="floating-label">Principal ID</label>
                    <input type="text" disabled value="${escapeHtml(school.principalId)}" class="floating-input bg-slate-50 font-mono" />
                  </div>
                  <div class="floating-group">
                    <label class="floating-label" for="prin-bio-gender">Gender</label>
                    <select id="prin-bio-gender" name="gender" class="floating-input">
                      <option value="">Select Gender</option>
                      <option value="male" ${pGender==="male"?"selected":""}>Male</option>
                      <option value="female" ${pGender==="female"?"selected":""}>Female</option>
                    </select>
                  </div>
                  <div class="floating-group">
                    <label class="floating-label" for="prin-bio-blood">Blood Group</label>
                    <select id="prin-bio-blood" name="bloodGroup" class="floating-input">
                      <option value="">Not Set</option>
                      ${["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(bg=>`<option value="${bg}" ${pp.bloodGroup===bg?"selected":""}>${bg}</option>`).join("")}
                    </select>
                  </div>
                  <div class="floating-group">
                    <label class="floating-label" for="prin-bio-dob">Date of Birth</label>
                    <input id="prin-bio-dob" name="dob" type="date" value="${escapeHtml(pp.dob||"")}" class="floating-input" />
                  </div>
                  <div class="floating-group">
                    <label class="floating-label" for="prin-bio-joined">Date of Joining</label>
                    <input id="prin-bio-joined" name="joinedAt" type="date" value="${escapeHtml(pp.joinedAt||"")}" class="floating-input" />
                  </div>
                  <div class="floating-group">
                    <label class="floating-label" for="prin-bio-phone">Personal Phone</label>
                    <input id="prin-bio-phone" name="phone" type="tel" inputmode="numeric" maxlength="15" pattern="[0-9]{7,15}" placeholder="9876543210" value="${escapeHtml(String(pp.phone||school.phone||"").replace(/\D/g,""))}" class="floating-input" />
                  </div>
                  <div class="floating-group">
                    <label class="floating-label" for="prin-bio-email">Personal Email</label>
                    <input id="prin-bio-email" name="email" type="email" maxlength="160" placeholder="principal@school.edu.in" value="${escapeHtml(pp.email||school.email||"")}" class="floating-input" />
                  </div>
                  <div class="floating-group sm:col-span-2">
                    <label class="floating-label" for="prin-bio-qual">Qualification</label>
                    <input id="prin-bio-qual" name="qualification" type="text" maxlength="140" placeholder="e.g., M.Ed., Ph.D." value="${escapeHtml(pp.qualification||"")}" class="floating-input" />
                  </div>
                  <div class="floating-group sm:col-span-2">
                    <label class="floating-label" for="prin-bio-address">Residential Address</label>
                    <input id="prin-bio-address" name="address" type="text" maxlength="320" placeholder="Full residential address" value="${escapeHtml(pp.address||"")}" class="floating-input" />
                  </div>
                  <button type="submit" class="sm:col-span-2 bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs py-3 rounded-xl shadow-sm transition">Save Principal Bio-Data</button>
                </form>`})()}
          </section>

          <section class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-soft">
            <h2 class="text-base font-extrabold text-slate-900">School Profile & Setup</h2>
            <p class="text-xs text-slate-500 mt-1 mb-4">Keep your school identity and contact information current for families and administrators.</p>
            <form onsubmit="handleSchoolProfileSave(event)" class="grid gap-3 sm:grid-cols-2">
              <div class="floating-group sm:col-span-2">
                <label class="floating-label" for="school-profile-name">School name</label>
                <input id="school-profile-name" name="schoolName" type="text" maxlength="180" required value="${escapeHtml(school.name)}" class="floating-input" />
              </div>
              <div class="floating-group sm:col-span-2">
                <label class="floating-label" for="school-profile-address">School address</label>
                <input id="school-profile-address" name="address" type="text" maxlength="500" required value="${escapeHtml(school.address)}" class="floating-input" />
              </div>
              <div class="floating-group">
                <label class="floating-label" for="school-profile-phone">Official phone</label>
                <input id="school-profile-phone" name="phone" type="tel" inputmode="numeric" maxlength="15" pattern="[0-9]{7,15}" required placeholder="9876543210" value="${escapeHtml(String(school.phone||"").replace(/\D/g,""))}" class="floating-input" />
              </div>
              <div class="floating-group">
                <label class="floating-label" for="school-profile-email">Official email</label>
                <input id="school-profile-email" name="email" type="email" maxlength="254" required value="${escapeHtml(school.email)}" class="floating-input" />
              </div>
              <button type="submit" class="sm:col-span-2 bg-brand hover:bg-brand-hover text-white font-bold text-xs py-3 rounded-xl shadow-btn transition">Save school profile</button>
            </form>
          </section>

          <!-- School Letterhead & Official Signatures -->
          <section class="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-soft space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 class="text-base font-extrabold text-slate-900">School Letterhead &amp; Official Signatures</h2>
                <p class="text-xs text-slate-500 mt-0.5">Upload the official school letterhead and Principal / Accountant signatures stamped on receipts.</p>
              </div>
              <button type="button" onclick="fxOpenReceiptSettings()" class="shrink-0 px-4 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-extrabold transition">
                Upload / Edit Assets
              </button>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                <span class="text-[10px] font-extrabold uppercase text-slate-400 block">School Letterhead</span>
                ${serviceData?.receiptAssets?.letterheadUrl?`<img src="${escapeHtml(serviceData.receiptAssets.letterheadUrl)}" alt="School letterhead" class="mt-2 h-12 max-w-full object-contain">`:'<p class="text-xs text-slate-400 mt-2">Not uploaded</p>'}
              </div>
              <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                <span class="text-[10px] font-extrabold uppercase text-slate-400 block">Principal Signature</span>
                ${serviceData?.receiptAssets?.principalSignatureUrl?`<img src="${escapeHtml(serviceData.receiptAssets.principalSignatureUrl)}" alt="Principal signature" class="mt-2 h-12 max-w-full object-contain">`:'<p class="text-xs text-slate-400 mt-2">Not uploaded</p>'}
              </div>
              <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                <span class="text-[10px] font-extrabold uppercase text-slate-400 block">Accountant Signature</span>
                ${serviceData?.receiptAssets?.accountantSignatureUrl?`<img src="${escapeHtml(serviceData.receiptAssets.accountantSignatureUrl)}" alt="Accountant signature" class="mt-2 h-12 max-w-full object-contain">`:'<p class="text-xs text-slate-400 mt-2">Not uploaded</p>'}
              </div>
            </div>
          </section>

          <!-- Principal Login Password -->
          <div class="bg-white rounded-3xl p-4 border border-slate-200/80 shadow-soft flex items-center justify-between gap-3">
            <div class="min-w-0">
              <h2 class="text-sm font-extrabold text-slate-900">Login Password</h2>
              <p class="text-[11px] text-slate-500 mt-0.5">Reset your Principal login password.</p>
            </div>
            <button type="button" onclick="fxOpenOwnPasswordModal()" class="shrink-0 px-3.5 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-white text-xs font-extrabold shadow-btn transition">
              Reset Password
            </button>
          </div>

        </div>
      `}async function handleSchoolProfileSave(event){event.preventDefault();const form=event.currentTarget,school=state.db.schools.find(item=>item.id===state.session.schoolId);if(!school)return showToast("School profile is unavailable.","error");const rawPhone=String(form.phone.value||"").trim(),phone=rawPhone.replace(/\D/g,""),email=String(form.email.value||"").trim().toLowerCase();if(/[a-zA-Z]/.test(rawPhone)||!/^\d{7,15}$/.test(phone))return showToast("Official phone number must contain only numbers (7\u201315 digits).","error");if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))return showToast("Please enter a valid school email address.","error");const payload={action:"update-profile",schoolId:school.id,schoolName:form.schoolName.value,address:form.address.value,phone,email};try{const response=await fetch("/api/portal-schools",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}),result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Unable to save school profile.");Object.assign(school,result.school),render(),showToast("School profile updated.","success")}catch(error){showToast(error.message||"Unable to save school profile.","error")}}function renderNoticesBoardView(school){const{role,inspectedStudentAdm}=state.session,canPost=(role==="principal"||role==="teacher")&&!inspectedStudentAdm,teacherName=state.db.teachers.find(teacher=>teacher.id===state.session.userId)?.name,canDeleteNotice=notice=>!inspectedStudentAdm&&(role==="principal"||role==="teacher"&&(notice.author===teacherName||notice.author===`${teacherName} (Faculty)`)),visibleNotices=getVisibleNoticesForSession();return`
        <div class="space-y-4 animate-in">
          <div class="flex items-center justify-between">
            <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
              <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Dashboard
            </button>
            ${canPost?`
              <button onclick="openPostNoticeModal()" class="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-skyIcon hover:opacity-95 px-3.5 py-2 rounded-xl shadow-sm transition">
                <i data-lucide="plus" class="w-3.5 h-3.5"></i> Post Notice
              </button>
            `:'<span class="text-xs font-bold text-skyIcon">All notices marked read</span>'}
          </div>

          <div class="bg-skyCard rounded-3xl p-5 flex items-center justify-between">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-skyIcon">Circulars & Announcements</span>
              <h1 class="text-xl font-extrabold text-slate-900 mt-0.5">Notices Board</h1>
              <p class="text-xs text-slate-600 mt-1">${visibleNotices.length} Active Announcements</p>
            </div>
            <div class="w-12 h-12 rounded-2xl bg-skyIcon text-white flex items-center justify-center shadow">
              <i data-lucide="megaphone" class="w-6 h-6"></i>
            </div>
          </div>

          <div class="space-y-3">
            ${visibleNotices.length===0?`
              <div class="bg-white rounded-2xl p-6 text-center text-xs text-slate-500 border border-slate-200/70">No notices published for this school yet.</div>
            `:visibleNotices.map(n=>`
              <article class="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-soft space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="px-2.5 py-0.5 rounded-full bg-skyCard text-skyIcon text-[10px] font-extrabold">${escapeHtml(n.category)}</span>
                    <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">${escapeHtml(getAudienceLabel(n.targetAudience))}</span>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <span class="text-[11px] text-slate-400 font-medium">${escapeHtml(n.date)}</span>
                    ${canDeleteNotice(n)?`
                      <button onclick="deleteNoticePrompt(${escapeHtml(JSON.stringify(String(n.id)))})" class="p-1 rounded-lg text-rose-500 hover:bg-rose-50" title="Delete Notice">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    `:""}
                  </div>
                </div>
                <h2 onclick="openNoticeDetailModal(${escapeHtml(JSON.stringify(String(n.id)))})" class="cursor-pointer text-sm font-extrabold text-slate-900 hover:text-indigo-700 transition">${escapeHtml(n.title)}</h2>
                <p class="text-xs text-slate-600 leading-relaxed">${escapeHtml(n.body)}</p>
                <div class="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                  <span>By ${escapeHtml(n.author)}</span>
                  <button onclick="openNoticeDetailModal(${escapeHtml(JSON.stringify(String(n.id)))})" class="font-bold text-indigo-600 hover:underline">Read Full</button>
                </div>
              </article>
            `).join("")}
          </div>
        </div>
      `}function openNoticeDetailModal(noticeId){const n=state.db.notices.find(item=>item.id===noticeId&&item.schoolId===state.session.schoolId);n&&(n.unread&&(n.unread=!1,saveDB(),render()),openModal(`
        <div class="p-5 space-y-3">
          <div class="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="px-2.5 py-0.5 rounded-full bg-skyCard text-skyIcon text-[10px] font-extrabold">${escapeHtml(n.category)}</span>
                <span class="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold">${escapeHtml(getAudienceLabel(n.targetAudience))}</span>
              </div>
              <h3 class="text-base font-extrabold text-slate-900 mt-1.5">${escapeHtml(n.title)}</h3>
              <p class="text-[11px] text-slate-400 mt-0.5">${escapeHtml(n.date)} \u2022 ${escapeHtml(n.author)}</p>
            </div>
            <button onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>
          <p class="text-xs text-slate-700 leading-relaxed">${escapeHtml(n.body)}</p>
        </div>
      `))}function openPostNoticeModal(){const schoolClasses=getSchoolClasses(state.session.schoolId);openModal(`
        <div class="p-5">
          <div class="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 class="text-base font-extrabold text-slate-900">Publish New Circular / Notice</h3>
            <button onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600">
              <i data-lucide="x" class="w-4 h-4"></i>
            </button>
          </div>
          <form onsubmit="submitNewNotice(event)" class="pt-3 space-y-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Target Audience</label>
              <select id="notice-audience-input" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50">
                <option value="ALL">Whole School (All Classes & Students)</option>
                ${schoolClasses.map(c=>`<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)} (${escapeHtml(c.section)}) Only</option>`).join("")}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Category</label>
              <select id="notice-cat-input" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50">
                <option value="Examinations">Examinations</option>
                <option value="Academics">Academics</option>
                <option value="Administration">Administration</option>
                <option value="Events">Events</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Headline</label>
              <input id="notice-title-input" type="text" required placeholder="e.g., Holiday Notice for Friday" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs">
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 mb-1">Announcement Details</label>
              <textarea id="notice-body-input" rows="3" required placeholder="Enter notice message..." class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"></textarea>
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-skyIcon hover:opacity-95 text-white text-xs font-bold shadow transition">
              Publish Notice
            </button>
          </form>
        </div>
      `)}function submitNewNotice(e){e.preventDefault();const targetAudience=document.getElementById("notice-audience-input").value,category=document.getElementById("notice-cat-input").value,title=document.getElementById("notice-title-input").value.trim(),body=document.getElementById("notice-body-input").value.trim();if(!title||!body)return;const{dateStr}=getLiveTimeInfo(),school=state.db.schools.find(s=>s.id===state.session.schoolId);let author="School Administration";if(state.session.role==="principal"&&school)author=`${school.principalName} (Principal)`;else if(state.session.role==="teacher"){const tea=state.db.teachers.find(t=>t.schoolId===state.session.schoolId&&t.id===state.session.userId);tea&&(author=`${tea.name} (Faculty)`)}state.db.notices.unshift({id:"NOT-"+Date.now(),schoolId:state.session.schoolId,targetAudience,category,title,body,author,date:dateStr,unread:!0,photoUrl:""}),saveDB(),closeModal(),render(),showToast(`Notice published to ${getAudienceLabel(targetAudience)}`,"success")}function deleteNoticePrompt(noticeId){const n=state.db.notices.find(x=>x.id===noticeId&&x.schoolId===state.session.schoolId);n&&confirmDeleteModal({entityType:"Notice",entityName:`${n.title} (${n.id})`,requiredId:n.id,onConfirm:()=>{state.db.notices=state.db.notices.filter(x=>!(x.schoolId===state.session.schoolId&&x.id===noticeId)),saveDB(),showToast("Notice deleted.","success"),render()}})}function fxRevealCalendarIfPartial(elOrId){const el=typeof elOrId=="string"?document.getElementById(elOrId):elOrId;if(!el)return;const scroller=document.getElementById("portal-main-scroll"),rect=el.getBoundingClientRect();if(scroller){const sRect=scroller.getBoundingClientRect(),pad=16;rect.height<=sRect.height?rect.bottom>sRect.bottom?scroller.scrollBy({top:rect.bottom-sRect.bottom+pad,behavior:"smooth"}):rect.top<sRect.top&&scroller.scrollBy({top:rect.top-sRect.top-pad,behavior:"smooth"}):(rect.top<sRect.top||rect.bottom>sRect.bottom)&&scroller.scrollBy({top:rect.top-sRect.top-pad,behavior:"smooth"});return}const vh=window.innerHeight||document.documentElement.clientHeight;rect.bottom>vh?window.scrollBy({top:rect.bottom-vh+16,behavior:"smooth"}):rect.top<0&&window.scrollBy({top:rect.top-16,behavior:"smooth"})}function render(fromHistory,noAnim){const app=document.getElementById("app");if(!app)return;if(state.booting){app.innerHTML=renderSplash();return}const prevScrollEl=document.getElementById("portal-main-scroll")||document.getElementById("admin-main-scroll"),prevScrollTop=prevScrollEl?prevScrollEl.scrollTop:0,activeEl=document.activeElement,prevFocusId=activeEl&&activeEl.id&&["INPUT","TEXTAREA","SELECT"].includes(activeEl.tagName)?activeEl.id:null,prevSelStart=prevFocusId&&typeof activeEl.selectionStart=="number"?activeEl.selectionStart:null,prevSelEnd=prevFocusId&&typeof activeEl.selectionEnd=="number"?activeEl.selectionEnd:null,prevCtx=window.__esRenderCtx||null,currCtx=`${state.screen}:${state.session?.role||""}:${state.session?.activeView||""}:${state.adminTab||""}:${state.selectedSchoolId||""}:${state.session?.inspectedStudentAdm||""}:${state.session?.inspectedProfile?.id||""}`,isSameView=!!(prevCtx&&prevCtx===currCtx);noAnim||fromHistory||isSameView?app.classList.add("no-anim"):app.classList.remove("no-anim");let html="";if(state.screen==="verify"?html=renderVerifyScreen():state.screen==="school_login"?html=renderSchoolLoginScreen():state.screen==="admin_login"?html=renderAdminLoginScreen():state.screen==="admin_portal"?html=renderAdminPortal():state.screen==="portal"?(!state.assignmentsLoaded&&!state.assignmentsLoading&&state.session&&state.session.role!=="librarian"&&state.session.role!=="accountant"&&loadAssignments(),html=renderPostLoginPortal()):html=renderVerifyScreen(),app.innerHTML=html,window.__esRenderCtx=currCtx,isSameView){const nextScrollEl=document.getElementById("portal-main-scroll")||document.getElementById("admin-main-scroll");if(nextScrollEl&&prevScrollTop>0&&(nextScrollEl.scrollTop=prevScrollTop),prevFocusId){const restored=document.getElementById(prevFocusId);if(restored&&typeof restored.focus=="function"&&(restored.focus({preventScroll:!0}),prevSelStart!==null&&typeof restored.setSelectionRange=="function"))try{restored.setSelectionRange(prevSelStart,prevSelEnd??prevSelStart)}catch{}}}refreshLucideIcons(),fromHistory||syncUrl(state.replaceUrl),state.replaceUrl=!1}document.addEventListener("gesturestart",e=>{e.target?.closest?.("[data-photo-viewer-image]")||e.preventDefault()},{passive:!1}),document.addEventListener("gesturechange",e=>{e.target?.closest?.("[data-photo-viewer-image]")||e.preventDefault()},{passive:!1}),document.addEventListener("touchmove",e=>{e.touches&&e.touches.length>1&&!e.target?.closest?.("[data-photo-viewer-image]")&&e.preventDefault()},{passive:!1}),setInterval(()=>{if(document.visibilityState==="hidden")return;const now=new Date,clockEls=document.querySelectorAll("[data-live-clock-text]");if(clockEls.length){const formattedTime=now.toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit",second:"2-digit"});clockEls.forEach(el=>{el.textContent!==formattedTime&&(el.textContent=formattedTime)})}const clockEl=document.getElementById("live-clock-pill");if(clockEl&&!clockEl.querySelector("[data-live-clock-text]")){const formattedTime=now.toLocaleTimeString("en-US",{hour:"2-digit",minute:"2-digit",second:"2-digit"});clockEl.textContent!==formattedTime&&(clockEl.textContent=formattedTime)}const dateEls=document.querySelectorAll("[data-live-date]");if(dateEls.length){const nextDate=now.toLocaleDateString(void 0,{weekday:"long",month:"long",day:"numeric"});dateEls.forEach(el=>{el.textContent!==nextDate&&(el.textContent=nextDate)})}typeof esLectureStatusInfo=="function"&&document.querySelectorAll("[data-live-lecture-start]").forEach(badge=>{const start24=badge.getAttribute("data-live-lecture-start"),end24=badge.getAttribute("data-live-lecture-end"),st=esLectureStatusInfo(start24,end24,now);badge.textContent!==st.label&&(badge.textContent=st.label),badge.className=`${st.cls} shrink-0`})},1e3);function computePortalSyncSignature(){try{return JSON.stringify([state.db,typeof serviceData<"u"?serviceData:null,typeof extras<"u"?extras:null,state.assignments])}catch{return""}}let portalBgSyncBusy=!1,portalSyncSignature="";async function syncPortalRealtime(){if(!(portalBgSyncBusy||state.booting||!state.session)&&document.visibilityState!=="hidden"){if(state.screen==="admin_portal"){portalBgSyncBusy=!0;try{const prevDbSig=portalSyncSignature||JSON.stringify(state.db),[dataPayload]=await Promise.all([fetch("/api/portal-data",{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null),loadAdminPlatformData(!0)]);if(dataPayload&&dataPayload.data){state.db=dataPayload.data;const nextDbSig=JSON.stringify(state.db);if(portalSyncSignature=nextDbSig,nextDbSig!==prevDbSig){const activeTag=document.activeElement?document.activeElement.tagName:"";["INPUT","TEXTAREA","SELECT"].includes(activeTag)||render(!0,!0)}}}finally{portalBgSyncBusy=!1}return}if(state.screen==="portal"){portalBgSyncBusy=!0;try{const beforeSig=portalSyncSignature||computePortalSyncSignature(),tasks=[fetch("/api/portal-data",{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null),typeof loadServices=="function"?loadServices(!0).catch(()=>null):Promise.resolve(),["librarian","accountant"].includes(state.session.role)?Promise.resolve(null):fetch("/api/portal-assignments",{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null)],[dataPayload,,assignPayload]=await Promise.all(tasks);if(dataPayload&&dataPayload.data&&(state.db=dataPayload.data,typeof extras<"u"&&Array.isArray(extras.myReadNoticeIds)&&extras.myReadNoticeIds.length&&Array.isArray(state.db.notices))){const readSet=new Set(extras.myReadNoticeIds);state.db.notices.forEach(n=>{n&&readSet.has(n.id)&&(n.unread=!1)})}assignPayload&&Array.isArray(assignPayload.assignments)&&(state.assignments=assignPayload.assignments,state.assignmentsLoaded=!0);const afterSig=computePortalSyncSignature();if(portalSyncSignature=afterSig,afterSig===beforeSig)return;const modalRoot=document.getElementById("modal-root"),hasOpenModal=modalRoot&&!modalRoot.classList.contains("hidden")&&modalRoot.innerHTML.trim()!=="",activeTag=document.activeElement?document.activeElement.tagName:"",isTyping=["INPUT","TEXTAREA","SELECT"].includes(activeTag);if(!hasOpenModal&&!isTyping){const scrollEl=document.getElementById("portal-main-scroll")||document.getElementById("admin-main-scroll"),scrollTop=scrollEl?scrollEl.scrollTop:0;render(!0,!0);const nextScrollEl=document.getElementById("portal-main-scroll")||document.getElementById("admin-main-scroll");nextScrollEl&&(nextScrollEl.scrollTop=scrollTop)}}finally{portalBgSyncBusy=!1}}}}setInterval(syncPortalRealtime,12e3),document.addEventListener("visibilitychange",()=>{document.visibilityState==="visible"&&syncPortalRealtime()}),state.booting=!0,render(),Promise.all([loadDB(),loadPlatformBranding(!0)]).then(()=>{state.booting=!1,applyPathToState(),state.replaceUrl=!0,render(),state.screen==="admin_portal"&&loadAdminPlatformData(!0),state.screen==="portal"&&typeof fxEnsurePortalHistoryGuard=="function"&&fxEnsurePortalHistoryGuard()});
