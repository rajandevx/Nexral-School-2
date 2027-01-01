"use strict";let extras={classwork:[],duties:[],onlineTests:[],mcqBank:[],onlineTestSubmissions:[],homeworkDone:{},homeworkSubmissions:[],archivedNotes:[],sessionPromotions:[],events:[],expenses:[],expenseCategories:[],teachers:[],staffDirectory:[],chatStudents:[],schoolPrincipal:null,classes:[],drivers:[],leaves:[],transport:{},elibrary:[],exams:[],results:[],subscription:[],notifications:[],messages:[],genders:{},urgentAnnouncement:null,teacherLocked:!1,studentLocked:!1,staffLocked:!1,profileLocked:!1,staffProfiles:{},secureFolderSummary:null,myReadNoticeIds:[],principalPhotoUrl:"",principalProfile:{},loaded:!1};const FX={cwDate:toLocalDateStr(),cwMonth:new Date().getMonth(),cwYear:new Date().getFullYear(),cwClassId:null,teacherWorkClass:null,teacherWorkSubject:"",teacherWorkText:"",feeClassId:null,feeAdm:null,feeYear:new Date().getFullYear(),feeOpen:null,feeStatus:"all",studentFeeOpen:null,acctFeeClassId:null,acctFeeSearch:"",secureFolderUnlocked:!1,secureFolderPass:"",secureFolderTab:"settings",secureFolderSection:"",sfPassScope:"",sfPasswordsMap:{},sfPasswordsAccounts:[],sfPasswordsLoaded:!1,sfPasswordsLoading:!1,sfPasswordsError:"",secureFolderData:null,libClass:null,libAdm:null,elPub:null,elClass:null,ttDay:null,teacherTtDay:null,adminTtClass:null,adminTtDay:"all",vanClass:null,vanSearch:"",selectedVanId:null,vanAssignStop:"",vanAssignKm:"4.5",vanShift:new Date().getHours()>=12?"afternoon":"morning",expandedSubId:null,dutyTeacherId:"",dutyMode:"date",dutyDays:["Monday","Wednesday","Friday"],onlineTestFilter:"all",onlineTestSubject:"all",teacherTestClass:null,teacherTestCustomSubject:!1,teacherTestView:"tests",teacherTestMode:"link",teacherTestDate:toLocalDateStr(),teacherTestSubject:"",teacherTestTitle:"",teacherTestLink:"",teacherTestFilter:"all",teacherTestListSubject:"all",selectedBankIds:[],draftTestMcqs:[],draftTestQuestions:[],bankKindFilter:"all",bankCreateKind:"mcq",bankSubjectFilter:"all",mcqUploadRows:[],mcqUploadFileName:"",mcqUploadBusy:!1,activeTestTake:{testId:"",answers:{},submitting:!1},eventFilter:"all",editingEventId:null,showEventForm:!1,expenseMonth:null,expenseYear:null,qaRole:null,qaDraft:null,qaSaving:!1,qaDragId:null,chatCategory:null,chatClassId:null,chatTarget:null,chatSearch:"",chatOwnerKey:null,chatDraft:"",chatPhotoUrl:"",teacherPreviewId:null,staffPreviewId:null,rosterCategory:"all",askedGender:!0,notifShown:{},resultClass:null,resultExam:null,resultStudentAdm:null,feeHistory:!1,feeHistoryMode:"recent",preserveFeeHistory:!1,elSubject:null,attendanceDraft:{},teacherFeeAdm:null,teacherFeeClassId:null,teacherFeeSearch:"",teacherFeeStatus:"all",receiptSearch:"",massAdd:{classId:"",fileName:"",rows:[],parsing:!1,saving:!1,parseError:"",result:null}},MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"],h=value=>escapeHtml(value),fxCard="es-card p-4 space-y-3",FX_CHAT_RETENTION_DAYS=7;function fxMessageFresh(m){const created=Date.parse(String(m?.createdAt||""));return Number.isFinite(created)?created>=Date.now()-FX_CHAT_RETENTION_DAYS*24*60*60*1e3:!1}function fxMessagePreview(m){if(!m)return"";const text=String(m.text||"").trim();return text||(m.photoUrl?"Photo":"")}async function loadExtras(){try{const response=await fetch("/api/portal-extras",{cache:"no-store"});if(!response.ok)return;const data=await response.json();if(extras={classwork:[],duties:[],onlineTests:[],mcqBank:[],onlineTestSubmissions:[],homeworkDone:{},homeworkSubmissions:[],archivedNotes:[],sessionPromotions:[],events:[],expenses:[],expenseCategories:[],teachers:[],staffDirectory:[],chatStudents:[],schoolPrincipal:null,classes:[],drivers:[],leaves:[],profileRequests:[],transport:{},elibrary:[],exams:[],results:[],subscription:[],notifications:[],messages:[],genders:{},urgentAnnouncement:null,teacherLocked:!1,studentLocked:!1,staffLocked:!1,profileLocked:!1,staffProfiles:{},secureFolderSummary:null,myReadNoticeIds:[],principalPhotoUrl:"",principalProfile:{},...data,loaded:!0},extras.messages=(Array.isArray(extras.messages)?extras.messages:[]).filter(fxMessageFresh),Array.isArray(extras.myReadNoticeIds)&&extras.myReadNoticeIds.length&&Array.isArray(state?.db?.notices)){const readSet=new Set(extras.myReadNoticeIds);state.db.notices.forEach(n=>{n&&readSet.has(n.id)&&(n.unread=!1)})}state?.screen==="portal"&&state.session?.activeView==="messages"&&FX.chatTarget&&!state.session.inspectedStudentAdm&&!state.session.inspectedProfile&&fxClearChatNotificationForTarget(FX.chatTarget,!1)}catch{}}async function extraAction(body,options={}){const response=await fetch("/api/portal-extras",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}),result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Unable to save.");return options.refresh!==!1&&await Promise.all([loadExtras(),fetch("/api/portal-data",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(payload=>{if(payload&&payload.data&&(state.db=payload.data,Array.isArray(extras.myReadNoticeIds)&&extras.myReadNoticeIds.length&&Array.isArray(state.db.notices))){const readSet=new Set(extras.myReadNoticeIds);state.db.notices.forEach(n=>{n&&readSet.has(n.id)&&(n.unread=!1)})}}).catch(()=>{})]),result}const _fxLoadServices=loadServices;loadServices=async function(silent=!1){await Promise.all([_fxLoadServices(silent),loadExtras()])};function fxValidateUploadFile(file,imageOnly=!1){if(!file)return"Choose a file to upload.";const ext=(file.name||"").includes(".")?String(file.name).split(".").pop().toLowerCase().trim():"",type=String(file.type||"").toLowerCase(),allowedExt=imageOnly?["png","jpg","jpeg"]:["png","jpg","jpeg","pdf"],allowedMime=imageOnly?["image/png","image/jpeg","image/jpg"]:["image/png","image/jpeg","image/jpg","application/pdf"];return ext&&!allowedExt.includes(ext)||type&&!allowedMime.includes(type)||!ext&&!type?imageOnly?"Only .png, .jpg, or .jpeg image files are allowed.":"Only .png, .jpg, .jpeg, or .pdf files are allowed.":file.size===0||file.size>4e6?"Each file must be non-empty and under 4 MB.":null}async function fxUpload(files,options={}){const imageOnly=!!(options&&options.imageOnly),uploaded=[];for(const file of files){const err=fxValidateUploadFile(file,imageOnly);if(err)throw new Error(err);const form=new FormData;form.append("file",file),imageOnly&&form.append("imageOnly","1");const response=await fetch("/api/portal-files",{method:"POST",body:form}),result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Upload failed.");uploaded.push({url:result.url,name:result.name})}return uploaded}function fxBack(label="Dashboard",view="dashboard"){return`<button type="button" onclick="${view==="dashboard"?"if(typeof fxClearAllModuleSubViews==='function')fxClearAllModuleSubViews();navigatePortal('dashboard')":`navigatePortal('${view}')`}" class="es-chip"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>${label}</button>`}function fxHero(title,sub,icon){return`<section class="es-card p-4 flex items-center justify-between gap-3"><div class="min-w-0"><h1 class="text-[17px] font-extrabold text-[color:var(--es-ink)]">${title}</h1><p class="text-[12px] text-[color:var(--es-ink-soft)] mt-0.5">${sub}</p></div><span class="es-stat__icon"><i data-lucide="${icon}" class="w-5 h-5"></i></span></section>`}function fxAlert(title,message){openModal(`<div class="p-6 text-center space-y-3"><span class="mx-auto w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center"><i data-lucide="alert-triangle" class="w-6 h-6"></i></span><h3 class="text-base font-extrabold text-[color:var(--es-ink)]">${h(title)}</h3><p class="text-xs text-[color:var(--es-ink-soft)] leading-relaxed">${h(message)}</p><button type="button" onclick="closeModal()" class="fx-btn w-full">Got it</button></div>`)}function fxConfirm(title,message,confirmLabel="Confirm",danger=!1){return new Promise(resolve=>{let settled=!1;window.__fxConfirmResolve=ok=>{settled||(settled=!0,window.__fxConfirmResolve=null,closeModal(),resolve(!!ok))},openModal(`<div class="p-6 text-center space-y-4">
      <span class="mx-auto w-12 h-12 rounded-2xl ${danger?"bg-rose-100 text-rose-600":"bg-indigo-100 text-indigo-700"} flex items-center justify-center">
        <i data-lucide="${danger?"trash-2":"help-circle"}" class="w-6 h-6"></i>
      </span>
      <div class="space-y-1.5">
        <h3 class="text-base font-extrabold text-[color:var(--es-ink)]">${h(title)}</h3>
        <p class="text-xs text-[color:var(--es-ink-soft)] leading-relaxed">${h(message)}</p>
      </div>
      <div class="flex gap-2 pt-1">
        <button type="button" onclick="window.__fxConfirmResolve && window.__fxConfirmResolve(false)" class="fx-btn fx-btn--ghost flex-1">Cancel</button>
        <button type="button" onclick="window.__fxConfirmResolve && window.__fxConfirmResolve(true)" class="flex-1 min-h-[42px] px-4 py-2 rounded-xl text-white text-xs font-extrabold ${danger?"bg-rose-600 hover:bg-rose-700":"bg-teal-700 hover:bg-teal-800"}">${h(confirmLabel)}</button>
      </div>
    </div>`)})}function fxRenderUrgentBanner(school){const urgent=extras.urgentAnnouncement,canBroadcast=state.session?.role==="principal"&&!state.session?.inspectedProfile&&!state.session?.inspectedStudentAdm;if(urgent&&urgent.active!==!1&&urgent.message){const stamp=urgent.updatedAt?new Date(urgent.updatedAt).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"";return`<section id="urgent-announcement-banner" role="region" aria-label="Urgent Announcement" class="rounded-3xl border-2 border-rose-500/80 bg-gradient-to-r from-rose-600 via-red-600 to-rose-700 text-white p-4 shadow-lg space-y-2">
      <div class="flex items-start justify-between gap-3">
        <div class="flex items-start gap-3 min-w-0">
          <span class="w-10 h-10 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0 mt-0.5">
            <i data-lucide="siren" class="w-5 h-5 text-white" aria-hidden="true"></i>
          </span>
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="px-2 py-0.5 rounded-md bg-white text-rose-700 text-[10px] font-black uppercase tracking-wider">Urgent Notice</span>
              ${stamp?`<span class="text-[10.5px] font-semibold text-rose-100 tabular-nums">${h(stamp)}</span>`:""}
            </div>
            <h2 class="text-sm sm:text-[15px] font-extrabold leading-snug mt-1">${h(urgent.title||"Urgent Announcement")}</h2>
            <p class="text-xs sm:text-[13px] text-rose-50/95 leading-relaxed whitespace-pre-wrap mt-1">${h(urgent.message)}</p>
            ${urgent.updatedBy?`<p class="text-[10.5px] text-rose-100/90 font-semibold mt-1.5">Broadcast by ${h(urgent.updatedBy)}</p>`:""}
          </div>
        </div>
        ${canBroadcast?`<div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="fxOpenUrgentBannerModal()" class="px-2.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-[11px] font-bold">Edit</button>
          <button type="button" onclick="fxClearUrgentAnnouncement()" class="px-2.5 py-1.5 rounded-xl bg-white text-rose-700 hover:bg-rose-50 text-[11px] font-extrabold">Clear</button>
        </div>`:""}
      </div>
    </section>`}return canBroadcast?`<section id="urgent-announcement-admin-bar" class="rounded-2xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 flex items-center justify-between gap-3">
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-8 h-8 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0"><i data-lucide="megaphone" class="w-4 h-4"></i></span>
        <div class="min-w-0">
          <p class="text-xs font-extrabold text-rose-950 truncate">School-Wide Urgent Banner</p>
          <p class="text-[11px] text-rose-700 truncate">Broadcast an emergency notice to every student, teacher &amp; staff dashboard</p>
        </div>
      </div>
      <button type="button" onclick="fxOpenUrgentBannerModal()" class="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-extrabold shrink-0">Broadcast</button>
    </section>`:""}function fxOpenUrgentBannerModal(){const cur=extras.urgentAnnouncement||{};openModal(`<div class="p-5 space-y-3 overflow-y-auto">
    <div class="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
      <div>
        <span class="text-[10px] font-black uppercase tracking-wider text-rose-600">Emergency Broadcast</span>
        <h3 class="text-base font-extrabold text-slate-900">Urgent School Announcement</h3>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form onsubmit="fxSaveUrgentAnnouncement(event)" class="space-y-3">
      <label class="fx-label">Headline / Title
        <input name="title" type="text" maxlength="120" required value="${h(cur.title||"Urgent Announcement")}" placeholder="e.g. Heavy Rain Holiday Tomorrow" class="fx-input">
      </label>
      <label class="fx-label">Emergency Message
        <textarea name="message" rows="4" maxlength="600" required placeholder="Write the emergency notice shown at the top of every portal dashboard..." class="fx-input">${h(cur.message||"")}</textarea>
      </label>
      <div class="flex flex-wrap gap-2 pt-1">
        <button type="submit" class="flex-1 min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold">Broadcast School-Wide</button>
        ${cur.message?'<button type="button" onclick="fxClearUrgentAnnouncement()" class="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold">Clear Banner</button>':""}
        <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Cancel</button>
      </div>
    </form>
  </div>`)}async function fxSaveUrgentAnnouncement(event){event.preventDefault();const f=event.currentTarget;try{await extraAction({action:"set-urgent-announcement",active:!0,title:f.title.value,message:f.message.value}),closeModal(),render(),showToast("Urgent announcement broadcasted across your school.","success","urgent-banner")}catch(error){showToast(error.message||"Unable to broadcast urgent notice.","error")}}async function fxClearUrgentAnnouncement(){try{await extraAction({action:"set-urgent-announcement",active:!1}),closeModal(),render(),showToast("Urgent announcement cleared.","success","urgent-banner")}catch(error){showToast(error.message||"Unable to clear urgent notice.","error")}}function fxViewImage(url,allowZoom=!0){const root=document.getElementById("modal-root");if(!root||(root.className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950 p-3",root.innerHTML=`<div class="relative flex h-full w-full items-center justify-center overflow-hidden" role="dialog" aria-modal="true" aria-label="Photo viewer"><a href="${h(url)}" download class="absolute right-2 top-2 z-10 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-lg"><i data-lucide="download" class="mr-1 inline h-4 w-4"></i>Download</a><button type="button" onclick="closeModal()" aria-label="Close photo" class="absolute left-2 top-2 z-10 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-900 shadow-lg">Close</button>${allowZoom?'<div class="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-xl bg-white p-1 shadow-lg"><button type="button" data-photo-zoom="-0.5" aria-label="Zoom out photo" class="rounded-lg px-3 py-2 text-sm font-bold text-slate-900">\u2212</button><button type="button" data-photo-zoom="0.5" aria-label="Zoom in photo" class="rounded-lg px-3 py-2 text-sm font-bold text-slate-900">+</button></div>':""}<img data-photo-viewer-image src="${h(url)}" alt="Uploaded photo" class="max-h-full max-w-full object-contain" style="touch-action:${allowZoom?"none":"auto"};transform-origin:center;transition:transform 120ms ease-out"></div>`,refreshLucideIcons(),!allowZoom))return;const image=root.querySelector("[data-photo-viewer-image]");let zoom=1,initialDistance=0,initialZoom=1;const pointers=new Map,applyZoom=()=>{image.style.transform=`scale(${zoom})`,image.style.cursor=zoom>1?"zoom-out":"zoom-in"};root.querySelectorAll("[data-photo-zoom]").forEach(button=>{button.addEventListener("click",()=>{zoom=Math.max(1,Math.min(4,zoom+Number(button.dataset.photoZoom))),applyZoom()})}),image.addEventListener("pointerdown",event=>{if(pointers.set(event.pointerId,{x:event.clientX,y:event.clientY}),pointers.size===2){const[first,second]=[...pointers.values()];initialDistance=Math.hypot(first.x-second.x,first.y-second.y),initialZoom=zoom}event.pointerType==="touch"&&event.preventDefault()}),image.addEventListener("pointermove",event=>{if(!pointers.has(event.pointerId)||pointers.size<2)return;pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});const[first,second]=[...pointers.values()];initialDistance>0&&(zoom=Math.max(1,Math.min(4,initialZoom*Math.hypot(first.x-second.x,first.y-second.y)/initialDistance)),applyZoom()),event.preventDefault()});const endPointer=event=>{pointers.delete(event.pointerId),pointers.size<2&&(initialDistance=0)};image.addEventListener("pointerup",endPointer),image.addEventListener("pointercancel",endPointer)}function fxAppend(html,section){const i=html.lastIndexOf("</div>");return i<0?html+section:html.slice(0,i)+section+html.slice(i)}function fxTiles(items){return`<section><h2 class="es-section-title">More</h2><div class="es-tiles">${items.map(([title,icon,tone,view])=>esTile({title,icon,tone,onclick:`navigatePortal('${view}')`})).join("")}</div></section>`}const fxStudentOf=adm=>state.db.students.find(s=>s.schoolId===state.session.schoolId&&s.adm===adm),fxTeacherSelf=()=>{const targetId=state.session?.inspectedProfile?.role==="teacher"?state.session.inspectedProfile.id:state.session?.userId;return state.db.teachers.find(t=>t.schoolId===state.session.schoolId&&t.id===targetId)},fxSchool=()=>state.db.schools.find(s=>s.id===state.session.schoolId)||{},fxClassLabel=c=>`${c.name}${c.section?" ("+c.section+")":""}`;function fxClassOptions(classes,selected){return classes.map(c=>`<option value="${h(c.id)}" ${c.id===selected?"selected":""}>${h(fxClassLabel(c))}</option>`).join("")}function openModal(htmlContent,skipHistory=!1){const root=document.getElementById("modal-root");root&&(!skipHistory&&typeof fxPushOverlayHistory=="function"&&fxPushOverlayHistory("modal"),root.className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4",root.innerHTML=`<div class="bg-white w-full max-w-md sm:max-w-lg md:max-w-xl rounded-3xl shadow-2xl border border-slate-100 max-h-[88vh] flex flex-col overflow-hidden animate-in" role="dialog" aria-modal="true">${htmlContent}</div>`,refreshLucideIcons())}function closeModal(fromPopstate=!1){if(typeof window.__fxConfirmResolve=="function"){const fn=window.__fxConfirmResolve;window.__fxConfirmResolve=null,fn(!1)}const root=document.getElementById("modal-root");root&&(typeof FX<"u"&&(FX.activeFeeSlip=null),!fromPopstate&&typeof fxClearOverlayHistory=="function"&&fxClearOverlayHistory(),root.className="fixed inset-0 z-50 hidden",root.innerHTML="")}const AVATARS={student:{male:"student",female:"student-female"},teacher:{male:"teacher-male",female:"teacher"},principal:{male:"principal-male",female:"principal"},accountant:{male:"accountant",female:"accountant-female"},librarian:{male:"librarian-male",female:"librarian"}},DEFAULT_GENDER={student:"male",teacher:"female",principal:"female",accountant:"male",librarian:"female"};function genderOf(role,id){const stored=(extras.genders||{})[id];return stored||(role==="student"?(fxStudentOf(id)||{}).gender||"":role==="teacher"&&(state.db.teachers.find(t=>t.id===id)||{}).gender||"")}function esBanner({title,sub,avatar}){const{formattedTime}=getLiveTimeInfo(),s=state.session,id=avatar==="student"&&s.inspectedStudentAdm?s.inspectedStudentAdm:s.inspectedProfile&&s.inspectedProfile.role===avatar?s.inspectedProfile.id:s.userId,gender=genderOf(avatar,id)||DEFAULT_GENDER[avatar]||"male",file=(AVATARS[avatar]||{})[gender]||avatar;return`<section class="es-banner">
    <div class="es-banner__text">
      <h1 class="es-banner__title">${title}</h1>
      <p class="es-banner__sub">${sub}</p>
      <span id="live-clock-pill" class="es-clock tabular-nums"><i data-lucide="clock" class="w-3.5 h-3.5 text-teal-700" aria-hidden="true"></i> <span data-live-clock-text>${formattedTime}</span></span>
    </div>
    <img class="es-banner__avatar" src="/avatars/${file}.webp" alt="" width="220" height="220">
  </section>`}function fxMaybeAskGender(){}async function fxSetGender(gender){try{await extraAction({action:"set-gender",gender}),closeModal(),render()}catch(error){showToast(error.message,"error")}}const _fxOpenAddTeacher=openAddTeacherModal;openAddTeacherModal=function(){_fxOpenAddTeacher()};function fxOpenPortalSwitcher(){openModal(`<div class="p-5 space-y-4"><div><h2 class="text-base font-extrabold">Switch portal</h2><p class="mt-1 text-xs leading-relaxed text-[color:var(--es-ink-soft)]">You will be signed out first. Continue with the account for the portal you need.</p></div><button type="button" onclick="switchPortalAccountType('student')" class="es-card w-full p-4 flex items-center justify-between text-left"><span><strong class="block text-sm">Student Portal</strong><span class="text-xs text-[color:var(--es-ink-soft)]">Student sign-in</span></span><i data-lucide="chevron-right" class="w-4 h-4"></i></button><button type="button" onclick="switchPortalAccountType('faculty')" class="es-card w-full p-4 flex items-center justify-between text-left"><span><strong class="block text-sm">School Staff Portals</strong><span class="text-xs text-[color:var(--es-ink-soft)]">Teacher, principal, accountant and librarian</span></span><i data-lucide="chevron-right" class="w-4 h-4"></i></button><button type="button" onclick="closeModal()" class="es-chip w-full justify-center">Cancel</button></div>`)}Object.assign(ROLE_ROUTES.student,{classwork:"syllabus","online-tests":"online-tests",leave:"leave",van:"van",elibrary:"e-library","student-more":"more"}),Object.assign(ROLE_ROUTES.teacher,{"staff-attendance":"track-attendance","homework-submissions":"homework-submissions","teacher-classwork":"todays-work","teacher-online-tests":"online-tests","teacher-leaves":"leaves","teacher-van":"van","teacher-weekly":"timetable","teacher-fees":"fee-verification","elibrary-manage":"e-library","teacher-more":"more","teacher-results-view":"results/view","teacher-results-publish":"results/publish"}),Object.assign(ROLE_ROUTES.principal,{"principal-teacher-availability":"teacher-availability","principal-staff-register":"staff-register","homework-submissions":"homework-submissions","principal-result-templates":"result-templates","principal-timetable":"timetable","principal-classwork":"syllabus","principal-online-tests":"online-tests","principal-leaves":"leaves","principal-van":"van","principal-duties":"duties","principal-subscription":"subscription","principal-mass-add":"mass-add","principal-p2a":"quick-add-p2a","elibrary-manage":"e-library","principal-more":"more"}),Object.assign(ROLE_ROUTES.librarian,{"staff-attendance":"track-attendance","elibrary-manage":"e-library",messages:"messages","librarian-more":"more"}),Object.assign(ROLE_ROUTES.accountant,{"staff-attendance":"track-attendance","accountant-staff-register":"staff-register","homework-submissions":"homework-submissions","accountant-result-templates":"result-templates","accountant-timetable":"timetable","accountant-van":"van","accountant-duties":"duties","accountant-mass-add":"mass-add","accountant-p2a":"quick-add-p2a","accountant-pending-fees":"pending-fees",messages:"messages","accountant-more":"more"}),Object.assign(ROLE_ROUTES.student,{"quick-access-edit":"quick-access"}),Object.assign(ROLE_ROUTES.teacher,{"quick-access-edit":"quick-access"}),Object.assign(ROLE_ROUTES.principal,{"quick-access-edit":"quick-access","principal-fee-status":"fee-status"}),Object.assign(ROLE_ROUTES.accountant,{"quick-access-edit":"quick-access"}),Object.assign(ROLE_ROUTES.librarian,{"quick-access-edit":"quick-access"}),function(){const n=PORTAL_NAV;n.student.tabs[1][3].push("classwork","online-tests","leave"),n.student.tabs[3][3].push("elibrary"),n.student.tabs[4][3].push("van"),n.student.drawer=[["dashboard","Dashboard","layout-grid"],["assignments","Homework & Assignments","notebook-pen"],["attendance","Track Attendance","calendar-check-2"],["timetable","Class Timetable","calendar-days"],["online-tests","Online Tests","laptop"],["classwork","Syllabus Tracker","book-marked"],["results","Exam Results","award"],["leave","Apply Leave","calendar-off"],["fees","Fee Payments","wallet"],["library","Library Books","library"],["elibrary","E-Library","book-open"],["van","Van & Transport","bus"],["notices","Notices & Circulars","megaphone"],["events","Events & Holidays","calendar-range"],["messages","Messages & Chat","messages-square"],["profile","Student Profile","id-card"]],n.student.subTabs.splice(1,0,["online-tests","Online Tests",["online-tests"]],["classwork","Syllabus",["classwork"]]),n.student.subTabs.push(["leave","Leave",["leave"]]),n.teacher.tabs[1][3].push("teacher-classwork","teacher-online-tests","teacher-leaves","teacher-van","teacher-weekly","elibrary-manage","staff-attendance","homework-submissions","teacher-results-view","teacher-results-publish"),n.teacher.drawer=[["dashboard","Dashboard","layout-grid"],["teacher-attendance","Take Attendance","clipboard-check"],["staff-attendance","Track Attendance","calendar-check-2"],["teacher-results-view","View Results","eye"],["teacher-results-publish","Publish Result","square-pen"],["teacher-assignments","Homework & Assignments","notebook-pen"],["homework-submissions","Submitted Homeworks","file-check-2"],["teacher-classwork","Today's Work","book-marked"],["teacher-online-tests","Online Tests","laptop"],["teacher-weekly","My Timetable","calendar-days"],["elibrary-manage","E-Library","book-open"],["teacher-leaves","Leave Requests","calendar-off"],["teacher-fees","Fee Verification","wallet"],["teacher-students","Students Directory","users"],["teacher-van","Van & Transport","bus"],["notices","Notices & Circulars","megaphone"],["events","Events & Holidays","calendar-range"],["messages","Messages & Chat","messages-square"],["settings","Profile & Settings","settings"]];const teaLecSubIdx=n.teacher.subTabs.findIndex(s=>s[0]==="teacher-lectures");teaLecSubIdx>=0&&n.teacher.subTabs.splice(teaLecSubIdx,1),n.teacher.subTabs.splice(1,0,["homework-submissions","Submissions",["homework-submissions"]],["teacher-online-tests","Online Tests",["teacher-online-tests"]],["teacher-classwork","Today's Work",["teacher-classwork"]]),n.teacher.subTabs.push(["teacher-leaves","Leaves",["teacher-leaves"]],["teacher-weekly","My Timetable",["teacher-weekly"]],["teacher-fees","Fee Verification",["teacher-fees"]]);const teacherResultsTab=n.teacher.subTabs.find(tab=>tab[0]==="teacher-results");teacherResultsTab&&(teacherResultsTab[2]=["teacher-results","teacher-results-view","teacher-results-publish"]),n.principal.tabs[1][3].push("principal-teacher-availability","homework-submissions","principal-timetable","principal-classwork","principal-online-tests","principal-leaves","principal-van","principal-duties","principal-mass-add","principal-p2a","elibrary-manage","principal-staff-register","principal-result-templates");const principalFeesTab=n.principal.tabs.find(tab=>tab[0]==="principal-fees");principalFeesTab&&principalFeesTab[3].push("principal-expenses"),n.principal.drawer=[["dashboard","Dashboard","layout-grid"],["principal-classes","Classes & Students","building-2"],["principal-p2a","Quick Add (P2A)","camera"],["principal-teachers","Teachers Roster","graduation-cap"],["principal-teacher-availability","Teacher Availability","users"],["principal-staff-register","Staff Register","user-check"],["homework-submissions","Submitted Homeworks","file-check-2"],["principal-result-templates","Result Templates","file-badge"],["principal-timetable","Timetable Designer","calendar-clock"],["principal-duties","Teacher Duties","clipboard-list"],["principal-mass-add","Mass Add","file-spreadsheet"],["principal-online-tests","Online Tests","laptop"],["principal-classwork","Syllabus Tracker","book-marked"],["elibrary-manage","E-Library","book-open"],["principal-leaves","Leave Requests","calendar-off"],["principal-fees","Class Fees & Installments","wallet"],["principal-expenses","Financial Summary","receipt"],["receipt-verification","Verify Fee Receipt","badge-check"],["principal-subscription","Subscription","credit-card"],["principal-van","Van & Transport","bus"],["secure-folder","Secure Folder","shield-check"],["notices","Notices & Circulars","megaphone"],["events","Events & Holidays","calendar-range"],["messages","Messages & Chat","messages-square"],["settings","Principal Settings","settings"]],n.librarian.tabs[1][3].push("elibrary-manage","staff-attendance"),n.librarian.drawer=[["dashboard","Dashboard","layout-grid"],["staff-attendance","Track Attendance","calendar-check-2"],["books","Book Records","library"],["elibrary-manage","E-Library Catalogue","book-open"],["notices","Notices & Circulars","megaphone"],["events","Events & Holidays","calendar-range"],["messages","Messages & Chat","messages-square"],["settings","Profile & Settings","settings"]],n.accountant.drawer=[["dashboard","Dashboard","layout-grid"],["staff-attendance","Track Attendance","calendar-check-2"],["accountant-staff-register","Staff Register","user-check"],["homework-submissions","Submitted Homeworks","file-check-2"],["accountant-result-templates","Result Templates","file-badge"],["principal-classes","Classes & Students","building-2"],["accountant-p2a","Quick Add (P2A)","camera"],["accountant-timetable","Timetable Designer","calendar-clock"],["ledger","Class-wise Fees","wallet"],["accountant-pending-fees","Pending Fees","hourglass"],["accountant-fee-status","Fee Status Matrix","table"],["receipt-tools","Receipt Setup & Verify","badge-check"],["accountant-mass-add","Mass Add","file-spreadsheet"],["accountant-duties","Teacher Duties","clipboard-list"],["accountant-van","Van & Transport","bus"],["secure-folder","Secure Folder","shield-check"],["notices","Notices & Circulars","megaphone"],["events","Events & Holidays","calendar-range"],["messages","Messages & Chat","messages-square"],["settings","Profile & Settings","settings"]],n.accountant.tabs[1][1]="Fees",n.accountant.tabs.push(["accountant-timetable","Timetable","calendar-clock",["accountant-timetable","accountant-staff-register","accountant-result-templates","homework-submissions"]],["accountant-duties","Duties","clipboard-list",["accountant-duties"]],["accountant-van","Transport","bus",["accountant-van"]])}();const UNASSIGNED_TEACHER_HIDDEN_VIEWS=new Set(["teacher-attendance","teacher-lectures","teacher-leaves","teacher-fees","teacher-students"]);function fxTeacherHasClass(teacher){const t=teacher||fxTeacherSelf();return!!(t&&typeof t.assignedClassId=="string"&&t.assignedClassId.trim())}function fxIsTeacherLocked(teacher){const t=teacher||fxTeacherSelf();return state.session?.inspectedProfile?.role==="teacher"?!!t?.locked:!!(t?.locked||extras.teacherLocked)}function fxIsStudentLocked(student){const targetAdm=state.session?.inspectedStudentAdm||(state.session?.inspectedProfile?.role==="student"?state.session.inspectedProfile.id:state.session?.userId),s=student||(targetAdm?fxStudentOf(targetAdm):null);return state.session?.inspectedStudentAdm||state.session?.inspectedProfile?.role==="student"?!!s?.locked:!!(s?.locked||extras.studentLocked)}function fxIsStaffProLocked(staffId){const inspecting=!!(state.session?.inspectedProfile&&["accountant","librarian"].includes(state.session.inspectedProfile.role)),id=staffId||(inspecting?state.session.inspectedProfile.id:state.session?.userId),sp=(serviceData?.staff||[]).find(item=>item.id===id),exSp=id?extras?.staffProfiles?.[id]:null;return inspecting?!!(sp?.locked||exSp?.locked):!!(sp?.locked||exSp?.locked||extras.staffLocked)}function fxIsCurrentProfileLocked(){const s=state.session;if(!s)return!1;const effRole=s.inspectedStudentAdm?"student":s.inspectedProfile?.role||s.role;return effRole==="teacher"?fxIsTeacherLocked():effRole==="student"?fxIsStudentLocked():effRole==="accountant"||effRole==="librarian"?fxIsStaffProLocked():!1}function getCurrentSchool(){return(state?.db?.schools||[]).find(s=>s.id===state?.session?.schoolId)||null}function fxPrincipalContactForTeacher(school){const s=school||getCurrentSchool()||{},fromDir=(extras.staffDirectory||[]).find(p=>p.role==="principal");return fromDir&&fromDir.id?fromDir:{id:s.principalId||s.principalLoginId||"prin",name:s.principalName||"Principal",role:"principal"}}function fxOpenLockedConsoleChat(){const prin=fxPrincipalContactForTeacher();FX.chatTarget={type:"dm",targetRole:"principal",targetLoginId:prin.id,targetName:prin.name,subtitle:"Principal \xB7 Console"},navigatePortal("messages")}const _fxDrawerNav=renderDrawerNav;renderDrawerNav=function(isStudentMode,role,activeView,unreadCount){const effectiveRole=isStudentMode?"student":portalNavKey()||role;return effectiveRole==="teacher"&&fxIsTeacherLocked()?`
      <button onclick="navigatePortal('dashboard')" class="es-drawer-link ${activeView!=="messages"?"es-drawer-link--on":""}">
        <span class="es-drawer-link__l"><i data-lucide="lock" class="w-4 h-4"></i>Locked</span>
      </button>
      <button onclick="fxOpenLockedConsoleChat()" class="es-drawer-link ${activeView==="messages"?"es-drawer-link--on":""}">
        <span class="es-drawer-link__l"><i data-lucide="terminal" class="w-4 h-4"></i>Console</span>
      </button>`:effectiveRole==="teacher"&&!fxTeacherHasClass()?(PORTAL_NAV.teacher.drawer||[]).filter(([view])=>!UNASSIGNED_TEACHER_HIDDEN_VIEWS.has(view)).map(([view,label,icon])=>`<button onclick="navigatePortal('${view}')" class="es-drawer-link ${activeView===view?"es-drawer-link--on":""}">
        <span class="es-drawer-link__l"><i data-lucide="${icon}" class="w-4 h-4 shrink-0"></i><span class="truncate">${label}</span></span>
        ${view==="notices"&&unreadCount>0?`<span class="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold shrink-0">${unreadCount}</span>`:""}
      </button>`).join(""):_fxDrawerNav(isStudentMode,role,activeView,unreadCount)};const _fxDesktopIconRail=typeof renderDesktopIconRail=="function"?renderDesktopIconRail:null;_fxDesktopIconRail&&(renderDesktopIconRail=function(isStudentMode,role,activeView,unreadCount){const effectiveRole=isStudentMode?"student":portalNavKey()||role;return effectiveRole==="teacher"&&fxIsTeacherLocked()?`
        <button type="button" onclick="navigatePortal('dashboard')" title="Locked" aria-label="Locked" class="es-rail-btn ${activeView!=="messages"?"es-rail-btn--on":""}">
          <i data-lucide="lock" class="w-[19px] h-[19px]"></i>
        </button>
        <button type="button" onclick="fxOpenLockedConsoleChat()" title="Console" aria-label="Console" class="es-rail-btn ${activeView==="messages"?"es-rail-btn--on":""}">
          <i data-lucide="terminal" class="w-[19px] h-[19px]"></i>
        </button>`:effectiveRole==="teacher"&&!fxTeacherHasClass()?(PORTAL_NAV.teacher.drawer||[]).filter(([view])=>!UNASSIGNED_TEACHER_HIDDEN_VIEWS.has(view)).map(([view,label,icon])=>`<button type="button" onclick="navigatePortal('${view}')" title="${label}" aria-label="${label}" class="es-rail-btn ${activeView===view?"es-rail-btn--on":""}">
          <i data-lucide="${icon}" class="w-[19px] h-[19px]"></i>
          ${view==="notices"&&unreadCount>0?'<span class="es-rail-btn__dot" aria-hidden="true"></span>':""}
        </button>`).join(""):_fxDesktopIconRail(isStudentMode,role,activeView,unreadCount)});const _fxBottomNav=renderPortalBottomNav;renderPortalBottomNav=function(isStudentMode,role,activeView,unreadCount){const effectiveRole=isStudentMode?"student":portalNavKey()||role;return effectiveRole==="teacher"&&fxIsTeacherLocked()?`<nav class="sticky bottom-0 z-20 shrink-0 es-nav lg:hidden" aria-label="Primary">
      <button onclick="navigatePortal('dashboard')" class="es-nav__item ${activeView!=="messages"?"es-nav__item--on":""}"><i data-lucide="lock"></i><span>Locked</span></button>
      <button onclick="fxOpenLockedConsoleChat()" class="es-nav__item ${activeView==="messages"?"es-nav__item--on":""}"><i data-lucide="terminal"></i><span>Console</span></button>
    </nav>`:effectiveRole==="teacher"&&!fxTeacherHasClass()?`<nav class="sticky bottom-0 z-20 shrink-0 es-nav lg:hidden" aria-label="Primary">${(PORTAL_NAV.teacher.tabs||[]).filter(([view])=>!UNASSIGNED_TEACHER_HIDDEN_VIEWS.has(view)).map(([view,label,icon,views])=>`
      <button onclick="navigatePortal('${view}')" class="es-nav__item ${views.includes(activeView)?"es-nav__item--on":""}" ${views.includes(activeView)?'aria-current="page"':""}>
        <i data-lucide="${icon}"></i><span>${label}</span></button>`).join("")}</nav>`:_fxBottomNav(isStudentMode,role,activeView,unreadCount)};const _fxSubTabs=renderSubTabs;renderSubTabs=function(isStudentMode,role,activeView){const effectiveRole=isStudentMode?"student":portalNavKey()||role;if(effectiveRole==="teacher"&&fxIsTeacherLocked())return"";if(effectiveRole==="teacher"&&!fxTeacherHasClass()){const group=(PORTAL_NAV.teacher.subTabs||[]).filter(([view])=>!UNASSIGNED_TEACHER_HIDDEN_VIEWS.has(view));return group.some(([,,views])=>views.includes(activeView))?`<div class="es-tabs animate-in" role="tablist">${group.map(([view,label,views])=>`<button role="tab" onclick="navigatePortal('${view}')" class="es-tab ${views.includes(activeView)?"es-tab--on":""}" aria-selected="${views.includes(activeView)}">${label}</button>`).join("")}</div>`:""}return _fxSubTabs(isStudentMode,role,activeView)};const _fxRenderServiceSettings=renderServiceSettings;renderServiceSettings=function(){const html=_fxRenderServiceSettings();return(state.session?.inspectedProfile?.role||state.session?.role)==="accountant"?fxAppend(html,`<button type="button" onclick="navigatePortal('receipt-tools')" class="es-chip justify-center">Receipt setup & verification</button>`):html};const _fxActiveView=renderPortalActiveView;renderPortalActiveView=function(school){const{role,userId,inspectedStudentAdm,inspectedProfile,activeView}=state.session,effectiveRole=inspectedStudentAdm?"student":inspectedProfile?.role||role;if(effectiveRole==="teacher"){const teacher=fxTeacherSelf();if(fxIsTeacherLocked(teacher)){if(activeView==="messages"){const prin=fxPrincipalContactForTeacher(school);return FX.chatTarget={type:"dm",targetRole:"principal",targetLoginId:prin.id,targetName:prin.name,subtitle:"Principal \xB7 Console"},renderClassMessagesView(school)}return renderLockedTeacherDashboard(school,teacher)}}if(activeView==="events"&&["student","teacher","principal","accountant","librarian"].includes(effectiveRole))return renderEventsHolidaysView(school);if(effectiveRole==="student"){const targetAdm=inspectedStudentAdm||(inspectedProfile?.role==="student"?inspectedProfile.id:userId),student=fxStudentOf(targetAdm);if(fxIsStudentLocked(student)){if(activeView==="messages"){const prin=fxPrincipalContactForTeacher(school);return FX.chatTarget={type:"dm",targetRole:"principal",targetLoginId:prin.id,targetName:prin.name,subtitle:"Principal \xB7 Console"},renderClassMessagesView(school)}return renderLockedProfileDashboard(school,"Student",student?.name||targetAdm,student?.adm||targetAdm,"student")}if(student){if(activeView==="quick-access-edit")return fxRenderQuickAccessEditor(school,"student");if(activeView==="classwork")return renderSyllabusPage(student.classId,!1,"student");if(activeView==="online-tests")return renderStudentOnlineTestsView(student);if(activeView==="leave")return renderStudentLeaveView(student);if(activeView==="van")return renderStudentVanView(student);if(activeView==="elibrary")return renderStudentELibrary(student)}}else if(effectiveRole==="accountant"){const staffId=inspectedProfile?.role==="accountant"?inspectedProfile.id:userId;if(fxIsStaffProLocked(staffId)){if(activeView==="messages"){const prin=fxPrincipalContactForTeacher(school);return FX.chatTarget={type:"dm",targetRole:"principal",targetLoginId:prin.id,targetName:prin.name,subtitle:"Principal \xB7 Console"},renderClassMessagesView(school)}const sp=(serviceData?.staff||[]).find(s=>s.id===staffId);return renderLockedProfileDashboard(school,"Accountant",sp?.name||inspectedProfile?.name||state.session.displayName||staffId,staffId,"teacher")}if(activeView==="quick-access-edit")return fxRenderQuickAccessEditor(school,"accountant");if(activeView==="profile")return fxRenderStaffProfileView(school,"accountant");if(activeView==="accountant-more")return renderAccountantQuickAccessPage(school);if(activeView==="staff-attendance")return renderStaffMyAttendanceView(school);if(activeView==="accountant-staff-register")return renderStaffAttendanceRegisterView(school);if(activeView==="homework-submissions")return renderFacultyHomeworkSubmissionsView(school);if(activeView==="accountant-result-templates")return renderResultTemplatesDesignerView(school);if(activeView==="accountant-timetable")return renderAdminTimetableDesigner(school);if(activeView==="accountant-fee-status")return renderAccountantFeeStatusView(school);if(activeView==="accountant-pending-fees")return renderAccountantPendingFeesView(school);if(activeView==="principal-classes")return renderPrincipalClassesView(school);if(activeView==="class-students")return renderPrincipalClassStudentsView(school);if(activeView==="secure-folder")return renderSecureFolderView(school);if(activeView==="accountant-mass-add")return renderMassAddView(school,"accountant");if(activeView==="accountant-p2a")return renderQuickAddP2AView(school,"accountant");if(activeView==="accountant-van")return renderVanManager();if(activeView==="accountant-duties")return renderTeacherDutiesManager();if(activeView==="receipt-tools")return renderReceiptTools();if(activeView==="messages")return renderClassMessagesView(school)}else if(effectiveRole==="teacher"){const teacher=fxTeacherSelf();if(!fxTeacherHasClass(teacher)&&UNASSIGNED_TEACHER_HIDDEN_VIEWS.has(activeView))return`<div class="space-y-4 animate-in">
        ${fxBack("Teacher Dashboard")}
        <section class="es-card p-6 text-center space-y-2.5">
          <div class="w-12 h-12 mx-auto rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center"><i data-lucide="shield-alert" class="w-6 h-6"></i></div>
          <h2 class="text-base font-extrabold text-slate-900">Class Teacher Access Only</h2>
          <p class="text-xs text-slate-600 max-w-md mx-auto">This section is only available when you are assigned as a class teacher. You can continue using Track Attendance, Submitted Homeworks, Results &amp; Marks, My Timetable, Today&apos;s Work, Online Tests, E-Library, Events, and Messages.</p>
          <button type="button" onclick="navigatePortal('dashboard')" class="fx-btn mt-1">Return to Dashboard</button>
        </section>
      </div>`;if(activeView==="quick-access-edit")return fxRenderQuickAccessEditor(school,"teacher");if(activeView==="profile")return fxRenderStaffProfileView(school,"teacher");if(activeView==="teacher-more")return renderTeacherQuickAccessPage(school,teacher);if(activeView==="teacher-results-view")return renderTeacherViewResultsView(school,teacher);if(activeView==="teacher-results-publish")return renderTeacherPublishResultView(school,teacher);if(activeView==="staff-attendance")return renderStaffMyAttendanceView(school);if(activeView==="homework-submissions")return renderFacultyHomeworkSubmissionsView(school);if(activeView==="teacher-classwork")return renderTeacherClasswork();if(activeView==="teacher-online-tests")return renderTeacherOnlineTests();if(activeView==="teacher-leaves")return renderLeaveInbox();if(activeView==="teacher-van")return renderVanManager();if(activeView==="teacher-weekly")return renderTeacherWeeklyTimetable();if(activeView==="teacher-fees")return renderTeacherFeeVerification();if(activeView==="elibrary-manage")return renderELibraryManager()}else if(effectiveRole==="principal"){if(activeView==="quick-access-edit")return fxRenderQuickAccessEditor(school,"principal");if(activeView==="profile")return fxRenderStaffProfileView(school,"principal");if(activeView==="principal-more")return renderPrincipalQuickAccessPage(school);if(activeView==="principal-expenses")return renderPrincipalExpensesView(school);if(activeView==="principal-fee-status")return renderPrincipalFeeStatusView(school);if(activeView==="principal-teacher-availability")return renderPrincipalTeacherAvailabilityView(school);if(activeView==="principal-staff-register")return renderStaffAttendanceRegisterView(school);if(activeView==="homework-submissions")return renderFacultyHomeworkSubmissionsView(school);if(activeView==="principal-result-templates")return renderResultTemplatesDesignerView(school);if(activeView==="principal-timetable")return renderAdminTimetableDesigner(school);if(activeView==="secure-folder")return renderSecureFolderView(school);if(activeView==="principal-mass-add")return renderMassAddView(school,"principal");if(activeView==="principal-p2a")return renderQuickAddP2AView(school,"principal");if(activeView==="receipt-verification")return renderReceiptVerificationPage();if(activeView==="principal-subscription")return renderPrincipalSubscriptionView(school);if(activeView==="principal-classwork")return renderSyllabusPage(null,!0,"principal");if(activeView==="principal-online-tests")return renderTeacherOnlineTests();if(activeView==="principal-leaves")return renderLeaveInbox();if(activeView==="principal-van")return renderVanManager();if(activeView==="principal-duties")return renderTeacherDutiesManager();if(activeView==="elibrary-manage")return renderELibraryManager()}else if(effectiveRole==="librarian"){const staffId=inspectedProfile?.role==="librarian"?inspectedProfile.id:userId;if(fxIsStaffProLocked(staffId)){if(activeView==="messages"){const prin=fxPrincipalContactForTeacher(school);return FX.chatTarget={type:"dm",targetRole:"principal",targetLoginId:prin.id,targetName:prin.name,subtitle:"Principal \xB7 Console"},renderClassMessagesView(school)}const sp=(serviceData?.staff||[]).find(s=>s.id===staffId);return renderLockedProfileDashboard(school,"Librarian",sp?.name||inspectedProfile?.name||state.session.displayName||staffId,staffId,"teacher")}if(activeView==="quick-access-edit")return fxRenderQuickAccessEditor(school,"librarian");if(activeView==="profile")return fxRenderStaffProfileView(school,"librarian");if(activeView==="librarian-more")return renderLibrarianQuickAccessPage(school);if(activeView==="staff-attendance")return renderStaffMyAttendanceView(school);if(activeView==="elibrary-manage")return renderELibraryManager();if(activeView==="messages")return renderClassMessagesView(school)}return _fxActiveView(school)};function fxRenderDashboardNoticeBoard(){const notices=getVisibleNoticesForSession(),latest=notices.slice(0,3),body=latest.length?latest.map(n=>`<button type="button" onclick="openNoticeDetailModal(${h(JSON.stringify(String(n.id)))})" class="es-row w-full text-left hover:bg-slate-50/70 rounded-xl transition">
        <span class="es-row__icon"><i data-lucide="megaphone" class="w-4 h-4" aria-hidden="true"></i></span>
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-1.5 flex-wrap">
            <p class="es-row__title truncate">${h(n.title)}</p>
            ${n.unread?'<span class="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[9px] font-extrabold">New</span>':""}
          </div>
          <p class="es-row__sub truncate">${h(n.date||"")}${n.author?" &bull; "+h(n.author):""}${n.category?" &bull; "+h(n.category):""}</p>
        </div>
        <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true"></i>
      </button>`).join("")+(notices.length>3?`<div class="pt-2 mt-1 border-t border-[color:var(--es-line)]"><button type="button" onclick="navigatePortal('notices')" class="es-chip w-full justify-center py-2 whitespace-nowrap">View ${notices.length-3} more on Notice Board <i data-lucide="chevron-right" class="w-3.5 h-3.5 ml-1" aria-hidden="true"></i></button></div>`:""):'<p class="es-empty">No notices posted yet.</p>';return esPanel("Notice Board",body,`<button type="button" class="es-chip whitespace-nowrap" onclick="navigatePortal('notices')">Open Notice Board</button>`)}const FX_QA_ROLE_LABELS={student:"Student",teacher:"Teacher",principal:"Principal",accountant:"Accountant",librarian:"Librarian"};function fxQaMoreView(role){return{student:"student-more",teacher:"teacher-more",principal:"principal-more",accountant:"accountant-more",librarian:"librarian-more"}[role]||"dashboard"}function fxQuickAccessCatalog(role,school){const schoolId=school?.id||"",classes=schoolId&&typeof getSchoolClasses=="function"?getSchoolClasses(schoolId):[],teachers=schoolId&&typeof getSchoolTeachers=="function"?getSchoolTeachers(schoolId):[],notices=typeof getVisibleNoticesForSession=="function"?getVisibleNoticesForSession():[],eventsCount=(extras.events||[]).length,hwSubCount=(extras.homeworkSubmissions||[]).length,lecturesCount=schoolId&&typeof getSchoolLectures=="function"?getSchoolLectures(schoolId).length:0;if(role==="student")return[{id:"results",title:"Results",icon:"trophy",tone:"teal",onclick:"navigatePortal('results')",default:!0},{id:"library",title:"Library",icon:"library",tone:"purple",onclick:"navigatePortal('library')",default:!0},{id:"syllabus-tracker",title:"Syllabus Tracker",icon:"book-marked",tone:"blue",onclick:"navigatePortal('classwork')",default:!0},{id:"online-tests",title:"Online Tests",icon:"laptop",tone:"purple",onclick:"navigatePortal('online-tests')",default:!1},{id:"timetable",title:"Class Timetable",icon:"calendar-days",tone:"yellow",onclick:"navigatePortal('timetable')",default:!1},{id:"attendance",title:"Attendance",icon:"calendar-check-2",tone:"teal",onclick:"navigatePortal('attendance')",default:!1},{id:"fees",title:"Fee Payments",icon:"wallet",tone:"blue",onclick:"navigatePortal('fees')",default:!1},{id:"homework",title:"Homework",icon:"notebook-pen",tone:"blue",onclick:"navigatePortal('assignments')",default:!1},{id:"notices",title:"School Notices",icon:"megaphone",tone:"yellow",onclick:"navigatePortal('notices')",default:!1},{id:"events-holidays",title:"Events & Holidays",meta:`${eventsCount} listed`,icon:"calendar-range",tone:"purple",onclick:"navigatePortal('events')",default:!1},{id:"apply-leave",title:"Apply Leave",icon:"calendar-off",tone:"blue",onclick:"navigatePortal('leave')",default:!1},{id:"e-library",title:"E-Library",icon:"book-open",tone:"yellow",onclick:"navigatePortal('elibrary')",default:!1},{id:"van-transport",title:"Van & Transport",icon:"bus",tone:"purple",onclick:"navigatePortal('van')",default:!1},{id:"messages-chat",title:"Messages & Chat",icon:"messages-square",tone:"teal",onclick:"navigatePortal('messages')",default:!1}];if(role==="teacher"){let hasClass=!0;if(typeof fxTeacherSelf=="function"){const teacher=fxTeacherSelf();teacher&&typeof fxTeacherHasClass=="function"&&(hasClass=fxTeacherHasClass(teacher))}return[hasClass?{id:"take-attendance",title:"Take Attendance",icon:"clipboard-check",tone:"teal",onclick:"navigatePortal('teacher-attendance')",default:!0}:{id:"track-attendance",title:"Track Attendance",meta:"Monthly GPS log",icon:"calendar-check-2",tone:"teal",onclick:"navigatePortal('staff-attendance')",default:!0},{id:"submitted-homeworks",title:"Submitted Homeworks",meta:`${hwSubCount} submission${hwSubCount===1?"":"s"}`,icon:"file-check-2",tone:"blue",onclick:"FX.hwSubClassId=null;navigatePortal('homework-submissions')",default:!0},{id:"online-tests",title:"Online Tests",icon:"laptop",tone:"purple",onclick:"navigatePortal('teacher-online-tests')",default:!0},{id:"todays-work",title:"Today's Work",icon:"book-marked",tone:"teal",onclick:"navigatePortal('teacher-classwork')",default:!1},{id:"my-timetable",title:"My Timetable",icon:"calendar-days",tone:"yellow",onclick:"navigatePortal('teacher-weekly')",default:!1},{id:"e-library",title:"E-Library",meta:"Push books & PYQs",icon:"book-open",tone:"purple",onclick:"FX.elPub=null;FX.elClass=null;FX.elSubject=null;navigatePortal('elibrary-manage')",default:!1},...hasClass?[{id:"fee-verification",title:"Fee Verification",icon:"wallet",tone:"purple",onclick:"navigatePortal('teacher-fees')",default:!1}]:[],{id:"leave-requests",title:"Leave Requests",icon:"calendar-off",tone:"blue",onclick:"navigatePortal('teacher-leaves')",default:!1},{id:"van-transport",title:"Van & Transport",icon:"bus",tone:"blue",onclick:"navigatePortal('teacher-van')",default:!1},...hasClass?[{id:"track-attendance",title:"Track Attendance",meta:"Monthly GPS log",icon:"calendar-check-2",tone:"blue",onclick:"navigatePortal('staff-attendance')",default:!1}]:[],{id:"view-results",title:"View Results",meta:"Published results",icon:"eye",tone:"teal",onclick:"navigatePortal('teacher-results-view')",default:!1},{id:"publish-result",title:"Publish Result",meta:"Marks student by student",icon:"square-pen",tone:"blue",onclick:"FX.resultStudentAdm=null;navigatePortal('teacher-results-publish')",default:!1},{id:"upload-todays-work",title:"Upload Today's Work",icon:"upload",tone:"yellow",onclick:"openPublishAssignmentModal()",default:!1},{id:"manage-students",title:"Manage Students",icon:"users",tone:"purple",onclick:"navigatePortal('teacher-students')",default:!1},{id:"events-holidays",title:"Events & Holidays",meta:`${eventsCount} listed`,icon:"calendar-range",tone:"blue",onclick:"navigatePortal('events')",default:!1},{id:"messages-chat",title:"Messages & Chat",icon:"messages-square",tone:"teal",onclick:"navigatePortal('messages')",default:!1}]}if(role==="principal"){const expenses=typeof fxExpenseList=="function"?fxExpenseList():[],currentMonth=typeof fxExpenseMonthKey=="function"?fxExpenseMonthKey():"",expenseThisMonth=expenses.filter(item=>item.month===currentMonth).reduce((sum,item)=>sum+item.amount,0);return[{id:"manage-staff",title:"Manage Staff",meta:`${teachers.length} teachers`,icon:"users-round",tone:"teal",onclick:"navigatePortal('principal-teachers')",default:!0},{id:"classes-students",title:"Classes & Students",meta:`${classes.length} classes`,icon:"building-2",tone:"purple",onclick:"navigatePortal('principal-classes')",default:!0},{id:"quick-add-p2a",title:"Quick Add (P2A)",meta:"Photo to student",icon:"camera",tone:"blue",onclick:"fxOpenP2AModal()",default:!0},{id:"fee-status",title:"Fee Status",meta:"Class \u2022 Student \u2022 Months",icon:"table",tone:"teal",onclick:"FX.acctFeeClassId=null;FX.acctFeeSearch='';navigatePortal('principal-fee-status')",default:!0},{id:"financial-summary",title:"Financial Summary",meta:expenseThisMonth>0?`${formatInr(Math.round(expenseThisMonth))} expenses this month`:"Income & expenses",icon:"pie-chart",tone:"yellow",onclick:"navigatePortal('principal-expenses')",default:!0},{id:"staff-register",title:"Staff Register",meta:"Daily & monthly GPS",icon:"user-check",tone:"blue",onclick:"navigatePortal('principal-staff-register')",default:!1},{id:"submitted-homeworks",title:"Submitted Homeworks",meta:`${hwSubCount} submission${hwSubCount===1?"":"s"}`,icon:"file-check-2",tone:"teal",onclick:"FX.hwSubClassId=null;navigatePortal('homework-submissions')",default:!1},{id:"result-templates",title:"Result Templates",meta:"Desktop designer",icon:"file-badge",tone:"purple",onclick:"navigatePortal('principal-result-templates')",default:!1},{id:"timetable-designer",title:"Timetable Designer",meta:`${lecturesCount} slots`,icon:"calendar-clock",tone:"yellow",onclick:"navigatePortal('principal-timetable')",default:!1},{id:"teacher-duties",title:"Teacher Duties",meta:"Assign duties",icon:"clipboard-list",tone:"blue",onclick:"navigatePortal('principal-duties')",default:!1},{id:"post-notice",title:"Post School Notice",meta:`${notices.length} active`,icon:"megaphone",tone:"teal",onclick:"openPostNoticeModal()",default:!1},{id:"verify-receipt",title:"Verify Fee Receipt",icon:"badge-check",tone:"purple",onclick:"navigatePortal('receipt-verification')",default:!1},{id:"van-folders",title:"Van Folders",meta:"Routes & drivers",icon:"bus",tone:"yellow",onclick:"navigatePortal('principal-van')",default:!1},{id:"events-holidays",title:"Events & Holidays",meta:`${eventsCount} listed`,icon:"calendar-range",tone:"blue",onclick:"navigatePortal('events')",default:!1},{id:"messages-chat",title:"Messages & Chat",meta:"Classes & staff",icon:"messages-square",tone:"teal",onclick:"navigatePortal('messages')",default:!1},{id:"mass-add",title:"Mass Add",meta:"Excel / CSV import",icon:"file-spreadsheet",tone:"teal",onclick:"navigatePortal('principal-mass-add')",default:!1},{id:"e-library",title:"E-Library",meta:"Books & PYQs",icon:"book-open",tone:"purple",onclick:"FX.elPub=null;FX.elClass=null;FX.elSubject=null;navigatePortal('elibrary-manage')",default:!1},{id:"class-fees",title:"Class Fees",meta:"Installments",icon:"wallet",tone:"blue",onclick:"navigatePortal('principal-fees')",default:!1},{id:"syllabus-tracker",title:"Syllabus Tracker",icon:"book-marked",tone:"teal",onclick:"navigatePortal('principal-classwork')",default:!1},{id:"leave-requests",title:"Leave Requests",icon:"calendar-off",tone:"blue",onclick:"navigatePortal('principal-leaves')",default:!1},{id:"online-tests",title:"Online Tests",icon:"laptop",tone:"purple",onclick:"navigatePortal('principal-online-tests')",default:!1},{id:"user-access",title:"User Access",meta:"Accounts & passwords",icon:"key-round",tone:"yellow",onclick:"fxOpenPrincipalAccountsModal()",default:!1}]}return role==="accountant"?[{id:"pending-fees",title:"Pending Fees",meta:"Class-wise dues",icon:"hourglass",tone:"teal",onclick:"navigatePortal('accountant-pending-fees')",default:!0},{id:"classes-students",title:"Classes & Students",meta:`${classes.length} classes`,icon:"building-2",tone:"blue",onclick:"navigatePortal('principal-classes')",default:!0},{id:"quick-add-p2a",title:"Quick Add (P2A)",meta:"Photo to student",icon:"camera",tone:"purple",onclick:"fxOpenP2AModal()",default:!0},{id:"mass-add",title:"Mass Add",meta:"Excel / CSV import",icon:"file-spreadsheet",tone:"blue",onclick:"navigatePortal('accountant-mass-add')",default:!0},{id:"fee-status-matrix",title:"Fee Status Matrix",meta:"Class-wise monthly",icon:"table",tone:"purple",onclick:"FX.acctFeeClassId=null;navigatePortal('accountant-fee-status')",default:!0},{id:"staff-register",title:"Staff Register",meta:"Daily & monthly GPS",icon:"user-check",tone:"teal",onclick:"navigatePortal('accountant-staff-register')",default:!1},{id:"track-attendance",title:"Track Attendance",meta:"My monthly log",icon:"calendar-check-2",tone:"blue",onclick:"navigatePortal('staff-attendance')",default:!1},{id:"add-fee-item",title:"Add Fee Item",icon:"file-plus-2",tone:"purple",onclick:"navigatePortal('ledger')",default:!1},{id:"verify-payments",title:"Verify Payments",icon:"badge-check",tone:"yellow",onclick:"navigatePortal('receipt-tools')",default:!1},{id:"secure-folder",title:"Secure Folder",meta:"Location, APIs & Fees",icon:"shield-check",tone:"rose",onclick:"fxOpenSecureFolderGate()",default:!1},{id:"export-ledger",title:"Export Ledger",meta:"Download CSV",icon:"download",tone:"teal",onclick:"exportServiceFees()",default:!1},{id:"submitted-homeworks",title:"Submitted Homeworks",meta:`${hwSubCount} submission${hwSubCount===1?"":"s"}`,icon:"file-check-2",tone:"teal",onclick:"FX.hwSubClassId=null;navigatePortal('homework-submissions')",default:!1},{id:"result-templates",title:"Result Templates",meta:"Desktop designer",icon:"file-badge",tone:"purple",onclick:"navigatePortal('accountant-result-templates')",default:!1},{id:"timetable-designer",title:"Timetable Designer",meta:`${lecturesCount} slots`,icon:"calendar-clock",tone:"yellow",onclick:"navigatePortal('accountant-timetable')",default:!1},{id:"teacher-duties",title:"Teacher Duties",meta:"Assign duties",icon:"clipboard-list",tone:"blue",onclick:"navigatePortal('accountant-duties')",default:!1},{id:"van-folders",title:"Van Folders",meta:"Create & manage",icon:"bus",tone:"purple",onclick:"navigatePortal('accountant-van')",default:!1},{id:"events-holidays",title:"Events & Holidays",meta:`${eventsCount} listed`,icon:"calendar-range",tone:"blue",onclick:"navigatePortal('events')",default:!1},{id:"messages-chat",title:"Messages & Chat",meta:"Classes & staff",icon:"messages-square",tone:"purple",onclick:"navigatePortal('messages')",default:!1},{id:"notices",title:"Notices",meta:`${notices.length} active`,icon:"megaphone",tone:"blue",onclick:"navigatePortal('notices')",default:!1}]:role==="librarian"?[{id:"issue-book",title:"Issue Book",icon:"book-plus",tone:"teal",onclick:"navigatePortal('books')",default:!0},{id:"return-book",title:"Return Book",icon:"book-check",tone:"blue",onclick:"navigatePortal('books')",default:!0},{id:"elibrary-catalogue",title:"E-Library Catalogue",icon:"book-open",tone:"purple",onclick:"navigatePortal('elibrary-manage')",default:!0},{id:"add-fine",title:"Add Fine",icon:"badge-indian-rupee",tone:"yellow",onclick:"navigatePortal('books')",default:!1},{id:"track-attendance",title:"Track Attendance",meta:"Monthly GPS log",icon:"calendar-check-2",tone:"teal",onclick:"navigatePortal('staff-attendance')",default:!1},{id:"events-holidays",title:"Events & Holidays",meta:`${eventsCount} listed`,icon:"calendar-range",tone:"blue",onclick:"navigatePortal('events')",default:!1},{id:"messages-chat",title:"Messages & Chat",meta:"Classes & staff",icon:"messages-square",tone:"teal",onclick:"navigatePortal('messages')",default:!1},{id:"notices",title:"Notices",meta:`${notices.length} active`,icon:"megaphone",tone:"purple",onclick:"navigatePortal('notices')",default:!1}]:[]}function fxQaSavedMap(){const raw=extras&&extras.myQuickAccess;return raw&&typeof raw=="object"&&!Array.isArray(raw)?raw:{}}function fxQaSavedItems(role){const list=fxQaSavedMap()[role];return Array.isArray(list)?list:[]}function fxQaEnsureDraft(role,school,ignoreSaved=!1){if(FX.qaRole===role&&Array.isArray(FX.qaDraft))return;const catalog=fxQuickAccessCatalog(role,school),byId=new Map(catalog.map(item=>[item.id,item])),ordered=[],seen=new Set;ignoreSaved||fxQaSavedItems(role).forEach(entry=>{const id=String(entry?.id||"");!byId.has(id)||seen.has(id)||(seen.add(id),ordered.push({id,visible:entry.visible!==!1}))}),catalog.forEach(item=>{seen.has(item.id)||ordered.push({id:item.id,visible:item.default!==!1})}),FX.qaRole=role,FX.qaDraft=ordered}function fxQaResolvedVisible(role,school){const catalog=fxQuickAccessCatalog(role,school),byId=new Map(catalog.map(item=>[item.id,item])),saved=fxQaSavedItems(role),result=[],seen=new Set;return saved.length?(saved.forEach(entry=>{const id=String(entry?.id||"");!byId.has(id)||seen.has(id)||(seen.add(id),entry.visible!==!1&&result.push(byId.get(id)))}),catalog.forEach(item=>{seen.has(item.id)||item.default===!1||result.push(item)})):catalog.forEach(item=>{item.default!==!1&&result.push(item)}),result}function fxQuickAccessTilesHtml(items){return items.map(item=>esTile({title:h(item.title),meta:item.meta?h(item.meta):"",icon:item.icon,tone:item.tone,onclick:item.onclick})).join("")}function fxQaAllItems(role,school){const catalog=fxQuickAccessCatalog(role,school),byId=new Map(catalog.map(item=>[item.id,item])),ordered=[],seen=new Set;return fxQaSavedItems(role).forEach(entry=>{const id=String(entry?.id||"");!byId.has(id)||seen.has(id)||(seen.add(id),ordered.push(byId.get(id)))}),catalog.forEach(item=>{seen.has(item.id)||ordered.push(item)}),ordered}function fxRenderQuickAccessMorePage(role,school){const items=fxQaAllItems(role,school),roleLabel=FX_QA_ROLE_LABELS[role]||"Dashboard";return`<div class="space-y-4 animate-in">
    ${fxBack(`${roleLabel} Dashboard`)}
    ${fxHero("Quick access",`All ${roleLabel.toLowerCase()} shortcuts in one place`,"grid-2x2")}
    <section aria-label="All quick access buttons">
      <div class="flex items-center justify-between gap-2">
        <h2 class="es-section-title !mb-0">${items.length} shortcut${items.length===1?"":"s"}</h2>
        <button type="button" onclick="fxOpenQuickAccessEditor('${h(role)}')" class="es-chip" aria-label="Edit quick access buttons"><i data-lucide="pencil" class="w-3.5 h-3.5 mr-1" aria-hidden="true"></i>Edit</button>
      </div>
      <div class="es-tiles mt-2.5">${items.length?fxQuickAccessTilesHtml(items):'<p class="es-empty">No quick access buttons are available for this dashboard.</p>'}</div>
    </section>
  </div>`}function fxDashboardQuickAccessHtml(role,school){const items=fxQaResolvedVisible(role,school),tiles=fxQuickAccessTilesHtml(items),moreTile=`<button id="${h(role)}-quick-access-more-button" type="button" class="es-tile es-tile--teal" aria-label="Open all quick access buttons" onclick="navigatePortal('${h(fxQaMoreView(role))}')"><span class="es-tile__icon"><i data-lucide="ellipsis" class="w-5 h-5" aria-hidden="true"></i></span><span><span class="es-tile__title block">More</span></span></button>`;return`<section aria-labelledby="${h(role)}-quick-access-title">
    <div class="flex items-center justify-between gap-2">
      <h2 id="${h(role)}-quick-access-title" class="es-section-title !mb-0">Quick Access</h2>
      <button id="${h(role)}-quick-access-edit-button" type="button" onclick="fxOpenQuickAccessEditor('${h(role)}')" class="es-chip" aria-label="Edit quick access buttons"><i data-lucide="pencil" class="w-3.5 h-3.5 mr-1" aria-hidden="true"></i>Edit</button>
    </div>
    <div class="es-tiles mt-2.5">${tiles}${moreTile}</div>
  </section>`}function fxOpenQuickAccessEditor(role){FX.qaRole=null,FX.qaDraft=null,FX.qaDragId=null,navigatePortal("quick-access-edit")}function fxQaFindIndex(id){return Array.isArray(FX.qaDraft)?FX.qaDraft.findIndex(entry=>entry.id===id):-1}function fxQAMove(id,direction){const idx=fxQaFindIndex(id),next=idx+direction;if(idx<0||next<0||next>=FX.qaDraft.length)return;const[entry]=FX.qaDraft.splice(idx,1);FX.qaDraft.splice(next,0,entry),render()}function fxQAToggle(id){const idx=fxQaFindIndex(id);idx<0||(FX.qaDraft[idx]={...FX.qaDraft[idx],visible:!FX.qaDraft[idx].visible},render())}function fxQADragStart(event,id){if(event.pointerType==="mouse"&&event.button!==0)return;event.preventDefault();const draggedEl=document.querySelector(`[data-qa-id="${id}"]`);if(!draggedEl)return;FX.qaDragId=id,draggedEl.style.opacity="0.65",draggedEl.style.zIndex="5";const onMove=e=>{const overEl=document.elementFromPoint(e.clientX,e.clientY)?.closest?.("[data-qa-id]");if(!overEl||overEl===draggedEl||overEl.parentElement!==draggedEl.parentElement)return;const rect=overEl.getBoundingClientRect(),insertAfter=e.clientY>rect.top+rect.height/2;overEl.parentElement.insertBefore(draggedEl,insertAfter?overEl.nextSibling:overEl)},finish=()=>{if(document.removeEventListener("pointermove",onMove),document.removeEventListener("pointerup",finish),document.removeEventListener("pointercancel",finish),Array.isArray(FX.qaDraft)){const order=[...document.querySelectorAll("[data-qa-id]")].map(el=>el.getAttribute("data-qa-id")),byId=new Map(FX.qaDraft.map(entry=>[entry.id,entry])),next=order.map(itemId=>byId.get(itemId)).filter(Boolean);next.length===FX.qaDraft.length&&(FX.qaDraft=next)}FX.qaDragId=null,render()};document.addEventListener("pointermove",onMove),document.addEventListener("pointerup",finish),document.addEventListener("pointercancel",finish)}function fxQAResetDefaults(){const school=typeof getCurrentSchool=="function"?getCurrentSchool():null,role=FX.qaRole;FX.qaRole=null,FX.qaDraft=null,fxQaEnsureDraft(role,school,!0),render()}async function fxQASave(){if(FX.qaSaving)return;const role=FX.qaRole,items=(FX.qaDraft||[]).map(entry=>({id:entry.id,visible:entry.visible!==!1}));FX.qaSaving=!0,render();try{await extraAction({action:"save-quick-access",dashboardRole:role,items}),FX.qaSaving=!1,FX.qaRole=null,FX.qaDraft=null,showToast("Quick access buttons saved.","success"),navigatePortal("dashboard")}catch(error){FX.qaSaving=!1,render(),showToast(error.message||"Unable to save quick access.","error")}}function fxRenderQuickAccessEditor(school,role){FX_QA_ROLE_LABELS[role]||(role="principal"),fxQaEnsureDraft(role,school);const catalog=fxQuickAccessCatalog(role,school),byId=new Map(catalog.map(item=>[item.id,item])),draft=FX.qaDraft||[],visibleCount=draft.filter(entry=>entry.visible).length,hiddenCount=draft.length-visibleCount,rows=draft.map((entry,idx)=>{const item=byId.get(entry.id);if(!item)return"";const title=h(item.title),isVisible=entry.visible!==!1,status=isVisible?"On dashboard":"Hidden",statusCls=isVisible?"bg-emerald-50 text-emerald-700":"bg-slate-100 text-slate-600",iconBtn="w-8 h-8 rounded-xl border border-[color:var(--es-line)] bg-white text-[color:var(--es-ink)] flex items-center justify-center disabled:opacity-35 disabled:pointer-events-none";return`<div data-qa-id="${h(item.id)}" class="es-card p-2.5 flex items-center gap-2 ${isVisible?"":"opacity-60"} ${FX.qaDragId===item.id?"shadow-md":""}">
      <button type="button" onpointerdown="fxQADragStart(event,'${h(item.id)}')" style="min-height:86px;touch-action:none" class="es-tile es-tile--${h(item.tone)} flex-1 min-w-0 text-left cursor-grab active:cursor-grabbing select-none" aria-label="Drag ${title} to reorder">
        <span class="es-tile__icon pointer-events-none"><i data-lucide="${h(item.icon)}" class="w-5 h-5" aria-hidden="true"></i></span>
        <span class="pointer-events-none">
          <span class="es-tile__title block">${title}</span>
          ${item.meta?`<span class="es-tile__meta block mt-0.5">${h(item.meta)}</span>`:""}
          <span class="inline-block mt-1 text-[9.5px] font-extrabold uppercase tracking-wide px-1.5 py-0.5 rounded-md ${statusCls}">${status}</span>
        </span>
      </button>
      <div class="flex flex-col gap-1.5 shrink-0">
        <button type="button" onclick="fxQAMove('${h(item.id)}',-1)" ${idx===0?"disabled":""} class="${iconBtn}" aria-label="Move ${title} up"><i data-lucide="chevron-up" class="w-4 h-4" aria-hidden="true"></i></button>
        <button type="button" onclick="fxQAMove('${h(item.id)}',1)" ${idx===draft.length-1?"disabled":""} class="${iconBtn}" aria-label="Move ${title} down"><i data-lucide="chevron-down" class="w-4 h-4" aria-hidden="true"></i></button>
      </div>
      <button type="button" onclick="fxQAToggle('${h(item.id)}')" aria-pressed="${isVisible}" aria-label="${isVisible?"Hide":"Show"} ${title} in quick access" class="w-10 h-10 shrink-0 rounded-xl border ${isVisible?"border-[color:var(--es-teal-600)] bg-[#e3f4f1] text-[color:var(--es-teal-800)]":"border-[color:var(--es-line)] bg-white text-[color:var(--es-ink-soft)]"} flex items-center justify-center"><i data-lucide="${isVisible?"eye":"eye-off"}" class="w-4 h-4" aria-hidden="true"></i></button>
    </div>`}).join("");return`<div class="space-y-4 animate-in">
    ${fxBack(role==="principal"?"Principal Dashboard":role==="accountant"?"Accountant Dashboard":role==="librarian"?"Librarian Dashboard":role==="teacher"?"Teacher Dashboard":"Student Dashboard")}
    ${fxHero("Edit Quick Access",`Arrange the ${h(FX_QA_ROLE_LABELS[role])} dashboard shortcuts \u2014 drag the tiles to reorder, hide what you do not need, then save.`,"layout-grid")}
    <section class="es-card p-4 space-y-3" aria-label="Quick access editor">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-sm font-extrabold text-[color:var(--es-ink)]">Quick access buttons</h2>
          <p class="text-[11.5px] text-[color:var(--es-ink-soft)] mt-0.5">${visibleCount} visible \u2022 ${hiddenCount} hidden \u2022 drag a tile to move it &bull; the order here is the order on your dashboard</p>
        </div>
        <div class="flex items-center gap-1.5">
          <button type="button" onclick="fxQAResetDefaults()" class="es-chip"><i data-lucide="rotate-ccw" class="w-3.5 h-3.5 mr-1" aria-hidden="true"></i>Reset</button>
          <button type="button" onclick="fxQASave()" ${FX.qaSaving?"disabled":""} class="es-chip es-chip--solid"><i data-lucide="save" class="w-3.5 h-3.5 mr-1" aria-hidden="true"></i>${FX.qaSaving?"Saving...":"Save"}</button>
        </div>
      </div>
      <div class="space-y-2.5">${rows||'<p class="es-empty">No quick access buttons are available for this dashboard.</p>'}</div>
      <div class="flex flex-wrap gap-2 pt-1">
        <button type="button" onclick="fxQASave()" ${FX.qaSaving?"disabled":""} class="fx-btn flex-1 min-w-[160px]">${FX.qaSaving?"Saving...":"Save arrangement"}</button>
        <button type="button" onclick="navigatePortal('dashboard')" class="fx-btn fx-btn--ghost">Cancel</button>
      </div>
    </section>
  </div>`}function fxProfileGenderLabel(raw){const value=String(raw||"").toLowerCase();return value?value.charAt(0).toUpperCase()+value.slice(1):""}function fxStaffProfilePayload(school,role){const s=state.session||{},inspected=s.inspectedProfile&&s.inspectedProfile.role===role?s.inspectedProfile:null,id=inspected?.id||s.userId||"",roleLabel=FX_QA_ROLE_LABELS[role]||"Staff",staffRec=(typeof serviceData<"u"&&serviceData&&Array.isArray(serviceData.staff)?serviceData.staff:[]).find(x=>x.id===id)||{},exSp=extras.staffProfiles&&extras.staffProfiles[id]||{};if(role==="principal"){const pp=extras.principalProfile||{},principalId=school.principalLoginId||school.principalId||pp.id||id||"principal";return{id:principalId,role,roleLabel,name:school.principalName||pp.name||s.displayName||"Principal",photoUrl:extras.principalPhotoUrl||school.principalPhotoUrl||pp.photoUrl||"",designation:pp.designation||"School Principal",joined:pp.joinedAt||"",fields:[["Staff ID",principalId],["Role","School Principal"],["Gender",fxProfileGenderLabel(pp.gender||extras.genders&&extras.genders[inspected?.id||id])],["Blood Group",pp.bloodGroup],["Date of Birth",pp.dob],["Date of Joining",pp.joinedAt],["Qualification",pp.qualification],["Phone",pp.phone],["Email",pp.email],["Address",pp.address]]}}if(role==="teacher"){const teacher=(state.db.teachers||[]).find(t=>t.id===id)||{},cls=(state.db.classes||[]).find(c=>c.id===teacher.assignedClassId);return{id:teacher.id||id,role,roleLabel,name:teacher.name||inspected?.name||s.displayName||"Faculty",photoUrl:teacher.photoUrl||exSp.photoUrl||"",designation:teacher.designation||"Faculty",joined:teacher.joinedAt||"",fields:[["Staff ID",teacher.id||id],["Role","Faculty"],["Designation",teacher.designation||"Faculty"],["Subject",teacher.subject],["Assigned Class",cls?fxClassLabel(cls):""],["Gender",fxProfileGenderLabel(teacher.gender||extras.genders&&extras.genders[id])],["Blood Group",teacher.bloodGroup],["Date of Birth",teacher.dob],["Date of Joining",teacher.joinedAt],["Qualification",teacher.qualification],["Phone",teacher.phone],["Email",teacher.email],["Address",teacher.address]]}}const merged={...exSp,...staffRec};return{id:merged.id||id,role,roleLabel,name:merged.name||inspected?.name||s.displayName||roleLabel,photoUrl:merged.photoUrl||exSp.photoUrl||"",designation:merged.designation||roleLabel,joined:merged.joinedAt||"",fields:[["Staff ID",merged.id||id],["Role",roleLabel],["Department",`${roleLabel} Department`],["Gender",fxProfileGenderLabel(merged.gender||extras.genders&&extras.genders[id])],["Blood Group",merged.bloodGroup],["Date of Birth",merged.dob],["Date of Joining",merged.joinedAt],["Qualification",merged.qualification],["Phone",merged.phone],["Email",merged.email],["Address",merged.address]]}}async function fxUploadOwnStaffPhoto(inputEl){const file=inputEl?.files?.[0];if(!file)return;const err=fxValidateUploadFile(file,!0);if(err){showToast(err,"error"),inputEl.value="";return}showToast("Uploading profile photo...","success","staff-photo-upload");try{const photoUrl=(await fxUpload([file],{imageOnly:!0}))[0]?.url;if(!photoUrl)throw new Error("Photo upload failed.");await extraAction({action:"update-own-photo",photoUrl});const role=state.session?.inspectedStudentAdm?"student":state.session?.inspectedProfile?.role||state.session?.role,id=state.session?.inspectedProfile?.id||state.session?.userId||"";if(role==="principal"){extras.principalPhotoUrl=photoUrl;const school=(state.db.schools||[]).find(item=>item.id===state.session?.schoolId);school&&(school.principalPhotoUrl=photoUrl)}else if(extras.staffProfiles={...extras.staffProfiles||{},[id]:{...extras.staffProfiles&&extras.staffProfiles[id]||{},photoUrl}},role==="teacher"){const teacher=(state.db.teachers||[]).find(t=>t.id===id);teacher&&(teacher.photoUrl=photoUrl)}render(),showToast("Profile photo updated.","success","staff-photo-upload")}catch(error){showToast(error.message||"Unable to upload photo.","error","staff-photo-upload")}finally{inputEl.value=""}}function fxRenderStaffProfileView(school,role){const profile=fxStaffProfilePayload(school,role),inspecting=!!(state.session?.inspectedProfile||state.session?.inspectedStudentAdm),initials=String(profile.name||"ST").split(/\s+/).filter(Boolean).map(part=>part[0]).join("").toUpperCase().slice(0,2)||"ST",canUpload=!inspecting,photoBox=profile.photoUrl?`<img src="${h(profile.photoUrl)}" alt="${h(profile.name)}" class="w-16 h-16 rounded-2xl object-cover border-2 border-white/25">`:`<span class="w-16 h-16 rounded-2xl bg-white/15 border-2 border-white/25 text-white font-extrabold text-lg flex items-center justify-center">${h(initials)}</span>`,uploadInput='<input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" class="sr-only" onchange="fxUploadOwnStaffPhoto(this)">',rows=profile.fields.filter(([,value])=>value!==void 0).map(([label,value])=>`
    <div class="flex justify-between gap-4 py-1.5 border-b border-slate-100 last:border-0">
      <span class="text-slate-500 shrink-0">${h(label)}</span>
      <span class="font-bold text-slate-800 text-right break-words">${h(value||"Not Provided")}</span>
    </div>`).join("");return`
    <div class="space-y-4 animate-in">
      <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
        <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Dashboard
      </button>

      <div class="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-5 shadow-lg">
        <div class="flex items-center gap-4">
          <div class="relative shrink-0">
            ${photoBox}
            ${canUpload?`<label class="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-xl bg-teal-500 hover:bg-teal-400 text-white flex items-center justify-center shadow-md cursor-pointer border-2 border-slate-900" title="Upload profile photo" aria-label="Upload profile photo">
              <i data-lucide="camera" class="w-3.5 h-3.5"></i>
              ${uploadInput}
            </label>`:""}
          </div>
          <div class="min-w-0">
            <div class="mb-1 flex items-center gap-2"><img src="/school-logo.png" alt="${h(school.name)} logo" class="h-7 w-7 rounded-lg bg-white object-contain p-0.5"><span class="truncate text-xs font-bold text-slate-200">${h(school.name)} \xB7 ${h(school.id)}</span></div>
            <span class="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">Active ${h(profile.roleLabel)}</span>
            <h1 class="text-lg font-extrabold mt-1 truncate">${h(profile.name)}</h1>
            ${canUpload?`<label class="inline-flex items-center gap-1 mt-1 text-[11px] font-bold text-teal-300 hover:text-teal-200 cursor-pointer"><i data-lucide="upload" class="w-3 h-3"></i> Change photo (PNG/JPG)${uploadInput}</label>`:""}
          </div>
        </div>
        <div class="mt-4 pt-4 border-t border-white/10 grid grid-cols-3 gap-2 text-xs">
          <div>
            <span class="text-[10px] text-slate-400 block">Staff ID</span>
            <span class="font-bold font-mono">${h(profile.id)}</span>
          </div>
          <div>
            <span class="text-[10px] text-slate-400 block">Role</span>
            <span class="font-bold">${h(profile.roleLabel)}</span>
          </div>
          <div>
            <span class="text-[10px] text-slate-400 block">Joined On</span>
            <span class="font-bold">${h(profile.joined||"\u2014")}</span>
          </div>
        </div>
      </div>

      <div class="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-soft space-y-2.5 text-xs">
        ${rows}
      </div>

      ${fxProfilePasswordStrip(`Reset your ${profile.roleLabel.toLowerCase()} portal password.`)}
    </div>
  `}const _fxStudentDash=renderStudentDashboardView;renderStudentDashboardView=function(school,student){const now=new Date,feeStatus=typeof esComputeStudentFeeStatus=="function"?esComputeStudentFeeStatus(student,now):{dueAmount:String(student.dueAmount||"INR 0")},visible={...student,dueAmount:feeStatus.dueAmount,exams:(student.exams||[]).filter(e=>e.published!==!1)},teacher=state.db.teachers.find(t=>t.schoolId===school.id&&t.assignedClassId===student.classId);let html=_fxStudentDash(school,visible);const urgentHtml=fxRenderUrgentBanner(school);urgentHtml&&(html=html.replace('<div class="space-y-5 animate-in">',`<div class="space-y-5 animate-in">${urgentHtml}`));const studentQuickAccess=fxDashboardQuickAccessHtml("student",school),scheduleMarker='<section class="es-card es-panel" aria-labelledby="student-schedule-title">';return html.includes(scheduleMarker)&&(html=html.replace(scheduleMarker,studentQuickAccess+scheduleMarker)),fxAppend(html,esPanel("Homework",esAssignmentList(4,!1,student.classId),`<button type="button" class="es-chip" onclick="navigatePortal('assignments')">View all</button>`)+renderStudentDashboardOnlineTestsPanel(student)+(teacher?esPanel("My Class Teacher",`<div class="es-row"><span class="es-row__icon"><i data-lucide="user-round" class="w-5 h-5"></i></span><div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(teacher.name)}</p><p class="es-row__sub truncate">${h(student.studentClass)} &bull; ${h(teacher.subject||"Class teacher")}</p></div></div>`):"")+fxRenderDashboardNoticeBoard())};function renderLockedProfileDashboard(school,roleLabel,name,id,avatar="teacher"){return`<div class="space-y-5 animate-in">
    ${fxRenderUrgentBanner(school)}
    ${esBanner({title:`Welcome, ${h(roleLabel)} ${h(name||"")}!`,sub:`${h(id||"")} &bull; Account Restricted`,avatar})}
    <section class="rounded-3xl border-2 border-rose-500/70 bg-rose-500/15 backdrop-blur-sm p-8 sm:p-10 text-center space-y-4 shadow-lg" aria-label="Locked profile notice">
      <div class="w-20 h-20 rounded-full bg-rose-500/20 border-2 border-rose-500/60 text-rose-700 mx-auto flex items-center justify-center shadow-sm">
        <i data-lucide="lock" class="w-10 h-10" aria-hidden="true"></i>
      </div>
      <div class="space-y-1.5">
        <h2 class="text-xl font-extrabold text-rose-900">Profile Locked</h2>
        <p class="text-sm font-medium text-rose-900/85 max-w-md mx-auto leading-relaxed">
          Your ${h(String(roleLabel||"portal").toLowerCase())} profile has been locked by the Principal. Portal access and actions are suspended until unlocked.
        </p>
      </div>
    </section>
    <button type="button" onclick="fxOpenLockedConsoleChat()" class="w-full min-h-[54px] rounded-2xl bg-rose-600 hover:bg-rose-700 active:scale-[0.99] text-white font-extrabold text-sm shadow-md flex items-center justify-center gap-2.5 transition">
      <i data-lucide="terminal" class="w-5 h-5" aria-hidden="true"></i>
      <span>Console</span>
      <span class="text-xs font-semibold text-rose-100">&bull; Chat with Principal</span>
    </button>
  </div>`}function renderLockedTeacherDashboard(school,teacher){return renderLockedProfileDashboard(school,"Teacher",teacher?.name||"",teacher?.id||"","teacher")}function renderTeacherQuickAccessPage(school,teacher){return fxRenderQuickAccessMorePage("teacher",school)}function fxDutyWeekdayName(dateStr){if(!dateStr||!/^\d{4}-\d{2}-\d{2}$/.test(dateStr))return"";const d=new Date(`${dateStr}T00:00:00`);return Number.isNaN(d.getTime())?"":["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][d.getDay()]||""}function fxDutyMatchesDay(d,weekdayName,targetDateStr=""){const mode=d?.scheduleType==="week"||d?.scheduleType==="day"?d.scheduleType:"date";return mode==="week"?DAYS_OF_WEEK.includes(weekdayName):mode==="day"?Array.isArray(d.days)&&d.days.includes(weekdayName):targetDateStr?d?.date===targetDateStr:!!(d?.date&&fxDutyWeekdayName(d.date)===weekdayName)}function fxDutyScheduleLabel(d){const mode=d?.scheduleType==="week"||d?.scheduleType==="day"?d.scheduleType:"date";return mode==="week"?"Full Week (Mon\u2013Sat)":mode==="day"?Array.isArray(d.days)&&d.days.length?d.days.map(x=>x.slice(0,3)).join(", "):"Weekly Days":d?.date||"Scheduled"}function renderPrincipalQuickAccessPage(school){return fxRenderQuickAccessMorePage("principal",school)}function renderAccountantQuickAccessPage(school){return fxRenderQuickAccessMorePage("accountant",school)}function renderLibrarianQuickAccessPage(school){return fxRenderQuickAccessMorePage("librarian",school)}const _fxTeacherDash=renderTeacherDashboardView;renderTeacherDashboardView=function(school,teacher){if(fxIsTeacherLocked(teacher))return renderLockedTeacherDashboard(school,teacher);const{dateStr:todayStr}=getLiveTimeInfo(),todayDayName=esWeekdayName(),schoolClasses=getSchoolClasses(school.id),allKnownClasses=schoolClasses.length?schoolClasses:extras.classes||[],classMap=Object.fromEntries(allKnownClasses.map(c=>[c.id,fxClassLabel(c)])),students=getSchoolStudents(school.id).filter(s=>!teacher.assignedClassId||s.classId===teacher.assignedClassId),teacherOwnLectures=getSchoolLectures(school.id).filter(l=>teacher?.name&&l.faculty===teacher.name||teacher?.id&&l.teacherId===teacher.id),cls=schoolClasses.find(c=>c.id===teacher.assignedClassId),att=esClassAttendanceToday(students,todayStr),next=esNextLecture(teacherOwnLectures),todayLectures=teacherOwnLectures.filter(l=>l.day===todayDayName).sort((a,b)=>a.start24.localeCompare(b.start24)),selfStatus=teacher.selfAttendance&&teacher.selfAttendance[todayStr]||null,published=getTeacherAssignments().filter(a=>!teacher.assignedClassId||a.classId===teacher.assignedClassId).length,visibleNotices=getVisibleNoticesForSession(),unread=getUnreadNoticeCount(),today=toLocalDateStr(),teacherDuties=(extras.duties||[]).filter(d=>!d.teacherId||d.teacherId===teacher.id),todayAssigned=teacherDuties.filter(d=>fxDutyMatchesDay(d,todayDayName,today)),upcomingAssigned=teacherDuties.filter(d=>(!d.scheduleType||d.scheduleType==="date")&&d.date&&d.date>today).slice(0,3),cwDuties=(extras.classwork||[]).filter(item=>item.classId===teacher.assignedClassId&&item.date===today),lectureRows=todayLectures.map(l=>{const st=esLectureStatusInfo(l.start24,l.end24),lecClassLabel=classMap[l.classId]?`${classMap[l.classId]} \u2022 `:"";return`<div class="es-row"><span class="es-time">${formatTime12h(l.start24)}</span><span class="es-dot"></span><div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(l.name)}</p><p class="es-row__sub truncate">${h(lecClassLabel)}${h(l.room)}</p></div><span class="${st.cls} shrink-0" data-live-lecture-start="${h(l.start24||"")}" data-live-lecture-end="${h(l.end24||"")}">${h(st.label)}</span></div>`}),todayDutyRows=[...todayAssigned.map(d=>{const timeRange=d.startTime?`${formatTime12h(d.startTime)}${d.endTime?" - "+formatTime12h(d.endTime):""}`:fxDutyScheduleLabel(d),placeStr=d.place?` \u2022 Place: ${d.place}`:"";return`<div class="es-row"><span class="es-time tabular-nums">${h(d.startTime?formatTime12h(d.startTime):"Duty")}</span><span class="es-dot"></span><div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(d.title)}</p><p class="es-row__sub truncate">${h(timeRange)}${h(placeStr)} &bull; ${h(d.assignedByName||"Administration")}</p>${d.notes?`<p class="text-[11px] text-slate-500 mt-0.5 line-clamp-2">${h(d.notes)}</p>`:""}</div><span class="es-badge shrink-0">${d.scheduleType==="week"?"Weekly Duty":d.scheduleType==="day"?"Day Duty":"Teacher Duty"}</span></div>`}),...cwDuties.map(item=>`<div class="es-row"><span class="es-time">Today</span><span class="es-dot"></span><div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(item.subject||"Class duty")}</p><p class="es-row__sub truncate">${h(item.text||(item.pdfs?.length?"PDF attached":"Photo attached"))}</p></div><button type="button" class="es-chip shrink-0" onclick="fxOpenDay('${h(today)}')">View</button></div>`),...upcomingAssigned.map(d=>`<div class="es-row"><span class="es-time tabular-nums">${h(fxShortTestDate(d.date,today))}</span><span class="es-dot"></span><div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(d.title)}</p><p class="es-row__sub truncate">${h(d.date)}${d.startTime?" \u2022 "+formatTime12h(d.startTime):""}${d.place?" \u2022 "+d.place:""} &bull; By ${h(d.assignedByName||"Admin")}</p></div><span class="es-badge es-badge--warn shrink-0">Upcoming Duty</span></div>`)],scheduleRows=[...lectureRows,...todayDutyRows],scheduleHtml=scheduleRows.length?scheduleRows.join(""):'<p class="es-empty">No teacher lectures or duties scheduled today.</p>',hasClass=fxTeacherHasClass(teacher),myLoginId=fxMyStaffLoginId(),myRecords=extras.staffAttendance&&extras.staffAttendance[myLoginId]||{},monthPrefix=todayStr.slice(0,7),myMonthPresent=Object.entries(myRecords).filter(([d,r])=>d.startsWith(monthPrefix)&&r?.status==="present").length,myTodayRec=myRecords[todayStr]||(selfStatus?{status:selfStatus}:null),hwSubCount=(extras.homeworkSubmissions||[]).length,quickAccess=fxDashboardQuickAccessHtml("teacher",school);return`<div class="space-y-5 animate-in">
    ${fxRenderUrgentBanner(school)}
    ${esBanner({title:`Welcome, Teacher ${h(teacher.name)}!`,sub:`${cls?`(${h(cls.name+" "+cls.section)})`:h(teacher.designation||"Subject Faculty")} &bull; ${h(teacher.id)}`,avatar:"teacher"})}
    <div class="es-stats">
      ${hasClass?esStat({label:"Class Attendance Today",onclick:"navigatePortal('teacher-attendance')",body:`<div class="flex items-center gap-2">${esRing(att.pct)}<span class="text-[11.5px] font-bold text-[color:var(--es-ink-soft)]">${att.marked?`${att.present}/${students.length} marked`:"Not marked"}</span></div>`,foot:att.marked?`Absent: ${att.absentStudents} student${att.absentStudents===1?"":"s"}`:"Tap to take attendance",footTone:att.marked&&!att.absentStudents?"ok":""}):esStat({label:"Track Attendance",onclick:"navigatePortal('staff-attendance')",icon:"calendar-check-2",tone:"teal",body:`<p class="text-[16px] font-extrabold leading-tight ${myTodayRec?.status==="present"?"text-emerald-700":myTodayRec?.status==="absent"?"text-rose-700":"text-slate-700"}">${myTodayRec?.status==="present"?"Present":myTodayRec?.status==="absent"?"Absent":"Not Checked"}</p><p class="text-[11px] font-semibold text-[color:var(--es-ink-soft)] mt-1">${myMonthPresent} present this month</p>`,foot:"Tap to track monthly"})}
      ${esStat({label:"Published Homework",onclick:"navigatePortal('teacher-assignments')",icon:"notebook-pen",tone:"blue",body:`<p class="es-stat__value tabular-nums">${published}</p><p class="text-[11.5px] font-semibold text-[color:var(--es-ink-soft)] mt-1">${hwSubCount} submission${hwSubCount===1?"":"s"}</p>`})}
      ${esStat({label:"Upcoming Lecture",onclick:"navigatePortal('teacher-weekly')",icon:"presentation",tone:"blue",body:next?`<p class="text-[12.5px] font-extrabold leading-tight">${h(next.name)}</p><p class="text-[11px] font-semibold text-[color:var(--es-ink-soft)] mt-1">${h(next.day.slice(0,3))} ${formatTime12h(next.start24)} &bull; ${h(classMap[next.classId]||next.room)}</p>`:'<p class="text-[12.5px] font-bold text-[color:var(--es-ink-soft)]">Nothing scheduled</p>'})}
      ${esStat({label:"Active Notices",onclick:"navigatePortal('notices')",icon:"megaphone",tone:"green",body:`<p class="es-stat__value tabular-nums">${visibleNotices.length}</p><p class="text-[11.5px] font-semibold text-[color:var(--es-ink-soft)] mt-1">${unread>0?`${unread} unread`:"active"}</p>`})}
    </div>

    ${fxRenderStaffLocationAttendanceCard(school)}

    ${quickAccess}
    ${esPanel("Today's Teacher Schedule & Duties",scheduleHtml,`<button class="es-chip" onclick="navigatePortal('teacher-weekly')">Timetable</button>`)}
    ${renderTeacherDashboardOnlineTestsPanel(teacher)}
    ${esPanel("Recent Homework",esAssignmentList(3,!1),`<button class="es-chip" onclick="navigatePortal('teacher-assignments')">View all</button>`)}
    ${hasClass?renderTeacherDashboardFeeSyncPanel(teacher):""}
    ${fxRenderDashboardNoticeBoard()}
  </div>`};const _fxPrincipalDash=renderPrincipalDashboardView;renderPrincipalDashboardView=function(school){const dutyCount=(extras.duties||[]).length,vanCount=(extras.drivers||[]).length,lecCount=getSchoolLectures(school.id).length,tplCount=(extras.resultTemplates||[]).length,staffAttCount=Object.keys(extras.staffAttendance||{}).length;let baseHtml=_fxPrincipalDash(school);const urgentHtml=fxRenderUrgentBanner(school);urgentHtml&&(baseHtml=baseHtml.replace('<div class="space-y-5 animate-in">',`<div class="space-y-5 animate-in">${urgentHtml}`));const teacherAvailPanel=fxRenderTeacherAvailabilityPanel(school),classPanelMarker='<section class="es-card es-panel"><div class="es-panel__head"><h2 class="es-panel__title">Class Attendance</h2>';baseHtml.includes(classPanelMarker)?baseHtml=baseHtml.replace(classPanelMarker,`${teacherAvailPanel}${classPanelMarker}`):baseHtml=fxAppend(baseHtml,teacherAvailPanel);const dutySummary=esPanel("Administration, Staff Register & Templates",`<div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">Staff Attendance Register</p><p class="es-row__sub">Location-verified daily &amp; monthly staff attendance (${staffAttCount} staff logged)</p></div><button type="button" class="es-chip es-chip--solid" onclick="navigatePortal('principal-staff-register')">Open Register</button></div><div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">Result Templates Designer</p><p class="es-row__sub">Desktop report card layout builder (${tplCount?`${tplCount} custom`:"Default active"})</p></div><button type="button" class="es-chip es-chip--solid" onclick="navigatePortal('principal-result-templates')">Design</button></div><div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">${lecCount} Class Timetable Slot${lecCount===1?"":"s"}</p><p class="es-row__sub">Design class-wise schedules (Principal &amp; Accountant only)</p></div><button type="button" class="es-chip" onclick="navigatePortal('principal-timetable')">Design</button></div><div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">${dutyCount} Scheduled Teacher Dut${dutyCount===1?"y":"ies"}</p><p class="es-row__sub">Assign duties by day, week, or date with time &amp; place</p></div><button type="button" class="es-chip" onclick="navigatePortal('principal-duties')">Manage</button></div><div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">${vanCount} Van Route Folder${vanCount===1?"":"s"}</p><p class="es-row__sub">Morning pickup &amp; afternoon drop schedules</p></div><button type="button" class="es-chip" onclick="navigatePortal('principal-van')">Manage</button></div>`);return fxAppend(baseHtml,dutySummary+fxRenderDashboardNoticeBoard())};const _fxAccountantDashboard=renderAccountantDashboard;renderAccountantDashboard=function(school){const dutyCount=(extras.duties||[]).length,vanCount=(extras.drivers||[]).length,lecCount=getSchoolLectures(school.id).length,tplCount=(extras.resultTemplates||[]).length,staffAttCount=Object.keys(extras.staffAttendance||{}).length;let baseHtml=_fxAccountantDashboard(school);const urgentHtml=fxRenderUrgentBanner(school);urgentHtml&&(baseHtml=baseHtml.replace('<div class="space-y-5 animate-in">',`<div class="space-y-5 animate-in">${urgentHtml}`));const opsPanel=fxRenderStaffLocationAttendanceCard(school)+esPanel("Staff Register, Templates & Timetable",`<div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">Staff Attendance Register</p><p class="es-row__sub">Location-verified daily &amp; monthly staff attendance (${staffAttCount} staff logged)</p></div><button type="button" class="es-chip es-chip--solid" onclick="navigatePortal('accountant-staff-register')">Open Register</button></div><div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">Result Templates Designer</p><p class="es-row__sub">Desktop report card layout builder (${tplCount?`${tplCount} custom`:"Default active"})</p></div><button type="button" class="es-chip es-chip--solid" onclick="navigatePortal('accountant-result-templates')">Design</button></div><div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">${lecCount} Class Timetable Slot${lecCount===1?"":"s"}</p><p class="es-row__sub">Design and manage school-wide class timetables</p></div><button type="button" class="es-chip" onclick="navigatePortal('accountant-timetable')">Design Timetable</button></div><div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">${dutyCount} Scheduled Teacher Dut${dutyCount===1?"y":"ies"}</p><p class="es-row__sub">Assign verification, fee slip or campus duties to teachers</p></div><button type="button" class="es-chip" onclick="navigatePortal('accountant-duties')">Manage Duties</button></div><div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">${vanCount} Van Folder${vanCount===1?"":"s"}</p><p class="es-row__sub">Update van number, driver contact, stops &amp; timings</p></div><button type="button" class="es-chip" onclick="navigatePortal('accountant-van')">Manage Vans</button></div>`);return fxAppend(baseHtml,opsPanel+fxRenderDashboardNoticeBoard())};const _fxLibDash=renderLibrarianDashboard;renderLibrarianDashboard=function(school){let baseHtml=_fxLibDash(school);const urgentHtml=fxRenderUrgentBanner(school);return urgentHtml&&(baseHtml=baseHtml.replace('<div class="space-y-5 animate-in">',`<div class="space-y-5 animate-in">${urgentHtml}`)),fxAppend(baseHtml,fxRenderStaffLocationAttendanceCard(school)+fxRenderDashboardNoticeBoard())};function fxDateKey(y,m,d){return`${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`}function fxCaptureClassworkDraft(){const subjEl=document.getElementById("cw-subject"),textEl=document.getElementById("cw-text");subjEl&&(FX.teacherWorkSubject=subjEl.value),textEl&&(FX.teacherWorkText=textEl.value)}function fxCwShift(delta){fxCaptureClassworkDraft();const selectedDay=Number(FX.cwDate.slice(8,10))||1,d=new Date(FX.cwYear,FX.cwMonth+delta,1);FX.cwMonth=d.getMonth(),FX.cwYear=d.getFullYear(),FX.cwDate=fxDateKey(FX.cwYear,FX.cwMonth,Math.min(selectedDay,new Date(FX.cwYear,FX.cwMonth+1,0).getDate())),render();const dateInput=document.getElementById("cw-date");dateInput&&(dateInput.value=FX.cwDate),typeof fxRevealCalendarIfPartial=="function"&&requestAnimationFrame(()=>fxRevealCalendarIfPartial("fx-syllabus-calendar"))}function fxCwPick(date){fxCaptureClassworkDraft(),FX.cwDate=date,FX.cwYear=Number(date.slice(0,4)),FX.cwMonth=Number(date.slice(5,7))-1,render();const dateInput=document.getElementById("cw-date");dateInput&&(dateInput.value=date),typeof fxRevealCalendarIfPartial=="function"&&requestAnimationFrame(()=>fxRevealCalendarIfPartial("fx-syllabus-calendar"))}function fxOpenDay(date){FX.cwDate=date,FX.cwYear=Number(date.slice(0,4)),FX.cwMonth=Number(date.slice(5,7))-1,navigatePortal(state.session.role==="teacher"?"teacher-classwork":state.session.role==="principal"?"principal-classwork":"classwork")}function fxWorkCard(c,canDelete){return`<article class="es-card p-4 space-y-2"><div class="flex items-center justify-between gap-2"><span class="es-badge">${h(c.subject||"Class work")}</span>${canDelete?`<button type="button" onclick="fxDeleteWork('${h(c.id)}')" class="text-rose-600 p-1" aria-label="Delete entry"><i data-lucide="trash-2" class="w-4 h-4"></i></button>`:""}</div>
    ${c.text?`<p class="text-[13px] leading-relaxed whitespace-pre-wrap text-[color:var(--es-ink)]">${h(c.text)}</p>`:""}
    ${(c.photos||[]).length?`<div class="grid grid-cols-3 gap-2">${c.photos.map(p=>`<button type="button" onclick="fxViewImage('${h(p.url)}', false)" class="rounded-xl overflow-hidden aspect-square bg-slate-100"><img src="${h(p.url)}" alt="${h(p.name)}" class="w-full h-full object-cover"></button>`).join("")}</div>`:""}
    ${(c.pdfs||[]).map(p=>`<a href="${h(p.url)}" target="_blank" rel="noopener" class="es-chip w-full justify-start"><i data-lucide="file-text" class="w-3.5 h-3.5 mr-1.5"></i><span class="truncate">${h(p.name)}</span></a>`).join("")}
    <p class="text-[11px] text-[color:var(--es-ink-soft)]">Posted by ${h(c.teacherName||"Teacher")}</p></article>`}function fxAssignmentUploadDate(a){if(!a||!a.createdAt)return"";const dt=new Date(a.createdAt);return Number.isNaN(dt.getTime())?String(a.createdAt).slice(0,10):toLocalDateStr(dt)}function fxSyllabusHomeworkCard(a){const days=typeof assignmentDaysLeft=="function"?assignmentDaysLeft(a.dueDate):0,dueBadge=a.dueDate?`<span class="es-badge ${days<0?"es-badge--bad":days<=2?"es-badge--warn":""}">Due ${h(a.dueDate)}</span>`:"";return`<article class="es-card p-4 space-y-2">
    <div class="flex items-start justify-between gap-2">
      <div class="flex items-center gap-1.5 flex-wrap">
        <span class="es-badge bg-sky-50 text-sky-800 border-sky-200">${h(a.subjectName||"Homework")}</span>
        ${dueBadge}
      </div>
      <button type="button" onclick="openAssignmentDetails('${h(a.id)}')" class="es-chip shrink-0">Open</button>
    </div>
    <h3 class="text-[13.5px] font-extrabold text-[color:var(--es-ink)]">${h(a.title||"Homework")}</h3>
    ${a.description?`<p class="text-[12.5px] leading-relaxed whitespace-pre-wrap text-[color:var(--es-ink-soft)]">${h(a.description)}</p>`:""}
    ${a.attachmentUrl?`<a href="${h(a.attachmentUrl)}" target="_blank" rel="noopener" class="es-chip w-full justify-start"><i data-lucide="paperclip" class="w-3.5 h-3.5 mr-1.5"></i><span class="truncate">${h(a.attachmentName||"View Attachment")}</span></a>`:""}
    <p class="text-[11px] text-[color:var(--es-ink-soft)]">Uploaded by ${h(a.teacherName||"Teacher")}</p>
  </article>`}function renderSyllabusTracker(classId,canDelete){const today=toLocalDateStr();FX.cwDate||(FX.cwDate=today,FX.cwYear=Number(today.slice(0,4)),FX.cwMonth=Number(today.slice(5,7))-1);const entries=(extras.classwork||[]).filter(c=>c.classId===classId),classHomework=(typeof getTeacherAssignments=="function"?getTeacherAssignments():[]).filter(a=>!classId||a.classId===classId),marked=new Set([...entries.map(c=>c.date),...classHomework.map(a=>fxAssignmentUploadDate(a)).filter(Boolean)]),first=(new Date(FX.cwYear,FX.cwMonth,1).getDay()+6)%7,days=new Date(FX.cwYear,FX.cwMonth+1,0).getDate(),cells=[];for(let i=0;i<first;i++)cells.push("<span></span>");for(let d=1;d<=days;d++){const key=fxDateKey(FX.cwYear,FX.cwMonth,d);cells.push(`<button type="button" onclick="fxCwPick('${key}')" class="fx-day ${marked.has(key)?"fx-day--has":""} ${key===FX.cwDate?"fx-day--on":""} ${key===today?"fx-day--today":""}" aria-label="${key}" ${key===FX.cwDate?'aria-current="date"':""}>${d}</button>`)}const dayEntries=entries.filter(c=>c.date===FX.cwDate),dayHomework=classHomework.filter(a=>fxAssignmentUploadDate(a)===FX.cwDate),isToday=FX.cwDate===today,prettyDate=new Date(FX.cwDate+"T00:00:00").toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"}),workHeading=isToday?`Today's Work \xB7 ${prettyDate}`:`Work on ${prettyDate}`,hwHeading=isToday?"Today's Homework Uploaded":`Homework Uploaded on ${prettyDate}`;return`<section id="fx-syllabus-calendar" class="es-card p-4 space-y-3">
    <div class="flex items-center justify-between"><button type="button" class="es-chip" onclick="fxCwShift(-1)" aria-label="Previous month"><i data-lucide="chevron-left" class="w-4 h-4"></i></button><h2 class="text-[14px] font-extrabold">${MONTHS[FX.cwMonth]} ${FX.cwYear}</h2><button type="button" class="es-chip" onclick="fxCwShift(1)" aria-label="Next month"><i data-lucide="chevron-right" class="w-4 h-4"></i></button></div>
    <div class="fx-cal text-center text-[10.5px] font-extrabold text-[color:var(--es-ink-soft)]">${["M","T","W","T","F","S","S"].map(d=>`<span>${d}</span>`).join("")}</div>
    <div class="fx-cal">${cells.join("")}</div>
    <p class="text-[11px] text-[color:var(--es-ink-soft)]"><span class="inline-block w-2 h-2 rounded-full bg-[color:var(--es-teal-500)] mr-1"></span>Days with class work or homework</p></section>
    <section class="space-y-3"><h2 class="es-section-title">${h(workHeading)}</h2>
    ${dayEntries.length?dayEntries.map(c=>fxWorkCard(c,canDelete)).join(""):'<div class="es-card"><p class="es-empty">No class work was uploaded for this day.</p></div>'}</section>
    <section class="space-y-3"><h2 class="es-section-title">${h(hwHeading)}</h2>
    ${dayHomework.length?dayHomework.map(a=>fxSyllabusHomeworkCard(a)).join(""):'<div class="es-card"><p class="es-empty">No homework was uploaded for this day.</p></div>'}</section>`}function renderSyllabusPage(classId,isPrincipal,who){let activeId=classId,picker="";if(isPrincipal){const classes=getSchoolClasses(state.session.schoolId);activeId=FX.cwClassId||(classes[0]||{}).id,picker=`<select class="fx-input" aria-label="Class" onchange="FX.cwClassId=this.value;render()">${fxClassOptions(classes,activeId)}</select>`}return`<div class="space-y-4 animate-in">${fxBack()}${fxHero("Syllabus Tracker","View today\u2019s work and uploaded homework, or tap any date on the calendar","book-marked")}${picker}${renderSyllabusTracker(activeId,isPrincipal)}</div>`}function renderTeacherClasswork(){const teacher=fxTeacherSelf(),classes=teacher?extras.classes?.length?extras.classes:getSchoolClasses(state.session.schoolId):[],classId=FX.teacherWorkClass||teacher?.assignedClassId||(classes[0]||{}).id,subjects=classId?getSubjectsForClass(classId):[],activeDate=FX.cwDate||toLocalDateStr(),selectedSubject=subjects.some(s=>s.name===FX.teacherWorkSubject)?FX.teacherWorkSubject:subjects[0]?.name||"";return`<div class="space-y-4 animate-in">${fxBack("Teacher Dashboard")}${fxHero("Today's Work","Choose your class and subject, or tap any date in the calendar below to auto-fill the date","book-marked")}
    <form onsubmit="fxSubmitClasswork(event)" class="${fxCard}">
      <div><label class="fx-label" for="cw-class">Class</label><select id="cw-class" name="classId" required class="fx-input" onchange="fxCaptureClassworkDraft();FX.teacherWorkClass=this.value;render()">${fxClassOptions(classes,classId)}</select></div>
      <div class="grid grid-cols-2 gap-2.5"><div><label class="fx-label" for="cw-date">Date</label><input id="cw-date" name="date" type="date" required value="${h(activeDate)}" onchange="FX.cwDate=this.value;if(this.value){FX.cwYear=Number(this.value.slice(0,4));FX.cwMonth=Number(this.value.slice(5,7))-1;}" class="fx-input tabular-nums"></div>
      <div><label class="fx-label" for="cw-subject">Subject</label><select id="cw-subject" name="subject" required onchange="FX.teacherWorkSubject=this.value" class="fx-input">${subjects.map(s=>`<option value="${h(s.name)}" ${s.name===selectedSubject?"selected":""}>${h(s.name)}</option>`).join("")||'<option value="">No subjects</option>'}</select></div></div>
      <div><label class="fx-label" for="cw-text">Work done today (text)</label><textarea id="cw-text" name="text" rows="4" maxlength="4000" oninput="FX.teacherWorkText=this.value" class="fx-input" placeholder="Chapter, exercises, homework...">${h(FX.teacherWorkText||"")}</textarea></div>
      <div><label class="fx-label" for="cw-photos">Photos (PNG, JPG, JPEG)</label><input id="cw-photos" name="photos" type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" multiple class="fx-input"></div>
      <div><label class="fx-label" for="cw-pdfs">PDF files</label><input id="cw-pdfs" name="pdfs" type="file" accept=".pdf,application/pdf" multiple class="fx-input"></div>
      <button type="submit" class="fx-btn w-full">Publish work</button></form>
    ${renderSyllabusTracker(classId,!0)}</div>`}async function fxSubmitClasswork(event){event.preventDefault();const form=event.currentTarget,submit=form.querySelector('button[type="submit"]');submit.disabled=!0,submit.textContent="Uploading...";try{const photos=await fxUpload(Array.from(form.photos.files)),pdfs=await fxUpload(Array.from(form.pdfs.files));await extraAction({action:"add-classwork",classId:form.classId.value,date:form.date.value,subject:form.subject.value,text:form.text.value,photos,pdfs}),FX.cwDate=form.date.value,FX.cwYear=Number(FX.cwDate.slice(0,4)),FX.cwMonth=Number(FX.cwDate.slice(5,7))-1,FX.teacherWorkSubject="",FX.teacherWorkText="",render(),showToast("Work published for the class.","success")}catch(error){showToast(error.message,"error"),submit.disabled=!1,submit.textContent="Publish work"}}function fxDeleteWork(id){confirmDeleteModal({entityType:"Work entry",entityName:"this work entry",requiredId:"DELETE",onConfirm:async()=>{try{await extraAction({action:"delete-classwork",id}),render(),showToast("Entry removed.","success")}catch(error){showToast(error.message,"error")}}})}const fxLeaveBadge=status=>`<span class="es-badge ${status==="approved"?"":status==="rejected"?"es-badge--bad":"es-badge--warn"} capitalize">${h(status)}</span>`;function fxLeaveDateRange(l){return l?.fromDate?l.toDate&&l.toDate!==l.fromDate?`${h(l.fromDate)} to ${h(l.toDate)}`:h(l.fromDate):""}function renderStudentLeaveView(student){const own=(extras.leaves||[]).filter(l=>l.studentAdm===student.adm),canApply=state.session.role==="student"&&!state.session.inspectedStudentAdm&&!state.session.inspectedProfile,today=toLocalDateStr();return`<div class="space-y-4 animate-in">${fxBack()}${fxHero("Apply Leave","Enter the reason for the leave, dates, and optional description or photo","calendar-off")}
    ${canApply?`<form onsubmit="fxApplyLeave(event)" class="${fxCard}">
      <div>
        <label class="fx-label" for="lv-subject">Reason for the leave</label>
        <input id="lv-subject" name="subject" type="text" required maxlength="160" placeholder="e.g. Fever / Medical leave / Family function" class="fx-input">
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label class="fx-label" for="lv-from">From date</label>
          <input id="lv-from" name="fromDate" type="date" required min="${h(today)}" value="${h(today)}" class="fx-input tabular-nums" onchange="const to=this.form.toDate;if(to.value<this.value)to.value=this.value;to.min=this.value;">
        </div>
        <div>
          <label class="fx-label" for="lv-to">To date</label>
          <input id="lv-to" name="toDate" type="date" required min="${h(today)}" value="${h(today)}" class="fx-input tabular-nums">
        </div>
      </div>
      <div>
        <label class="fx-label" for="lv-reason">Description (optional)</label>
        <textarea id="lv-reason" name="reason" rows="3" maxlength="2000" placeholder="Add optional details for your class teacher..." class="fx-input"></textarea>
      </div>
      <div>
        <label class="fx-label" for="lv-photo">Leave photo (optional)</label>
        <input id="lv-photo" name="photo" type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" class="fx-input">
      </div>
      <button class="fx-btn w-full min-h-[44px]" type="submit">Send leave request</button>
    </form>`:""}
    <h2 class="es-section-title">Leave requests</h2>
    ${own.length?own.map(l=>`<div class="es-card p-4 space-y-2">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          ${l.subject?`<strong class="text-[13.5px] font-extrabold text-[color:var(--es-ink)] block">${h(l.subject)}</strong>`:""}
          <span class="text-xs font-bold text-[color:var(--es-ink-soft)] tabular-nums">${fxLeaveDateRange(l)}</span>
        </div>
        ${fxLeaveBadge(l.status)}
      </div>
      ${l.reason?`<p class="text-[13px] leading-relaxed whitespace-pre-wrap text-[color:var(--es-ink)]">${h(l.reason)}</p>`:""}
      ${(l.photos||[]).map(p=>`<button type="button" onclick="fxViewImage('${h(p.url)}')" class="block max-w-36 overflow-hidden rounded-xl"><img src="${h(p.url)}" alt="Leave attachment" class="max-h-24 w-full object-cover"></button>`).join("")}
      ${l.status==="pending"&&canApply?`<button type="button" onclick="fxCancelLeave('${h(l.id)}')" class="es-chip">Cancel request</button>`:l.decidedBy?`<p class="text-[11px] text-[color:var(--es-ink-soft)]">By ${h(l.decidedBy)}</p>`:""}
    </div>`).join(""):'<div class="es-card"><p class="es-empty">No leave requests yet.</p></div>'}</div>`}async function fxApplyLeave(event){event.preventDefault();const f=event.currentTarget,submit=f.querySelector('button[type="submit"]');submit&&(submit.disabled=!0,submit.textContent="Sending...");try{const file=f.photo?.files?.[0],photos=file?await fxUpload([file]):[];await extraAction({action:"apply-leave",subject:f.subject.value,description:f.reason.value,reason:f.reason.value,fromDate:f.fromDate.value,toDate:f.toDate.value,photos}),render(),showToast("Leave request sent to your teacher.","success")}catch(error){showToast(error.message,"error"),submit&&(submit.disabled=!1,submit.textContent="Send leave request")}}async function fxCancelLeave(id){try{await extraAction({action:"cancel-leave",id}),render()}catch(error){showToast(error.message,"error")}}async function fxDecideLeave(id,status){try{await extraAction({action:"decide-leave",id,status}),render(),showToast(`Leave ${status}.`,"success")}catch(error){showToast(error.message,"error")}}function renderLeaveInbox(){const leaves=[...extras.leaves||[]].sort((a,b)=>(a.status==="pending"?0:1)-(b.status==="pending"?0:1)),back=state.session.role==="principal"?"Principal Dashboard":"Teacher Dashboard",today=toLocalDateStr(),isPrincipal=state.session.role==="principal";return`<div class="space-y-4 animate-in">${fxBack(back)}${fxHero("Leave Requests",`${leaves.filter(l=>l.status==="pending").length} waiting for a decision`,"calendar-off")}
    ${leaves.length?leaves.map(l=>{const fromDate=String(l.fromDate||""),toDate=String(l.toDate||fromDate),dateArrived=!!fromDate&&fromDate<=today,teacherCanDecide=!isPrincipal&&l.decidedByRole!=="principal"&&(!dateArrived||l.status==="pending"&&(!toDate||toDate>=today)),showControls=isPrincipal||teacherCanDecide;return`<div class="es-card p-4 space-y-2">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <p class="es-row__title truncate">${h(l.studentName)}</p>
          <p class="es-row__sub tabular-nums">ADM ${h(l.studentAdm)} &bull; ${fxLeaveDateRange(l)}</p>
          ${l.subject?`<p class="text-[13px] font-bold text-[color:var(--es-ink)] mt-1">${h(l.subject)}</p>`:""}
        </div>
        ${fxLeaveBadge(l.status)}
      </div>
      ${l.reason?`<p class="text-[12.5px] leading-relaxed whitespace-pre-wrap text-[color:var(--es-ink-soft)]">${h(l.reason)}</p>`:""}
      ${(l.photos||[]).map(p=>`<button type="button" onclick="fxViewImage('${h(p.url)}')" class="block max-w-40 overflow-hidden rounded-xl"><img src="${h(p.url)}" alt="Student leave attachment" class="max-h-28 w-full object-cover"></button>`).join("")}
      ${showControls?`<div class="space-y-1.5"><div class="flex gap-2">
        <button type="button" ${l.status==="approved"?"disabled":""} class="fx-btn flex-1 min-h-[44px] ${l.status==="approved"?"opacity-50 cursor-not-allowed":""}" onclick="fxDecideLeave('${h(l.id)}','approved')">${l.status==="approved"?"Approved":"Approve"}</button>
        <button type="button" ${l.status==="rejected"?"disabled":""} class="fx-btn fx-btn--danger flex-1 min-h-[44px] ${l.status==="rejected"?"opacity-50 cursor-not-allowed":""}" onclick="fxDecideLeave('${h(l.id)}','rejected')">${l.status==="rejected"?"Rejected":"Reject"}</button>
      </div>${!isPrincipal&&!dateArrived?`<p class="text-[11px] text-[color:var(--es-ink-soft)]">You can change status until ${h(fromDate)}.</p>`:""}</div>`:l.decidedByRole==="principal"?'<p class="text-[11px] text-[color:var(--es-ink-soft)]">Principal decision is final.</p>':`<p class="text-[11px] text-[color:var(--es-ink-soft)]">Leave date (${h(fromDate)}) arrived \u2014 decision locked.</p>`}
    </div>`}).join(""):'<div class="es-card"><p class="es-empty">No leave requests.</p></div>'}
    ${esPanel("Student profile edit requests",(extras.profileRequests||[]).map(r=>`<div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">${h(r.studentName)} <span class="es-row__sub">ADM ${h(r.studentAdm)}</span></p><p class="es-row__sub whitespace-pre-wrap">${h(r.text||`Requested date: ${r.date||""}`)}</p></div>${fxLeaveBadge(r.status)}</div>`).join("")||'<p class="es-empty">No profile edit requests.</p>')}</div>`}const fxOnLeave=(adm,date)=>(extras.leaves||[]).some(l=>l.studentAdm===adm&&l.status==="approved"&&l.fromDate<=date&&date<=l.toDate),_fxMarkAttendance=markStudentSubjectAttendance;markStudentSubjectAttendance=function(adm,code,status){const date=state.session.selectedCalendarDate||toLocalDateStr(),teacher=fxTeacherSelf(),student=fxStudentOf(adm);if(!teacher||!student||student.classId!==teacher.assignedClassId){fxAlert("Class access restricted","You can only update attendance for students in your assigned class.");return}if(fxOnLeave(adm,date)){fxAlert("Student is on leave","This student has an approved leave for this day, so attendance cannot be marked present or absent.");return}_fxMarkAttendance(adm,code,status)};const _fxAttendanceView=renderTeacherAttendanceView;renderTeacherAttendanceView=function(school,teacher){const assignedClassId=(fxTeacherSelf()||{}).assignedClassId,classId=state.session.selectedClassId||assignedClassId,students=getSchoolStudents(school.id).filter(student=>student.classId===classId),date=state.session.selectedCalendarDate||toLocalDateStr(),subject="DAILY";!(extras.attendanceSubmissions||[]).some(item=>item.classId===classId&&item.date===date&&item.subjectCode===subject)&&date===toLocalDateStr()&&students.forEach(student=>{const draftStatus=FX.attendanceDraft[`${classId}:${subject}:${date}:${student.adm}`];draftStatus&&!((student.subjectAttendance||{})[subject]||{})[date]&&(student.subjectAttendance||(student.subjectAttendance={}),student.subjectAttendance[subject]||(student.subjectAttendance[subject]={}),student.subjectAttendance[subject][date]=draftStatus)});const html=_fxAttendanceView(school,teacher),summary=`<div class="es-card p-3"><p class="text-xs text-[color:var(--es-ink-soft)]"><strong>${students.filter(student=>((student.subjectAttendance||{})[subject]||{})[date]).length}</strong> of ${students.length} students marked. Submit the full register below to lock this date.</p></div>`;return html.replace('<div class="space-y-4 animate-in">','<div class="space-y-4 animate-in">'+summary)};const _fxAttendanceRender=renderTeacherAttendanceView;renderTeacherAttendanceView=function(school,teacher){const html=_fxAttendanceRender(school,teacher),date=state.session.selectedCalendarDate||toLocalDateStr(),classId=state.session.selectedClassId||teacher.assignedClassId,subject="DAILY",submitted=(extras.attendanceSubmissions||[]).some(item=>item.classId===classId&&item.date===date&&item.subjectCode===subject);return date!==toLocalDateStr()?html:submitted?html.replace("Today (Open)","Submitted & Locked").replace(/<button(?![^>]*\bdisabled)([^>]*onclick="markStudentSubjectAttendance)/g,"<button disabled$1"):fxAppend(html,`<button type="button" onclick="fxSubmitAttendance('${h(classId)}','${h(subject)}','${h(date)}')" class="fx-btn w-full min-h-[44px]">Submit attendance</button>`)};const _fxMarkSubjectAttendance=markStudentSubjectAttendance;markStudentSubjectAttendance=function(adm,code,status){const date=state.session.selectedCalendarDate||toLocalDateStr(),classId=state.session.selectedClassId||(fxTeacherSelf()||{}).assignedClassId,teacher=fxTeacherSelf();if(date!==toLocalDateStr())return showToast("Previous dates are view-only.","error");if(!teacher||classId!==teacher.assignedClassId)return fxAlert("Class access restricted","You can only take attendance for your assigned class.");if((extras.attendanceSubmissions||[]).some(item=>item.classId===classId&&item.date===date&&item.subjectCode===code))return showToast("Submitted attendance is locked.","error");FX.attendanceDraft[`${classId}:${code}:${date}:${adm}`]=status,_fxMarkSubjectAttendance(adm,code,status)};async function fxSubmitAttendance(classId,subjectCode,date){const teacher=fxTeacherSelf();if(!teacher||teacher.assignedClassId!==classId||date!==toLocalDateStr())return fxAlert("Attendance locked","Only today\u2019s attendance for your assigned class can be submitted.");const students=getSchoolStudents(state.session.schoolId).filter(student=>student.classId===classId),entries=students.map(student=>({adm:student.adm,status:student.subjectAttendance?.[subjectCode]?.[date]||""}));if(!entries.length||entries.some(entry=>!["present","absent"].includes(entry.status)))return fxAlert("Attendance incomplete","Mark every student present or absent before submitting.");try{await extraAction({action:"submit-attendance",date,classId,subjectCode,entries}),students.forEach(student=>{delete FX.attendanceDraft[`${classId}:${subjectCode}:${date}:${student.adm}`]}),render(),showToast("Attendance submitted and locked for this date.","success")}catch(error){showToast(error.message,"error")}}function fxMarkClassPresent(){const session=state.session,date=session.selectedCalendarDate||toLocalDateStr();if(date!==toLocalDateStr())return showToast("Attendance can only be marked on the same day.","error");const teacher=fxTeacherSelf(),classId=session.selectedClassId||(teacher||{}).assignedClassId;if(!teacher||classId!==teacher.assignedClassId)return fxAlert("Class access restricted","You can only update attendance for your assigned class.");const subject=session.teacherSelectedSubjectCode||(getSubjectsForClass(classId)[0]||{}).code,students=getSchoolStudents(session.schoolId).filter(student=>student.classId===classId);let updated=0;students.forEach(student=>{fxOnLeave(student.adm,date)||(student.subjectAttendance||(student.subjectAttendance={}),student.subjectAttendance[subject]||(student.subjectAttendance[subject]={}),student.subjectAttendance[subject][date]||(student.subjectAttendance[subject][date]="present",updated++))}),saveDB(),render(),showToast(`${updated} students marked present. Approved leave students were skipped.`,"success")}function fxLockLeaveButtons(){if(!state.session||state.session.activeView!=="teacher-attendance")return;const date=state.session.selectedCalendarDate||toLocalDateStr(),done=new Set;document.querySelectorAll('button[onclick*="markStudentSubjectAttendance("]').forEach(btn=>{const adm=(/markStudentSubjectAttendance\('([^']*)'/.exec(btn.getAttribute("onclick"))||[])[1],box=btn.parentElement;!adm||done.has(box)||!fxOnLeave(adm,date)||(done.add(box),box.innerHTML='<span class="es-badge es-badge--warn">On approved leave</span>')})}function fxComputeAfternoonTime(idx,total,explicit){if(explicit)return explicit;const startMin=14*60+idx*12,hh=String(Math.floor(startMin/60)%24).padStart(2,"0"),mm=String(startMin%60).padStart(2,"0");return`${hh}:${mm}`}function renderStudentVanView(student){const tr=(extras.transport||{})[student.adm]||null,driver=tr&&((extras.drivers||[]).find(d=>d.id===tr.driverId)||(extras.drivers||[]).find(d=>d.vehicle&&d.vehicle===tr.vehicle))||null,isMorning=(FX.vanShift==="afternoon"?"afternoon":"morning")==="morning",schoolName=fxSchool().name||"School Campus",baseStops=driver&&Array.isArray(driver.stops)&&driver.stops.length?driver.stops:tr?[{name:tr.from||"Assigned Pickup Stop",time:"07:45",afternoonTime:"14:25"},{name:schoolName,time:"08:20",afternoonTime:"14:00"}]:[];if(!tr)return`<div class="space-y-4 animate-in">
      <div class="flex items-center justify-between gap-2">
        ${fxBack()}
      </div>
      ${fxHero("Van &amp; Transport",`${h(student.name)} &bull; ${h(student.studentClass||"Student")}`,"bus")}
      <section class="es-card p-6 text-center space-y-2">
        <span class="mx-auto w-12 h-12 rounded-2xl bg-slate-100 text-slate-600 flex items-center justify-center"><i data-lucide="bus" class="w-6 h-6"></i></span>
        <h2 class="text-sm font-extrabold text-slate-900">No Van Assigned Yet</h2>
        <p class="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">Your transport folder has not been assigned yet. Details appear here automatically once updated by the Principal, Accountant, or Class Teacher.</p>
      </section>
    </div>`;const shiftStops=(isMorning?baseStops:[...baseStops].reverse()).map((st,idx,arr)=>({name:st.name,time:isMorning?st.time||"--:--":fxComputeAfternoonTime(idx,arr.length,st.afternoonTime),order:idx+1})),normStop=v=>String(v||"").trim().toLowerCase(),studentStopIdx=shiftStops.findIndex(st=>normStop(st.name)===normStop(tr.from)),svgW=600,lineY=56,padX=56,spanX=svgW-padX*2,nStops=Math.max(1,shiftStops.length),svgNodes=shiftStops.map((st,idx)=>{const cx=nStops===1?svgW/2:padX+spanX*idx/(nStops-1),isYours=idx===studentStopIdx,shortName=st.name.length>15?st.name.slice(0,14)+"\u2026":st.name,labelY=idx%2===0?lineY-18:lineY+26,timeY=idx%2===0?lineY-31:lineY+39;return`
      <g>
        <circle cx="${cx}" cy="${lineY}" r="${isYours?10:6}" fill="${isYours?"#0f766e":"#ffffff"}" stroke="#0f766e" stroke-width="${isYours?3:2.5}" />
        ${isYours?`<circle cx="${cx}" cy="${lineY}" r="3.5" fill="#ffffff" />`:""}
        <text x="${cx}" y="${labelY}" text-anchor="middle" font-size="10.5" font-weight="${isYours?"800":"600"}" fill="${isYours?"#0f766e":"#334155"}">${h(shortName)}</text>
        <text x="${cx}" y="${timeY}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#64748b">${h(formatTime12h(st.time)||st.time)}</text>
      </g>
    `}).join(""),driverName=tr.driver||driver?.name||"Assigned Driver",driverPhone=tr.driverPhone||driver?.phone||"",vanTitle=tr.vanName||driver?.vanName||tr.vehicle||"School Van",vanNumber=tr.vehicle||driver?.vehicle||"N/A",routeLabel=tr.routeName||driver?.routeName||`${shiftStops[0]?.name||"Start"} to ${shiftStops[shiftStops.length-1]?.name||"Campus"}`,cleanTel=String(driverPhone).replace(/[^+\d]/g,"");return`<div class="space-y-4 animate-in">
    <div class="flex items-center justify-between gap-2">
      ${fxBack()}
    </div>
    ${fxHero("Van &amp; Transport",`${h(student.name)} &bull; ${h(student.studentClass||"Student")} &bull; ADM ${h(student.adm)}`,"bus")}

    <section class="es-card p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-wider text-teal-700">${h(vanTitle)}</p>
          <h2 class="text-base font-extrabold text-slate-900 mt-0.5">${h(routeLabel)}</h2>
        </div>
        <div class="inline-flex rounded-xl bg-slate-100 p-1 gap-1" role="tablist" aria-label="Transport shift">
          <button type="button" role="tab" aria-selected="${isMorning}" onclick="FX.vanShift='morning';render()" class="px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${isMorning?"bg-teal-700 text-white shadow-xs":"text-slate-600 hover:text-slate-900"}">Morning Pickup</button>
          <button type="button" role="tab" aria-selected="${!isMorning}" onclick="FX.vanShift='afternoon';render()" class="px-3 py-1.5 rounded-lg text-xs font-extrabold transition ${isMorning?"text-slate-600 hover:text-slate-900":"bg-teal-700 text-white shadow-xs"}">Afternoon Drop</button>
        </div>
      </div>

      <div class="rounded-2xl bg-[#f4faf9] border border-teal-100 p-3 sm:p-4">
        <div class="flex items-center justify-between gap-2 mb-2">
          <span class="text-xs font-extrabold text-slate-800">${isMorning?"Morning Pickup Route (Straight Path)":"Afternoon Drop Route (Straight Path)"}</span>
          <span class="text-[11px] font-bold text-teal-800 tabular-nums">${shiftStops.length} Stops</span>
        </div>
        <div class="w-full overflow-x-auto">
          <svg viewBox="0 0 ${svgW} 112" class="w-full min-w-[460px] h-auto" role="img" aria-label="${isMorning?"Morning Pickup":"Afternoon Drop"} straight-line route map">
            <line x1="${padX}" y1="${lineY}" x2="${svgW-padX}" y2="${lineY}" stroke="#0d9488" stroke-width="4" stroke-linecap="round" />
            ${svgNodes}
          </svg>
        </div>
      </div>

      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        <div class="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
          <span class="block text-[10px] font-bold uppercase text-slate-500">Van Number</span>
          <strong class="font-mono text-slate-900">${h(vanNumber)}</strong>
        </div>
        <div class="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
          <span class="block text-[10px] font-bold uppercase text-slate-500">Your Stop</span>
          <strong class="text-teal-800 truncate block">${h(tr.from||"Not set")}</strong>
        </div>
        <div class="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
          <span class="block text-[10px] font-bold uppercase text-slate-500">Distance</span>
          <strong class="text-slate-900 tabular-nums">${h(tr.km??0)} km</strong>
        </div>
        <div class="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
          <span class="block text-[10px] font-bold uppercase text-slate-500">Shift Schedule</span>
          <strong class="text-slate-900">${isMorning?"Morning Pickup":"Afternoon Drop"}</strong>
        </div>
      </div>
    </section>

    <section class="es-card p-4 flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <span class="es-row__icon"><i data-lucide="user-round" class="w-5 h-5"></i></span>
        <div class="min-w-0">
          <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Assigned Driver</p>
          <p class="text-sm font-extrabold text-slate-900 truncate">${h(driverName)}</p>
          <p class="text-xs text-slate-600 tabular-nums">${h(driverPhone||"Phone not provided")}</p>
        </div>
      </div>
      ${cleanTel?`<a href="tel:${h(cleanTel)}" class="fx-btn"><i data-lucide="phone" class="w-3.5 h-3.5"></i>Call Driver</a>`:""}
    </section>

    <section class="es-card p-4 space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <h3 class="text-sm font-extrabold text-slate-900">${isMorning?"Morning Pickup Stops & Timings":"Afternoon Drop Stops & Timings"}</h3>
        <span class="text-[11px] font-semibold text-slate-500">Updated by School Accounts / Principal</span>
      </div>
      <div class="divide-y divide-[color:var(--es-line)]">
        ${shiftStops.map((st,idx)=>{const isYours=idx===studentStopIdx;return`<div class="py-2.5 flex items-center justify-between gap-3 ${isYours?"bg-teal-50/60 -mx-2 px-2 rounded-xl":""}">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-6 h-6 rounded-full text-[11px] font-extrabold flex items-center justify-center shrink-0 tabular-nums ${isYours?"bg-teal-700 text-white":"bg-slate-100 text-slate-700"}">${st.order}</span>
              <div class="min-w-0">
                <p class="text-xs font-extrabold text-slate-900 truncate">${h(st.name)}</p>
                ${isYours?`<p class="text-[10px] font-bold text-teal-700">Your Assigned ${isMorning?"Pickup":"Drop"} Stop</p>`:""}
              </div>
            </div>
            <span class="text-xs font-extrabold font-mono text-teal-800 shrink-0 tabular-nums">${h(formatTime12h(st.time)||st.time)}</span>
          </div>`}).join("")}
      </div>
    </section>
  </div>`}function fxToggleDutyDay(dayName){const list=Array.isArray(FX.dutyDays)?[...FX.dutyDays]:[],idx=list.indexOf(dayName);idx>=0?list.splice(idx,1):list.push(dayName),FX.dutyDays=DAYS_OF_WEEK.filter(d=>list.includes(d)),render()}function renderTeacherDutiesManager(){const dashboardLabel=(state.session?.inspectedProfile?.role||state.session.role)==="principal"?"Principal Dashboard":"Accountant Dashboard",teachersList=extras.teachers&&extras.teachers.length?extras.teachers:getSchoolTeachers(state.session.schoolId),classes=extras.classes&&extras.classes.length?extras.classes:getSchoolClasses(state.session.schoolId),duties=(extras.duties||[]).filter(d=>!FX.dutyTeacherId||d.teacherId===FX.dutyTeacherId),today=toLocalDateStr(),mode=FX.dutyMode==="day"||FX.dutyMode==="week"?FX.dutyMode:"date",selectedDays=Array.isArray(FX.dutyDays)&&FX.dutyDays.length?FX.dutyDays:["Monday"];return`<div class="space-y-4 animate-in">
    ${fxBack(dashboardLabel)}
    ${fxHero("Teacher Duties","Set duties by date, selected days, or full week with time and place","clipboard-list")}

    <form onsubmit="fxSubmitTeacherDuty(event)" class="${fxCard}">
      <h2 class="text-sm font-extrabold text-slate-900">Assign Teacher Duty</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label class="fx-label">Teacher
          <select name="teacherId" required class="fx-input">
            <option value="">Select teacher</option>
            ${teachersList.map(t=>`<option value="${h(t.id)}">${h(t.name)}${t.subject?" ("+h(t.subject)+")":""}</option>`).join("")}
          </select>
        </label>
        <label class="fx-label">Class (optional)
          <select name="classId" class="fx-input">
            <option value="">Assigned class / General</option>
            ${fxClassOptions(classes,"")}
          </select>
        </label>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <label class="fx-label">Duty Title
          <input name="title" required maxlength="140" placeholder="e.g. Morning Gate Duty, Exam Invigilation" class="fx-input">
        </label>
        <label class="fx-label">Place / Location
          <input name="place" required maxlength="120" placeholder="e.g. Main Gate, Assembly Ground, Hall B" class="fx-input">
        </label>
      </div>
      <div class="space-y-2">
        <span class="fx-label">Schedule Basis</span>
        <div class="es-tabs" role="tablist" aria-label="Duty schedule type">
          <button type="button" role="tab" aria-selected="${mode==="date"}" onclick="FX.dutyMode='date';render()" class="es-tab ${mode==="date"?"es-tab--on":""}">Specific Date</button>
          <button type="button" role="tab" aria-selected="${mode==="day"}" onclick="FX.dutyMode='day';render()" class="es-tab ${mode==="day"?"es-tab--on":""}">Weekly Days</button>
          <button type="button" role="tab" aria-selected="${mode==="week"}" onclick="FX.dutyMode='week';render()" class="es-tab ${mode==="week"?"es-tab--on":""}">Full Week (Mon\u2013Sat)</button>
        </div>
      </div>
      ${mode==="day"?`<div class="space-y-1.5">
        <span class="fx-label">Select Duty Days</span>
        <div class="flex flex-wrap gap-1.5">
          ${DAYS_OF_WEEK.map(d=>{const on=selectedDays.includes(d);return`<button type="button" onclick="fxToggleDutyDay('${d}')" aria-pressed="${on}" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition ${on?"bg-[#0e4f57] text-white border-[#0e4f57]":"bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}">${d.slice(0,3)}</button>`}).join("")}
        </div>
      </div>`:""}
      ${mode==="week"?`<p class="rounded-xl bg-teal-50/80 border border-teal-200 px-3 py-2 text-xs font-semibold text-teal-900">Repeats Monday through Saturday every week in the teacher's timetable.</p>`:""}
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        ${mode==="date"?`<label class="fx-label">Date<input name="date" type="date" required value="${h(today)}" class="fx-input"></label>`:'<div class="hidden sm:block"></div>'}
        <label class="fx-label">Start Time<input name="startTime" type="time" required value="08:00" class="fx-input"></label>
        <label class="fx-label">End Time<input name="endTime" type="time" required value="08:45" class="fx-input"></label>
      </div>
      <label class="fx-label">Instructions / Notes (optional)
        <textarea name="notes" rows="2" maxlength="1000" placeholder="Add specific duty notes..." class="fx-input"></textarea>
      </label>
      <button type="submit" class="fx-btn w-full">Assign Duty to Teacher</button>
    </form>

    <section class="es-card p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-sm font-extrabold">Scheduled Teacher Duties (${duties.length})</h2>
        <select class="fx-input w-auto min-w-[160px] py-1.5 text-xs" aria-label="Filter by teacher" onchange="FX.dutyTeacherId=this.value;render()">
          <option value="">All teachers</option>
          ${teachersList.map(t=>`<option value="${h(t.id)}" ${FX.dutyTeacherId===t.id?"selected":""}>${h(t.name)}</option>`).join("")}
        </select>
      </div>
      ${duties.length?duties.map(d=>{const cls=classes.find(c=>c.id===d.classId),timeStr=d.startTime?`${formatTime12h(d.startTime)}${d.endTime?" - "+formatTime12h(d.endTime):""}`:"",schedBadge=d.scheduleType==="week"?"Full Week":d.scheduleType==="day"?"Selected Days":"Date Duty";return`<article class="rounded-2xl border border-[color:var(--es-line)] p-3.5 space-y-1.5">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <p class="text-sm font-extrabold text-slate-900 truncate">${h(d.title)}</p>
                <span class="px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 text-[10px] font-bold">${schedBadge}</span>
              </div>
              <p class="text-xs font-bold text-teal-800 mt-0.5">${h(d.teacherName||d.teacherId)}${cls?` &bull; ${h(fxClassLabel(cls))}`:""}</p>
            </div>
            <button type="button" onclick="fxDeleteTeacherDuty('${h(d.id)}','${h(d.title)}')" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 shrink-0" aria-label="Delete duty"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
          </div>
          <p class="text-[11px] text-slate-600 tabular-nums">${h(fxDutyScheduleLabel(d))}${timeStr?` &bull; ${h(timeStr)}`:""}${d.place?` &bull; Place: ${h(d.place)}`:""} &bull; By ${h(d.assignedByName||"Administration")}</p>
          ${d.notes?`<p class="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">${h(d.notes)}</p>`:""}
        </article>`}).join(""):'<p class="es-empty">No teacher duties scheduled yet.</p>'}
    </section>
  </div>`}async function fxSubmitTeacherDuty(event){event.preventDefault();const form=event.currentTarget,scheduleType=FX.dutyMode==="day"||FX.dutyMode==="week"?FX.dutyMode:"date",days=scheduleType==="week"?[...DAYS_OF_WEEK]:scheduleType==="day"?Array.isArray(FX.dutyDays)&&FX.dutyDays.length?FX.dutyDays:["Monday"]:[];try{await extraAction({action:"add-teacher-duty",teacherId:form.teacherId.value,classId:form.classId.value,title:form.title.value,place:form.place.value,scheduleType,days,date:scheduleType==="date"&&form.date?form.date.value:"",startTime:form.startTime.value,endTime:form.endTime.value,notes:form.notes.value}),form.title.value="",form.place.value="",form.notes.value="",render(),showToast("Teacher duty assigned.","success")}catch(error){showToast(error.message,"error")}}function fxDeleteTeacherDuty(id,title){confirmDeleteModal({entityType:"Teacher Duty",entityName:title||id,requiredId:"DELETE",onConfirm:async()=>{try{await extraAction({action:"delete-teacher-duty",id}),render(),showToast("Teacher duty removed.","success")}catch(error){showToast(error.message,"error")}}})}function fxOpenTeacherPreview(teacherId){const t=getSchoolTeachers(state.session.schoolId).find(item=>item.id===teacherId);inspectPortalProfile("teacher",teacherId,t?t.name:teacherId)}function fxExitTeacherPreview(){exitProfileInspection()}async function fxToggleTeacherLock(teacherId,locked){try{await extraAction({action:"toggle-teacher-lock",teacherId,locked});const t=(state.db.teachers||[]).find(item=>item.id===teacherId);t&&(t.locked=locked),render(),showToast(locked?"Teacher profile locked.":"Teacher profile unlocked.","success")}catch(error){showToast(error.message||"Unable to update lock status.","error")}}async function fxToggleStudentLock(studentAdm,locked){try{await extraAction({action:"toggle-student-lock",studentAdm,locked});const stu=(state.db.students||[]).find(item=>item.adm===studentAdm&&(!state.session?.schoolId||item.schoolId===state.session.schoolId));stu&&(stu.locked=locked),render(),showToast(locked?"Student profile locked.":"Student profile unlocked.","success")}catch(error){showToast(error.message||"Unable to update student lock status.","error")}}async function fxToggleStaffProLock(staffId,locked){try{await extraAction({action:"toggle-staff-pro-lock",staffId,locked}),(!extras.staffProfiles||typeof extras.staffProfiles!="object")&&(extras.staffProfiles={}),extras.staffProfiles[staffId]={...extras.staffProfiles[staffId]||{},locked};const sp=(serviceData?.staff||[]).find(item=>item.id===staffId);sp&&(sp.locked=locked),render(),showToast(locked?"Staff Pro profile locked.":"Staff Pro profile unlocked.","success")}catch(error){showToast(error.message||"Unable to update staff lock status.","error")}}function fxOpenAddStaffProModal(){const schoolClasses=getSchoolClasses(state.session.schoolId),todayStr=toLocalDateStr();openModal(`<div class="p-5 flex flex-col max-h-[88vh]">
    <div class="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
      <div>
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-teal-700">Staff Pro \u2014 Full Details</span>
        <h3 class="text-base font-extrabold text-slate-900">Add Accountant or Librarian</h3>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form onsubmit="fxCreateStaffPro(event)" class="pt-3 space-y-3 overflow-y-auto no-scrollbar flex-1 pr-0.5">
      <label class="fx-label">Full Name *<input name="name" required maxlength="160" placeholder="e.g. Suresh Gupta" class="fx-input"></label>
      <div class="grid grid-cols-2 gap-2.5">
        <label class="fx-label">Staff ID *<input name="loginId" required maxlength="120" placeholder="e.g. acc02" class="fx-input font-mono"></label>
        <label class="fx-label">Category Role *
          <select name="role" class="fx-input">
            <option value="accountant">Accountant</option>
            <option value="librarian">Librarian</option>
          </select>
        </label>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <label class="fx-label">Initial Password *<input name="password" type="password" minlength="4" maxlength="256" required placeholder="At least 4 characters" class="fx-input font-mono"></label>
        <label class="fx-label">Date of Joining *<input name="joinedAt" type="date" required value="${todayStr}" class="fx-input"></label>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <label class="fx-label">Phone Number *<input name="phone" type="tel" inputmode="numeric" required maxlength="15" pattern="[0-9]{7,15}" placeholder="9876543210" class="fx-input"></label>
        <label class="fx-label">Email Address *<input name="email" type="email" required maxlength="160" placeholder="e.g. staff@school.edu.in" class="fx-input"></label>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <label class="fx-label">Assigned Class <span class="text-slate-400 font-normal">(Optional)</span>
          <select name="assignedClassId" class="fx-input">
            <option value="">Not Assigned (Optional)</option>
            ${schoolClasses.map(c=>`<option value="${h(c.id)}">${h(c.name)}${c.section?` (${h(c.section)})`:""}</option>`).join("")}
          </select>
        </label>
        <label class="fx-label">Qualification <span class="text-slate-400 font-normal">(Optional)</span><input name="qualification" maxlength="140" placeholder="e.g. M.Com / B.Lib" class="fx-input"></label>
      </div>
      <label class="fx-label">Home Address *<textarea name="address" rows="2" required maxlength="320" placeholder="Full residential address" class="fx-input"></textarea></label>
      <div class="flex gap-2 pt-1">
        <button type="submit" class="fx-btn flex-1">Add Staff Pro</button>
        <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Cancel</button>
      </div>
    </form>
  </div>`)}async function fxCreateStaffPro(event){event.preventDefault();const form=new FormData(event.currentTarget),loginId=String(form.get("loginId")||"").trim(),displayName=String(form.get("name")||"").trim(),role=String(form.get("role")||"accountant").trim(),password=String(form.get("password")||""),phone=String(form.get("phone")||"").trim(),email=String(form.get("email")||"").trim(),address=String(form.get("address")||"").trim(),assignedClassId=String(form.get("assignedClassId")||"").trim(),qualification=String(form.get("qualification")||"").trim(),joinedAt=String(form.get("joinedAt")||toLocalDateStr()).trim();if(!displayName||!loginId||!phone||!email||!address){showToast("Please fill all required staff details (name, ID, phone, email, address).","error");return}try{const response=await fetch("/api/portal-accounts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({displayName,loginId,role,password})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to create staff account.");await extraAction({action:"save-staff-pro-profile",staffId:loginId,phone,email,address,assignedClassId,qualification,joinedAt}).catch(()=>{}),await Promise.all([loadServices(!0),loadExtras(!0)]),closeModal(),render(),showToast("Staff Pro account created with full details.","success")}catch(error){showToast(error.message||"Unable to create staff account.","error")}}function fxDeactivateStaffPro(staffId){const staff=(serviceData?.staff||[]).find(s=>s.id===staffId);staff&&confirmDeleteModal({entityType:"Staff Pro",entityName:staff.name,requiredId:staff.id,onConfirm:async()=>{try{const response=await fetch(`/api/portal-accounts?loginId=${encodeURIComponent(staff.id)}`,{method:"DELETE"}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to deactivate staff account.");await loadServices(!0),render(),showToast("Staff Pro account deactivated.","success")}catch(error){showToast(error.message||"Unable to deactivate staff account.","error")}}})}function fxOpenEditStaffProModal(staffId){const staff=(serviceData?.staff||[]).find(s=>s.id===staffId);if(!staff)return;const merged={...extras?.staffProfiles?.[staffId]||{},...staff},locked=!!merged.locked,currentGender=merged.gender||extras?.genders?.[staffId]||"",schoolClasses=getSchoolClasses(state.session.schoolId),roleLabel=staff.role==="accountant"?"Accountant":staff.role==="librarian"?"Librarian":staff.role||"Staff";openModal(`<div class="p-5 flex flex-col max-h-[88vh]">
    <div class="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
      <div>
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-teal-700">${h(roleLabel)} &bull; Staff Pro</span>
        <h3 class="text-base font-extrabold text-slate-900 mt-0.5">${h(staff.name)} (${h(staff.id)})</h3>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <div class="overflow-y-auto no-scrollbar py-3 space-y-4 flex-1">
      <form onsubmit="fxSaveEditStaffPro(event, '${h(staff.id)}')" class="space-y-3">
        <label class="fx-label">Full Name<input id="edit-staffpro-name" name="name" required maxlength="160" value="${h(staff.name)}" class="fx-input"></label>
        <div class="grid grid-cols-2 gap-2.5">
          <label class="fx-label">Staff ID<input type="text" disabled value="${h(staff.id)}" class="fx-input font-mono bg-slate-50"></label>
          <label class="fx-label">Role<input type="text" disabled value="${h(roleLabel)}" class="fx-input bg-slate-50 capitalize"></label>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <label class="fx-label">Gender
            <select id="edit-staffpro-gender" class="fx-input">
              <option value="">Select Gender</option>
              <option value="male" ${currentGender==="male"?"selected":""}>Male</option>
              <option value="female" ${currentGender==="female"?"selected":""}>Female</option>
            </select>
          </label>
          <label class="fx-label">Blood Group
            <select id="edit-staffpro-blood" class="fx-input">
              <option value="">Not Set</option>
              ${["A+","A-","B+","B-","AB+","AB-","O+","O-"].map(bg=>`<option value="${bg}" ${merged.bloodGroup===bg?"selected":""}>${bg}</option>`).join("")}
            </select>
          </label>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <label class="fx-label">Date of Birth<input id="edit-staffpro-dob" type="date" value="${h(merged.dob||"")}" class="fx-input"></label>
          <label class="fx-label">Date of Joining<input id="edit-staffpro-joined" type="date" value="${h(merged.joinedAt||"")}" class="fx-input"></label>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <label class="fx-label">Phone Number<input id="edit-staffpro-phone" type="tel" inputmode="numeric" maxlength="15" pattern="[0-9]{7,15}" value="${h(String(merged.phone||"").replace(/\D/g,""))}" placeholder="9876543210" class="fx-input"></label>
          <label class="fx-label">Email Address<input id="edit-staffpro-email" type="email" maxlength="160" value="${h(merged.email||"")}" placeholder="e.g. staff@school.edu.in" class="fx-input"></label>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <label class="fx-label">Assigned Class <span class="text-slate-400 font-normal">(Optional)</span>
            <select id="edit-staffpro-class" class="fx-input">
              <option value="">Not Assigned (Optional)</option>
              ${schoolClasses.map(c=>`<option value="${h(c.id)}" ${merged.assignedClassId===c.id?"selected":""}>${h(c.name)}${c.section?` (${h(c.section)})`:""}</option>`).join("")}
            </select>
          </label>
          <label class="fx-label">Qualification<input id="edit-staffpro-qual" type="text" maxlength="140" value="${h(merged.qualification||"")}" placeholder="e.g. M.Com / B.Lib" class="fx-input"></label>
        </div>
        <label class="fx-label">Home Address<textarea id="edit-staffpro-address" rows="2" maxlength="320" placeholder="Full residential address" class="fx-input">${h(merged.address||"")}</textarea></label>
        <div class="flex items-center gap-2">
          <button type="submit" class="fx-btn flex-1">Save Staff Details</button>
          <button type="button" onclick="fxOpenResetPasswordModal('${h(staff.id)}','${h(staff.name||staff.id)}','${h(roleLabel)}')" class="px-3.5 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold shrink-0">Reset Password</button>
        </div>
      </form>
      <div class="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-3">
        <div>
          <h4 class="text-xs font-extrabold text-slate-900">Profile Access Status</h4>
          <p class="text-[11px] text-slate-500">${locked?"Locked \u2014 staff member can only message Principal.":"Active \u2014 staff member has full portal access."}</p>
        </div>
        <button type="button" onclick="fxToggleStaffProLock('${h(staff.id)}', ${locked?"false":"true"}).then(() => fxOpenEditStaffProModal('${h(staff.id)}'))" class="px-3 py-1.5 rounded-xl text-xs font-extrabold shrink-0 ${locked?"bg-emerald-600 text-white":"bg-rose-600 text-white"}">
          ${locked?"Unlock":"Lock"}
        </button>
      </div>
    </div>
  </div>`)}async function fxSaveEditStaffPro(event,staffId){event.preventDefault();const displayName=String(document.getElementById("edit-staffpro-name")?.value||"").trim(),gender=String(document.getElementById("edit-staffpro-gender")?.value||"").trim(),bloodGroup=String(document.getElementById("edit-staffpro-blood")?.value||"").trim(),dob=String(document.getElementById("edit-staffpro-dob")?.value||"").trim(),joinedAt=String(document.getElementById("edit-staffpro-joined")?.value||"").trim(),rawPhone=String(document.getElementById("edit-staffpro-phone")?.value||"").trim(),phone=rawPhone.replace(/\D/g,""),email=String(document.getElementById("edit-staffpro-email")?.value||"").trim().toLowerCase(),address=String(document.getElementById("edit-staffpro-address")?.value||"").trim(),assignedClassId=String(document.getElementById("edit-staffpro-class")?.value||"").trim(),qualification=String(document.getElementById("edit-staffpro-qual")?.value||"").trim();if(displayName){if(rawPhone&&(/[a-zA-Z]/.test(rawPhone)||!/^\d{7,15}$/.test(phone)))return showToast("Phone number must contain only numbers (7\u201315 digits).","error");if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))return showToast("Please enter a valid email address.","error");try{const response=await fetch("/api/portal-accounts",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"rename",loginId:staffId,displayName})}),result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Unable to update staff name.");await extraAction({action:"save-staff-pro-profile",staffId,gender,bloodGroup,dob,joinedAt,phone,email,address,assignedClassId,qualification}),await Promise.all([loadServices(!0),loadExtras(!0)]),closeModal(),render(),showToast("Staff Pro details updated.","success")}catch(error){showToast(error.message||"Unable to update staff details.","error")}}}async function fxSavePrincipalBioData(event){event.preventDefault();const form=new FormData(event.currentTarget),rawPhone=String(form.get("phone")||"").trim(),phone=rawPhone.replace(/\D/g,""),email=String(form.get("email")||"").trim().toLowerCase();if(rawPhone&&(/[a-zA-Z]/.test(rawPhone)||!/^\d{7,15}$/.test(phone)))return showToast("Personal phone number must contain only numbers (7\u201315 digits).","error");if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))return showToast("Please enter a valid email address.","error");try{const res=await extraAction({action:"save-principal-profile",gender:String(form.get("gender")||"").trim(),bloodGroup:String(form.get("bloodGroup")||"").trim(),dob:String(form.get("dob")||"").trim(),joinedAt:String(form.get("joinedAt")||"").trim(),phone,email,qualification:String(form.get("qualification")||"").trim(),address:String(form.get("address")||"").trim()});res&&res.principalProfile&&(extras.principalProfile=res.principalProfile),showToast("Principal bio-data saved.","success"),render()}catch(error){showToast(error.message||"Unable to save Principal bio-data.","error")}}function fxOpenStaffProDetailsModal(staffId){const staff=(serviceData?.staff||[]).find(s=>s.id===staffId);if(!staff)return;const merged={...extras?.staffProfiles?.[staffId]||{},...staff},locked=!!merged.locked,genderRaw=merged.gender||extras?.genders?.[staffId]||"",genderLabel=genderRaw?genderRaw.charAt(0).toUpperCase()+genderRaw.slice(1):"\u2014",schoolClasses=getSchoolClasses(state.session.schoolId),cls=merged.assignedClassId?schoolClasses.find(c=>c.id===merged.assignedClassId):null,roleLabel=staff.role==="accountant"?"Accountant":staff.role==="librarian"?"Librarian":staff.role||"Staff",initials=String(staff.name||"SP").split(/\s+/).filter(Boolean).map(p=>p[0]).join("").toUpperCase().slice(0,2)||"SP",isPrincipal=(state.session?.inspectedProfile?.role||state.session?.role)==="principal",detailRow=(label,val)=>`
    <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
      <span class="block text-[10px] font-bold uppercase text-slate-400">${h(label)}</span>
      <strong class="text-xs text-slate-900 mt-0.5 block break-words">${h(val||"\u2014")}</strong>
    </div>`;openModal(`<div class="p-5 flex flex-col max-h-[88vh]">
    <div class="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-12 h-12 rounded-2xl bg-teal-700 text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-sm">${h(initials)}</div>
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-violet-50 text-violet-800">Faculty Bio-Data</span>
            ${locked?'<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white">Locked</span>':'<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Active</span>'}
          </div>
          <h3 class="text-base font-extrabold text-slate-900 mt-0.5 truncate">${h(staff.name)}</h3>
        </div>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <div class="overflow-y-auto no-scrollbar py-3.5 space-y-2.5 flex-1">
      <div class="grid grid-cols-2 gap-2">
        ${detailRow("Full Name",staff.name)}
        ${detailRow("Staff ID",staff.id)}
        ${detailRow("Role / Department",`${roleLabel} Department`)}
        ${detailRow("Gender",genderLabel)}
        ${detailRow("Blood Group",merged.bloodGroup)}
        ${detailRow("Date of Birth",merged.dob)}
        ${detailRow("Date of Joining",merged.joinedAt)}
        ${detailRow("Phone Number",merged.phone)}
        ${detailRow("Email Address",merged.email)}
        ${detailRow("Assigned Class",cls?`${cls.name}${cls.section?` (${cls.section})`:""}`:"Not assigned")}
        ${detailRow("Qualification",merged.qualification)}
        ${detailRow("Portal Status",locked?"Locked by Principal":"Active")}
      </div>
      ${detailRow("Home Address",merged.address)}
    </div>
    <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0 flex-wrap">
      <div class="flex items-center gap-1.5 flex-wrap">
        ${isPrincipal?`<button type="button" onclick="fxToggleStaffProLock('${h(staff.id)}', ${locked?"false":"true"}).then(() => fxOpenStaffProDetailsModal('${h(staff.id)}'))" class="px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${locked?"bg-emerald-600 text-white":"bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200"}"><i data-lucide="${locked?"lock-open":"lock"}" class="w-3.5 h-3.5"></i>${locked?"Unlock":"Lock"}</button>`:""}
        ${isPrincipal?`<button type="button" onclick="closeModal();fxOpenEditStaffProModal('${h(staff.id)}')" class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5"><i data-lucide="pencil" class="w-3.5 h-3.5"></i>Edit</button>`:""}
        ${isPrincipal?`<button type="button" onclick="fxOpenResetPasswordModal('${h(staff.id)}','${h(staff.name||staff.id)}','${h(roleLabel)}')" class="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold inline-flex items-center gap-1.5"><i data-lucide="key-round" class="w-3.5 h-3.5"></i>Reset Password</button>`:""}
        ${isPrincipal?`<button type="button" onclick="closeModal(true);inspectPortalProfile('${h(staff.role)}','${h(staff.id)}','${h(staff.name)}')" class="px-3 py-2 rounded-xl bg-sageCard hover:opacity-90 text-sageIcon text-xs font-bold inline-flex items-center gap-1.5"><i data-lucide="chevron-right" class="w-3.5 h-3.5"></i>Dashboard</button>`:""}
      </div>
      <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-brand text-white text-xs font-bold">Close</button>
    </div>
  </div>`)}const _fxPrincipalTeachersView=renderPrincipalTeachersView;renderPrincipalTeachersView=function(school){const schoolTeachers=getSchoolTeachers(school.id),schoolClasses=getSchoolClasses(school.id),classNameMap=Object.fromEntries(schoolClasses.map(c=>[c.id,`${c.name}${c.section?` (${c.section})`:""}`])),staffPro=Array.isArray(serviceData?.staff)?serviceData.staff:[],activeTab=["all","staff","staff-pro"].includes(FX.rosterCategory)?FX.rosterCategory:"all",showStaff=activeTab==="all"||activeTab==="staff",showStaffPro=activeTab==="all"||activeTab==="staff-pro",staffRows=schoolTeachers.map(t=>{const locked=!!t.locked,clsText=t.assignedClassId&&classNameMap[t.assignedClassId]?` \u2022 ${classNameMap[t.assignedClassId]}`:"";return`
      <div class="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-soft flex items-center justify-between gap-3">
        <div onclick="openTeacherDetailsModal('${h(t.id)}')" class="cursor-pointer flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded-md bg-lavenderCard text-lavenderIcon text-[10px] font-mono font-extrabold">${h(t.id)}</span>
            <span class="text-[10px] text-slate-400 font-bold">Joined ${h(t.joinedAt||"")}</span>
            ${locked?'<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-extrabold shrink-0"><i data-lucide="lock" class="w-3 h-3"></i>Locked</span>':""}
          </div>
          <h3 class="text-sm font-extrabold text-slate-900 mt-1.5 truncate">${h(t.name)}</h3>
          <p class="text-xs text-slate-500 truncate mt-0.5">${h(t.designation||"Teacher")} &bull; ${h(t.subject||"")}${h(clsText)}</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="fxToggleTeacherLock('${h(t.id)}', ${locked?"false":"true"})" class="p-2 rounded-xl transition ${locked?"bg-rose-600 hover:bg-rose-700 text-white":"bg-amber-50 hover:bg-amber-100 text-amber-700"}" title="${locked?"Unlock Teacher Profile":"Lock Teacher Profile"}" aria-label="${locked?"Unlock":"Lock"} ${h(t.name)}">
            <i data-lucide="${locked?"lock":"lock-open"}" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" onclick="openEditTeacherModal('${h(t.id)}')" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition" title="Edit Teacher, Lock & Reset Password" aria-label="Edit ${h(t.name)}">
            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" onclick="deleteTeacherPrompt('${h(t.id)}')" class="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition" title="Remove Teacher" aria-label="Delete ${h(t.name)}">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" onclick="fxOpenTeacherPreview('${h(t.id)}')" class="p-2 rounded-xl bg-sageCard hover:opacity-90 text-sageIcon transition" title="Open Live Teacher Portal" aria-label="Open live portal for ${h(t.name)}">
            <i data-lucide="chevron-right" class="w-4 h-4"></i>
          </button>
        </div>
      </div>`}).join(""),staffProRows=staffPro.map(s=>{const exSp=extras?.staffProfiles?.[s.id]||{},locked=!!(s.locked||exSp.locked),assignedCls=s.assignedClassId||exSp.assignedClassId?classNameMap[s.assignedClassId||exSp.assignedClassId]:"",roleLabel=s.role==="accountant"?"Accountant":s.role==="librarian"?"Librarian":s.role||"Staff",roleBadgeCls=s.role==="accountant"?"bg-amber-50 text-amber-800 border border-amber-200":"bg-teal-50 text-teal-800 border border-teal-200";return`
      <div class="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-soft flex items-center justify-between gap-3">
        <div onclick="fxOpenStaffProDetailsModal('${h(s.id)}')" class="cursor-pointer flex-1 min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-mono font-extrabold">${h(s.id)}</span>
            <span class="px-2 py-0.5 rounded-md ${roleBadgeCls} text-[10px] font-extrabold capitalize">${h(roleLabel)}</span>
            <span class="px-2 py-0.5 rounded-md bg-violet-50 text-violet-800 text-[10px] font-extrabold">Staff Pro</span>
            ${locked?'<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-extrabold shrink-0"><i data-lucide="lock" class="w-3 h-3"></i>Locked</span>':""}
          </div>
          <h3 class="text-sm font-extrabold text-slate-900 mt-1.5 truncate">${h(s.name)}</h3>
          <p class="text-xs text-slate-500 truncate mt-0.5 capitalize">${h(roleLabel)} Department${assignedCls?` &bull; ${h(assignedCls)}`:""}</p>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <button type="button" onclick="fxToggleStaffProLock('${h(s.id)}', ${locked?"false":"true"})" class="p-2 rounded-xl transition ${locked?"bg-rose-600 hover:bg-rose-700 text-white":"bg-amber-50 hover:bg-amber-100 text-amber-700"}" title="${locked?"Unlock Staff Pro Profile":"Lock Staff Pro Profile"}" aria-label="${locked?"Unlock":"Lock"} ${h(s.name)}">
            <i data-lucide="${locked?"lock":"lock-open"}" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" onclick="fxOpenEditStaffProModal('${h(s.id)}')" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 transition" title="Edit Staff & Reset Password" aria-label="Edit ${h(s.name)}">
            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" onclick="fxDeactivateStaffPro('${h(s.id)}')" class="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 transition" title="Remove Staff" aria-label="Delete ${h(s.name)}">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" onclick="inspectPortalProfile('${h(s.role)}','${h(s.id)}','${h(s.name)}')" class="p-2 rounded-xl bg-sageCard hover:opacity-90 text-sageIcon transition" title="Open Live Portal" aria-label="Open live portal for ${h(s.name)}">
            <i data-lucide="chevron-right" class="w-4 h-4"></i>
          </button>
        </div>
      </div>`}).join("");return`
    <div class="space-y-4 animate-in">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <button onclick="navigatePortal('dashboard')" class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 bg-white px-3 py-2 rounded-xl border border-slate-200/70 shadow-soft">
          <i data-lucide="arrow-left" class="w-3.5 h-3.5"></i> Dashboard
        </button>
        <div class="flex items-center gap-2 flex-wrap">
          <button type="button" onclick="fxOpenAddStaffProModal()" class="px-3 py-2 rounded-xl bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-95">
            <i data-lucide="briefcase" class="w-3.5 h-3.5"></i> Add Staff Pro
          </button>
          <button type="button" onclick="openAddTeacherModal()" class="px-3.5 py-2 rounded-xl bg-lavenderIcon text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-95">
            <i data-lucide="user-plus" class="w-3.5 h-3.5"></i> Add Teacher
          </button>
        </div>
      </div>

      <div class="bg-lavenderCard rounded-3xl p-4 flex items-center justify-between">
        <div>
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-lavenderIcon">Faculty &amp; Administration Roster</span>
          <h1 class="text-lg font-extrabold text-slate-900 mt-0.5">School Roster (${schoolTeachers.length+staffPro.length})</h1>
          <p class="text-xs text-slate-600 mt-0.5">Teachers in Staff &bull; Accountant &amp; Librarian in Staff Pro</p>
        </div>
        <div class="w-11 h-11 rounded-2xl bg-lavenderIcon text-white flex items-center justify-center shadow">
          <i data-lucide="graduation-cap" class="w-5 h-5"></i>
        </div>
      </div>

      <div class="es-tabs" role="tablist" aria-label="Roster Categories">
        <button type="button" role="tab" aria-selected="${activeTab==="all"}" onclick="FX.rosterCategory='all';render()" class="es-tab ${activeTab==="all"?"es-tab--on":""}">All (${schoolTeachers.length+staffPro.length})</button>
        <button type="button" role="tab" aria-selected="${activeTab==="staff"}" onclick="FX.rosterCategory='staff';render()" class="es-tab ${activeTab==="staff"?"es-tab--on":""}">Staff (${schoolTeachers.length})</button>
        <button type="button" role="tab" aria-selected="${activeTab==="staff-pro"}" onclick="FX.rosterCategory='staff-pro';render()" class="es-tab ${activeTab==="staff-pro"?"es-tab--on":""}">Staff Pro (${staffPro.length})</button>
      </div>

      ${showStaff?`
        <section class="space-y-2.5" aria-labelledby="roster-staff-heading">
          <div class="flex items-center justify-between px-1">
            <h2 id="roster-staff-heading" class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Staff &mdash; Teachers (${schoolTeachers.length})</h2>
          </div>
          ${staffRows||'<div class="es-card"><p class="es-empty">No teachers found.</p></div>'}
        </section>
      `:""}

      ${showStaffPro?`
        <section class="space-y-2.5" aria-labelledby="roster-staff-pro-heading">
          <div class="flex items-center justify-between px-1">
            <h2 id="roster-staff-pro-heading" class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Staff Pro &mdash; Accountant &amp; Librarian (${staffPro.length})</h2>
          </div>
          ${staffProRows||'<div class="es-card"><p class="es-empty">No Accountant or Librarian accounts added in Staff Pro yet.</p></div>'}
        </section>
      `:""}
    </div>
  `};function renderTeacherWeeklyTimetable(){const teacher=fxTeacherSelf(),schoolClasses=getSchoolClasses(state.session.schoolId),allKnownClasses=schoolClasses.length?schoolClasses:extras.classes||[],classMap=Object.fromEntries(allKnownClasses.map(c=>[c.id,fxClassLabel(c)])),today=toLocalDateStr(),todayName=DAYS_OF_WEEK.includes(esWeekdayName())?esWeekdayName():DAYS_OF_WEEK[0],day=FX.teacherTtDay||todayName,isTodayTab=day===esWeekdayName(),lectures=(state.db.lectures||[]).filter(item=>item.schoolId===state.session.schoolId&&(teacher?.name&&item.faculty===teacher.name||teacher?.id&&item.teacherId===teacher.id)).filter(item=>item.day===day).map(item=>({kind:"lecture",title:item.name,sub:`${formatTime12h(item.start24)} - ${formatTime12h(item.end24)}${classMap[item.classId]?" \u2022 "+classMap[item.classId]:""}${item.room?" \u2022 "+item.room:""}`,start24:item.start24||"00:00",end24:item.end24||"",badge:"Lecture"})),myDuties=(extras.duties||[]).filter(d=>!d.teacherId||teacher?.id&&d.teacherId===teacher.id),dayDuties=myDuties.filter(d=>fxDutyMatchesDay(d,day,isTodayTab?today:"")&&(!d.date||d.date>=today||d.scheduleType==="week"||d.scheduleType==="day")).map(d=>{const start24=d.startTime||"08:00",end24=d.endTime||"",clsLabel=d.classId&&classMap[d.classId]?` \u2022 ${classMap[d.classId]}`:"",placeStr=d.place?` \u2022 ${d.place}`:"",dateSuffix=(!d.scheduleType||d.scheduleType==="date")&&d.date?` \u2022 ${fxShortTestDate(d.date,today)}`:"",timeRange=d.startTime?`${formatTime12h(d.startTime)}${d.endTime?" - "+formatTime12h(d.endTime):""}`:"Duty";return{kind:"duty",title:d.title,sub:`${timeRange}${placeStr}${clsLabel}${dateSuffix} \u2022 By ${d.assignedByName||"Principal"}`,notes:d.notes||"",start24,end24,badge:d.scheduleType==="week"?"Weekly Duty":d.scheduleType==="day"?"Day Duty":"Duty"}}),entries=[...lectures,...dayDuties].sort((a,b)=>String(a.start24||"").localeCompare(String(b.start24||""))),upcomingDated=myDuties.filter(d=>(!d.scheduleType||d.scheduleType==="date")&&d.date&&d.date>=today);return`<div class="space-y-4 animate-in">
    ${fxBack("Teacher Dashboard")}
    ${fxHero("My Time Table & Duties",`${h(teacher?.name||"Teacher")} &bull; Day-wise classes &amp; assigned duties`,"calendar-days")}
    <div class="es-tabs" role="tablist" aria-label="Teacher timetable days">
      ${DAYS_OF_WEEK.map(d=>`<button type="button" role="tab" aria-selected="${d===day}" class="es-tab ${d===day?"es-tab--on":""}" onclick="FX.teacherTtDay='${d}';render()">${d.slice(0,3)}</button>`).join("")}
    </div>
    <section class="es-card p-4 es-timeline">
      ${entries.length?entries.map(entry=>{const st=isTodayTab&&typeof esLectureStatusInfo=="function"?esLectureStatusInfo(entry.start24,entry.end24||entry.start24):null;return`<div class="es-row">
          <span class="es-time tabular-nums">${h(formatTime12h(entry.start24))}</span>
          <span class="es-dot" aria-hidden="true"></span>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5 flex-wrap">
              <p class="es-row__title truncate">${h(entry.title)}</p>
              <span class="px-2 py-0.5 rounded-full ${entry.kind==="duty"?"bg-amber-50 text-amber-800":"bg-teal-50 text-teal-800"} text-[10px] font-bold shrink-0">${h(entry.badge)}</span>
            </div>
            <p class="es-row__sub truncate">${h(entry.sub)}</p>
            ${entry.notes?`<p class="text-[11px] text-slate-500 mt-0.5 line-clamp-2">${h(entry.notes)}</p>`:""}
          </div>
          ${st?`<span class="${st.cls} shrink-0" data-live-lecture-start="${h(entry.start24||"")}" data-live-lecture-end="${h(entry.end24||"")}">${h(st.label)}</span>`:""}
        </div>`}).join(""):`<p class="es-empty">No classes or duties on ${day}.</p>`}
    </section>
    ${upcomingDated.length?`<section class="es-card p-4 space-y-2.5">
      <h2 class="text-sm font-extrabold text-slate-900">Upcoming Dated Duties (${upcomingDated.length})</h2>
      <div class="es-timeline">
        ${upcomingDated.map(d=>`<div class="es-row">
          <span class="es-time tabular-nums">${h(fxShortTestDate(d.date,today))}</span>
          <span class="es-dot" aria-hidden="true"></span>
          <div class="min-w-0 flex-1">
            <p class="es-row__title truncate">${h(d.title)}</p>
            <p class="es-row__sub truncate">${h(d.date)}${d.startTime?` \u2022 ${formatTime12h(d.startTime)}${d.endTime?" - "+formatTime12h(d.endTime):""}`:""}${d.place?` \u2022 Place: ${d.place}`:""}</p>
          </div>
          <span class="es-badge shrink-0">${h(fxDutyWeekdayName(d.date).slice(0,3)||"Duty")}</span>
        </div>`).join("")}
      </div>
    </section>`:""}
  </div>`}function renderTeacherDashboardFeeSyncPanel(teacher){const assignedClassId=teacher?.assignedClassId||"",allStudents=serviceData&&Array.isArray(serviceData.students)&&serviceData.students.length?serviceData.students:getSchoolStudents(state.session.schoolId),targetStudents=assignedClassId?allStudents.filter(s=>s.classId===assignedClassId):[],targetAdms=new Set(targetStudents.map(s=>s.adm)),fees=assignedClassId?(serviceData?.fees||[]).filter(f=>targetAdms.has(f.studentAdm)):[],paidAmt=fxMonthTotal(fees.filter(f=>f.paid)),dueAmt=fxMonthTotal(fees.filter(f=>!f.paid)),paidStudentsCount=targetStudents.filter(s=>{const sf=fees.filter(f=>f.studentAdm===s.adm);return sf.length>0&&sf.every(f=>f.paid)}).length,dueStudentsCount=targetStudents.filter(s=>fees.filter(f=>f.studentAdm===s.adm).some(f=>!f.paid)).length,recentPaid=[...fees.filter(f=>f.paid&&f.paidAt)].sort((a,b)=>String(b.paidAt||"").localeCompare(String(a.paidAt||""))).slice(0,3),clsObj=getSchoolClasses(state.session.schoolId).find(c=>c.id===assignedClassId),classTag=clsObj?fxClassLabel(clsObj):"Assigned Class";return`<section class="es-card es-panel" aria-labelledby="teacher-fee-sync-title">
    <div class="es-panel__head">
      <div>
        <h2 id="teacher-fee-sync-title" class="es-panel__title">My Class Fee Sync</h2>
        <p class="text-[11px] text-[color:var(--es-ink-soft)] mt-0.5 tabular-nums">${h(classTag)} &bull; ${paidStudentsCount} settled &bull; ${dueStudentsCount} due</p>
      </div>
      <button type="button" class="es-chip es-chip--solid" onclick="navigatePortal('teacher-fees')">View Class</button>
    </div>
    <div class="grid grid-cols-2 gap-2.5 mb-2">
      <div class="rounded-xl bg-emerald-50 p-2.5">
        <span class="block text-[10px] font-bold text-emerald-700">Paid (${h(classTag)})</span>
        <strong class="text-[13px] font-extrabold text-emerald-900 tabular-nums">${formatInr(paidAmt)}</strong>
      </div>
      <div class="rounded-xl bg-rose-50 p-2.5">
        <span class="block text-[10px] font-bold text-rose-700">Pending (${h(classTag)})</span>
        <strong class="text-[13px] font-extrabold text-rose-900 tabular-nums">${formatInr(dueAmt)}</strong>
      </div>
    </div>
    ${recentPaid.length?`<div class="es-timeline">${recentPaid.map(f=>`<div class="es-row"><span class="es-row__icon"><i data-lucide="badge-check" class="w-4 h-4"></i></span><div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(serviceStudentName(f.studentAdm))}</p><p class="es-row__sub truncate">${h(f.month||"")} &bull; ${h(f.paidBy||f.paymentMethod||"Paid")}</p></div><span class="es-badge shrink-0">${formatInr(f.amount)} Paid</span></div>`).join("")}</div>`:`<p class="es-empty">${assignedClassId?"Paid student receipts for your class sync here live.":"No class assigned to view fee statuses."}</p>`}
  </section>`}function renderTeacherFeeVerification(){const assignedClassId=(fxTeacherSelf()||{}).assignedClassId||"",assignedClass=(serviceData?.classes&&serviceData.classes.length?serviceData.classes:extras?.classes&&extras.classes.length?extras.classes:getSchoolClasses(state.session.schoolId)).find(c=>c.id===assignedClassId)||getSchoolClasses(state.session.schoolId).find(c=>c.id===assignedClassId),allStudents=serviceData?.students&&serviceData.students.length?serviceData.students:getSchoolStudents(state.session.schoolId),allFees=serviceData?.fees||[],classScoped=assignedClassId?allStudents.filter(s=>s.classId===assignedClassId):[],selected=classScoped.find(student=>student.adm===FX.teacherFeeAdm);if(selected){const stuFees=allFees.filter(fee=>fee.studentAdm===selected.adm),monthKeys=[...new Set(stuFees.map(f=>f.month).filter(Boolean))].sort(),paidTotal=fxMonthTotal(stuFees.filter(f=>f.paid)),dueTotal=fxMonthTotal(stuFees.filter(f=>!f.paid)),rows=monthKeys.map(month=>{const fees=stuFees.filter(fee=>fee.month===month),paidAmt=fxMonthTotal(fees.filter(fee=>fee.paid)),dueAmt=fxMonthTotal(fees.filter(fee=>!fee.paid)),isPartial=paidAmt>0&&dueAmt>0,badgeText=fees.length?dueAmt===0?"Paid":isPartial?"Partial":"Unpaid":"No record",paidEntry=fees.find(f=>f.paid&&(f.receiptNo||f.paidBy)),mMatch=/^(\d{4})-(\d{2})$/.exec(month),mLabel=mMatch?`${MONTHS[Number(mMatch[2])-1]} ${mMatch[1]}`:month;return`<div class="es-row">
        <div class="min-w-0 flex-1">
          <p class="es-row__title">${h(mLabel)}</p>
          <p class="es-row__sub tabular-nums">${fees.length?`Total ${formatInr(fxMonthTotal(fees))} &bull; Paid ${formatInr(paidAmt)} &bull; Due ${formatInr(dueAmt)}`:"No fee record"}</p>
          ${paidEntry?`<p class="text-[10.5px] text-emerald-700 font-bold mt-0.5">${paidEntry.receiptNo?"Receipt "+h(paidEntry.receiptNo)+" &bull; ":""}${h(paidEntry.paidBy||"Paid")}</p>`:""}
        </div>
        <span class="es-badge ${fees.length&&dueAmt>0?"es-badge--warn":""}">${badgeText}</span>
      </div>`}).join("");return`<div class="space-y-4 animate-in">${fxBack("Teacher Dashboard")}${fxHero("Class Fee Verification",`${h(selected.name)} &bull; ${h(selected.studentClass||"")} &bull; ADM ${h(selected.adm)}`,"wallet")}
      <div class="flex flex-wrap items-center justify-between gap-2">
        <button type="button" class="es-chip" onclick="FX.teacherFeeAdm=null;render()"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Back to my class</button>
        <button type="button" class="es-chip es-chip--solid" onclick="fxOpenReceiptVerification()">Verify receipt number</button>
      </div>
      <section class="es-card p-4 grid grid-cols-2 gap-2.5">
        <div class="rounded-xl bg-emerald-50 p-3"><span class="block text-[10px] font-bold text-emerald-700">Total Paid</span><strong class="text-sm font-extrabold text-emerald-900 tabular-nums">${formatInr(paidTotal)}</strong></div>
        <div class="rounded-xl bg-rose-50 p-3"><span class="block text-[10px] font-bold text-rose-700">Total Pending</span><strong class="text-sm font-extrabold text-rose-900 tabular-nums">${formatInr(dueTotal)}</strong></div>
      </section>
      <section class="es-card p-4">${rows||'<p class="es-empty">No monthly fee records found for this student yet.</p>'}</section>
      <p class="text-xs text-[color:var(--es-ink-soft)]">Synced live with Student payments and Accountant ledger for your class.</p></div>`}const query=String(FX.teacherFeeSearch||"").trim().toLowerCase(),statusFilter=FX.teacherFeeStatus||"all",students=classScoped.filter(s=>{if(query&&!`${s.name} ${s.adm} ${s.studentClass||""}`.toLowerCase().includes(query))return!1;const sf=allFees.filter(f=>f.studentAdm===s.adm),hasDue=sf.some(f=>!f.paid),hasPaid=sf.some(f=>f.paid);return statusFilter==="paid"?sf.length>0&&!hasDue&&hasPaid:statusFilter==="due"?hasDue:!0}),now=new Date,months=[-1,0,1].map(offset=>fxMonthKey(now.getFullYear(),now.getMonth()+offset)),classAdms=new Set(classScoped.map(s=>s.adm)),totalClassPaid=fxMonthTotal(allFees.filter(f=>classAdms.has(f.studentAdm)&&f.paid)),totalClassDue=fxMonthTotal(allFees.filter(f=>classAdms.has(f.studentAdm)&&!f.paid)),classTitle=assignedClass?fxClassLabel(assignedClass):"No Class Assigned";return`<div class="space-y-4 animate-in">
    <div class="flex items-center justify-between gap-2">${fxBack("Teacher Dashboard")}<button type="button" class="es-chip es-chip--solid" onclick="fxOpenReceiptVerification()">Verify Receipt</button></div>
    ${fxHero(`${h(classTitle)} Fee Sync`,"Live fee status strictly for students in your assigned class","wallet")}
    <div class="es-card p-3 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2 min-w-0">
        <span class="es-badge shrink-0">${h(classTitle)}</span>
        <span class="text-xs font-semibold text-[color:var(--es-ink-soft)] truncate">${classScoped.length} student${classScoped.length===1?"":"s"} &bull; Class Teacher Scope</span>
      </div>
    </div>
    <section class="es-card p-3.5 space-y-2.5">
      <div class="grid grid-cols-2 gap-2">
        <div class="rounded-xl bg-emerald-50 p-2.5"><span class="block text-[10px] font-bold text-emerald-700">Class Collected</span><strong class="text-sm font-extrabold text-emerald-900 tabular-nums">${formatInr(totalClassPaid)}</strong></div>
        <div class="rounded-xl bg-rose-50 p-2.5"><span class="block text-[10px] font-bold text-rose-700">Class Pending</span><strong class="text-sm font-extrabold text-rose-900 tabular-nums">${formatInr(totalClassDue)}</strong></div>
      </div>
      <div class="flex flex-wrap gap-2">
        <input id="teacher-fee-search" type="search" value="${h(FX.teacherFeeSearch||"")}" placeholder="Search class student or Adm No." oninput="FX.teacherFeeSearch=this.value;render()" class="fx-input flex-1 min-w-[160px]">
        <div class="flex gap-1">
          ${[["all","All"],["paid","Paid"],["due","Due"]].map(([k,lbl])=>`<button type="button" onclick="FX.teacherFeeStatus='${k}';render()" class="es-tab ${statusFilter===k?"es-tab--on":""}">${lbl}</button>`).join("")}
        </div>
      </div>
    </section>
    <div class="overflow-x-auto es-card">
      <table class="w-full min-w-[620px] text-left text-xs">
        <thead><tr class="border-b border-[color:var(--es-line)]"><th class="p-3">Student / admission no.</th>${months.map(month=>`<th class="p-3">${MONTHS[Number(month.slice(5))-1]} ${month.slice(0,4)}</th>`).join("")}<th class="p-3">Overall</th></tr></thead>
        <tbody>${students.map(student=>{const allOwn=allFees.filter(f=>f.studentAdm===student.adm),ownDue=fxMonthTotal(allOwn.filter(f=>!f.paid)),ownPaid=fxMonthTotal(allOwn.filter(f=>f.paid)),overallLabel=allOwn.length?ownDue===0?"All Paid":ownPaid>0?"Partial":"Due":"No fees";return`<tr class="border-b border-[color:var(--es-line)] last:border-0">
            <td class="p-3"><button type="button" class="text-left" onclick="FX.teacherFeeAdm='${h(student.adm)}';render()"><strong class="block">${h(student.name)}</strong><span class="text-[color:var(--es-ink-soft)]">${h(student.adm)}${student.studentClass?" &bull; "+h(student.studentClass):""}</span></button></td>
            ${months.map(month=>{const fees=allOwn.filter(fee=>fee.month===month),hasPaid=fees.some(fee=>fee.paid),hasUnpaid=fees.some(fee=>!fee.paid),statusLabel=fees.length?hasUnpaid?hasPaid?"Partial":"Unpaid":"Paid":"No record";return`<td class="p-3"><span class="es-badge ${fees.length&&hasUnpaid?"es-badge--warn":""}">${statusLabel}</span></td>`}).join("")}
            <td class="p-3"><span class="es-badge ${allOwn.length&&ownDue>0?"es-badge--warn":""}">${overallLabel}</span></td>
          </tr>`}).join("")||`<tr><td class="p-4" colspan="5"><p class="es-empty">${assignedClassId?"No matching students in your class.":"You are not assigned as class teacher of any class."}</p></td></tr>`}</tbody>
      </table>
    </div>
  </div>`}function fxOpenPrincipalTeacherTimetable(teacherId){const effRole=state.session?.inspectedProfile?.role||state.session?.role;if(effRole!=="principal"&&effRole!=="accountant")return fxAlert("Access restricted","Only the Principal and Accountant can design timetables.");const teacher=getSchoolTeachers(state.session.schoolId).find(item=>item.id===teacherId);if(!teacher)return;const schoolClasses=getSchoolClasses(state.session.schoolId),cls=schoolClasses.find(item=>item.id===teacher.assignedClassId)||schoolClasses[0];if(!cls)return fxAlert("Timetable unavailable","Add at least one class first.");openModal(`<form onsubmit="fxSavePrincipalTeacherTimetable(event,'${h(teacher.id)}')" class="p-5 space-y-3 overflow-y-auto"><h3 class="text-base font-extrabold">Add timetable slot</h3><p class="text-xs text-[color:var(--es-ink-soft)]">${h(teacher.name)} &bull; ${h(teacher.subject||"Subject")}</p><label class="fx-label">Class<select name="classId" class="fx-input">${schoolClasses.map(c=>`<option value="${h(c.id)}" ${c.id===cls.id?"selected":""}>${h(fxClassLabel(c))}</option>`).join("")}</select></label><label class="fx-label">Day<select name="day" class="fx-input">${DAYS_OF_WEEK.map(day=>`<option>${day}</option>`).join("")}</select></label><div class="grid grid-cols-2 gap-2"><label class="fx-label">Start<input name="start" type="time" value="09:00" required class="fx-input"></label><label class="fx-label">End<input name="end" type="time" value="10:00" required class="fx-input"></label></div><label class="fx-label">Room<input name="room" maxlength="60" value="Room 101" required class="fx-input"></label><div class="flex gap-2"><button class="fx-btn flex-1">Add to timetable</button><button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Cancel</button></div></form>`)}async function fxSavePrincipalTeacherTimetable(event,teacherId,fallbackClassId){event.preventDefault();const effRole=state.session?.inspectedProfile?.role||state.session?.role;if(effRole!=="principal"&&effRole!=="accountant")return fxAlert("Access restricted","Only the Principal and Accountant can design timetables.");const form=event.currentTarget,classId=form.classId&&form.classId.value||fallbackClassId,teacher=getSchoolTeachers(state.session.schoolId).find(item=>item.id===teacherId);if(!teacher||!classId||form.end.value<=form.start.value)return fxAlert("Check timetable details","Choose a class and an end time after the start time.");const clash=(state.db.lectures||[]).find(item=>item.classId===classId&&item.day===form.day.value&&form.start.value<item.end24&&form.end.value>item.start24);if(clash)return fxAlert("Time slot unavailable",`This class already has ${clash.name} at that time.`);const teacherClash=(state.db.lectures||[]).find(item=>(item.teacherId===teacher.id||item.faculty===teacher.name)&&item.day===form.day.value&&form.start.value<item.end24&&form.end.value>item.start24);if(teacherClash)return fxAlert("Teacher clash detected",`${teacher.name} already has ${teacherClash.name} scheduled at this time.`);state.db.lectures.unshift({id:`LEC-${Date.now()}`,schoolId:state.session.schoolId,classId,day:form.day.value,code:"",name:teacher.subject||"Class",faculty:teacher.name,teacherId:teacher.id,start24:form.start.value,end24:form.end.value,room:form.room.value.trim()});try{await saveDB(),closeModal(),render(),showToast("Timetable slot added.","success")}catch(error){showToast(error.message||"Unable to save timetable slot.","error")}}function renderAdminTimetableDesigner(school){const effRole=state.session?.inspectedProfile?.role||state.session?.role;if(effRole!=="principal"&&effRole!=="accountant")return`<div class="space-y-4 animate-in">${fxBack("Dashboard")}<div class="es-card p-6 text-center text-xs text-slate-600">Only the Principal and Accountant can design school timetables.</div></div>`;const schoolClasses=getSchoolClasses(school.id),rawTeachers=getSchoolTeachers(school.id),schoolTeachers=rawTeachers.length?rawTeachers:extras.teachers||[],selectedClassId=schoolClasses.some(c=>c.id===FX.adminTtClass)?FX.adminTtClass:schoolClasses[0]?.id||"",selectedCls=schoolClasses.find(c=>c.id===selectedClassId)||null,classSubjects=selectedCls?getSubjectsForClass(selectedCls.id):[],dayFilter=FX.adminTtDay||"all",filteredLectures=getSchoolLectures(school.id).filter(l=>!selectedClassId||l.classId===selectedClassId).filter(l=>dayFilter==="all"||l.day===dayFilter).sort((a,b)=>{const da=DAYS_OF_WEEK.indexOf(a.day),db=DAYS_OF_WEEK.indexOf(b.day);return da!==db?da-db:String(a.start24||"").localeCompare(String(b.start24||""))});return`<div class="space-y-4 animate-in">
    ${fxBack(effRole==="accountant"?"Accountant Dashboard":"Principal Dashboard")}
    ${fxHero("Timetable Designer","Design and manage class-wise timetables (Principal & Accountant only)","calendar-clock")}

    ${schoolClasses.length?`
      <section class="es-card p-4 space-y-3.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-extrabold text-slate-900">Add Lecture Slot</h2>
            <p class="text-[11px] text-slate-500">Automatically checks for class and teacher timing clashes.</p>
          </div>
          <span class="px-2.5 py-1 rounded-full bg-teal-50 text-teal-800 text-[10px] font-extrabold">${h(effRole==="accountant"?"Accountant Access":"Principal Access")}</span>
        </div>

        <form onsubmit="fxAdminAddTimetableSlot(event)" class="space-y-3">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label class="fx-label">Class *
              <select id="admin-tt-class" name="classId" required onchange="FX.adminTtClass=this.value;render();" class="fx-input">
                ${schoolClasses.map(c=>`<option value="${h(c.id)}" ${c.id===selectedClassId?"selected":""}>${h(fxClassLabel(c))}</option>`).join("")}
              </select>
            </label>
            <label class="fx-label">Day of Week *
              <select name="day" required class="fx-input">
                ${DAYS_OF_WEEK.map(d=>`<option value="${d}" ${dayFilter===d?"selected":""}>${d}</option>`).join("")}
              </select>
            </label>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label class="fx-label">Subject *
              <input name="subject" list="admin-tt-subject-list" required maxlength="100" placeholder="Select or type subject (e.g. Mathematics)" class="fx-input">
              <datalist id="admin-tt-subject-list">
                ${classSubjects.map(s=>`<option value="${h(s.name)}">${h(s.code?`${s.code} - ${s.name}`:s.name)}</option>`).join("")}
              </datalist>
            </label>
            <label class="fx-label">Assign Teacher *
              <select name="teacherId" required class="fx-input">
                <option value="">Select Faculty Member</option>
                ${schoolTeachers.map(t=>`<option value="${h(t.id)}">${h(t.name)} (${h(t.subject||t.id)})</option>`).join("")}
              </select>
            </label>
          </div>
          <div class="grid grid-cols-3 gap-2">
            <label class="fx-label">Start Time *<input name="start24" type="time" value="09:00" required class="fx-input"></label>
            <label class="fx-label">End Time *<input name="end24" type="time" value="10:00" required class="fx-input"></label>
            <label class="fx-label">Room / Lab *<input name="room" type="text" value="${h(selectedCls?.room||"Room 101")}" required maxlength="60" class="fx-input"></label>
          </div>
          <button type="submit" class="fx-btn w-full min-h-[42px]">
            <i data-lucide="plus-circle" class="w-4 h-4"></i> Add Slot to Timetable
          </button>
        </form>
      </section>

      <section class="es-card p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-extrabold text-slate-900">${selectedCls?`${h(fxClassLabel(selectedCls))} Schedule`:"Class Schedule"} (${filteredLectures.length})</h2>
            <p class="text-[11px] text-slate-500">Filter by day or remove outdated slots.</p>
          </div>
        </div>
        <div class="es-tabs" role="tablist" aria-label="Filter timetable day">
          <button type="button" role="tab" aria-selected="${dayFilter==="all"}" class="es-tab ${dayFilter==="all"?"es-tab--on":""}" onclick="FX.adminTtDay='all';render()">All</button>
          ${DAYS_OF_WEEK.map(d=>`<button type="button" role="tab" aria-selected="${dayFilter===d}" class="es-tab ${dayFilter===d?"es-tab--on":""}" onclick="FX.adminTtDay='${d}';render()">${d.slice(0,3)}</button>`).join("")}
        </div>
        ${filteredLectures.length?`<div class="space-y-2">
          ${filteredLectures.map(lec=>`
            <div class="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2.5">
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 text-[10px] font-extrabold">${h(lec.day)}</span>
                  <span class="text-[11px] font-bold text-slate-700 tabular-nums">${formatTime12h(lec.start24)} \u2013 ${formatTime12h(lec.end24)}</span>
                </div>
                <p class="text-xs font-extrabold text-slate-900 mt-1 truncate">${lec.code?`${h(lec.code)}: `:""}${h(lec.name)}</p>
                <p class="text-[11px] text-slate-500 mt-0.5 truncate">${h(lec.faculty||"Faculty")} &bull; ${h(lec.room||"Room")}</p>
              </div>
              <button type="button" onclick="fxAdminDeleteTimetableSlot('${h(lec.id)}')" class="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 shrink-0 transition" title="Delete Lecture Slot" aria-label="Delete slot">
                <i data-lucide="trash-2" class="w-4 h-4"></i>
              </button>
            </div>
          `).join("")}
        </div>`:`<p class="es-empty">No timetable slots added for ${dayFilter==="all"?"this class yet":dayFilter}.</p>`}
      </section>
    `:'<div class="es-card p-5 text-center text-xs text-slate-500">Add a class first to begin designing timetables.</div>'}
  </div>`}async function fxAdminAddTimetableSlot(event){event.preventDefault();const effRole=state.session?.inspectedProfile?.role||state.session?.role;if(effRole!=="principal"&&effRole!=="accountant"){showToast("Only the Principal and Accountant can design timetables.","error");return}const f=new FormData(event.currentTarget),classId=String(f.get("classId")||"").trim(),day=String(f.get("day")||"").trim(),subjectName=String(f.get("subject")||"").trim(),teacherId=String(f.get("teacherId")||"").trim(),start24=String(f.get("start24")||"").trim(),end24=String(f.get("end24")||"").trim(),room=String(f.get("room")||"").trim()||"Room 101";if(!classId||!day||!subjectName||!teacherId||!start24||!end24)return showToast("Fill all timetable slot fields.","error");if(end24<=start24)return fxAlert("Check timetable timing","End time must be after start time.");const teacher=getSchoolTeachers(state.session.schoolId).find(t=>t.id===teacherId);if(!teacher)return showToast("Select a valid teacher.","error");const classClash=(state.db.lectures||[]).find(l=>l.schoolId===state.session.schoolId&&l.classId===classId&&l.day===day&&start24<l.end24&&end24>l.start24);if(classClash)return fxAlert("Class timing clash",`This class already has ${classClash.name} (${formatTime12h(classClash.start24)}\u2013${formatTime12h(classClash.end24)}) on ${day}.`);const teacherClash=(state.db.lectures||[]).find(l=>l.schoolId===state.session.schoolId&&(l.teacherId===teacher.id||l.faculty===teacher.name)&&l.day===day&&start24<l.end24&&end24>l.start24);if(teacherClash)return fxAlert("Teacher timing clash",`${teacher.name} already has ${teacherClash.name} (${formatTime12h(teacherClash.start24)}\u2013${formatTime12h(teacherClash.end24)}) on ${day}.`);const code=getSubjectsForClass(classId).find(s=>String(s.name||"").toLowerCase()===subjectName.toLowerCase())?.code||subjectName.replace(/[^A-Za-z0-9]/g,"").toUpperCase().slice(0,6),newLecture={id:`LEC-${Date.now()}`,schoolId:state.session.schoolId,classId,day,code,name:subjectName,faculty:teacher.name,teacherId:teacher.id,start24,end24,room};if(Array.isArray(state.db.lectures)||(state.db.lectures=[]),state.db.lectures.unshift(newLecture),!await saveDB()){state.db.lectures=state.db.lectures.filter(l=>l.id!==newLecture.id);return}FX.adminTtClass=classId,render(),showToast(`Added ${subjectName} (${day}) to timetable.`,"success")}async function fxAdminDeleteTimetableSlot(lecId){const effRole=state.session?.inspectedProfile?.role||state.session?.role;if(effRole!=="principal"&&effRole!=="accountant"){showToast("Only the Principal and Accountant can modify timetables.","error");return}const lec=(state.db.lectures||[]).find(l=>l.id===lecId);if(!lec||!await fxConfirm("Delete timetable slot",`Remove ${lec.name} (${lec.day} ${formatTime12h(lec.start24)}\u2013${formatTime12h(lec.end24)})?`,"Remove",!0))return;const prev=[...state.db.lectures||[]];if(state.db.lectures=prev.filter(l=>l.id!==lecId),!await saveDB()){state.db.lectures=prev;return}render(),showToast("Timetable slot removed.","success")}function fxOpenStaffPreview(id){const staff=(serviceData.staff||[]).find(item=>item.id===id);staff&&inspectPortalProfile(staff.role,staff.id,staff.name)}function fxSafeHttpUrl(url){const trimmed=String(url||"").trim();return/^https?:\/\//i.test(trimmed)?trimmed:""}function renderVanManager(){const role=state.session?.inspectedProfile?.role||state.session.role,isPrincipal=role==="principal",isAccountant=role==="accountant",isTeacher=role==="teacher",canManage=isPrincipal||isAccountant,canAssign=canManage||isTeacher,classes=isAccountant?extras.classes||[]:getSchoolClasses(state.session.schoolId),teacher=fxTeacherSelf(),selectedClass=classes.some(item=>item.id===FX.vanClass)?FX.vanClass:(classes[0]||{}).id,classId=canManage?selectedClass:teacher&&teacher.assignedClassId,students=(isAccountant?serviceData.students||[]:getSchoolStudents(state.session.schoolId)).filter(student=>student.classId===classId),assigned=students.filter(student=>(extras.transport||{})[student.adm]),query=FX.vanSearch.trim().toLowerCase(),visibleStudents=students.filter(student=>{const transport=(extras.transport||{})[student.adm]||{};return`${student.name} ${student.adm} ${transport.from||""} ${transport.vehicle||""} ${transport.driver||""} ${transport.vanName||""}`.toLowerCase().includes(query)}),drivers=extras.drivers||[],selectedFolder=drivers.find(d=>d.id===FX.selectedVanId)||null,dashboardLabel=isPrincipal?"Principal Dashboard":isAccountant?"Accountant Dashboard":"Teacher Dashboard";if(selectedFolder){const stops=Array.isArray(selectedFolder.stops)?selectedFolder.stops:[],defaultStop=FX.vanAssignStop||stops[0]&&stops[0].name||selectedFolder.routeName||"";return`<div class="space-y-4 animate-in">
      <div class="flex items-center justify-between gap-2">
        <button type="button" class="es-chip" onclick="FX.selectedVanId=null;render()"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>All Van Folders</button>
        ${canManage?`<div class="flex items-center gap-1.5"><button type="button" class="es-chip" onclick="fxOpenDriverForm('${h(selectedFolder.id)}')">Edit Folder</button><button type="button" class="es-chip text-rose-700" onclick="fxDeleteDriver('${h(selectedFolder.id)}')">Delete</button></div>`:""}
      </div>

      <section class="es-card p-5 space-y-4">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3.5 min-w-0">
            <span class="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-200/60">
              <i data-lucide="folder-open" class="w-5 h-5"></i>
            </span>
            <div class="min-w-0">
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-teal-700">Van Folder Details</span>
              <h2 class="text-lg font-extrabold text-slate-900 truncate">${h(selectedFolder.vanName||selectedFolder.vehicle)}</h2>
              <p class="text-xs text-slate-600 mt-0.5"><strong class="font-mono">${h(selectedFolder.vehicle||"N/A")}</strong> &bull; ${h(selectedFolder.name)}${selectedFolder.phone?` &bull; ${h(selectedFolder.phone)}`:""}</p>
              ${selectedFolder.routeName?`<p class="text-xs text-slate-500 mt-0.5">Route: <strong>${h(selectedFolder.routeName)}</strong></p>`:""}
            </div>
          </div>
        </div>

        <div class="bg-[#f4faf9] rounded-2xl p-4 space-y-2 border border-teal-100">
          <p class="text-[11px] font-extrabold uppercase tracking-wider text-teal-800">Route Stops &amp; Timings (Morning Pickup / Afternoon Drop)</p>
          ${stops.length?stops.map((st,idx)=>`
            <div class="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-teal-100 last:border-0">
              <span class="font-bold text-slate-800 truncate">${idx+1}. ${h(st.name)}</span>
              <span class="font-mono font-bold text-teal-700 shrink-0 tabular-nums">${h(st.time||"--:--")} / ${h(st.afternoonTime||fxComputeAfternoonTime(stops.length-1-idx,stops.length))}</span>
            </div>
          `).join(""):'<p class="text-xs text-slate-400">No stops configured in this folder.</p>'}
        </div>
      </section>

      ${canAssign?`
        <section class="es-card p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-sm font-extrabold text-slate-900">Assign Students to ${h(selectedFolder.vanName||selectedFolder.vehicle)}</h3>
              <p class="text-xs text-slate-500">${assigned.length} of ${students.length} students assigned in selected class</p>
            </div>
            ${canManage?`<select class="fx-input w-auto min-w-[160px] py-1.5 text-xs" aria-label="Class" onchange="FX.vanClass=this.value;render()">${fxClassOptions(classes,classId)}</select>`:`<span class="es-chip">Class: ${h((classes.find(item=>item.id===classId)||{}).name||"Not assigned")}</span>`}
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select class="fx-input py-1.5 text-xs sm:col-span-2" aria-label="Pickup Stop" onchange="FX.vanAssignStop=this.value">
              ${stops.map(st=>`<option value="${h(st.name)}" ${st.name===defaultStop?"selected":""}>${h(st.name)}${st.time?" ("+h(st.time)+")":""}</option>`).join("")||`<option value="${h(selectedFolder.routeName||"Main Gate")}">${h(selectedFolder.routeName||"Main Gate")}</option>`}
            </select>
            <input type="number" min="0" max="500" step="0.5" value="${h(FX.vanAssignKm||"4.5")}" onchange="FX.vanAssignKm=this.value" aria-label="Distance km" class="fx-input py-1.5 text-xs" placeholder="Distance (km)" />
          </div>

          <input id="van-search" class="fx-input py-2 text-xs" type="search" maxlength="120" placeholder="Search student by name or ADM..." value="${h(FX.vanSearch)}" onchange="FX.vanSearch=this.value;render()" onkeydown="if(event.key==='Enter'&&!event.isComposing&&event.keyCode!==229){event.preventDefault();FX.vanSearch=this.value;render()}" />

          <div class="divide-y divide-slate-100 max-h-80 overflow-y-auto">
            ${visibleStudents.length?visibleStudents.map(stu=>{const tr=(extras.transport||{})[stu.adm],inThisVan=tr&&(tr.driverId===selectedFolder.id||!tr.driverId&&tr.vehicle===selectedFolder.vehicle);return`
                <div class="py-2.5 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <p class="text-xs font-bold text-slate-900 truncate">${h(stu.name)} <span class="text-slate-400 font-mono">(${h(stu.adm)})</span></p>
                    <p class="text-[11px] text-slate-500 truncate">${tr?`Assigned: ${h(tr.vanName||tr.vehicle)} &bull; ${h(tr.from)}`:"Not assigned to any van"}</p>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    ${inThisVan?`<button type="button" onclick="fxClearVan('${h(stu.adm)}')" class="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-[11px] font-bold">Unassign</button>`:`<button type="button" onclick="fxQuickAssignStudentToVan('${h(stu.adm)}','${h(selectedFolder.id)}')" class="px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-bold">Assign</button>`}
                  </div>
                </div>
              `}).join(""):`<p class="text-xs text-slate-400 py-4 text-center">${students.length?"No students match this search.":"No students in this class."}</p>`}
          </div>
        </section>
      `:""}
    </div>`}return`<div class="space-y-4 animate-in">
    <div class="flex items-center justify-between gap-2">
      ${fxBack(dashboardLabel)}
    </div>

    <section class="es-card p-5 flex items-center justify-between gap-4">
      <div class="min-w-0">
        <h1 class="text-[19px] font-extrabold text-[color:var(--es-ink)] leading-snug">Van &amp; Transport Folders</h1>
        <p class="text-[13px] text-[color:var(--es-ink-soft)] mt-1 leading-relaxed">Create van folders with van number, driver contact, stops and Morning Pickup / Afternoon Drop timings.</p>
      </div>
      <span class="w-11 h-11 rounded-2xl bg-[#e5f4f2] text-[color:var(--es-teal-700)] flex items-center justify-center shrink-0">
        <i data-lucide="bus" class="w-5 h-5"></i>
      </span>
    </section>

    <section class="es-card p-5 space-y-4">
      <div class="space-y-2.5">
        <div>
          <h2 class="text-[16px] font-extrabold text-slate-900">Van Name Folders (${drivers.length})</h2>
          <p class="text-[13px] text-[color:var(--es-ink-soft)] mt-0.5 leading-relaxed">Create and update van folders with van number, driver contact, Morning Pickup &amp; Afternoon Drop stops and timings.</p>
        </div>
        ${canManage?'<div><button type="button" class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0e6a6d] hover:bg-[#0e4f57] text-white text-xs font-extrabold transition shadow-xs" onclick="fxOpenDriverForm()">+ Create Van Folder</button></div>':""}
      </div>

      ${drivers.length?`
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-3">
          ${drivers.map(driver=>`
            <button type="button" onclick="FX.selectedVanId='${h(driver.id)}';FX.vanAssignStop='';render()" class="w-full text-left p-4 rounded-2xl border border-slate-200/80 bg-white hover:border-teal-400 hover:shadow-sm transition space-y-3">
              <div class="flex items-center gap-3.5 min-w-0">
                <span class="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                  <i data-lucide="folder" class="w-5 h-5"></i>
                </span>
                <div class="min-w-0">
                  <p class="text-sm font-extrabold text-slate-900 truncate">${h(driver.vanName||driver.vehicle||driver.name)}</p>
                  <p class="text-xs text-slate-500 truncate mt-0.5">${h(driver.vehicle||"No van no.")} &bull; ${h(driver.name)}</p>
                </div>
              </div>
              <p class="text-xs text-slate-600">${(driver.stops||[]).length} route stops &bull; Morning &amp; Afternoon</p>
            </button>
          `).join("")}
        </div>
      `:'<p class="es-empty">No van folders added yet.</p>'}
    </section>
  </div>`}function fxStopRowHtml(name="",time="",afternoonTime=""){return`<div class="van-stop-row grid grid-cols-12 gap-1.5 items-center"><input name="stopName" maxlength="120" placeholder="Stop name" value="${h(name)}" class="fx-input col-span-5"><input name="stopTime" type="time" aria-label="Morning pickup time" value="${h(time)}" class="fx-input col-span-3"><input name="stopAfternoonTime" type="time" aria-label="Afternoon drop time" value="${h(afternoonTime)}" class="fx-input col-span-3"><button type="button" onclick="this.parentElement.remove()" class="col-span-1 p-1.5 text-rose-600 font-bold" aria-label="Remove stop">\u2715</button></div>`}function fxAddDriverStopRow(){const list=document.getElementById("driver-stops-rows");list&&list.insertAdjacentHTML("beforeend",fxStopRowHtml())}function fxOpenDriverForm(driverId){const existing=driverId?(extras.drivers||[]).find(d=>d.id===driverId):null,stops=existing&&Array.isArray(existing.stops)&&existing.stops.length?existing.stops:[{name:"Green Avenue Gate",time:"07:45",afternoonTime:"14:25"},{name:"School Campus",time:"08:20",afternoonTime:"14:00"}];openModal(`<form onsubmit="fxSaveDriver(event,'${h(driverId||"")}')" class="p-5 flex flex-col gap-3 overflow-y-auto">
    <div class="flex items-center justify-between"><h2 class="text-base font-extrabold">${existing?"Edit Van Folder":"Create Van Folder"}</h2><button type="button" onclick="closeModal()" class="p-1.5 rounded-xl bg-slate-100 text-slate-600"><i data-lucide="x" class="w-4 h-4"></i></button></div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <label class="fx-label">Van Name<input name="vanName" maxlength="120" required placeholder="e.g. Morning Star Van #12" value="${h(existing?.vanName||"")}" class="fx-input"></label>
      <label class="fx-label">Van / Vehicle Number<input name="vehicle" maxlength="60" required placeholder="e.g. PB-02-DR-4812" value="${h(existing?.vehicle||"")}" class="fx-input"></label>
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      <label class="fx-label">Driver Name<input name="name" maxlength="120" required placeholder="Mr. Harpreet Singh" value="${h(existing?.name||"")}" class="fx-input"></label>
      <label class="fx-label">Driver Phone Number<input name="phone" type="tel" inputmode="numeric" maxlength="15" pattern="[0-9]{7,15}" required placeholder="9876543210" value="${h(String(existing?.phone||"").replace(/\D/g,""))}" class="fx-input"></label>
    </div>
    <label class="fx-label">Route Name<input name="routeName" maxlength="140" placeholder="e.g. Route R-04 \u2022 Green Ave - Campus" value="${h(existing?.routeName||"")}" class="fx-input"></label>
    <div class="space-y-2">
      <div class="flex items-center justify-between"><span class="fx-label mb-0">Stops (Morning Pickup &amp; Afternoon Drop)</span><button type="button" onclick="fxAddDriverStopRow()" class="es-chip">+ Add stop</button></div>
      <div class="grid grid-cols-12 gap-1.5 text-[10px] font-bold text-slate-500 px-1"><span class="col-span-5">Stop Name</span><span class="col-span-3">Morning</span><span class="col-span-3">Afternoon</span></div>
      <div id="driver-stops-rows" class="space-y-2">${stops.map(s=>fxStopRowHtml(s.name,s.time,s.afternoonTime||"")).join("")}</div>
    </div>
    <div class="flex gap-2 pt-1"><button class="fx-btn flex-1" type="submit">${existing?"Save Van Folder":"Create Van Folder"}</button><button type="button" class="fx-btn fx-btn--ghost" onclick="closeModal()">Cancel</button></div>
  </form>`)}async function fxSaveDriver(event,driverId){event.preventDefault();const form=event.currentTarget,stops=Array.from(form.querySelectorAll(".van-stop-row")).map(row=>({name:row.querySelector('[name="stopName"]').value.trim(),time:row.querySelector('[name="stopTime"]').value.trim(),afternoonTime:row.querySelector('[name="stopAfternoonTime"]').value.trim()})).filter(s=>s.name),rawDriverPhone=form.phone.value.trim(),driverPhone=rawDriverPhone.replace(/\D/g,"");if(/[a-zA-Z]/.test(rawDriverPhone)||!/^\d{7,15}$/.test(driverPhone))return showToast("Driver phone number must contain only numbers (7\u201315 digits).","error");const payload={action:driverId?"update-driver":"add-driver",...driverId?{driverId}:{},vanName:form.vanName.value.trim(),vehicle:form.vehicle.value.trim(),name:form.name.value.trim(),phone:driverPhone,routeName:form.routeName.value.trim(),trackingUrl:"",stops};try{await extraAction(payload),closeModal(),render(),showToast(driverId?"Van folder updated.":"Van folder created.","success")}catch(error){showToast(error.message,"error")}}function fxDeleteDriver(driverId){const driver=(extras.drivers||[]).find(d=>d.id===driverId);driver&&confirmDeleteModal({entityType:"Van Folder",entityName:driver.vanName||driver.vehicle||driver.name,requiredId:"DELETE",onConfirm:async()=>{try{await extraAction({action:"delete-driver",driverId}),FX.selectedVanId===driverId&&(FX.selectedVanId=null),render(),showToast("Van folder removed.","success")}catch(error){showToast(error.message,"error")}}})}async function fxQuickAssignStudentToVan(adm,driverId){const folder=(extras.drivers||[]).find(d=>d.id===driverId),defaultStop=FX.vanAssignStop||folder?.stops?.[0]?.name||folder?.routeName||"Assigned Stop",km=Math.max(0,Number(FX.vanAssignKm||4.5));try{await extraAction({action:"set-transport",adm,km,from:defaultStop,driverId}),render(),showToast("Student assigned to van folder.","success")}catch(error){showToast(error.message,"error")}}function fxOpenVan(adm){const s=fxStudentOf(adm)||(serviceData.students||[]).find(student=>student.adm===adm),t=(extras.transport||{})[adm]||{},canRemove=["principal","accountant","teacher"].includes(state.session?.inspectedProfile?.role||state.session.role),selectedDriverId=t.driverId||(extras.drivers||[]).find(driver=>driver.name===t.driver)?.id||"",stopHints=((extras.drivers||[]).find(d=>d.id===selectedDriverId)?.stops||[]).map(st=>st.name),fields=`<div class="grid grid-cols-2 gap-3"><div><label class="fx-label" for="van-km">Distance (km)</label><input id="van-km" name="km" type="number" min="0" max="500" step="0.1" required value="${h(t.km??4.5)}" class="fx-input"></div><div><label class="fx-label" for="van-driver">Van Folder</label><select id="van-driver" name="driverId" required class="fx-input"><option value="">Select van folder</option>${(extras.drivers||[]).map(driver=>`<option value="${h(driver.id)}" ${driver.id===selectedDriverId?"selected":""}>${h(driver.vanName||driver.vehicle)} \xB7 ${h(driver.name)}</option>`).join("")}</select></div></div><div><label class="fx-label" for="van-from">Pickup location / route stop</label><input id="van-from" name="from" list="van-stops-datalist" maxlength="200" required value="${h(t.from||stopHints[0]||"")}" class="fx-input"><datalist id="van-stops-datalist">${stopHints.map(name=>`<option value="${h(name)}">`).join("")}</datalist></div>`;openModal(`<form onsubmit="fxSaveVan(event,'${h(adm)}')" class="p-5 flex flex-col gap-3 overflow-y-auto"><h3 class="text-base font-extrabold">${h(s?s.name:adm)}</h3>${fields}<p class="text-xs text-[color:var(--es-ink-soft)]">Choose a school-managed van folder and pickup stop.</p><div class="flex flex-wrap gap-2"><button class="fx-btn flex-1" type="submit">Save transport</button>${t.km!==void 0&&canRemove?`<button type="button" class="fx-btn fx-btn--danger" onclick="fxClearVan('${h(adm)}')">Remove assignment</button>`:""}<button type="button" class="fx-btn fx-btn--ghost" onclick="closeModal()">Cancel</button></div></form>`)}async function fxSaveVan(event,adm){event.preventDefault();const f=event.currentTarget,payload={action:"set-transport",adm,km:Number(f.km.value),from:f.from.value,driverId:f.driverId.value};try{await extraAction(payload),closeModal(),render(),showToast("Transport details saved.","success")}catch(error){showToast(error.message,"error")}}async function fxClearVan(adm){try{await extraAction({action:"clear-transport",adm}),closeModal(),render(),showToast("Transport assignment removed.","success")}catch(error){showToast(error.message,"error")}}const NCERT_PORTAL_URL="https://ncert.nic.in/textbook.php",NCERT_SUBJECTS=n=>n<=5?["Mathematics","English","Hindi","Environmental Studies"]:n<=10?["Mathematics","Science","Social Science","English","Hindi"]:["Physics","Chemistry","Mathematics","Biology","English","Accountancy","Economics"],fxClassNo=label=>Number((/\d+/.exec(String(label||""))||[9])[0]),fxBookLevel=b=>{const[kind,cls]=String(b.level||"").split("|");return{ncert:kind==="NCERT",cls:Number(b.classNo||cls)||0}};function fxBookCard(b){const metaParts=[b.author||"Reference Book"];b.subject&&metaParts.push(b.subject),b.classNo&&metaParts.push(`Class ${b.classNo}`);const extraFiles=Array.isArray(b.files)?b.files:[];return extraFiles.length>1?`<article class="py-3 border-b border-[color:var(--es-line)] last:border-0 space-y-2">
      <div><p class="es-row__title">${h(b.title)}</p><p class="es-row__sub">${h(metaParts.join(" \u2022 "))}</p></div>
      <div class="flex flex-col gap-1.5">${extraFiles.map(f=>`<a href="${h(f.url)}" target="_blank" rel="noopener noreferrer" class="es-chip w-full justify-start"><i data-lucide="${String(f.name||"").toLowerCase().endsWith(".pdf")?"file-text":"image"}" class="w-3.5 h-3.5 mr-1.5"></i><span class="truncate">${h(f.name||"Open file")}</span></a>`).join("")}</div>
    </article>`:`<a href="${h(b.url)}" target="_blank" rel="noopener noreferrer" class="es-row"><span class="es-row__icon"><i data-lucide="book-open" class="w-5 h-5"></i></span><div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(b.title)}</p><p class="es-row__sub truncate">${h(metaParts.join(" \u2022 "))}</p></div><i data-lucide="external-link" class="w-4 h-4 text-[color:var(--es-teal-700)]"></i></a>`}function fxELibrarySubjectsForClass(classNo,category){const set=new Set(NCERT_SUBJECTS(classNo));return(extras.classes&&extras.classes.length?extras.classes:getSchoolClasses(state.session?.schoolId)).forEach(c=>{fxClassNo(c.name)===classNo&&Array.isArray(c.subjects)&&c.subjects.forEach(s=>{const name=typeof s=="string"?s:s&&s.name;name&&String(name).trim()&&set.add(String(name).trim())})}),(extras.elibrary||[]).forEach(item=>{Number(item.classNo||fxBookLevel(item).cls||0)===classNo&&item.subject&&String(item.subject).trim()&&(category==="pyq"&&item.kind==="pyq"||category!=="pyq"&&(!item.kind||item.kind==="book"))&&set.add(String(item.subject).trim())}),[...set].sort((a,b)=>a.localeCompare(b))}function renderStudentELibrary(student){const catalogue=extras.elibrary||[],studentCls=fxClassNo(student.studentClass),classOtherBooks=catalogue.filter(book=>(!book.kind||book.kind==="book")&&!fxBookLevel(book).ncert).filter(book=>{const cls=Number(book.classNo||fxBookLevel(book).cls||0);return!cls||cls===studentCls}),papers=catalogue.filter(item=>item.kind==="pyq"&&Number(item.classNo)===studentCls),back=FX.elPub?'<button type="button" class="es-chip" onclick="FX.elPub=null;FX.elSubject=null;render()"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>E-Library</button>':fxBack("Library","library");let body;if(FX.elPub==="pyq"){const subjects=[...new Set(papers.map(item=>item.subject))].sort((a,b)=>a.localeCompare(b)),selectedSubject=FX.elSubject&&subjects.includes(FX.elSubject)?FX.elSubject:subjects[0],subjectPapers=papers.filter(item=>item.subject===selectedSubject);body=`<p class="text-xs text-[color:var(--es-ink-soft)]">Class ${studentCls} previous-year questions</p>${subjects.length?`<div class="es-tabs">${subjects.map(subject=>`<button type="button" class="es-tab ${subject===selectedSubject?"es-tab--on":""}" data-subject="${h(subject)}" onclick="FX.elSubject=this.dataset.subject;render()">${h(subject)}</button>`).join("")}</div><section class="es-card p-4 space-y-3">${subjectPapers.map(item=>`<article class="border-b border-[color:var(--es-line)] last:border-0 pb-3 last:pb-0"><h2 class="text-sm font-extrabold">${h(item.subject)} \xB7 Class ${h(item.classNo)}</h2>${item.addedBy?`<p class="text-[11px] text-[color:var(--es-ink-soft)] mt-0.5">Added by ${h(item.addedBy)}</p>`:""}<div class="mt-2 flex flex-col gap-2">${(item.files||[]).map(file=>`<a href="${h(file.url)}" target="_blank" rel="noopener noreferrer" class="es-chip w-full justify-start"><i data-lucide="${String(file.name||"").toLowerCase().endsWith(".pdf"),"file-text"}" class="w-3.5 h-3.5 mr-1.5"></i><span class="truncate">${h(file.name)}</span></a>`).join("")}</div></article>`).join("")}</section>`:'<div class="es-card"><p class="es-empty">No previous-year papers have been added for your class yet.</p></div>'}`}else if(FX.elPub==="others"){const subjects=[...new Set(classOtherBooks.map(b=>b.subject||"General"))].sort((a,b)=>a.localeCompare(b)),selectedSubject=FX.elSubject&&subjects.includes(FX.elSubject)?FX.elSubject:subjects[0]||"",filteredBooks=selectedSubject?classOtherBooks.filter(b=>(b.subject||"General")===selectedSubject):classOtherBooks;body=classOtherBooks.length?`<p class="text-xs text-[color:var(--es-ink-soft)]">Class ${studentCls} &amp; general reference books</p>
         <div class="es-tabs">${subjects.map(sub=>`<button type="button" class="es-tab ${sub===selectedSubject?"es-tab--on":""}" data-subject="${h(sub)}" onclick="FX.elSubject=this.dataset.subject;render()">${h(sub)}</button>`).join("")}</div>
         <section class="es-card p-4">${filteredBooks.map(fxBookCard).join("")}</section>`:'<div class="es-card"><p class="es-empty">No other author books have been pushed for your class yet.</p></div>'}else body=`<div class="es-tiles">
      <a href="${NCERT_PORTAL_URL}" target="_blank" rel="noopener noreferrer" class="es-tile es-tile--teal">
        <span class="es-tile__icon"><i data-lucide="book-marked" class="w-5 h-5"></i></span>
        <span><span class="es-tile__title block">NCERT Books</span><span class="es-tile__meta block mt-0.5">Official NCERT Portal &nearr;</span></span>
      </a>
      ${esTile({title:"Other Authors",meta:`${classOtherBooks.length} books`,icon:"library",tone:"purple",onclick:"FX.elPub='others';FX.elSubject=null;render()"})}
      ${esTile({title:"PYQs",meta:`Class ${studentCls} \xB7 ${papers.length} folders`,icon:"files",tone:"yellow",onclick:"FX.elPub='pyq';FX.elSubject=null;render()"})}
    </div>`;return`<div class="space-y-4 animate-in">${back}${fxHero("E-Library","Open NCERT portal, other authors and subject-wise PYQs","book-open")}${body}</div>`}function renderELibraryManager(){const effectiveRole=state.session?.inspectedProfile?.role||state.session?.role,dashboardLabel=effectiveRole==="teacher"?"Teacher Dashboard":effectiveRole==="principal"?"Principal Dashboard":"Librarian Dashboard",catalogue=extras.elibrary||[],otherBooks=catalogue.filter(book=>(!book.kind||book.kind==="book")&&!fxBookLevel(book).ncert),papers=catalogue.filter(item=>item.kind==="pyq"),schoolClasses=extras.classes&&extras.classes.length?extras.classes:getSchoolClasses(state.session?.schoolId);if(!FX.elPub||FX.elPub!=="others"&&FX.elPub!=="pyq")return`<div class="space-y-4 animate-in">
      ${fxBack(dashboardLabel)}
      ${fxHero("E-Library","Open NCERT portal or choose Other Authors / PYQs to push books for any class","book-open")}
      <div class="es-tiles">
        <a href="${NCERT_PORTAL_URL}" target="_blank" rel="noopener noreferrer" class="es-tile es-tile--teal">
          <span class="es-tile__icon"><i data-lucide="book-marked" class="w-5 h-5"></i></span>
          <span><span class="es-tile__title block">NCERT Books</span><span class="es-tile__meta block mt-0.5">Open NCERT Portal &nearr;</span></span>
        </a>
        ${esTile({title:"Other Authors",meta:`${otherBooks.length} books \xB7 Select class & subject`,icon:"library",tone:"purple",onclick:"FX.elPub='others';FX.elClass=null;FX.elSubject=null;render()"})}
        ${esTile({title:"PYQs",meta:`${papers.length} folders \xB7 Select class & subject`,icon:"files",tone:"yellow",onclick:"FX.elPub='pyq';FX.elClass=null;FX.elSubject=null;render()"})}
      </div>
    </div>`;const isPyq=FX.elPub==="pyq",catLabel=isPyq?"PYQs":"Other Authors";if(!FX.elClass){const classNumbers=Array.from({length:12},(_,i)=>i+1),schoolClassMap=new Map;return schoolClasses.forEach(c=>{const no=fxClassNo(c.name);if(no>=1&&no<=12){const list=schoolClassMap.get(no)||[];list.push(fxClassLabel(c)),schoolClassMap.set(no,list)}}),`<div class="space-y-4 animate-in">
      <div class="flex items-center gap-2">
        <button type="button" class="es-chip" onclick="FX.elPub=null;FX.elClass=null;FX.elSubject=null;render()"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>E-Library</button>
      </div>
      ${fxHero(`${catLabel} \u2014 Select Class`,"Choose any class to pick a subject and push books or papers",isPyq?"files":"library")}
      <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        ${classNumbers.map((n,idx)=>{const count=isPyq?papers.filter(p=>Number(p.classNo)===n).length:otherBooks.filter(b=>Number(b.classNo||fxBookLevel(b).cls||0)===n).length,sections=schoolClassMap.get(n),tones=["teal","blue","purple","yellow"];return esTile({title:`Class ${n}`,meta:`${count} ${isPyq?count===1?"folder":"folders":count===1?"book":"books"}${sections?` \xB7 ${sections.length} sec`:""}`,icon:"school",tone:tones[idx%4],onclick:`FX.elClass=${n};FX.elSubject=null;render()`})}).join("")}
      </div>
    </div>`}const clsNo=Number(FX.elClass);if(!FX.elSubject){const subjects=fxELibrarySubjectsForClass(clsNo,FX.elPub);return`<div class="space-y-4 animate-in">
      <div class="flex items-center gap-2 flex-wrap">
        <button type="button" class="es-chip" onclick="FX.elClass=null;FX.elSubject=null;render()"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Select Class</button>
        <button type="button" class="es-chip" onclick="FX.elPub=null;FX.elClass=null;FX.elSubject=null;render()">E-Library</button>
      </div>
      ${fxHero(`${catLabel} \xB7 Class ${clsNo} \u2014 Select Subject`,"Pick a subject or add a custom subject to push study material","book-open")}
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        ${subjects.map(sub=>{const count=isPyq?papers.filter(p=>Number(p.classNo)===clsNo&&String(p.subject||"").toLowerCase()===sub.toLowerCase()).reduce((sum,p)=>sum+(p.files||[]).length,0):otherBooks.filter(b=>Number(b.classNo||fxBookLevel(b).cls||0)===clsNo&&String(b.subject||"").toLowerCase()===sub.toLowerCase()).length;return`<button type="button" data-subject="${h(sub)}" onclick="FX.elSubject=this.dataset.subject;render()" class="es-card p-4 text-left hover:border-teal-400 border border-transparent transition flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-10 h-10 rounded-xl ${isPyq?"bg-amber-50 text-amber-700":"bg-purple-50 text-purple-700"} flex items-center justify-center shrink-0">
                <i data-lucide="${isPyq?"file-text":"book-open"}" class="w-5 h-5"></i>
              </span>
              <div class="min-w-0">
                <p class="text-sm font-extrabold text-slate-900 truncate">${h(sub)}</p>
                <p class="text-xs text-slate-500">${count} ${isPyq?count===1?"file":"files":count===1?"book":"books"} pushed</p>
              </div>
            </div>
            <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
          </button>`}).join("")}
      </div>
      <form onsubmit="event.preventDefault();const v=this.subject.value.trim();if(v){FX.elSubject=v;render();}" class="es-card p-4 flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-end">
        <div class="flex-1">
          <label class="fx-label" for="el-custom-subject">Other Subject Name</label>
          <input id="el-custom-subject" name="subject" maxlength="100" required placeholder="e.g. Computer Science, Sanskrit, GK" class="fx-input">
        </div>
        <button type="submit" class="fx-btn shrink-0">Open Subject</button>
      </form>
    </div>`}const subName=String(FX.elSubject),matchingBooks=otherBooks.filter(b=>Number(b.classNo||fxBookLevel(b).cls||0)===clsNo&&String(b.subject||"").toLowerCase()===subName.toLowerCase()),matchingPyqs=papers.filter(p=>Number(p.classNo)===clsNo&&String(p.subject||"").toLowerCase()===subName.toLowerCase());return`<div class="space-y-4 animate-in">
    <div class="flex items-center gap-2 flex-wrap">
      <button type="button" class="es-chip" onclick="FX.elSubject=null;render()"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Class ${clsNo} Subjects</button>
      <button type="button" class="es-chip" onclick="FX.elClass=null;FX.elSubject=null;render()">All Classes</button>
      <button type="button" class="es-chip" onclick="FX.elPub=null;FX.elClass=null;FX.elSubject=null;render()">E-Library</button>
    </div>
    ${fxHero(`${catLabel} \xB7 Class ${clsNo} \xB7 ${h(subName)}`,isPyq?"Upload previous-year papers (PDF/images) or links for students":"Push reference books (PDF/images or link) for students of this class",isPyq?"files":"book-open")}

    ${isPyq?`
      <form onsubmit="fxPushPyqInline(event)" class="${fxCard}">
        <h2 class="text-sm font-extrabold text-slate-900">Push PYQs to Class ${clsNo} &bull; ${h(subName)}</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="fx-label" for="pyq-inline-files">Upload PDFs or Photos (PNG, JPG, JPEG, PDF)</label>
            <input id="pyq-inline-files" name="files" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" multiple class="fx-input">
          </div>
          <div>
            <label class="fx-label" for="pyq-inline-url">Or PYQ Portal / PDF Link (Optional)</label>
            <input id="pyq-inline-url" name="url" type="url" maxlength="600" placeholder="https://..." class="fx-input">
          </div>
        </div>
        <div>
          <label class="fx-label" for="pyq-inline-title">Paper Label (Optional, used for link)</label>
          <input id="pyq-inline-title" name="title" maxlength="160" placeholder="e.g. 2025 Board Question Paper" class="fx-input">
        </div>
        <button type="submit" class="fx-btn w-full"><i data-lucide="upload" class="w-4 h-4"></i>Push PYQs to E-Library</button>
      </form>

      <section class="es-card p-4 space-y-3">
        <h2 class="text-sm font-extrabold text-slate-900">Uploaded PYQs (${matchingPyqs.reduce((s,p)=>s+(p.files||[]).length,0)} files)</h2>
        ${matchingPyqs.length?matchingPyqs.map(item=>`
          <article class="rounded-2xl border border-[color:var(--es-line)] p-3.5 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <div>
                <p class="text-sm font-extrabold text-slate-900">Class ${h(item.classNo)} \xB7 ${h(item.subject)}</p>
                ${item.addedBy?`<p class="text-[11px] text-slate-500">Pushed by ${h(item.addedBy)}</p>`:""}
              </div>
              <button type="button" class="es-chip text-rose-700" onclick="fxDeletePyq('${h(item.id)}')">Delete Folder</button>
            </div>
            <div class="flex flex-col gap-1.5">
              ${(item.files||[]).map(f=>`<a href="${h(f.url)}" target="_blank" rel="noopener noreferrer" class="es-chip w-full justify-start"><i data-lucide="file-text" class="w-3.5 h-3.5 mr-1.5"></i><span class="truncate">${h(f.name)}</span></a>`).join("")}
            </div>
          </article>
        `).join(""):'<p class="es-empty">No PYQs pushed for this class and subject yet.</p>'}
      </section>
    `:`
      <form onsubmit="fxPushOtherBookInline(event)" class="${fxCard}">
        <h2 class="text-sm font-extrabold text-slate-900">Push Book to Class ${clsNo} &bull; ${h(subName)}</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="fx-label" for="el-book-title">Book Title *</label>
            <input id="el-book-title" name="title" required maxlength="160" placeholder="e.g. R.D. Sharma Mathematics" class="fx-input">
          </div>
          <div>
            <label class="fx-label" for="el-book-author">Author / Publisher</label>
            <input id="el-book-author" name="author" maxlength="120" placeholder="e.g. R.D. Sharma" class="fx-input">
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="fx-label" for="el-book-files">Upload Book PDF / Photos (PNG, JPG, JPEG, PDF)</label>
            <input id="el-book-files" name="files" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" multiple class="fx-input">
          </div>
          <div>
            <label class="fx-label" for="el-book-url">Or Book Link (https://...)</label>
            <input id="el-book-url" name="url" type="url" maxlength="600" placeholder="https://..." class="fx-input">
          </div>
        </div>
        <button type="submit" class="fx-btn w-full"><i data-lucide="upload" class="w-4 h-4"></i>Push Book to E-Library</button>
      </form>

      <section class="es-card p-4 space-y-2">
        <h2 class="text-sm font-extrabold text-slate-900">Books in Class ${clsNo} &bull; ${h(subName)} (${matchingBooks.length})</h2>
        ${matchingBooks.length?matchingBooks.map(b=>`
          <div class="es-row">
            <a href="${h(b.url)}" target="_blank" rel="noopener noreferrer" class="flex items-center gap-3 min-w-0 flex-1">
              <span class="es-row__icon"><i data-lucide="book-open" class="w-5 h-5"></i></span>
              <div class="min-w-0 flex-1">
                <p class="es-row__title truncate">${h(b.title)}</p>
                <p class="es-row__sub truncate">${h(b.author||"Reference Book")}${b.addedBy?` &bull; By ${h(b.addedBy)}`:""}</p>
              </div>
            </a>
            <button type="button" class="es-chip text-rose-700 shrink-0" onclick="fxDeleteBook('${h(b.id)}')">Delete</button>
          </div>
        `).join(""):'<p class="es-empty">No other author books pushed for this class and subject yet.</p>'}
      </section>
    `}
  </div>`}async function fxPushOtherBookInline(event){event.preventDefault();const form=event.currentTarget,title=String(form.title?.value||"").trim(),author=String(form.author?.value||"").trim(),url=String(form.url?.value||"").trim(),fileInput=form.elements.namedItem("files"),files=fileInput&&fileInput.files?[...fileInput.files]:[];if(!title){showToast("Enter a book title.","error");return}if(!files.length&&!url){showToast("Upload a PDF/image file or enter a valid https:// link.","error");return}if(files.length>8){showToast("Select up to 8 files at a time.","error");return}try{const uploaded=files.length?await fxUpload(files):[],clsNo=Number(FX.elClass);await extraAction({action:"add-book",title,author,url:url||uploaded[0]?.url||"",files:uploaded,level:`Other|${clsNo}`,classNo:clsNo,className:`Class ${clsNo}`,subject:String(FX.elSubject||"")}),render(),showToast(`Book pushed to Class ${clsNo} (${FX.elSubject}) E-Library!`,"success")}catch(error){showToast(error.message||"Unable to push book.","error")}}async function fxPushPyqInline(event){event.preventDefault();const form=event.currentTarget,url=String(form.url?.value||"").trim(),title=String(form.title?.value||"").trim(),fileInput=form.elements.namedItem("files"),files=fileInput&&fileInput.files?[...fileInput.files]:[];if(!files.length&&!url){showToast("Upload at least one PDF/photo or enter a valid https:// link.","error");return}if(files.length>8){showToast("Select up to 8 files at a time.","error");return}try{const uploaded=files.length?await fxUpload(files):[],clsNo=Number(FX.elClass);await extraAction({action:"add-pyq-resource",classNo:clsNo,className:`Class ${clsNo}`,subject:String(FX.elSubject||""),files:uploaded,url,title}),render(),showToast(`PYQs pushed to Class ${clsNo} (${FX.elSubject}) E-Library!`,"success")}catch(error){showToast(error.message||"Unable to push PYQs.","error")}}function fxOpenPyq(){openModal(`<form onsubmit="fxSavePyq(event)" class="p-5 space-y-3 overflow-y-auto"><h3 class="text-base font-extrabold">Add previous-year papers</h3><div><label class="fx-label" for="pyq-class">Class</label><select id="pyq-class" name="classNo" class="fx-input" required>${Array.from({length:12},(_,index)=>`<option value="${index+1}">Class ${index+1}</option>`).join("")}</select></div><div><label class="fx-label" for="pyq-subject">Subject</label><input id="pyq-subject" name="subject" maxlength="100" required class="fx-input" placeholder="Mathematics"></div><div><label class="fx-label" for="pyq-files">PDFs or photos (PNG, JPG, JPEG, PDF)</label><input id="pyq-files" name="files" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" multiple required class="fx-input"><p class="text-[11px] text-[color:var(--es-ink-soft)]">Up to 8 files per folder; only PNG, JPG, JPEG, or PDF under 4 MB.</p></div><div class="flex gap-2"><button class="fx-btn flex-1" type="submit">Upload papers</button><button type="button" class="fx-btn fx-btn--ghost" onclick="closeModal()">Cancel</button></div></form>`)}async function fxSavePyq(event){event.preventDefault();const form=event.currentTarget,files=[...form.elements.namedItem("files").files];if(!files.length||files.length>8){showToast("Select between 1 and 8 files.","error");return}try{const uploaded=await fxUpload(files);await extraAction({action:"add-pyq-resource",classNo:Number(form.classNo.value),subject:form.subject.value,files:uploaded}),closeModal(),render(),showToast("Previous-year papers uploaded.","success")}catch(error){showToast(error.message,"error")}}async function fxDeletePyq(id){try{await extraAction({action:"delete-pyq-resource",id}),render(),showToast("Paper folder deleted.","success")}catch(error){showToast(error.message,"error")}}function fxOpenBook(id){const b=(extras.elibrary||[]).find(x=>x.id===id)||{},lv=fxBookLevel(b);openModal(`<form onsubmit="fxSaveBook(event,'${h(id||"")}')" class="p-5 space-y-3 overflow-y-auto"><h3 class="text-base font-extrabold">${id?"Edit book":"Add a book"}</h3>
    <div><label class="fx-label">Class</label><select name="cls" class="fx-input">${Array.from({length:12},(_,i)=>`<option value="${i+1}" ${(lv.cls||9)===i+1?"selected":""}>Class ${i+1}</option>`).join("")}</select></div>
    <div><label class="fx-label">Subject</label><input name="subject" required maxlength="100" value="${h(b.subject||"")}" placeholder="e.g. Mathematics" class="fx-input"></div>
    <div><label class="fx-label">Book title</label><input name="title" required maxlength="160" value="${h(b.title||"")}" class="fx-input"></div>
    <div><label class="fx-label">Author</label><input name="author" maxlength="120" value="${h(b.author||"")}" class="fx-input"></div>
    <div><label class="fx-label">Link to the book</label><input name="url" type="url" required placeholder="https://" value="${h(b.url||"")}" class="fx-input"></div>
    <div class="flex gap-2"><button class="fx-btn flex-1" type="submit">Save</button>${id?`<button type="button" class="fx-btn fx-btn--danger" onclick="fxDeleteBook('${h(id)}')">Delete</button>`:""}<button type="button" class="fx-btn fx-btn--ghost" onclick="closeModal()">Cancel</button></div></form>`)}async function fxSaveBook(event,id){event.preventDefault();const f=event.currentTarget,clsNo=Number(f.cls.value),level=`Other|${clsNo}`;try{await extraAction({action:id?"update-book":"add-book",id,title:f.title.value,author:f.author.value,url:f.url.value,level,classNo:clsNo,subject:f.subject.value}),closeModal(),render(),showToast("Book saved.","success")}catch(error){showToast(error.message,"error")}}async function fxDeleteBook(id){try{await extraAction({action:"delete-book",id}),closeModal(),render(),showToast("Book deleted.","success")}catch(error){showToast(error.message,"error")}}function renderStudentLibraryView(student){const issues=serviceData.issues.filter(i=>i.studentAdm===student.adm),fines=serviceData.fees.filter(f=>f.studentAdm===student.adm&&f.issueId);return`<div class="space-y-4 animate-in">${fxBack()}${fxHero("Library","Your books, fines and the E-Library","library")}
    <button type="button" class="fx-btn w-full" onclick="FX.elPub=null;navigatePortal('elibrary')"><i data-lucide="book-open" class="w-4 h-4 mr-1.5"></i>Open E-Library</button>
    ${esPanel("Books issued to you",issues.length?issues.map(i=>`<div class="es-row"><span class="es-row__icon"><i data-lucide="book-open" class="w-5 h-5"></i></span><div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(i.title)}</p><p class="es-row__sub">Issued ${h(i.issueDate)} &bull; Renewal ${h(i.renewalDate)}</p></div><span class="es-badge ${i.returned?"":"es-badge--warn"}">${i.returned?"Returned":"Issued"}</span></div>`).join(""):'<p class="es-empty">No books issued.</p>')}
    ${esPanel("Library fines",fines.length?fines.map(f=>`<div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">${h(f.label)}</p><p class="es-row__sub">${h(f.month)}</p></div><span class="es-badge ${f.paid?"":"es-badge--bad"}">${formatInr(f.amount)}</span></div>`).join(""):'<p class="es-empty">No library fines.</p>')}</div>`}function fxServiceClasses(){const map=new Map;return(serviceData?.classes&&serviceData.classes.length?serviceData.classes:extras?.classes&&extras.classes.length?extras.classes:getSchoolClasses(state.session?.schoolId)).forEach(c=>{map.set(c.id,{key:c.id,label:fxClassLabel(c),students:[]})}),(serviceData?.students||[]).forEach(s=>{const key=s.classId||s.studentClass||"Unassigned",e=map.get(key)||{key,label:s.studentClass||key,students:[]};e.students.push(s),map.set(key,e)}),[...map.values()].sort((a,b)=>a.label.localeCompare(b.label,void 0,{numeric:!0}))}function renderLibrarianServices(){const classes=fxServiceClasses(),cls=classes.find(c=>c.key===FX.libClass),stu=cls&&cls.students.find(s=>s.adm===FX.libAdm),active=serviceData.issues.filter(i=>!i.returned),crumb=`<div class="flex gap-2 items-center">${stu?`<button class="es-chip" onclick="FX.libAdm=null;render()"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>${h(cls.label)}</button>`:cls?'<button class="es-chip" onclick="FX.libClass=null;render()"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Classes</button>':fxBack()}</div>`;let body;if(stu){const own=serviceData.issues.filter(i=>i.studentAdm===stu.adm);body=`<form onsubmit="issueServiceBook(event)" class="${fxCard}"><h2 class="text-sm font-extrabold">Issue a book to ${h(stu.name)}</h2><input type="hidden" name="studentAdm" value="${h(stu.adm)}">
      <div><label class="fx-label">Book title</label><input name="title" maxlength="150" required class="fx-input"></div>
      <div class="grid grid-cols-2 gap-2.5"><div><label class="fx-label">Issue date</label><input name="issueDate" type="date" value="${toLocalDateStr()}" required class="fx-input"></div><div><label class="fx-label">Return by</label><input name="renewalDate" type="date" value="${toLocalDateStr()}" required class="fx-input"></div></div>
      <button class="fx-btn w-full">Issue book</button><p class="text-[11px] text-[color:var(--es-ink-soft)]">${h(stu.name)} is notified as soon as the book is issued.</p></form>
      ${esPanel("Books with this student",own.length?own.map(fxIssueRow).join(""):'<p class="es-empty">No books issued yet.</p>')}`}else cls?body=`<section class="es-card p-4">${cls.students.map(s=>`<button type="button" class="es-row w-full text-left" onclick="FX.libAdm='${h(s.adm)}';render()"><span class="es-row__icon"><i data-lucide="user-round" class="w-5 h-5"></i></span><div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(s.name)}</p><p class="es-row__sub">ADM ${h(s.adm)} &bull; ${serviceData.issues.filter(i=>i.studentAdm===s.adm&&!i.returned).length} books</p></div><i data-lucide="chevron-right" class="w-4 h-4"></i></button>`).join("")}</section>`:body=`<div class="es-tiles">${classes.map(c=>esTile({title:h(c.label),meta:`${c.students.length} students`,icon:"school",tone:["teal","blue","yellow","purple"][c.label.length%4],onclick:`FX.libClass='${h(c.key)}';render()`})).join("")||'<p class="es-empty">No students yet.</p>'}</div>
      ${esPanel(`Books currently issued (${active.length})`,active.length?active.map(fxIssueRow).join(""):'<p class="es-empty">All books are back on the shelf.</p>')}`;return`<div class="space-y-4 animate-in">${crumb}${fxHero("Issue Books",stu?"Fill in the book details":cls?"Choose a student":"Choose a class","library")}${body}</div>`}function fxIssueRow(i){return`<div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(i.title)}</p><p class="es-row__sub truncate">${h(serviceStudentName(i.studentAdm))} &bull; due ${h(i.renewalDate)}</p></div>${i.returned?'<span class="es-badge">Returned</span>':`<button type="button" data-id="${h(i.id)}" onclick="returnServiceBook(this)" class="es-chip">Return</button>`}<button type="button" data-id="${h(i.id)}" onclick="openServiceFine(this)" class="es-chip">Fine</button></div>`}function fxFeeCategory(f){if(f.category)return f.category;if(f.issueId)return"Library fine";const l=String(f.label).toLowerCase();return l.includes("van")?"Van":l.includes("smart")?"Smart Class":l.includes("tuition")?"Tuition":"Other"}const fxMonthKey=(year,i)=>{const d=new Date(year,i,1);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`},fxMonthTotal=list=>list.reduce((s,f)=>s+Number(f.amount),0);function fxFeeItems(list,accountant){return list.map(f=>`<div class="flex items-center justify-between gap-2 py-2 border-b border-[color:var(--es-line)] last:border-0"><div class="min-w-0"><p class="text-[12.5px] font-bold truncate">${h(fxFeeCategory(f))}</p><p class="text-[11px] text-[color:var(--es-ink-soft)] truncate">${h(f.label)}</p>${f.receiptNo?`<p class="text-[10px] text-[color:var(--es-ink-soft)]">Receipt ${h(f.receiptNo)}</p>`:""}</div><div class="flex items-center gap-2 shrink-0"><strong class="text-[12.5px]">${formatInr(f.amount)}</strong>${accountant?`<button type="button" data-id="${h(f.id)}" data-paid="${f.paid?"false":"true"}" onclick="toggleServiceFee(this)" class="es-badge ${f.paid?"":"es-badge--warn"}">${f.paid?"Paid":"Due"}</button>`:`<span class="es-badge ${f.paid?"":"es-badge--warn"}">${f.paid?"Paid":"Due"}</span>`}${accountant&&!f.issueId?`<button type="button" data-id="${h(f.id)}" onclick="deleteServiceFee(this)" class="text-rose-600" aria-label="Remove charge"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>`:""}</div></div>`).join("")}function fxShowTransactions(){FX.feeHistory=!0,FX.feeHistoryMode="recent",FX.feeClassId=null,FX.feeAdm=null,FX.preserveFeeHistory=!0,navigatePortal("ledger")}async function fxSelectFeeClass(classId){if(FX.feeHistory=!1,FX.feeClassId=classId,FX.feeAdm=null,serviceData.baseFees?.[classId]?.length)try{const response=await fetch("/api/portal-services",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"apply-base-fees",classId})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to apply the class fee plan.");await loadServices()}catch(error){showToast(error.message,"error")}render()}function fxScrollFeeCardIntoView(target){const el=typeof target=="string"?document.querySelector(target):target;if(!el)return;const scroller=document.getElementById("portal-main-scroll");if(scroller){const scrollerRect=scroller.getBoundingClientRect(),elRect=el.getBoundingClientRect(),pad=16;if(elRect.height>=scrollerRect.height-pad*2){const nextTop=scroller.scrollTop+(elRect.top-scrollerRect.top)-pad;scroller.scrollTo({top:Math.max(0,nextTop),behavior:"smooth"})}else if(elRect.bottom>scrollerRect.bottom-pad){const delta=elRect.bottom-scrollerRect.bottom+pad;scroller.scrollTo({top:scroller.scrollTop+delta,behavior:"smooth"})}else if(elRect.top<scrollerRect.top+pad){const nextTop=scroller.scrollTop+(elRect.top-scrollerRect.top)-pad;scroller.scrollTo({top:Math.max(0,nextTop),behavior:"smooth"})}}else el.scrollIntoView({behavior:"smooth",block:"nearest"})}function fxToggleFeeMonth(element,key){if(!element.open){FX.feeOpen===key&&(FX.feeOpen=null);return}FX.feeOpen=key,document.querySelectorAll("details.fx-month[open]").forEach(item=>{item!==element&&(item.open=!1)}),requestAnimationFrame(()=>fxScrollFeeCardIntoView(element))}function fxJumpToAcctFeeMonth(classId,adm,month){FX.feeHistory=!1,FX.feeClassId=classId,FX.feeAdm=adm,FX.feeOpen=month;const effRole=state.session?.inspectedProfile?.role||state.session?.role;navigatePortal(effRole==="principal"?"principal-fees":"ledger"),requestAnimationFrame(()=>fxScrollFeeCardIntoView(`[data-acct-fee-month="${String(month).replace(/"/g,'\\"')}"]`))}function renderAccountantServices(){const classes=fxServiceClasses(),cls=classes.find(c=>c.key===FX.feeClassId),stu=cls&&cls.students.find(s=>s.adm===FX.feeAdm),dueOf=adm=>fxMonthTotal(serviceData.fees.filter(f=>f.studentAdm===adm&&!f.paid)),paidOf=adm=>fxMonthTotal(serviceData.fees.filter(f=>f.studentAdm===adm&&f.paid)),crumb=FX.feeHistory?fxBack("Fees"):stu?`<button class="es-chip" onclick="FX.feeAdm=null;render()"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>${h(cls.label)}</button>`:cls?'<button class="es-chip" onclick="FX.feeClassId=null;render()"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Classes</button>':fxBack();let body;if(FX.feeHistory){const transactions=serviceData.fees.filter(f=>f.paid).sort((a,b)=>String(b.paidAt||"").localeCompare(String(a.paidAt||""))),recent=[...transactions.reduce((map,fee)=>{const key=`${fee.studentAdm}:${fee.month}`,entry=map.get(key)||{...fee,amount:0,labels:[],receiptNo:fee.receiptNo};return entry.amount+=Number(fee.amount)||0,entry.labels.push(fee.label),entry.receiptNo||=fee.receiptNo,map.set(key,entry),map},new Map).values()].slice(0,12),rows=(FX.feeHistoryMode==="recent"?recent:transactions).map(fee=>`<div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(serviceStudentName(fee.studentAdm))}${fee.receiptNo?` (${h(fee.receiptNo)})`:""}</p><p class="es-row__sub truncate">${h(fee.month)} &bull; ${h(FX.feeHistoryMode==="recent"?fee.labels.join(", "):fee.label)} &bull; ${h(fee.receiptNo||"Receipt pending")}</p></div><span class="es-badge">${formatInr(fee.amount)}</span></div>`).join("");body=`<div class="es-tabs"><button type="button" class="es-tab ${FX.feeHistoryMode==="recent"?"es-tab--on":""}" onclick="FX.feeHistoryMode='recent';render()">Recent</button><button type="button" class="es-tab ${FX.feeHistoryMode==="all"?"es-tab--on":""}" onclick="FX.feeHistoryMode='all';render()">All transactions</button></div><section class="es-card p-4">${rows||'<p class="es-empty">No paid transactions yet.</p>'}</section>`}else if(stu){const all=serviceData.fees.filter(f=>f.studentAdm===stu.adm),months=fxFeeMonthsForStudent(stu,all),stuPaid=paidOf(stu.adm),stuDue=dueOf(stu.adm);body=`<section class="es-card p-4 flex flex-wrap items-center justify-between gap-2">
        <div class="text-xs space-y-0.5"><p class="font-extrabold text-[color:var(--es-ink)] tabular-nums">Paid: ${formatInr(stuPaid)} &bull; Pending: ${formatInr(stuDue)}</p><p class="text-[11px] text-[color:var(--es-ink-soft)]">Any payment updates student fee status &amp; receipts automatically</p></div>
        ${stuDue>0?`<button type="button" class="es-chip es-chip--solid" onclick="fxOpenPayAmountModal('${h(stu.adm)}')"><i data-lucide="indian-rupee" class="w-3.5 h-3.5 mr-1"></i>Record Payment</button>`:'<span class="es-badge">All Paid</span>'}
      </section>
      <div class="space-y-2.5">
        <p class="text-[11px] font-semibold text-[color:var(--es-ink-soft)] px-1">Tap any month to expand and view its complete fee description</p>
        ${months.map(key=>{const list=all.filter(f=>f.month===key),due=list.filter(f=>!f.paid),paidItems=list.filter(f=>f.paid),dueAmt=fxMonthTotal(due),paidAmt=fxMonthTotal(paidItems),[year,month]=key.split("-").map(Number),name=`${MONTHS[month-1]} ${year}`,badge=list.length?due.length?paidItems.length?'<span class="es-badge es-badge--warn">Partial</span>':'<span class="es-badge es-badge--warn">Due</span>':'<span class="es-badge">Paid</span>':'<span class="es-badge">No charges</span>',isOpen=FX.feeOpen===key;return`<details class="es-card fx-month overflow-hidden border border-[color:var(--es-line)]" data-acct-fee-month="${h(key)}" ${isOpen?"open":""} ontoggle="fxToggleFeeMonth(this,'${h(key)}')">
          <summary class="list-none cursor-pointer p-4 flex items-center justify-between gap-3 hover:bg-slate-50/70 transition select-none">
            <div class="flex items-center gap-3 min-w-0">
              <span class="w-10 h-10 rounded-2xl bg-[#e5f4f2] text-[color:var(--es-teal-700)] flex items-center justify-center shrink-0"><i data-lucide="receipt-text" class="w-5 h-5"></i></span>
              <div class="min-w-0">
                <span class="block font-extrabold text-[13.5px] text-[color:var(--es-ink)]">${name}</span>
                <span class="block text-[11px] text-[color:var(--es-ink-soft)] mt-0.5">${list.length?`${list.length} charge item${list.length===1?"":"s"}${paidAmt>0?` &bull; Paid ${formatInr(paidAmt)}`:""}${dueAmt>0?` &bull; Due ${formatInr(dueAmt)}`:""}`:"No charges billed yet"}</span>
              </div>
            </div>
            <span class="flex items-center gap-2 shrink-0"><strong class="text-[12.5px] tabular-nums text-[color:var(--es-ink)]">${list.length?formatInr(fxMonthTotal(list)):""}</strong>${badge}<i data-lucide="chevron-down" class="w-4 h-4 text-slate-400"></i></span>
          </summary>
          <div class="px-4 pb-4 pt-2 border-t border-[color:var(--es-line)] bg-slate-50/50 space-y-3">
            ${list.length?`<div class="bg-white rounded-xl border border-[color:var(--es-line)] px-3 py-1">${fxFeeItems(list,!0)}</div>`:'<p class="text-xs text-[color:var(--es-ink-soft)] py-2">No fee charges have been added for this month yet.</p>'}
            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div class="flex flex-wrap items-center gap-1.5">
                <button type="button" class="es-chip" onclick="fxOpenCharges('${h(key)}','${h(stu.adm)}')"><i data-lucide="plus-circle" class="w-3.5 h-3.5 mr-1"></i>Add Charges</button>
                ${list.length?`<button type="button" class="es-chip" onclick="fxDownloadReceipt('${h(stu.adm)}','${h(key)}')"><i data-lucide="download" class="w-3.5 h-3.5 mr-1"></i>Receipt PDF</button>`:""}
              </div>
              <div class="flex flex-wrap items-center gap-1.5">
                ${dueAmt>0?`<button type="button" class="es-chip" onclick="fxOpenPayAmountModal('${h(stu.adm)}','${h(key)}')"><i data-lucide="indian-rupee" class="w-3.5 h-3.5 mr-1"></i>Pay Amount</button><button type="button" class="es-chip es-chip--solid" onclick="fxPayMonth('${h(key)}','${h(stu.adm)}')"><i data-lucide="check-circle-2" class="w-3.5 h-3.5 mr-1"></i>Mark Paid (${formatInr(dueAmt)})</button>`:""}
              </div>
            </div>
          </div>
        </details>`}).join("")}</div>`}else if(cls){const students=cls.students.filter(s=>FX.feeStatus==="all"||(FX.feeStatus==="due"?dueOf(s.adm)>0:FX.feeStatus==="paid"?paidOf(s.adm)>0&&dueOf(s.adm)===0:!0));body=`<div class="flex items-center justify-between gap-2"><div class="es-tabs"><button type="button" class="es-tab ${FX.feeStatus==="all"?"es-tab--on":""}" onclick="FX.feeStatus='all';render()">All</button><button type="button" class="es-tab ${FX.feeStatus==="paid"?"es-tab--on":""}" onclick="FX.feeStatus='paid';render()">Paid</button><button type="button" class="es-tab ${FX.feeStatus==="due"?"es-tab--on":""}" onclick="FX.feeStatus='due';render()">Due</button></div><button type="button" class="es-chip" onclick="fxOpenBaseFees('${h(cls.key)}')">Base fees</button></div><section class="es-card p-4">${students.map(s=>{const d=dueOf(s.adm),p=paidOf(s.adm),status=d&&p?"Partial":d?"Due":p?"Paid":"No fees";return`<div class="es-row"><span class="es-row__icon"><i data-lucide="user-round" class="w-5 h-5"></i></span><div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(s.name)}</p><p class="es-row__sub tabular-nums">ADM ${h(s.adm)} &bull; Paid ${formatInr(p)} &bull; Due ${formatInr(d)}</p></div><span class="es-badge ${d?"es-badge--warn":""}">${status}</span>${d>0?`<button type="button" class="es-chip es-chip--solid" onclick="fxOpenPayAmountModal('${h(s.adm)}')">Pay</button>`:""}<button type="button" class="es-chip" onclick="FX.feeAdm='${h(s.adm)}';render()">Months</button></div>`}).join("")||'<p class="es-empty">No students match this fee status.</p>'}</section>`}else{const pending=serviceData.fees.filter(f=>!f.paid).reduce((s,f)=>s+Number(f.amount),0);body=`<div class="es-tiles">${classes.map(c=>esTile({title:h(c.label),meta:`${c.students.length} students`,icon:"school",tone:["teal","blue","yellow","purple"][c.label.length%4],onclick:`fxSelectFeeClass('${h(c.key)}')`})).join("")||'<p class="es-empty">No classes yet.</p>'}</div>
      <div class="flex items-center justify-between gap-2"><p class="text-[12px] font-bold text-[color:var(--es-ink-soft)]">Unpaid: ${formatInr(pending)}</p><div class="flex gap-2"><button type="button" onclick="fxOpenReceiptSettings()" class="es-chip">Receipt setup</button><button onclick="exportServiceFees()" class="es-chip">Export ledger</button></div></div>`}return`<div class="space-y-4 animate-in">${crumb}${fxHero(FX.feeHistory?"Fee Transactions":stu?h(stu.name):"Class-wise Fees",FX.feeHistory?"Recent receipts and full payment history":stu?`${h(cls.label)} &bull; ADM ${h(stu.adm)}`:cls?"Choose a student":"Choose a class","wallet")}${body}</div>`}function fxFeeMonthsForStudent(student,fees){const joined=typeof student.doj=="string"&&/^\d{4}-\d{2}-\d{2}$/.test(student.doj)?student.doj.slice(0,7):"";if(!joined)return[...new Set(fees.map(f=>f.month))].sort();const[year,month]=joined.split("-").map(Number),scheduleMonths=Array.from({length:12},(_,index)=>{const date=new Date(year,month-1+index,1);return fxMonthKey(date.getFullYear(),date.getMonth())});return[...new Set([...scheduleMonths,...fees.map(fee=>fee.month)])].sort()}function fxOpenBaseFees(classId){const rows=(serviceData.baseFees?.[classId]||[{category:"Admission Fees",amount:""},{category:"Tuition Fees",amount:""}]).map(item=>`<tr class="fee-line border-b border-slate-100"><td class="py-2 pr-2"><input aria-label="Fee item name" name="category" value="${h(item.category)}" maxlength="80" class="fx-input"></td><td class="py-2"><input aria-label="Fee amount" name="amount" type="number" min="1" max="10000000" value="${h(item.amount)}" class="fx-input"></td></tr>`).join("");openModal(`<form onsubmit="fxSaveBaseFees(event,'${h(classId)}')" class="p-5 flex flex-col gap-3 overflow-y-auto"><h3 class="text-base font-extrabold">Default fee plan</h3><p class="text-xs text-[color:var(--es-ink-soft)]">Admission is billed only in the joining month. Other items recur monthly for 12 months, through the month before the joining month next year.</p><table class="w-full text-left text-xs"><thead><tr><th class="pb-1">Fee item</th><th class="pb-1">Amount (INR)</th></tr></thead><tbody id="base-fee-lines">${rows}</tbody></table><button type="button" class="es-chip self-start" onclick="fxAddBaseFeeRow()">+ Add a fee item</button><div class="flex gap-2"><button class="fx-btn flex-1" type="submit">Save and apply to class</button><button type="button" class="fx-btn fx-btn--ghost" onclick="closeModal()">Cancel</button></div></form>`)}function fxAddBaseFeeRow(){const tbody=document.getElementById("base-fee-lines");if(!tbody)return;const row=document.createElement("tr");row.className="fee-line border-b border-slate-100",row.innerHTML='<td class="py-2 pr-2"><input aria-label="Fee item name" name="category" maxlength="80" placeholder="Other charges" class="fx-input"></td><td class="py-2"><input aria-label="Fee amount" name="amount" type="number" min="1" max="10000000" placeholder="0" class="fx-input"></td>',tbody.appendChild(row)}async function fxSaveBaseFees(event,classId){event.preventDefault();const items=[...event.currentTarget.querySelectorAll(".fee-line")].map(row=>({category:row.querySelector('[name="category"]').value.trim(),amount:Number(row.querySelector('[name="amount"]').value)})).filter(item=>item.category&&item.amount>0);if(!items.length){showToast("Enter at least one fee item.","error");return}try{const response=await fetch("/api/portal-services",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"set-base-fees",classId,items})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to save default fees.");await loadServices(),typeof syncPortalRealtime=="function"&&syncPortalRealtime().catch(()=>{}),closeModal(),render(),showToast("Default fees saved and applied to the class.","success")}catch(error){showToast(error.message,"error")}}function exportServiceFees(classId){const classes=fxServiceClasses();if(!classId){openModal(`<div class="p-5 space-y-3"><h3 class="text-base font-extrabold">Export fee ledger</h3><p class="text-xs text-[color:var(--es-ink-soft)]">Choose a class to download its joining-month fee status ledger.</p><div class="space-y-2">${classes.map(c=>`<button type="button" class="es-row w-full text-left" onclick="exportServiceFees('${h(c.key)}')">${h(c.label)} <i data-lucide="download" class="ml-auto h-4 w-4"></i></button>`).join("")||'<p class="es-empty">No classes available.</p>'}</div><button type="button" class="fx-btn fx-btn--ghost w-full" onclick="closeModal()">Cancel</button></div>`);return}const cls=classes.find(item=>item.key===classId);if(!cls)return;const teacher=state.db.teachers.find(item=>item.schoolId===state.session.schoolId&&item.assignedClassId===classId),months=[...new Set(cls.students.flatMap(student=>fxFeeMonthsForStudent(student,[])))].sort(),cell=value=>{let str=String(value??"");return/^[\t\r ]*[=+@-]/.test(str)&&(str="'"+str),'"'+str.replace(/"/g,'""')+'"'},rows=[[`Class: ${cls.label}`,`Incharge: ${teacher?.name||"Not assigned"}`,`Downloaded: ${new Date().toLocaleDateString("en-IN")}`],["Admission number","Student name",...months.map(month=>`${month} (Paid/Unpaid)`)],...cls.students.map(student=>[student.adm,student.name,...months.map(month=>{if(!fxFeeMonthsForStudent(student,[]).includes(month))return"\u2014";const entries=serviceData.fees.filter(fee=>fee.studentAdm===student.adm&&fee.month===month),expected=(serviceData.baseFees?.[classId]||[]).filter(item=>month===fxFeeMonthsForStudent(student,[])[0]||!/admission/i.test(item.category));return entries.length?entries.every(fee=>fee.paid)?"Paid":"Unpaid":expected.length?"Unpaid":"No charge"})])],url=URL.createObjectURL(new Blob([rows.map(row=>row.map(cell).join(",")).join(`\r
`)],{type:"text/csv;charset=utf-8"})),link=document.createElement("a");link.href=url,link.download=`fee-ledger-class-${String(cls.label).replace(/[^a-z0-9-]/gi,"-")}.csv`,link.click(),setTimeout(()=>URL.revokeObjectURL(url),1e3),closeModal()}function fxOpenReceiptSettings(){const assets=serviceData.receiptAssets||{};openModal(`<form onsubmit="fxSaveReceiptSettings(event)" class="p-5 flex flex-col gap-3 overflow-y-auto"><h3 class="text-base font-extrabold">Receipt letterhead & signatures</h3><p class="text-xs text-[color:var(--es-ink-soft)]">Upload the school letterhead for the top of the document and principal/accountant signatures for the bottom (PNG, JPG, or JPEG).</p>${[["letterheadUrl","School letterhead"],["principalSignatureUrl","Principal signature"],["accountantSignatureUrl","Accountant signature"]].map(([key,label])=>`<label class="fx-label">${label}${assets[key]?`<img src="${h(assets[key])}" alt="Current ${label.toLowerCase()}" class="mt-2 h-14 max-w-full object-contain">`:""}<input type="file" name="${key}" accept=".png,.jpg,.jpeg,image/png,image/jpeg" class="fx-input mt-2"></label>`).join("")}<div class="flex flex-col gap-2"><button class="fx-btn w-full" type="submit">Save receipt assets</button><button type="button" class="es-chip justify-center" onclick="fxDownloadSampleReceipt()">Download sample receipt</button><button type="button" class="fx-btn fx-btn--ghost" onclick="closeModal()">Cancel</button></div></form>`)}async function fxSaveReceiptSettings(event){event.preventDefault();const form=event.currentTarget,assets={...serviceData.receiptAssets||{}};try{for(const key of["letterheadUrl","principalSignatureUrl","accountantSignatureUrl"]){const file=form.elements[key].files[0];file&&(assets[key]=(await fxUpload([file]))[0].url)}const response=await fetch("/api/portal-services",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"set-receipt-assets",assets})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to save receipt settings.");await loadServices(),closeModal(),render(),showToast("Receipt assets saved.","success")}catch(error){showToast(error.message,"error")}}function fxReceiptTransactions(query=""){const normalized=query.trim().toUpperCase(),groups=new Map;return(serviceData.fees||[]).filter(fee=>fee.paid&&fee.receiptNo).forEach(fee=>{if(normalized&&!String(fee.receiptNo).toUpperCase().includes(normalized))return;const group=groups.get(fee.receiptNo)||{receiptNo:fee.receiptNo,fees:[],amount:0,studentAdm:fee.studentAdm,month:fee.month,paidAt:fee.paidAt,paidBy:fee.paidBy};group.fees.push(fee),group.amount+=Number(fee.amount)||0,String(fee.paidAt||"")>String(group.paidAt||"")&&(group.paidAt=fee.paidAt),groups.set(fee.receiptNo,group)}),[...groups.values()].sort((a,b)=>String(b.paidAt||"").localeCompare(String(a.paidAt||"")))}function fxReceiptSearchRows(query=""){const transactions=fxReceiptTransactions(query).slice(0,30);return transactions.length?transactions.map(item=>`<button type="button" class="es-row w-full text-left" onclick="fxShowVerifiedReceipt('${h(item.receiptNo)}')"><span class="es-row__icon"><i data-lucide="receipt-text" class="w-5 h-5"></i></span><span class="min-w-0 flex-1"><strong class="es-row__title block truncate">${h(serviceStudentName(item.studentAdm))} \xB7 ${h(item.receiptNo)}</strong><span class="es-row__sub block truncate">${h(item.month)} \xB7 ${formatInr(item.amount)}</span></span><span class="es-badge">Paid</span></button>`).join(""):'<p class="es-empty">No paid receipt matches that number.</p>'}function fxRefreshReceiptSearch(input,targetId){const target=document.getElementById(targetId);target&&(target.innerHTML=fxReceiptSearchRows(input.value))}function fxReceiptSearchMarkup(targetId){return`<form onsubmit="event.preventDefault();fxRefreshReceiptSearch(this.querySelector('input'),'${targetId}')" class="flex gap-2"><label class="sr-only" for="${targetId}-query">Receipt number</label><input id="${targetId}-query" name="receiptNumber" maxlength="80" autocomplete="off" placeholder="Enter receipt number" value="${h(FX.receiptSearch)}" oninput="FX.receiptSearch=this.value;fxRefreshReceiptSearch(this,'${targetId}')" class="fx-input min-w-0 flex-1"><button class="es-chip" type="submit">Search</button></form><div id="${targetId}" class="space-y-1">${fxReceiptSearchRows(FX.receiptSearch)}</div>`}function fxOpenReceiptVerification(){FX.receiptSearch="",openModal(`<div class="p-5 flex flex-col gap-3 overflow-y-auto"><div><h2 class="text-base font-extrabold">Verify fee receipt</h2><p class="text-xs text-[color:var(--es-ink-soft)]">Search paid receipts visible to your account.</p></div>${fxReceiptSearchMarkup("receipt-verify-results")}<button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Close</button></div>`)}function fxShowVerifiedReceipt(receiptNo){const transaction=fxReceiptTransactions().find(item=>item.receiptNo===receiptNo);if(!transaction)return fxAlert("Receipt not found","That number is not a paid receipt visible to your account. Check the number and try again.");const student=(serviceData.students||[]).find(item=>item.adm===transaction.studentAdm)||fxStudentOf(transaction.studentAdm)||{},paidAt=transaction.paidAt?new Date(transaction.paidAt).toLocaleString("en-IN"):"Recorded payment",rows=transaction.fees.map(fee=>`<div class="es-row"><span class="min-w-0 flex-1"><strong class="es-row__title block">${h(fee.label)}</strong><span class="es-row__sub">${h(fee.month)} \xB7 ${h(fee.paidBy||transaction.paidBy||"Accountant")}</span></span><span class="es-badge">${formatInr(fee.amount)}</span></div>`).join("");openModal(`<div class="p-5 flex flex-col gap-3 overflow-y-auto"><div class="flex items-start justify-between gap-3"><div><h2 class="text-base font-extrabold">Receipt verified</h2><p class="text-xs text-[color:var(--es-ink-soft)]">${h(transaction.receiptNo)}</p></div><span class="es-badge">Paid</span></div><section class="es-card p-3"><p class="es-row__title">${h(student.name||serviceStudentName(transaction.studentAdm))}</p><p class="es-row__sub">Admission ${h(transaction.studentAdm)} \xB7 ${h(student.studentClass||"")}</p><p class="es-row__sub">Paid ${h(paidAt)}</p><p class="es-row__sub">Received by ${h(transaction.paidBy||"Accountant")}</p></section><section class="es-card p-3">${rows}<div class="es-row"><strong class="flex-1">Total paid</strong><strong>${formatInr(transaction.amount)}</strong></div></section><button type="button" onclick="fxOpenReceiptVerification()" class="es-chip justify-center">Verify another receipt</button><button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Close</button></div>`)}function renderReceiptVerificationPage(){const principal=state.session.role==="principal";return`<div class="space-y-4 animate-in">${fxBack(principal?"Principal Dashboard":"Accountant Dashboard")}${fxHero("Verify fee receipt",principal?"Search receipts across your school":"Look up a receipt number and confirm payment details","badge-check")}<section class="es-card p-4 flex flex-col gap-3"><p class="text-xs text-[color:var(--es-ink-soft)]">Only recorded paid transactions have receipt numbers. Teacher searches are limited to their assigned class.</p>${fxReceiptSearchMarkup("receipt-page-results")}</section></div>`}function renderReceiptTools(){return`<div class="space-y-4 animate-in">${fxBack("Accountant Dashboard")}${fxHero("Receipt setup & verification","Upload authorized signatures, preview the sample, and confirm paid receipts","receipt-text")}<section class="es-card p-4 flex flex-col gap-3"><h2 class="text-sm font-extrabold">Receipt branding</h2><p class="text-xs text-[color:var(--es-ink-soft)]">The letterhead appears at the top of receipts. Principal and accountant signatures appear at the bottom.</p><button type="button" class="fx-btn" onclick="fxOpenReceiptSettings()">Manage receipt assets</button></section><section class="es-card p-4 flex flex-col gap-3"><h2 class="text-sm font-extrabold">Verify a payment</h2><p class="text-xs text-[color:var(--es-ink-soft)]">Search by the receipt number issued when the accountant records a payment.</p>${fxReceiptSearchMarkup("receipt-tools-results")}</section></div>`}let fxJsPdfPromise=null;function fxLoadJsPdf(){return window.jspdf&&window.jspdf.jsPDF?Promise.resolve(window.jspdf):(fxJsPdfPromise||(fxJsPdfPromise=new Promise((resolve,reject)=>{const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js",script.crossOrigin="anonymous",script.onload=()=>window.jspdf&&window.jspdf.jsPDF?resolve(window.jspdf):reject(new Error("PDF generator unavailable.")),script.onerror=()=>{fxJsPdfPromise=null,reject(new Error("PDF generator unavailable."))},document.head.appendChild(script)})),fxJsPdfPromise)}async function fxDownloadSampleReceipt(){const pdfLib=await fxLoadJsPdf().catch(()=>null);if(!pdfLib)return showToast("Receipt PDF tools are unavailable. Please reload and try again.","error");const assets=serviceData.receiptAssets||{},[letterhead,principalSignature,accountantSignature]=await Promise.all([fxReceiptImage(assets.letterheadUrl),fxReceiptImage(assets.principalSignatureUrl),fxReceiptImage(assets.accountantSignatureUrl)]),doc=new pdfLib.jsPDF({unit:"pt",format:"a4"}),line=(value,x,y,size=10,style="normal")=>{doc.setFont("helvetica",style),doc.setFontSize(size),doc.text(String(value),x,y)};letterhead?doc.addImage(letterhead.data,letterhead.format,40,18,515,58):(doc.setFillColor(21,94,99),doc.rect(0,0,595,78,"F"),doc.setTextColor(255,255,255),line(fxSchool().name||"School",40,43,20,"bold")),doc.setTextColor(30,41,59),line("SAMPLE FEE RECEIPT \u2014 NOT A PAYMENT",40,94,12,"bold"),doc.setDrawColor(200,220,222),doc.line(40,176,555,176),line("Receipt No: SAMPLE-ONLY",40,199),line("Student: Sample Student",40,220,11,"bold"),line("Admission no: SAMPLE-001",300,220),line("Fee month: January 2026",40,240),[["Principal",principalSignature,fxSchool().principalName||"Principal"],["Accountant",accountantSignature,state.session.displayName||"Accountant"]].forEach(([label,image,name],index)=>{const x=80+index*300;line(label,x,670,9,"bold"),image&&doc.addImage(image.data,image.format,x,626,110,34),line(String(name).slice(0,24),x,688,8)}),line("Particulars",40,275,10,"bold"),line("Status",380,275,10,"bold"),line("Amount (INR)",555,275,10,"bold"),doc.line(40,283,555,283),line("Tuition fee",40,304),line("Paid",380,304),doc.text("5,000",555,304,{align:"right"}),doc.line(40,320,555,320),line("Total",40,342,11,"bold"),doc.text("INR 5,000",555,342,{align:"right"}),line("Sample preview only. This document is not proof of payment.",40,390,9),doc.save("sample-fee-receipt.pdf")}function fxAddFeeRow(){const tbody=document.getElementById("fee-lines");if(!tbody)return;const row=document.createElement("tr");row.className="fee-line border-b border-slate-100",row.innerHTML='<td class="py-2 pr-2"><input aria-label="Fee item name" name="category" maxlength="80" placeholder="Other fee" class="fx-input"></td><td class="py-2"><input aria-label="Fee amount" name="amount" type="number" min="0" max="10000000" placeholder="0" class="fx-input"></td>',tbody.appendChild(row)}function fxOpenCharges(month,studentAdmOverride=""){const targetAdm=studentAdmOverride||FX.feeAdm||FX.activeFeeSlip?.adm||"";targetAdm&&(FX.feeAdm=targetAdm);const returnSlip=FX.activeFeeSlip?{...FX.activeFeeSlip}:null;FX.returnFeeSlip=returnSlip;const rows=["Admission Fees","Tuition Fees","Smart Class Fees","Van Fees"].map(cat=>`<tr class="fee-line border-b border-slate-100"><td class="py-2 pr-2"><input aria-label="Fee item name" name="category" value="${cat}" maxlength="80" class="fx-input"></td><td class="py-2"><input aria-label="Fee amount" name="amount" type="number" min="0" max="10000000" placeholder="0" class="fx-input"></td></tr>`).join("");openModal(`<form onsubmit="fxSaveCharges(event,'${h(month)}')" class="p-5 flex flex-col gap-3 overflow-y-auto"><h3 class="text-base font-extrabold">Charges for ${MONTHS[Number(month.slice(5))-1]} ${month.slice(0,4)}</h3><p class="text-xs text-[color:var(--es-ink-soft)]">Enter amounts for the fee items; leave unused rows blank.</p>
    <table class="w-full text-left text-xs"><thead><tr><th class="pb-1">Fee item</th><th class="pb-1">Amount (INR)</th></tr></thead><tbody id="fee-lines">${rows}</tbody></table><button type="button" class="es-chip self-start" onclick="fxAddFeeRow()">+ Add a row</button>
    <div class="flex gap-2"><button class="fx-btn flex-1" type="submit">Add charges</button><button type="button" class="fx-btn fx-btn--ghost" onclick="fxCancelReturningSlip()">Cancel</button></div></form>`,!!returnSlip)}function fxCancelReturningSlip(){const ret=FX.returnFeeSlip;FX.returnFeeSlip=null,ret?fxOpenFullScreenFeeSlip(ret.adm,ret.monthKey,{mode:ret.mode,skipHistory:!0}):closeModal()}async function fxSaveCharges(event,month){event.preventDefault();const f=event.currentTarget,posts=[],targetAdm=FX.feeAdm||FX.returnFeeSlip?.adm||"";if(f.querySelectorAll(".fee-line").forEach(row=>{const cat=row.querySelector('[name="category"]').value.trim(),amount=Math.round(Number(row.querySelector('[name="amount"]').value));cat&&amount>0&&posts.push({action:"add-fee",studentAdm:targetAdm,month,category:cat.slice(0,40),label:cat,amount})}),!posts.length){showToast("Enter at least one amount.","error");return}const ret=FX.returnFeeSlip;FX.returnFeeSlip=null;try{for(const body of posts){const response=await fetch("/api/portal-services",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});if(!response.ok)throw new Error((await response.json().catch(()=>({}))).error||"Unable to add charge.")}FX.feeOpen=month,await loadServices(),closeModal(),render(),showToast("Charges added.","success"),ret&&fxOpenFullScreenFeeSlip(ret.adm,ret.monthKey,{mode:ret.mode})}catch(error){showToast(error.message,"error")}}async function fxPayMonth(month,studentAdmOverride=""){const targetAdm=studentAdmOverride||FX.feeAdm||FX.activeFeeSlip?.adm||"",activeSlip=FX.activeFeeSlip?{...FX.activeFeeSlip}:null;try{FX.feeOpen=month,await serviceAction({action:"pay-month",studentAdm:targetAdm,month}),showToast("Month marked as paid. Receipt is ready.","success"),activeSlip&&fxOpenFullScreenFeeSlip(activeSlip.adm,activeSlip.monthKey,{mode:activeSlip.mode,skipHistory:!0})}catch(error){showToast(error.message,"error")}}function fxOpenPayAmountModal(adm,month=""){const unpaid=(serviceData.fees||[]).filter(f=>f.studentAdm===adm&&!f.paid&&(!month||f.month===month)),totalDue=fxMonthTotal(unpaid);if(!totalDue){showToast("No pending dues found for this selection.","info");return}const returnSlip=FX.activeFeeSlip?{...FX.activeFeeSlip}:null;FX.returnFeeSlip=returnSlip;const stuName=serviceStudentName(adm),monthLabel=month&&/^\d{4}-\d{2}$/.test(month)?`${MONTHS[Number(month.slice(5))-1]} ${month.slice(0,4)}`:"Oldest pending months first";openModal(`<form onsubmit="fxSubmitPayAmount(event,'${h(adm)}','${h(month)}')" class="p-5 flex flex-col gap-3 overflow-y-auto">
    <div class="flex items-center justify-between gap-2"><h3 class="text-base font-extrabold">Record Fee Payment</h3><button type="button" onclick="fxCancelReturningSlip()" class="p-1.5 rounded-xl bg-slate-100 text-slate-600"><i data-lucide="x" class="w-4 h-4"></i></button></div>
    <p class="text-xs text-[color:var(--es-ink-soft)]">${h(stuName)} &bull; ${h(monthLabel)}</p>
    <div class="rounded-2xl bg-slate-50 border border-slate-100 p-3 flex items-center justify-between text-xs"><span class="text-slate-600 font-semibold">Pending Balance</span><strong class="text-rose-700 font-extrabold tabular-nums">${formatInr(totalDue)}</strong></div>
    <label class="fx-label">Amount Paid (INR)<input name="amount" type="number" min="1" max="${totalDue}" step="1" required value="${totalDue}" class="fx-input mt-1 tabular-nums"></label>
    <p class="text-[11px] text-[color:var(--es-ink-soft)]">Enter full or partial amount. Student fee status, balance, and official receipt update automatically.</p>
    <div class="flex gap-2"><button class="fx-btn flex-1" type="submit">Record Payment</button><button type="button" class="fx-btn fx-btn--ghost" onclick="fxCancelReturningSlip()">Cancel</button></div>
  </form>`,!!returnSlip)}async function fxSubmitPayAmount(event,adm,month){event.preventDefault();const amount=Math.round(Number(event.currentTarget.amount.value));if(!Number.isSafeInteger(amount)||amount<1){showToast("Enter a valid amount.","error");return}const ret=FX.returnFeeSlip;FX.returnFeeSlip=null;try{month&&(FX.feeOpen=month),await serviceAction({action:"pay-amount",studentAdm:adm,amount,...month?{month}:{}}),closeModal(),showToast(`Payment of ${formatInr(amount)} recorded and synced.`,"success"),ret&&fxOpenFullScreenFeeSlip(ret.adm,ret.monthKey,{mode:ret.mode})}catch(error){showToast(error.message,"error")}}async function fxSlipToggleFeeItem(id,nextPaid){const activeSlip=FX.activeFeeSlip?{...FX.activeFeeSlip}:null;try{await serviceAction({action:"set-paid",id,paid:!!nextPaid}),activeSlip&&fxOpenFullScreenFeeSlip(activeSlip.adm,activeSlip.monthKey,{mode:activeSlip.mode,skipHistory:!0})}catch(error){showToast(error.message,"error")}}async function fxSlipDeleteFeeItem(id){const activeSlip=FX.activeFeeSlip?{...FX.activeFeeSlip}:null;try{await serviceAction({action:"delete-fee",id}),showToast("Fee removed.","success"),activeSlip&&fxOpenFullScreenFeeSlip(activeSlip.adm,activeSlip.monthKey,{mode:activeSlip.mode,skipHistory:!0})}catch(error){showToast(error.message,"error")}}function fxToggleStudentFeeMonth(key,currentlyOpen){const isClosing=typeof currentlyOpen=="boolean"?currentlyOpen:FX.studentFeeOpen===key;FX.studentFeeOpen=isClosing?"__none":key,render(),isClosing||requestAnimationFrame(()=>fxScrollFeeCardIntoView(`[data-student-fee-month="${String(key).replace(/"/g,'\\"')}"]`))}function fxFormatFeeMonthLabel(monthKey){const match=/^(\d{4})-(\d{2})$/.exec(String(monthKey||""));return match?new Date(Number(match[1]),Number(match[2])-1).toLocaleDateString("en-IN",{month:"long",year:"numeric"}):monthKey==="undated"?"Date not specified":String(monthKey||"")}function fxOpenFullScreenFeeSlip(adm,monthKey,opts={}){const root=document.getElementById("modal-root");if(!root)return;const effectiveRole=state.session?.inspectedProfile?.role||state.session?.role,isAccountant=opts.mode==="accountant"||opts.mode!=="student"&&(effectiveRole==="accountant"||effectiveRole==="principal"&&!state.session?.inspectedStudentAdm),mode=isAccountant?"accountant":"student",school=fxSchool(),stu=fxStudentOf(adm)||(serviceData.students||[]).find(s=>s.adm===adm)||{adm,name:serviceStudentName(adm)||adm},allStuFees=(serviceData.fees||[]).filter(fee=>fee.studentAdm===adm),allMonths=isAccountant?fxFeeMonthsForStudent(stu,allStuFees):[...new Set(allStuFees.map(f=>String(f.month||"undated")))].sort();!allMonths.includes(monthKey)&&monthKey&&allMonths.push(monthKey),allMonths.sort();const monthIdx=allMonths.indexOf(monthKey),prevMonth=monthIdx>0?allMonths[monthIdx-1]:null,nextMonth=monthIdx>=0&&monthIdx<allMonths.length-1?allMonths[monthIdx+1]:null,fees=allStuFees.filter(fee=>String(fee.month||"undated")===String(monthKey)),dueItems=fees.filter(f=>!f.paid),paidItems=fees.filter(f=>f.paid),total=fxMonthTotal(fees),paidTotal=fxMonthTotal(paidItems),dueTotal=fxMonthTotal(dueItems),hasCharges=fees.length>0,isPaid=hasCharges&&dueTotal===0,isPartial=hasCharges&&paidTotal>0&&dueTotal>0,firstPaid=[...paidItems].sort((a,b)=>String(b.paidAt||"").localeCompare(String(a.paidAt||"")))[0]||{},receiptNo=firstPaid.receiptNo||(hasCharges?`BILL-${adm}-${monthKey}`:`SLIP-${adm}-${monthKey}`),paidDate=firstPaid.paidAt?new Date(firstPaid.paidAt).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):hasCharges?"Payment Pending":"Not Billed",monthLabel=fxFormatFeeMonthLabel(monthKey),assets=serviceData.receiptAssets||{},sp=extras.schoolPaymentInfo||extras.secureFolderSummary||{},canStudentPay=!isAccountant&&dueTotal>0&&state.session?.role==="student"&&!state.session?.inspectedStudentAdm&&!state.session?.inspectedProfile,statusText=hasCharges?isPaid?"PAID IN FULL":isPartial?"PARTIAL PAYMENT":"PAYMENT DUE":"NO CHARGES",statusPillCls=hasCharges?isPaid?"bg-emerald-50 text-emerald-700 border-emerald-200":isPartial?"bg-amber-50 text-amber-800 border-amber-200":"bg-rose-50 text-rose-700 border-rose-200":"bg-slate-100 text-slate-600 border-slate-200",stampBorderCls=hasCharges?isPaid?"border-emerald-600 text-emerald-700 bg-emerald-50/70":isPartial?"border-amber-500 text-amber-700 bg-amber-50/70":"border-rose-500 text-rose-700 bg-rose-50/70":"border-slate-300 text-slate-400";!opts.skipHistory&&!FX.activeFeeSlip&&typeof fxPushOverlayHistory=="function"&&fxPushOverlayHistory("modal"),FX.activeFeeSlip={adm,monthKey,mode},isAccountant&&(FX.feeAdm=adm),root.className="fixed inset-0 z-50 flex flex-col bg-slate-950",root.innerHTML=`<div class="flex flex-col h-[100dvh] max-h-[100dvh] w-full overflow-hidden" role="dialog" aria-modal="true" aria-label="Full-screen monthly fee slip">
    <!-- Top Photo-Viewer Style Bar -->
    <header class="shrink-0 bg-slate-900/95 text-white border-b border-white/10 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
      <button type="button" onclick="closeModal()" aria-label="Close fee slip" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-extrabold transition shrink-0">
        <i data-lucide="x" class="w-4 h-4"></i>
        <span>Close</span>
      </button>
      <div class="min-w-0 flex-1 flex items-center justify-center gap-1.5 sm:gap-2">
        <button type="button" ${prevMonth?`onclick="fxOpenFullScreenFeeSlip('${h(adm)}','${h(prevMonth)}',{mode:'${mode}',skipHistory:true})"`:"disabled"} aria-label="Previous month" class="p-2 rounded-xl ${prevMonth?"bg-white/10 hover:bg-white/20 text-white":"bg-white/5 text-white/30 cursor-not-allowed"} transition shrink-0">
          <i data-lucide="chevron-left" class="w-4 h-4"></i>
        </button>
        <div class="min-w-0 text-center px-1">
          <p class="text-xs sm:text-sm font-extrabold text-white truncate">${h(monthLabel)}</p>
          <p class="text-[10.5px] text-slate-300 truncate">${h(stu.name)} &bull; ADM ${h(adm)}</p>
        </div>
        <button type="button" ${nextMonth?`onclick="fxOpenFullScreenFeeSlip('${h(adm)}','${h(nextMonth)}',{mode:'${mode}',skipHistory:true})"`:"disabled"} aria-label="Next month" class="p-2 rounded-xl ${nextMonth?"bg-white/10 hover:bg-white/20 text-white":"bg-white/5 text-white/30 cursor-not-allowed"} transition shrink-0">
          <i data-lucide="chevron-right" class="w-4 h-4"></i>
        </button>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <div class="hidden sm:flex items-center rounded-xl bg-white/10 border border-white/10 p-0.5">
          <button type="button" data-slip-zoom="-0.2" aria-label="Zoom out slip" class="px-2.5 py-1.5 rounded-lg hover:bg-white/15 text-xs font-extrabold text-white">&minus;</button>
          <span data-slip-zoom-label class="px-1.5 text-[11px] font-bold text-slate-200 tabular-nums">100%</span>
          <button type="button" data-slip-zoom="0.2" aria-label="Zoom in slip" class="px-2.5 py-1.5 rounded-lg hover:bg-white/15 text-xs font-extrabold text-white">+</button>
        </div>
        ${hasCharges?`<button type="button" onclick="fxDownloadReceipt('${h(adm)}','${h(monthKey)}')" class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-extrabold transition">
          <i data-lucide="download" class="w-3.5 h-3.5"></i>
          <span class="hidden sm:inline">PDF</span>
        </button>`:""}
      </div>
    </header>

    <!-- Full-Screen Scrollable Slip Viewport (Photo-Scroll Style) -->
    <div id="fee-slip-scroll-viewport" class="flex-1 min-h-0 overflow-auto overscroll-contain p-3 sm:p-6" style="touch-action:pan-x pan-y;-webkit-overflow-scrolling:touch;">
      <div data-slip-sizer class="mx-auto w-full max-w-[780px] pb-6">
        <article data-slip-sheet class="w-full bg-white text-slate-900 rounded-2xl shadow-2xl border border-slate-200 overflow-hidden" style="transform-origin:top left;">
          <!-- Letterhead / Official School Banner -->
          ${assets.letterheadUrl?`<div class="bg-white border-b-2 border-[#0e4f57] p-4 sm:p-6 flex flex-col items-center">
                <img src="${h(assets.letterheadUrl)}" alt="${h(school.name||"School")} letterhead" class="w-full max-h-28 object-contain">
                <p class="mt-2 text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#0e4f57]">${isPaid?"Official Monthly Fee Receipt":"Monthly Fee Slip"}</p>
              </div>`:`<div class="bg-gradient-to-r from-[#0a3c42] via-[#0e4f57] to-[#146f73] text-white px-5 sm:px-7 py-5 flex items-center justify-between gap-4">
                <div class="flex items-center gap-3.5 min-w-0">
                  <div class="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center text-lg font-extrabold shrink-0">${h((school.name||"S").slice(0,1).toUpperCase())}</div>
                  <div class="min-w-0">
                    <h2 class="text-base sm:text-xl font-extrabold tracking-tight truncate">${h(school.name||"School")}</h2>
                    <p class="text-[11px] text-teal-100/90 mt-0.5">School ID: <strong class="font-mono text-white">${h(school.id||state.session?.schoolId||"")}</strong></p>
                  </div>
                </div>
                <div class="text-right shrink-0">
                  <span class="inline-block px-3 py-1 rounded-lg bg-white/15 border border-white/25 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-white">${isPaid?"Fee Receipt":"Fee Slip"}</span>
                </div>
              </div>`}

          <!-- Receipt Number & Status Row -->
          <div class="px-5 sm:px-7 py-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Slip / Receipt No</p>
              <p class="text-sm sm:text-base font-mono font-extrabold text-slate-900 mt-0.5">${h(receiptNo)}</p>
            </div>
            <div class="text-center">
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Billing Month</p>
              <p class="text-sm sm:text-base font-extrabold text-[#0e4f57] mt-0.5">${h(monthLabel)}</p>
            </div>
            <div class="text-right">
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-[11px] font-extrabold uppercase tracking-wider ${statusPillCls}">${statusText}</span>
            </div>
          </div>

          <!-- Student & Billing Metadata -->
          <div class="px-5 sm:px-7 py-4 grid grid-cols-2 sm:grid-cols-3 gap-3 border-b border-slate-100 text-xs">
            <div>
              <span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Student Name</span>
              <strong class="block text-sm font-extrabold text-slate-900 mt-0.5">${h(stu.name||adm)}</strong>
            </div>
            <div>
              <span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Admission No</span>
              <strong class="block text-sm font-mono font-extrabold text-slate-900 mt-0.5">ADM ${h(adm)}</strong>
            </div>
            <div>
              <span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Class</span>
              <strong class="block text-sm font-bold text-slate-800 mt-0.5">${h(stu.studentClass||"\u2014")}</strong>
            </div>
            <div>
              <span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Payment Date</span>
              <strong class="block text-xs font-bold text-slate-800 mt-0.5">${h(paidDate)}</strong>
            </div>
            ${firstPaid.paidBy?`<div>
              <span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Received By</span>
              <strong class="block text-xs font-bold text-slate-800 mt-0.5">${h(firstPaid.paidBy)}</strong>
            </div>`:""}
            ${stu.fatherName?`<div>
              <span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Guardian</span>
              <strong class="block text-xs font-bold text-slate-800 mt-0.5">${h(stu.fatherName)}</strong>
            </div>`:""}
          </div>

          <!-- Itemized Prescription of Charges -->
          <div class="px-5 sm:px-7 py-5">
            <div class="flex items-center justify-between mb-3">
              <h3 class="text-xs font-extrabold uppercase tracking-wider text-[#0e4f57]">Particulars &amp; Charge Breakdown</h3>
              <span class="text-[11px] font-bold text-slate-400">${fees.length} item${fees.length===1?"":"s"}</span>
            </div>
            ${hasCharges?`
              <div class="rounded-2xl border border-slate-200 overflow-hidden">
                <div class="grid grid-cols-[1fr_auto] sm:grid-cols-[1fr_auto_auto] gap-2 bg-slate-50 px-4 py-2.5 border-b border-slate-200 text-[10.5px] font-extrabold uppercase tracking-wider text-slate-500">
                  <span>Fee Head</span>
                  <span class="hidden sm:block text-center">Status</span>
                  <span class="text-right">Amount (INR)</span>
                </div>
                <div class="divide-y divide-slate-100">
                  ${fees.map((fee,idx)=>`<div class="px-4 py-3 flex items-center justify-between gap-3 ${idx%2===1?"bg-slate-50/40":"bg-white"}">
                    <div class="flex items-center gap-2.5 min-w-0 flex-1">
                      <span class="w-8 h-8 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0"><i data-lucide="${fxFeeIcon(fxFeeCategory(fee))}" class="w-4 h-4"></i></span>
                      <div class="min-w-0">
                        <p class="text-xs sm:text-sm font-extrabold text-slate-900 truncate">${h(fxFeeCategory(fee))}</p>
                        <p class="text-[11px] text-slate-500 truncate">${h(fee.label)}${fee.receiptNo?` &bull; ${h(fee.receiptNo)}`:""}</p>
                      </div>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                      ${isAccountant?`<button type="button" onclick="fxSlipToggleFeeItem('${h(fee.id)}', ${fee.paid?"false":"true"})" title="Tap to mark ${fee.paid?"due":"paid"}" class="es-badge ${fee.paid?"":"es-badge--warn"} cursor-pointer">${fee.paid?"Paid":"Due"}</button>`:`<span class="es-badge ${fee.paid?"":"es-badge--warn"}">${fee.paid?"Paid":"Due"}</span>`}
                      <strong class="text-xs sm:text-sm font-extrabold text-slate-900 tabular-nums min-w-[70px] text-right">${formatInr(fee.amount)}</strong>
                      ${isAccountant&&!fee.issueId?`<button type="button" onclick="fxSlipDeleteFeeItem('${h(fee.id)}')" aria-label="Remove fee item" title="Remove charge" class="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 transition"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>`:""}
                    </div>
                  </div>`).join("")}
                </div>
              </div>
            `:`<div class="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 py-10 px-4 text-center">
              <i data-lucide="receipt-text" class="w-8 h-8 text-slate-300 mx-auto mb-2"></i>
              <p class="text-sm font-bold text-slate-600">No charges recorded for ${h(monthLabel)}</p>
              <p class="text-xs text-slate-400 mt-1">${isAccountant?"Use Add Charges below to bill this month.":"No fee bill has been added for this month yet."}</p>
            </div>`}

            <!-- Totals & Official Stamp -->
            <div class="mt-5 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-center">
              <div class="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs sm:text-sm">
                <div class="flex items-center justify-between text-slate-600">
                  <span>Total Billed</span>
                  <strong class="font-extrabold text-slate-900 tabular-nums">${formatInr(total)}</strong>
                </div>
                <div class="flex items-center justify-between text-emerald-700">
                  <span>Amount Paid</span>
                  <strong class="font-extrabold tabular-nums">${formatInr(paidTotal)}</strong>
                </div>
                <div class="pt-2 border-t border-slate-200 flex items-center justify-between text-sm sm:text-base font-extrabold">
                  <span class="${dueTotal>0?"text-rose-700":"text-emerald-700"}">${dueTotal>0,"Balance Due"}</span>
                  <span class="tabular-nums ${dueTotal>0?"text-rose-700":"text-emerald-700"}">${formatInr(dueTotal)}</span>
                </div>
              </div>
              <div class="flex justify-center sm:justify-end">
                <div class="px-5 py-2.5 rounded-xl border-2 border-dashed ${stampBorderCls} -rotate-3 text-center select-none">
                  <p class="text-xs sm:text-sm font-black tracking-[0.18em] uppercase">${statusText}</p>
                  <p class="text-[10px] font-bold opacity-80 mt-0.5">${h(monthLabel)}</p>
                </div>
              </div>
            </div>

            ${dueTotal>0&&(sp.paymentQrUrl||sp.upiId)?`
              <div class="mt-5 rounded-2xl border border-teal-200 bg-teal-50/40 p-4 flex items-center gap-4">
                ${sp.paymentQrUrl?`<img src="${h(sp.paymentQrUrl)}" alt="School Payment QR Code" class="w-20 h-20 rounded-xl border border-slate-200 bg-white p-1 object-contain shrink-0">`:""}
                <div class="min-w-0 flex-1 text-xs space-y-1">
                  <p class="text-[10.5px] font-extrabold uppercase tracking-wider text-teal-800">School Payment QR &amp; UPI</p>
                  ${sp.upiId?`<p class="font-mono font-extrabold text-slate-900 break-all">${h(sp.upiId)}</p>`:""}
                  <p class="text-[11px] text-slate-500">Scan QR via any UPI app or tap Pay Now below for instant verified payment.</p>
                </div>
              </div>
            `:""}
          </div>

          <!-- Authorized Signatures Footer -->
          <div class="px-5 sm:px-7 py-5 bg-slate-50/80 border-t border-slate-200">
            <div class="grid grid-cols-2 gap-6 text-center text-[11px] text-slate-600">
              <div>
                ${assets.principalSignatureUrl?`<img src="${h(assets.principalSignatureUrl)}" alt="Principal signature" class="h-12 mx-auto object-contain mb-1">`:'<div class="h-10"></div>'}
                <p class="border-t border-slate-300 pt-1.5 font-extrabold text-slate-800">Principal</p>
                <p class="text-[10px] text-slate-500">${h(school.principalName||"Authorized Signatory")}</p>
              </div>
              <div>
                ${assets.accountantSignatureUrl?`<img src="${h(assets.accountantSignatureUrl)}" alt="Accountant signature" class="h-12 mx-auto object-contain mb-1">`:'<div class="h-10"></div>'}
                <p class="border-t border-slate-300 pt-1.5 font-extrabold text-slate-800">Accountant</p>
                <p class="text-[10px] text-slate-500">${h(firstPaid.paidBy||(isAccountant?state.session?.displayName:"")||"Accounts Office")}</p>
              </div>
            </div>
            <p class="mt-4 text-center text-[10px] text-slate-400">Computer-generated official monthly fee slip &bull; ${h(school.name||"School")}</p>
          </div>
        </article>
      </div>
    </div>

    <!-- Sticky Bottom Action Bar -->
    <footer class="shrink-0 bg-slate-900/95 border-t border-white/10 px-3 sm:px-5 py-3">
      <div class="max-w-[780px] mx-auto flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 sm:hidden">
          <button type="button" data-slip-zoom="-0.2" aria-label="Zoom out slip" class="px-3 py-2 rounded-xl bg-white/10 text-white text-xs font-extrabold">&minus;</button>
          <span data-slip-zoom-label class="px-1 text-[11px] font-bold text-slate-300 tabular-nums">100%</span>
          <button type="button" data-slip-zoom="0.2" aria-label="Zoom in slip" class="px-3 py-2 rounded-xl bg-white/10 text-white text-xs font-extrabold">+</button>
        </div>
        <div class="flex flex-wrap items-center gap-2 ml-auto">
          ${isAccountant?`
            <button type="button" onclick="fxOpenCharges('${h(monthKey)}','${h(adm)}')" class="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition">
              <i data-lucide="plus-circle" class="w-4 h-4"></i>
              <span>Add Charges</span>
            </button>
            ${dueTotal>0?`
              <button type="button" onclick="fxOpenPayAmountModal('${h(adm)}','${h(monthKey)}')" class="px-3.5 py-2.5 rounded-xl bg-sky-500/90 hover:bg-sky-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition">
                <i data-lucide="indian-rupee" class="w-4 h-4"></i>
                <span>Pay Amount</span>
              </button>
              <button type="button" onclick="fxPayMonth('${h(monthKey)}','${h(adm)}')" class="px-3.5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 transition">
                <i data-lucide="check-circle-2" class="w-4 h-4"></i>
                <span>Mark Paid (${formatInr(dueTotal)})</span>
              </button>
            `:""}
            ${hasCharges?`<button type="button" onclick="fxDownloadReceipt('${h(adm)}','${h(monthKey)}')" class="px-3.5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition">
              <i data-lucide="download" class="w-4 h-4"></i>
              <span>Download PDF</span>
            </button>`:""}
          `:`
            ${hasCharges?`<button type="button" onclick="fxDownloadReceipt('${h(adm)}','${h(monthKey)}')" class="px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition">
              <i data-lucide="download" class="w-4 h-4"></i>
              <span>Download Receipt PDF</span>
            </button>`:""}
            ${canStudentPay?`<button type="button" onclick="closeModal();fxOpenStudentPayModal('${h(adm)}','${h(monthKey)}')" class="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 transition">
              <i data-lucide="indian-rupee" class="w-4 h-4"></i>
              <span>Pay ${formatInr(dueTotal)} via Razorpay</span>
            </button>`:isPaid?'<span class="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-xs font-extrabold inline-flex items-center gap-1.5"><i data-lucide="check-circle-2" class="w-4 h-4"></i>Paid in Full</span>':""}
          `}
        </div>
      </div>
    </footer>
  </div>`,refreshLucideIcons();const sheet=root.querySelector("[data-slip-sheet]"),sizer=root.querySelector("[data-slip-sizer]"),labels=root.querySelectorAll("[data-slip-zoom-label]");let zoom=1;const baseWidth=sheet?sheet.getBoundingClientRect().width:0,baseHeight=sheet?sheet.getBoundingClientRect().height:0,applySlipZoom=()=>{!sheet||!sizer||(sheet.style.transform=zoom===1?"":`scale(${zoom})`,zoom>1&&baseWidth>0&&baseHeight>0?(sizer.style.width=`${Math.round(baseWidth*zoom)}px`,sizer.style.minHeight=`${Math.round(baseHeight*zoom)+24}px`,sizer.style.maxWidth="none"):(sizer.style.width="",sizer.style.minHeight="",sizer.style.maxWidth=""),labels.forEach(el=>{el.textContent=`${Math.round(zoom*100)}%`}))};root.querySelectorAll("[data-slip-zoom]").forEach(btn=>{btn.addEventListener("click",()=>{zoom=Math.max(.8,Math.min(2.2,Number((zoom+Number(btn.dataset.slipZoom)).toFixed(2)))),applySlipZoom()})})}function fxOpenStudentReceiptModal(adm,monthKey){monthKey&&(FX.studentFeeOpen=monthKey,render(),requestAnimationFrame(()=>fxScrollFeeCardIntoView(`[data-student-fee-month="${String(monthKey).replace(/"/g,'\\"')}"]`)))}function fxLoadRazorpayScript(){return typeof window.Razorpay=="function"?Promise.resolve():new Promise((resolve,reject)=>{const existing=document.querySelector("script[data-razorpay-checkout]");if(existing){existing.addEventListener("load",()=>resolve(),{once:!0}),existing.addEventListener("error",()=>reject(new Error("Could not load Razorpay Checkout. Check your internet connection.")),{once:!0});return}const script=document.createElement("script");script.src="https://checkout.razorpay.com/v1/checkout.js",script.async=!0,script.setAttribute("data-razorpay-checkout","1"),script.onload=()=>resolve(),script.onerror=()=>reject(new Error("Could not load Razorpay Checkout. Check your internet connection.")),document.head.appendChild(script)})}async function fxOpenStudentPayModal(adm,monthKey){const sp=extras.schoolPaymentInfo||extras.secureFolderSummary||{};if(!sp.onlinePaymentsEnabled){showToast("Online payments are currently turned off by the school. You can download your fee slip instead.","info");return}const unpaid=(serviceData.fees||[]).filter(fee=>fee.studentAdm===adm&&fee.month===monthKey).filter(fee=>!fee.paid),totalDue=fxMonthTotal(unpaid);if(!totalDue){showToast("This month is already paid in full.","info");return}const stu=fxStudentOf(adm)||(serviceData.students||[]).find(s=>s.adm===adm)||{name:adm},match=/^(\d{4})-(\d{2})$/.exec(monthKey),monthLabel=match?new Date(Number(match[1]),Number(match[2])-1).toLocaleDateString("en-IN",{month:"long",year:"numeric"}):monthKey;openModal(`<form onsubmit="fxSubmitStudentFeePayment(event,'${h(adm)}','${h(monthKey)}')" class="p-5 flex flex-col gap-3 overflow-y-auto">
    <div class="flex items-center justify-between pb-2 border-b border-slate-100">
      <div>
        <h3 class="text-base font-extrabold text-slate-900">Pay Monthly Fees (Razorpay)</h3>
        <p class="text-xs text-slate-500 mt-0.5">${h(stu.name)} &bull; ${h(monthLabel)}</p>
      </div>
      <button type="button" onclick="closeModal()" aria-label="Close" class="p-1.5 rounded-xl bg-slate-100 text-slate-600"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <div class="rounded-2xl bg-slate-50 border border-slate-100 p-3 space-y-1.5 text-xs">
      <p class="text-[10.5px] font-extrabold uppercase tracking-wider text-teal-800">Pending Fee Items</p>
      ${unpaid.map(f=>`<div class="flex justify-between text-slate-700"><span>${h(fxFeeCategory(f))} (${h(f.label)})</span><strong class="tabular-nums">${formatInr(f.amount)}</strong></div>`).join("")}
      <div class="pt-2 border-t border-slate-200 flex justify-between text-sm font-extrabold">
        <span>Total Due</span>
        <span class="text-rose-700 tabular-nums">${formatInr(totalDue)}</span>
      </div>
    </div>
    <div>
      <label class="fx-label" for="stu-pay-amount">Amount to Pay (INR)</label>
      <input id="stu-pay-amount" name="amount" type="number" min="1" max="${totalDue}" step="1" required value="${totalDue}" class="fx-input tabular-nums">
    </div>
    ${sp.paymentQrUrl||sp.upiId?`<div class="rounded-2xl border border-slate-200 bg-white p-3 flex items-center gap-3">
      ${sp.paymentQrUrl?`<button type="button" onclick="fxViewImage('${h(sp.paymentQrUrl)}')" class="w-20 h-20 rounded-xl border border-slate-200 bg-slate-50 p-1 shrink-0 overflow-hidden" title="Tap to enlarge QR"><img src="${h(sp.paymentQrUrl)}" alt="School Payment QR Code" class="w-full h-full object-contain"></button>`:""}
      <div class="min-w-0 flex-1 text-xs space-y-1">
        <p class="text-[10.5px] font-extrabold uppercase tracking-wider text-teal-800">School Payment QR / UPI</p>
        ${sp.upiId?`<p class="font-mono font-bold text-slate-900 break-all">UPI: ${h(sp.upiId)}</p>`:""}
        <p class="text-[11px] text-slate-500">Pay securely via Razorpay Checkout below.</p>
      </div>
    </div>`:""}
    <div class="rounded-xl border border-teal-100 bg-teal-50/70 px-3 py-2 text-[11px] text-teal-900 leading-relaxed">
      Choose UPI, Card, or Net Banking securely inside <strong>Razorpay Checkout</strong>. Fees stay strictly <strong>unpaid</strong> until your payment succeeds and is verified with Razorpay.
    </div>
    <div class="flex gap-2 pt-1">
      <button type="submit" class="fx-btn flex-1 min-h-[44px]">Proceed to Razorpay</button>
      <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost min-h-[44px]">Cancel</button>
    </div>
  </form>`)}async function fxSubmitStudentFeePayment(event,adm,monthKey){event.preventDefault();const form=event.currentTarget,amount=Math.round(Number(form.amount.value));if(!Number.isSafeInteger(amount)||amount<1){showToast("Enter a valid whole-number amount.","error");return}const submit=form.querySelector('button[type="submit"]'),resetBtn=()=>{submit&&(submit.disabled=!1,submit.textContent="Proceed to Razorpay")};submit&&(submit.disabled=!0,submit.textContent="Opening Razorpay...");try{const orderRes=await fetch("/api/portal-razorpay",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"create-order",amount,month:monthKey})}),order=await orderRes.json().catch(()=>({}));if(!orderRes.ok||!order.orderId||!order.keyId)throw new Error(order.error||"Could not start Razorpay checkout.");await fxLoadRazorpayScript();const rzp=new window.Razorpay({key:order.keyId,amount:order.amountPaise,currency:order.currency||"INR",name:order.schoolName||(typeof getBrandName=="function"?getBrandName():"EduSphere"),description:`${order.mode==="test"?"[TEST MODE] ":""}Fee Payment (${monthKey})`,order_id:order.orderId,prefill:{name:order.studentName||"",email:order.studentEmail||"",contact:order.studentPhone||""},notes:{studentAdm:adm,month:monthKey},theme:{color:"#0f766e"},modal:{ondismiss:()=>{resetBtn(),showToast("Payment cancelled \u2014 fee remains unpaid.","error")}},handler:async response=>{submit&&(submit.disabled=!0,submit.textContent="Verifying payment...");try{const verifyRes=await fetch("/api/portal-razorpay",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"verify-payment",razorpay_order_id:response?.razorpay_order_id,razorpay_payment_id:response?.razorpay_payment_id,razorpay_signature:response?.razorpay_signature})}),data=await verifyRes.json().catch(()=>({}));if(!verifyRes.ok||!data.verified)throw new Error(data.error||"Payment could not be verified. Fee remains unpaid.");FX.studentFeeOpen=monthKey,typeof loadServices=="function"&&await loadServices(),typeof syncPortalRealtime=="function"&&await syncPortalRealtime(),closeModal(),typeof render=="function"&&render(),showToast(`Payment verified! Receipt ${data.receiptNo}`,"success")}catch(err){resetBtn(),showToast(err.message||"Payment verification failed. Fee remains unpaid.","error")}}});rzp.on("payment.failed",resp=>{resetBtn(),showToast(resp?.error?.description||"Payment failed \u2014 fee remains unpaid.","error")}),rzp.open()}catch(error){resetBtn(),showToast(error.message||"Unable to start Razorpay checkout.","error")}}function fxFeeIcon(category){const c=String(category||"").toLowerCase();return c.includes("admission")?"id-card":c.includes("smart")?"monitor":c.includes("van")||c.includes("transport")?"bus":c.includes("lab")||c.includes("library")?"flask-conical":c.includes("exam")||c.includes("activity")?"award":"book-open"}function renderStudentServiceFees(student){const fees=(serviceData.fees||[]).filter(fee=>fee.studentAdm===student.adm),paidFees=fees.filter(fee=>fee.paid),pendingFees=fees.filter(fee=>!fee.paid),paidTotal=fxMonthTotal(paidFees),pendingTotal=fxMonthTotal(pendingFees),total=paidTotal+pendingTotal,now=new Date,currMonthKey=fxMonthKey(now.getFullYear(),now.getMonth()),months=new Map;fees.forEach(fee=>{const month=String(fee.month||"undated"),monthFees=months.get(month)||[];monthFees.push(fee),months.set(month,monthFees)});const monthLabel=month=>{const match=/^(\d{4})-(\d{2})$/.exec(month);return match?new Date(Number(match[1]),Number(match[2])-1).toLocaleDateString("en-IN",{month:"long",year:"numeric"}):month==="undated"?"Date not specified":month},sortedMonthEntries=[...months.entries()].sort(([a],[b])=>a.localeCompare(b)),activeOpenKey=FX.studentFeeOpen==="__none"?null:sortedMonthEntries.some(([k])=>k===FX.studentFeeOpen)?FX.studentFeeOpen:sortedMonthEntries.find(([k])=>k===currMonthKey)?.[0]||sortedMonthEntries[0]?.[0]||null,onlinePayEnabled=!!(extras.schoolPaymentInfo||extras.secureFolderSummary||{}).onlinePaymentsEnabled,canStudentPayOnline=onlinePayEnabled&&state.session?.role==="student"&&!state.session?.inspectedStudentAdm&&!state.session?.inspectedProfile,monthCards=sortedMonthEntries.map(([month,items])=>{const monthTotalAmt=fxMonthTotal(items),monthPaid=fxMonthTotal(items.filter(fee=>fee.paid)),monthPending=fxMonthTotal(items.filter(fee=>!fee.paid)),isPaid=items.length>0&&monthPending===0,isPartial=monthPaid>0&&monthPending>0,isUpcoming=!isPaid&&!isPartial&&month>currMonthKey,isCurrent=month===currMonthKey,isOpen=activeOpenKey===month,firstReceipt=items.find(f=>f.receiptNo)?.receiptNo||"",badgeHtml=isPaid?'<span class="es-badge">Paid</span>':isPartial?'<span class="es-badge es-badge--warn">Partial</span>':isUpcoming?'<span class="px-2.5 py-0.5 rounded-lg text-[10.5px] font-extrabold bg-sky-50 text-sky-700 border border-sky-200">Upcoming</span>':'<span class="es-badge es-badge--warn">Due Now</span>',itemsDetailHtml=isOpen?`
      <div class="px-4 pb-4 pt-3 border-t border-[color:var(--es-line)] bg-slate-50/60 space-y-3">
        <div class="grid grid-cols-3 gap-2 text-xs">
          <div class="rounded-xl bg-white border border-[color:var(--es-line)] p-2.5"><span class="block text-[10px] text-[color:var(--es-ink-soft)]">Month Total</span><strong class="text-[12.5px] tabular-nums">${formatInr(monthTotalAmt)}</strong></div>
          <div class="rounded-xl bg-emerald-50/80 border border-emerald-100 p-2.5"><span class="block text-[10px] text-emerald-700">Paid</span><strong class="text-[12.5px] text-emerald-800 tabular-nums">${formatInr(monthPaid)}</strong></div>
          <div class="rounded-xl bg-rose-50/80 border border-rose-100 p-2.5"><span class="block text-[10px] text-rose-700">Pending</span><strong class="text-[12.5px] text-rose-800 tabular-nums">${formatInr(monthPending)}</strong></div>
        </div>
        <div class="rounded-xl bg-white border border-[color:var(--es-line)] divide-y divide-[color:var(--es-line)]">
          ${items.map(fee=>{const cat=fxFeeCategory(fee),paidDateStr=fee.paidAt&&!Number.isNaN(new Date(fee.paidAt).getTime())?new Date(fee.paidAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}):"";return`<div class="p-3 flex items-center justify-between gap-3">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-8 h-8 rounded-xl bg-slate-100 text-teal-800 flex items-center justify-center shrink-0"><i data-lucide="${fxFeeIcon(cat)}" class="w-4 h-4"></i></span>
                <div class="min-w-0">
                  <p class="text-xs font-extrabold text-slate-900 truncate">${h(cat)}</p>
                  <p class="text-[11px] text-slate-500 truncate">${h(fee.label||cat)}${fee.receiptNo?` &bull; Receipt ${h(fee.receiptNo)}`:""}${paidDateStr?` &bull; Paid ${h(paidDateStr)}`:""}</p>
                </div>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <strong class="text-xs font-extrabold text-slate-900 tabular-nums">${formatInr(fee.amount)}</strong>
                <span class="es-badge ${fee.paid?"":"es-badge--warn"}">${fee.paid?"Paid":"Due"}</span>
              </div>
            </div>`}).join("")}
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div class="text-[11px] text-[color:var(--es-ink-soft)]">${firstReceipt?`Receipt: <strong class="font-mono text-slate-700">${h(firstReceipt)}</strong>`:`${items.length} fee item${items.length===1?"":"s"} billed`}</div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" onclick="fxDownloadReceipt('${h(student.adm)}','${h(month)}')" class="es-chip"><i data-lucide="download" class="w-3.5 h-3.5 mr-1"></i>${isPaid?"Download Receipt PDF":"Download Fee Slip PDF"}</button>
            ${canStudentPayOnline&&monthPending>0?`<button type="button" onclick="fxOpenStudentPayModal('${h(student.adm)}','${h(month)}')" class="es-chip es-chip--solid"><i data-lucide="indian-rupee" class="w-3.5 h-3.5 mr-1"></i>Pay ${formatInr(monthPending)} Online</button>`:""}
          </div>
        </div>
      </div>`:"";return`<article data-student-fee-month="${h(month)}" class="es-card overflow-hidden border ${isOpen?"border-teal-400 shadow-sm":"border-[color:var(--es-line)] hover:border-teal-400"} transition">
      <button type="button" onclick="fxToggleStudentFeeMonth('${h(month)}', ${isOpen?"true":"false"})" aria-expanded="${isOpen?"true":"false"}" class="w-full p-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition">
        <div class="flex items-center gap-3 min-w-0">
          <span class="w-10 h-10 rounded-2xl ${isCurrent?"bg-teal-700 text-white":"bg-[#e5f4f2] text-[color:var(--es-teal-700)]"} flex items-center justify-center shrink-0">
            <i data-lucide="receipt-text" class="w-5 h-5"></i>
          </span>
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h3 class="text-sm font-extrabold text-[color:var(--es-ink)]">${h(monthLabel(month))}</h3>
              ${isCurrent?'<span class="text-[10px] font-extrabold uppercase tracking-wider text-teal-700">Current</span>':""}
            </div>
            <p class="text-[11px] text-[color:var(--es-ink-soft)] mt-0.5">${items.length} charge item${items.length===1?"":"s"} &bull; ${isOpen?"Showing full fee description":"Tap to view fee description"}</p>
          </div>
        </div>
        <div class="flex items-center gap-2.5 shrink-0">
          <strong class="text-sm font-extrabold text-[color:var(--es-ink)] tabular-nums">${formatInr(monthTotalAmt)}</strong>
          ${badgeHtml}
          <i data-lucide="${isOpen?"chevron-up":"chevron-down"}" class="w-4 h-4 text-slate-400"></i>
        </div>
      </button>
      ${itemsDetailHtml}
    </article>`}).join(""),receiptGroups=new Map;paidFees.forEach(fee=>{const key=fee.receiptNo||`${fee.month||"undated"}:${fee.paidAt||fee.id}`,receipt=receiptGroups.get(key)||{receiptNo:fee.receiptNo,month:fee.month,paidAt:fee.paidAt,amount:0,labels:[]};receipt.amount+=Number(fee.amount)||0,receipt.labels.push(fee.label||fxFeeCategory(fee)),String(fee.paidAt||"")>String(receipt.paidAt||"")&&(receipt.paidAt=fee.paidAt),receiptGroups.set(key,receipt)});const paymentRows=[...receiptGroups.values()].sort((a,b)=>String(b.paidAt||"").localeCompare(String(a.paidAt||""))).map(receipt=>{const paidDate=receipt.paidAt?new Date(receipt.paidAt):null,paidDateLabel=paidDate&&!Number.isNaN(paidDate.getTime())?paidDate.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}):"Recorded";return`<tr class="border-b border-[color:var(--es-line)] last:border-0">
      <td class="py-2.5 pr-3"><button type="button" onclick="fxOpenStudentReceiptModal('${h(student.adm)}','${h(receipt.month||"")}')" class="font-bold font-mono text-teal-700 hover:underline">${h(receipt.receiptNo||"RECEIPT")}</button></td>
      <td class="py-2.5 pr-3 font-medium text-slate-800">${h(monthLabel(String(receipt.month||"undated")))}</td>
      <td class="py-2.5 pr-3 text-slate-500">${h(paidDateLabel)}</td>
      <td class="py-2.5 pr-3 font-extrabold tabular-nums text-slate-900">${formatInr(receipt.amount)}</td>
      <td class="py-2.5"><span class="es-badge">Paid</span></td>
    </tr>`}).join(""),latestPayment=[...paidFees].sort((a,b)=>String(b.paidAt||"").localeCompare(String(a.paidAt||"")))[0];return`<section class="es-card p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div><h2 class="es-section-title mb-0">Fee Summary</h2><p class="text-[11px] text-[color:var(--es-ink-soft)] mt-0.5">${latestPayment?.paidAt&&!Number.isNaN(new Date(latestPayment.paidAt).getTime())?`Last payment: ${new Date(latestPayment.paidAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}${latestPayment.receiptNo?" ("+h(latestPayment.receiptNo)+")":""}`:"Auto-synced with school fees database"}</p></div>
        <span class="text-xs font-extrabold ${pendingTotal>0?"text-rose-700":"text-emerald-700"} tabular-nums">${pendingTotal>0?`${formatInr(pendingTotal)} Total Due`:"All Fees Settled"}</span>
      </div>
      <div class="grid grid-cols-3 gap-2">
        <div class="rounded-xl bg-slate-50 p-2.5"><span class="block text-[10px] text-[color:var(--es-ink-soft)]">Total billed</span><strong class="text-[12.5px] tabular-nums">${formatInr(total)}</strong></div>
        <div class="rounded-xl bg-emerald-50 p-2.5"><span class="block text-[10px] text-emerald-700">Paid</span><strong class="text-[12.5px] text-emerald-800 tabular-nums">${formatInr(paidTotal)}</strong></div>
        <div class="rounded-xl bg-rose-50 p-2.5"><span class="block text-[10px] text-rose-700">Pending</span><strong class="text-[12.5px] text-rose-800 tabular-nums">${formatInr(pendingTotal)}</strong></div>
      </div>
      ${(()=>{const sp=extras.schoolPaymentInfo||extras.secureFolderSummary||{},upiToShow=sp.upiId||"";return onlinePayEnabled?`<div class="pt-2.5 border-t border-slate-100 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span class="text-[11px] font-bold text-slate-500">Online Payment Gateway</span>
            <span class="inline-flex items-center gap-1.5 font-extrabold text-indigo-800 bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 rounded-md text-[11px]">
              <i data-lucide="credit-card" class="w-3.5 h-3.5"></i>Razorpay Online Checkout
            </span>
          </div>
          ${sp.paymentQrUrl||upiToShow?`<div class="flex items-center gap-3">
            ${sp.paymentQrUrl?`<button type="button" onclick="fxViewImage('${h(sp.paymentQrUrl)}')" class="w-16 h-16 rounded-xl border border-slate-200 bg-white p-1 shrink-0 overflow-hidden shadow-sm" title="Tap to enlarge School Payment QR"><img src="${h(sp.paymentQrUrl)}" alt="School Payment QR Code" class="w-full h-full object-contain"></button>`:""}
            <div class="min-w-0 flex-1 text-xs">
              <p class="text-[10px] font-extrabold uppercase tracking-wider text-teal-800">School Payment UPI</p>
              ${upiToShow?`<p class="font-mono font-bold text-slate-900 break-all mt-0.5">${h(upiToShow)}</p>`:""}
              <p class="text-[10.5px] text-slate-500 mt-0.5">${sp.paymentQrUrl?"Tap QR code to enlarge or tap any unpaid month below to pay online via Razorpay.":"Tap any unpaid month below to pay securely via Razorpay."}</p>
            </div>
          </div>`:""}
        </div>`:`<div class="pt-2.5 border-t border-slate-100">
            <div class="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 text-[11px] text-slate-600 flex items-center gap-2">
              <i data-lucide="file-text" class="w-4 h-4 text-slate-500 shrink-0"></i>
              <span>You can review your pending fee breakdown below and download your fee slip PDF for school office payment.</span>
            </div>
          </div>`})()}
    </section>
    <section class="space-y-3" aria-labelledby="student-fee-breakdown-title">
      <div class="flex items-center justify-between gap-2 px-1">
        <div><h2 id="student-fee-breakdown-title" class="es-section-title mb-0">Month-Wise Fee Ledger</h2><p class="text-[11px] text-[color:var(--es-ink-soft)]">Tap any month to expand and view the full fee description</p></div>
        <i data-lucide="list-checks" class="h-5 w-5 text-[color:var(--es-teal-700)]" aria-hidden="true"></i>
      </div>
      ${monthCards||'<div class="es-card p-4"><p class="es-empty">No fee items have been recorded for this account.</p></div>'}
    </section>
    <section class="es-card p-4 space-y-2.5" aria-labelledby="student-payment-history-title">
      <div class="flex items-center justify-between gap-3">
        <div><h2 id="student-payment-history-title" class="es-section-title mb-0">Payment History &amp; Receipts</h2><p class="text-[11px] text-[color:var(--es-ink-soft)]">Recorded school fee receipts</p></div>
        <span class="es-badge tabular-nums">${receiptGroups.size} paid</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[460px] text-left text-xs">
          <thead><tr class="text-[11px] text-slate-500 border-b border-[color:var(--es-line)]"><th class="pb-2 pr-3">Receipt No</th><th class="pb-2 pr-3">Month</th><th class="pb-2 pr-3">Date</th><th class="pb-2 pr-3">Amount</th><th class="pb-2">Status</th></tr></thead>
          <tbody>${paymentRows||'<tr><td colspan="5" class="py-4 text-center text-xs text-slate-400">No payments have been recorded yet.</td></tr>'}</tbody>
        </table>
      </div>
    </section>`}renderStudentFeesView=function(school,student){const fees=(serviceData.fees||[]).filter(f=>f.studentAdm===student.adm),pending=fxMonthTotal(fees.filter(f=>!f.paid)),dueAmount=`INR ${pending.toLocaleString("en-IN")}`,{formattedTime,dateStr}=getLiveTimeInfo(),dateDisplay=new Date(dateStr+"T00:00:00").toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"});return`<div class="space-y-4 animate-in">
    <div class="flex items-center justify-between gap-2">${fxBack()}<span class="text-[11px] font-bold text-slate-500 tabular-nums">${h(dateDisplay)} &bull; <span data-live-clock-text>${h(formattedTime)}</span></span></div>
    ${fxHero("Fees &amp; Payments",`${h(student.name)} &bull; ${h(student.studentClass||"Student")} &bull; ADM ${h(student.adm)} &bull; ${pending>0?h(dueAmount)+" due":"No dues"}`,"wallet")}
    ${renderStudentServiceFees(student)}
  </div>`};async function fxReceiptImage(url){if(!url)return null;try{const response=await fetch(url);if(!response.ok)return null;const blob=await response.blob();return["image/png","image/jpeg"].includes(blob.type)?{data:await new Promise((resolve,reject)=>{const reader=new FileReader;reader.onload=()=>resolve(reader.result),reader.onerror=reject,reader.readAsDataURL(blob)}),format:blob.type==="image/jpeg"?"JPEG":"PNG"}:null}catch{return null}}async function fxDownloadReceipt(adm,month){const list=serviceData.fees.filter(f=>f.studentAdm===adm&&f.month===month);if(!list.length){showToast("Receipt could not be generated. Please try again.","error");return}const pdfLib=await fxLoadJsPdf().catch(()=>null);if(!pdfLib){showToast("Receipt could not be generated. Please try again.","error");return}const school=fxSchool(),student=fxStudentOf(adm)||serviceData.students.find(s=>s.adm===adm)||{name:adm},paidItem=list.filter(f=>f.paidAt).sort((a,b)=>b.paidAt.localeCompare(a.paidAt))[0],paidAt=paidItem?new Date(paidItem.paidAt):new Date,isPaid=list.every(f=>f.paid),receiptNo=list.find(f=>f.receiptNo)?.receiptNo||`BILL-${adm}-${month}`,doc=new pdfLib.jsPDF({unit:"pt",format:"a4"}),line=(text,x,y2,size=10,style="normal")=>{doc.setFont("helvetica",style),doc.setFontSize(size),doc.text(String(text),x,y2)},assets=serviceData.receiptAssets||{},[letterhead,principalSignature,accountantSignature]=await Promise.all([fxReceiptImage(assets.letterheadUrl),fxReceiptImage(assets.principalSignatureUrl),fxReceiptImage(assets.accountantSignatureUrl)]);letterhead?doc.addImage(letterhead.data,letterhead.format,40,18,515,58):(doc.setFillColor(21,94,99),doc.rect(0,0,595,78,"F"),doc.setTextColor(255,255,255),line(school.name||"School",40,43,20,"bold")),doc.setTextColor(30,41,59),line(isPaid?"FEE RECEIPT":"FEE BILL",40,94,12,"bold"),line(`Receipt No: ${receiptNo}`,40,112),line(`Date & time: ${paidAt.toLocaleString("en-IN")}`,300,112),line(`Student: ${student.name}`,40,202,11,"bold"),line(`Admission no: ${adm}`,300,202),line(`Class: ${student.studentClass||""}`,40,222),line(`Fee month: ${MONTHS[Number(month.slice(5))-1]} ${month.slice(0,4)}`,300,222),doc.setDrawColor(200,220,222),doc.line(40,240,555,240),line("Particulars",40,260,10,"bold"),line("Status",380,260,10,"bold"),line("Amount (INR)",555,260,10,"bold");let y=282;list.forEach(f=>{line(`${fxFeeCategory(f)} - ${f.label}`.slice(0,55),40,y),line(f.paid?"Paid":"Due",380,y),doc.text(Number(f.amount).toLocaleString("en-IN"),555,y,{align:"right"}),y+=22}),doc.line(40,y,555,y),y+=24,line("Total",40,y,12,"bold"),doc.setFont("helvetica","bold"),doc.text(`INR ${fxMonthTotal(list).toLocaleString("en-IN")}`,555,y,{align:"right"}),y+=36,line(isPaid?"This is a computer generated receipt.":"Fee bill \u2014 payment is pending.",40,y,9),y>680&&doc.addPage(),doc.setDrawColor(200,220,222),doc.line(40,720,555,720),[["Principal",principalSignature,school.principalName||"Principal"],["Accountant",accountantSignature,paidItem&&paidItem.paidBy||state.session.displayName||"Accountant"]].forEach(([label,image,name],index)=>{const x=80+index*300;line(label,x,738,8,"bold"),image&&doc.addImage(image.data,image.format,x,744,110,30),line(String(name).slice(0,24),x,790,8)}),doc.save(`${isPaid?"receipt":"fee-bill"}-${receiptNo}.pdf`)}function renderStudentTimetableView(school,student){const lectures=state.db.lectures.filter(l=>l.schoolId===school.id&&l.classId===student.classId),todayName=DAYS_OF_WEEK.includes(esWeekdayName())?esWeekdayName():DAYS_OF_WEEK[0],day=FX.ttDay||todayName,list=lectures.filter(l=>l.day===day).sort((a,b)=>a.start24.localeCompare(b.start24)),isTodayTab=day===esWeekdayName();return`<div class="space-y-4 animate-in">${fxBack()}${fxHero("Time Table",`${h(student.studentClass)} &bull; day-wise lectures`,"calendar-days")}
    <div class="es-tabs">${DAYS_OF_WEEK.map(d=>`<button type="button" class="es-tab ${d===day?"es-tab--on":""}" onclick="FX.ttDay='${d}';render()">${d.slice(0,3)}</button>`).join("")}</div>
    <section class="es-card p-4 es-timeline">${list.length?list.map(l=>{const st=isTodayTab&&typeof esLectureStatusInfo=="function"?esLectureStatusInfo(l.start24,l.end24):null;return`<div class="es-row"><span class="es-time">${formatTime12h(l.start24)}</span><span class="es-dot"></span><div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(l.name)}</p><p class="es-row__sub truncate">${formatTime12h(l.start24)} - ${formatTime12h(l.end24)} &bull; ${h(l.room)} &bull; ${h(l.faculty)}</p></div>${st?`<span class="${st.cls} shrink-0" data-live-lecture-start="${h(l.start24||"")}" data-live-lecture-end="${h(l.end24||"")}">${h(st.label)}</span>`:""}</div>`}).join(""):`<p class="es-empty">No lectures on ${day}.</p>`}</section></div>`}const _fxAddLecture=addTeacherLecture;addTeacherLecture=function(e){const classId=document.getElementById("lec-class-input").value,day=document.getElementById("lec-day-input").value,start=document.getElementById("lec-start-input").value,end=document.getElementById("lec-end-input").value;if(end<=start){e.preventDefault(),fxAlert("Check the timing","The lecture must end after it starts.");return}const clash=state.db.lectures.find(l=>l.schoolId===state.session.schoolId&&l.classId===classId&&l.day===day&&start<l.end24&&end>l.start24);if(clash){e.preventDefault(),fxAlert("Lecture already scheduled",`${clash.name} already runs from ${formatTime12h(clash.start24)} to ${formatTime12h(clash.end24)} on ${day} for this class. Choose a different time.`);return}_fxAddLecture(e)};const EXAM_TYPES=["Pre-Mid Exam","Mid-Term Exam","Final Exam","Unit Test","Pre-Board Exam"];function fxTeacherResultContext(school,teacher){const activeTeacher=fxTeacherSelf()||teacher,classes=getSchoolClasses(school.id),fallbackClass=activeTeacher?.assignedClassId||(classes[0]||{}).id||"",classId=classes.some(c=>c.id===FX.resultClass)?FX.resultClass:fallbackClass;FX.resultClass=classId;const students=getSchoolStudents(school.id).filter(student=>student.classId===classId),savedExams=(extras.exams||[]).filter(item=>item.classId===classId),legacyExams=students.flatMap(student=>(student.exams||[]).map(item=>({...item,classId,legacy:!0}))).filter((item,index,all)=>all.findIndex(other=>other.id===item.id)===index&&!savedExams.some(saved=>saved.id===item.id)),exams=[...savedExams,...legacyExams],exam=exams.find(item=>item.id===FX.resultExam)||exams[0]||null;exam&&(FX.resultExam=exam.id);const examSubjects=Array.isArray(exam?.subjects)?exam.subjects:[],results=extras.results||[];return{activeTeacher,classes,classId,students,exams,exam,examSubjects,results,resultFor:adm=>results.find(item=>item.examId===exam?.id&&item.studentAdm===adm)||null}}function fxResultTotals(subjects){const list=Array.isArray(subjects)?subjects:[],obtained=list.reduce((sum,item)=>sum+Number(item.obtained||0),0),max=list.reduce((sum,item)=>sum+Number(item.max||0),0);return{obtained,max,pct:max?Math.round(obtained/max*100):0}}function fxResultPickers(ctx,allowDelete=!0){return`<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
    <div class="flex gap-2">
      <select class="fx-input flex-1" aria-label="Exam" onchange="FX.resultExam=this.value;FX.resultStudentAdm=null;render()">${ctx.exams.map(item=>`<option value="${h(item.id)}" ${ctx.exam&&item.id===ctx.exam.id?"selected":""}>${h(item.title)}</option>`).join("")||'<option value="">No exams yet</option>'}</select>
      ${allowDelete&&ctx.exam?`<button type="button" onclick="fxDeleteExam('${h(ctx.exam.id)}',${ctx.exam.legacy?"true":"false"})" class="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold shrink-0" title="Delete exam" aria-label="Delete exam"><i data-lucide="trash-2" class="w-4 h-4"></i></button>`:""}
    </div>
  </div>`}function renderTeacherResultsView(school,teacher){const ctx=fxTeacherResultContext(school,teacher),publishedCount=ctx.students.filter(student=>ctx.resultFor(student.adm)?.published).length,pendingCount=Math.max(0,ctx.students.length-publishedCount);return`<div class="space-y-4 animate-in">${fxBack("Teacher Dashboard")}${fxHero("Results","Open published results or publish marks student by student","file-spreadsheet")}
    ${fxResultPickers(ctx,!1)}
    <div class="flex flex-wrap gap-2">
      <button type="button" class="fx-btn flex-1 min-w-[160px]" onclick="fxOpenNewExam('${h(ctx.classId)}')"><i data-lucide="plus" class="w-4 h-4 mr-1.5"></i>Create New Exam</button>
      ${ctx.exam&&!ctx.exam.legacy?`<button type="button" class="es-chip es-chip--solid px-4 py-2.5" onclick="fxOpenAddExamSubjectModal('${h(ctx.exam.id)}')"><i data-lucide="book-plus" class="w-4 h-4 mr-1.5"></i>+ Add Extra Subject</button>`:""}
    </div>
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <button type="button" onclick="FX.resultStudentAdm=null;navigatePortal('teacher-results-view')" class="es-card p-4 text-left hover:border-teal-500/60 transition space-y-2.5">
        <span class="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center"><i data-lucide="eye" class="w-5 h-5"></i></span>
        <div><h2 class="text-sm font-extrabold text-slate-900">View Results</h2><p class="text-[11.5px] text-slate-600 leading-relaxed mt-1">Browse the results that are already published for this exam, with subject marks and remarks.</p></div>
        <span class="es-badge">${publishedCount} published</span>
      </button>
      <button type="button" onclick="FX.resultStudentAdm=null;navigatePortal('teacher-results-publish')" class="es-card p-4 text-left hover:border-teal-500/60 transition space-y-2.5">
        <span class="w-11 h-11 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center"><i data-lucide="square-pen" class="w-5 h-5"></i></span>
        <div><h2 class="text-sm font-extrabold text-slate-900">Publish Result</h2><p class="text-[11.5px] text-slate-600 leading-relaxed mt-1">Fill one student&apos;s marks for every subject, add remarks, submit, then continue to the next student.</p></div>
        <span class="es-badge ${pendingCount?"es-badge--warn":""}">${pendingCount} of ${ctx.students.length} pending</span>
      </button>
    </div>
    ${ctx.exam?"":'<div class="es-card"><p class="es-empty">Create an exam such as Pre-Mid or Mid-Term to begin entering results.</p></div>'}
  </div>`}function fxRenderLegacyExamResults(exam,students){const rows=students.filter(student=>(student.exams||[]).some(item=>item.id===exam.id));return`<section class="es-card p-3 space-y-1.5">
    <div class="flex items-center justify-between px-1 pb-1"><h2 class="text-xs font-extrabold">${h(exam.title)} \xB7 student results</h2><span class="text-[11px] text-slate-500">${rows.length} published</span></div>
    ${rows.map(student=>{const result=student.exams.find(item=>item.id===exam.id),totals=fxResultTotals(result.subjects);return`<div class="es-row"><button type="button" onclick="openExamDetailModal('${h(student.adm)}','${h(exam.id)}')" class="min-w-0 flex-1 text-left"><p class="es-row__title truncate">${h(student.name)}</p><p class="es-row__sub">ADM ${h(student.adm)} \xB7 ${h(result.date||exam.date||"")}</p></button><span class="es-badge">${totals.obtained}/${totals.max} (${totals.pct}%)</span><button type="button" onclick="openTeacherEditStudentMarksModal('${h(student.adm)}','${h(exam.id)}')" class="es-chip">Edit</button><button type="button" onclick="fxDeleteLegacyStudentExam('${h(student.adm)}','${h(exam.id)}')" class="p-1.5 rounded-lg bg-rose-50 text-rose-600" aria-label="Delete result"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button></div>`}).join("")||'<p class="es-empty">No results recorded.</p>'}
  </section>`}function renderTeacherPublishResultView(school,teacher){const ctx=fxTeacherResultContext(school,teacher),{exam,examSubjects,students}=ctx,head=`${fxBack("Results","teacher-results")}${fxHero("Publish Result","Fill one student at a time \u2014 all subjects, remarks, then submit","square-pen")}`;if(!exam)return`<div class="space-y-4 animate-in">${head}${fxResultPickers(ctx,!1)}<div class="es-card"><p class="es-empty">Create an exam such as Pre-Mid or Mid-Term to begin entering results.</p></div><button type="button" class="fx-btn w-full" onclick="fxOpenNewExam('${h(ctx.classId)}')"><i data-lucide="plus" class="w-4 h-4 mr-1.5"></i>Create New Exam</button></div>`;if(exam.legacy)return`<div class="space-y-4 animate-in">${head}${fxResultPickers(ctx,!0)}${fxRenderLegacyExamResults(exam,students)}</div>`;if(!students.length)return`<div class="space-y-4 animate-in">${head}${fxResultPickers(ctx,!0)}<div class="es-card"><p class="es-empty">No students in this class.</p></div></div>`;let currentIdx=students.findIndex(student2=>student2.adm===FX.resultStudentAdm);if(currentIdx<0){const firstPending=students.findIndex(student2=>!ctx.resultFor(student2.adm)?.published);currentIdx=firstPending>=0?firstPending:0}const student=students[currentIdx];FX.resultStudentAdm=student.adm;const existing=ctx.resultFor(student.adm),doneCount=students.filter(item=>ctx.resultFor(item.adm)?.published).length,nextStudent=currentIdx<students.length-1?students[currentIdx+1]:null,prevStudent=currentIdx>0?students[currentIdx-1]:null,existingTotals=existing?fxResultTotals(existing.subjects):null,chips=students.map((item,idx)=>{const published=!!ctx.resultFor(item.adm)?.published,isCurrent=idx===currentIdx;return`<button type="button" onclick="FX.resultStudentAdm='${h(item.adm)}';render()" class="es-chip shrink-0 ${isCurrent?"es-chip--solid":published?"bg-emerald-50 text-emerald-800 border-emerald-200":""}" aria-current="${isCurrent?"true":"false"}">${published&&!isCurrent?'<i data-lucide="check" class="w-3 h-3 mr-1"></i>':""}${h(item.name)}</button>`}).join("");return`<div class="space-y-4 animate-in">${head}
    ${fxResultPickers(ctx,!0)}
    <div class="flex flex-wrap gap-2">
      <button type="button" class="es-chip" onclick="fxOpenNewExam('${h(ctx.classId)}')"><i data-lucide="plus" class="w-3.5 h-3.5 mr-1"></i>Create New Exam</button>
      <button type="button" class="es-chip es-chip--solid" onclick="fxOpenAddExamSubjectModal('${h(exam.id)}')"><i data-lucide="book-plus" class="w-3.5 h-3.5 mr-1"></i>+ Add Extra Subject</button>
    </div>
    <section class="rounded-2xl border border-teal-200/80 bg-teal-50/60 px-4 py-3 space-y-2">
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-teal-900">
        <span>Student <strong>${currentIdx+1}</strong> of <strong>${students.length}</strong> \xB7 ${doneCount} published</span>
        <span class="font-bold">${h(exam.title)}</span>
      </div>
      <div class="h-1.5 rounded-full bg-white overflow-hidden"><span class="block h-full rounded-full bg-teal-600" style="width:${students.length?Math.round(doneCount/students.length*100):0}%"></span></div>
      <div class="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5" aria-label="Students in this class">${chips}</div>
    </section>
    <form onsubmit="fxSubmitStudentResult(event,'${h(exam.id)}','${h(student.adm)}')" class="es-card p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="min-w-0"><strong class="text-sm">${h(student.name)}</strong><span class="text-[11px] text-slate-500 ml-1.5">Roll ${h(student.rollNo||"\u2014")} \xB7 ADM ${h(student.adm)}</span></div>
        ${existing?.published&&existingTotals?`<span class="es-badge">Published \xB7 ${existingTotals.obtained}/${existingTotals.max} (${existingTotals.pct}%)</span>`:'<span class="es-badge es-badge--warn">Not published</span>'}
      </div>
      <div class="grid grid-cols-1 ${examSubjects.length>1?"sm:grid-cols-2":""} gap-2">
        ${examSubjects.map(subject=>{const mark=existing&&(existing.subjects||[]).find(item=>item.code===subject.code);return`<label class="text-[11px] font-bold text-[color:var(--es-ink-soft)]">${h(subject.name)} (Max ${subject.max})
            <input name="mark-${h(subject.code)}" type="number" step="0.5" min="0" max="${subject.max}" value="${mark!==void 0&&mark?h(mark.obtained):""}" placeholder="Enter marks (0-${subject.max})" class="fx-input mt-1" aria-label="${h(student.name)} ${h(subject.name)} marks">
          </label>`}).join("")}
      </div>
      <div>
        <label class="fx-label" for="result-remarks">Remarks for this student (shown on the result)</label>
        <textarea id="result-remarks" name="remarks" rows="2" maxlength="600" placeholder="e.g., Excellent improvement in Mathematics. Keep it up!" class="fx-input">${h(existing?.remarks||"")}</textarea>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="submit" class="fx-btn flex-1 min-w-[170px]">${nextStudent?"Publish &amp; Next Student":"Publish Result"}</button>
        ${prevStudent?`<button type="button" class="fx-btn fx-btn--ghost" onclick="FX.resultStudentAdm='${h(prevStudent.adm)}';render()">Previous</button>`:""}
        ${nextStudent?`<button type="button" class="fx-btn fx-btn--ghost" onclick="FX.resultStudentAdm='${h(nextStudent.adm)}';render()">Skip</button>`:""}
      </div>
      ${existing?.published?`<button type="button" onclick="fxDeleteExamResult('${h(exam.id)}','${h(student.adm)}')" class="text-[11px] font-bold text-rose-600 underline self-start">Delete this student&apos;s published result</button>`:""}
    </form>
  </div>`}function renderTeacherViewResultsView(school,teacher){const ctx=fxTeacherResultContext(school,teacher),{exam,students}=ctx,head=`${fxBack("Results","teacher-results")}${fxHero("View Results","Published results for the selected exam","eye")}`;if(!exam)return`<div class="space-y-4 animate-in">${head}${fxResultPickers(ctx,!1)}<div class="es-card"><p class="es-empty">Create an exam and publish marks to see results here.</p></div></div>`;if(exam.legacy)return`<div class="space-y-4 animate-in">${head}${fxResultPickers(ctx,!0)}${fxRenderLegacyExamResults(exam,students)}</div>`;const publishedRows=students.map(student=>({student,result:ctx.resultFor(student.adm)})).filter(row=>row.result&&row.result.published===!0),totalsList=publishedRows.map(row=>fxResultTotals(row.result.subjects)),classAvg=totalsList.length?Math.round(totalsList.reduce((sum,item)=>sum+item.pct,0)/totalsList.length):0,cards=publishedRows.map(({student,result})=>{const totals=fxResultTotals(result.subjects),subjectCount=(result.subjects||[]).length,updatedLabel=result.updatedAt?new Date(result.updatedAt).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"\u2014";return`<article class="es-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <button type="button" onclick="fxOpenTeacherResultDetail('${h(exam.id)}','${h(student.adm)}')" class="min-w-0 flex-1 text-left space-y-1">
        <div class="flex items-center gap-2 flex-wrap">
          <strong class="text-sm text-slate-900">${h(student.name)}</strong>
          <span class="text-[11px] text-slate-500">Roll ${h(student.rollNo||"\u2014")} \xB7 ADM ${h(student.adm)}</span>
          <span class="es-badge">${totals.obtained}/${totals.max} (${totals.pct}%)</span>
        </div>
        <p class="text-[11.5px] text-slate-500">${subjectCount} subject${subjectCount===1?"":"s"} \xB7 Updated ${h(updatedLabel)}</p>
        ${result.remarks?`<p class="text-[11.5px] text-amber-800 font-semibold line-clamp-2">Remarks: ${h(result.remarks)}</p>`:""}
      </button>
      <div class="flex items-center gap-2 shrink-0">
        <button type="button" onclick="FX.resultStudentAdm='${h(student.adm)}';navigatePortal('teacher-results-publish')" class="es-chip es-chip--solid"><i data-lucide="square-pen" class="w-3.5 h-3.5 mr-1"></i>Edit Marks</button>
      </div>
    </article>`}).join("");return`<div class="space-y-4 animate-in">${head}
    ${fxResultPickers(ctx,!1)}
    <div class="grid grid-cols-3 gap-2.5">
      <div class="es-card p-3 text-center"><p class="text-[11px] font-bold text-slate-500">Published</p><p class="text-lg font-extrabold text-slate-900">${publishedRows.length}/${students.length}</p></div>
      <div class="es-card p-3 text-center"><p class="text-[11px] font-bold text-slate-500">Pending</p><p class="text-lg font-extrabold text-amber-700">${Math.max(0,students.length-publishedRows.length)}</p></div>
      <div class="es-card p-3 text-center"><p class="text-[11px] font-bold text-slate-500">Class Avg</p><p class="text-lg font-extrabold text-teal-700">${classAvg}%</p></div>
    </div>
    <div class="space-y-2.5">${cards||'<div class="es-card p-6"><p class="es-empty">No results published yet. Use Publish Result to enter a student&apos;s marks.</p></div>'}</div>
  </div>`}function fxOpenTeacherResultDetail(examId,studentAdm){const exam=(extras.exams||[]).find(item=>item.id===examId),result=(extras.results||[]).find(item=>item.examId===examId&&item.studentAdm===studentAdm&&item.published===!0),student=fxStudentOf(studentAdm);if(!exam||!result){showToast("Published result not found.","error");return}const subjects=Array.isArray(result.subjects)?result.subjects:[],totals=fxResultTotals(subjects);openModal(`<div class="p-5 flex flex-col gap-3 overflow-y-auto">
    <div class="flex items-start justify-between gap-3">
      <div><h2 class="text-base font-extrabold">${h(exam.title)}</h2><p class="text-xs text-[color:var(--es-ink-soft)]">${h(student?.name||result.studentName||studentAdm)} \xB7 ADM ${h(studentAdm)} \xB7 ${h(exam.date||"")}</p></div>
      <span class="es-badge">${totals.obtained} / ${totals.max} (${totals.pct}%)</span>
    </div>
    <section class="es-card p-3">${subjects.map(subject=>`<div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">${h(subject.name)}</p></div><strong class="text-sm">${h(subject.obtained)} / ${h(subject.max)}</strong></div>`).join("")}</section>
    ${result.remarks?`<div class="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 leading-relaxed"><strong>Remarks:</strong> ${h(result.remarks)}</div>`:""}
    <div class="flex gap-2">
      <button type="button" onclick="closeModal();FX.resultStudentAdm='${h(studentAdm)}';navigatePortal('teacher-results-publish')" class="fx-btn flex-1"><i data-lucide="square-pen" class="w-4 h-4 mr-1.5"></i>Edit Marks</button>
      <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Close</button>
    </div>
  </div>`)}function fxOpenAddExamSubjectModal(examId){openModal(`<form onsubmit="fxSubmitAddExamSubject(event,'${h(examId)}')" class="p-5 space-y-3 overflow-y-auto">
    <h3 class="text-base font-extrabold">Add Extra Subject to Exam</h3>
    <p class="text-xs text-slate-500">Add any additional subject (e.g., Computer Science, Drawing, General Knowledge) and immediately enter marks for it.</p>
    <div><label class="fx-label">Subject Name</label><input name="name" required maxlength="100" placeholder="e.g., Computer Science" class="fx-input mt-1"></div>
    <div><label class="fx-label">Maximum Marks</label><input name="max" type="number" min="1" max="1000" required value="100" class="fx-input mt-1"></div>
    <div class="flex gap-2 pt-1">
      <button type="submit" class="fx-btn flex-1">Add Subject</button>
      <button type="button" class="fx-btn fx-btn--ghost" onclick="closeModal()">Cancel</button>
    </div>
  </form>`)}async function fxSubmitAddExamSubject(event,examId){event.preventDefault();const form=event.currentTarget,name=String(form.name.value||"").trim(),max=Number(form.max.value||100);try{await extraAction({action:"add-exam-subject",examId,name,max}),closeModal(),render(),showToast(`Added "${name}" to this exam. You can now fill marks for it.`,"success")}catch(error){showToast(error.message||"Unable to add subject.","error")}}function fxDeleteExam(examId,isLegacy){confirmDeleteModal({entityType:"Exam & Results",entityName:examId,requiredId:"DELETE",onConfirm:async()=>{try{isLegacy?(state.db.students.forEach(s=>{s.schoolId===state.session.schoolId&&Array.isArray(s.exams)&&(s.exams=s.exams.filter(ex=>ex.id!==examId))}),await saveDB()):await extraAction({action:"delete-exam",examId}),FX.resultExam=null,render(),showToast("Exam and results deleted.","success")}catch(error){showToast(error.message,"error")}}})}function fxDeleteExamResult(examId,studentAdm){const stu=fxStudentOf(studentAdm);confirmDeleteModal({entityType:"Student Result",entityName:`${stu?stu.name:studentAdm}`,requiredId:"DELETE",onConfirm:async()=>{try{await extraAction({action:"delete-exam-result",examId,studentAdm}),render(),showToast("Student result deleted.","success")}catch(error){showToast(error.message,"error")}}})}function fxDeleteLegacyStudentExam(studentAdm,examId){const stu=fxStudentOf(studentAdm);stu&&confirmDeleteModal({entityType:"Student Result",entityName:`${stu.name} (${examId})`,requiredId:"DELETE",onConfirm:async()=>{stu.exams=(stu.exams||[]).filter(ex=>ex.id!==examId),await saveDB(),render(),showToast("Student result deleted.","success")}})}function fxOpenNewExam(classId){const subjects=getSubjectsForClass(classId),defaultList=subjects.length?subjects:[{code:"ENG",name:"English"},{code:"MATH",name:"Mathematics"},{code:"SCI",name:"Science"}];openModal(`<form onsubmit="fxCreateExam(event,'${h(classId)}')" class="p-5 space-y-3 overflow-y-auto"><h3 class="text-base font-extrabold">Add a new exam</h3>
    <div><label class="fx-label">Exam type</label><select name="type" class="fx-input" onchange="this.form.title.value=this.value">${EXAM_TYPES.map(type=>`<option>${type}</option>`).join("")}</select></div>
    <div><label class="fx-label">Title</label><input name="title" required maxlength="80" value="${EXAM_TYPES[0]}" class="fx-input"></div>
    <div><label class="fx-label">Date</label><input name="date" type="date" required value="${toLocalDateStr()}" class="fx-input"></div>
    <div class="space-y-2"><p class="fx-label">Subjects and maximum marks</p>${defaultList.map((subject,index)=>`<label class="flex items-center justify-between gap-3 text-xs font-bold">${h(subject.name)}<input name="max-${index}" type="number" min="1" max="1000" required value="100" class="fx-input max-w-24" aria-label="Maximum marks for ${h(subject.name)}"></label>`).join("")}</div>
    <div class="flex gap-2"><button class="fx-btn flex-1" type="submit">Create exam</button><button type="button" class="fx-btn fx-btn--ghost" onclick="closeModal()">Cancel</button></div></form>`)}async function fxCreateExam(event,classId){event.preventDefault();const form=event.currentTarget,existing=getSubjectsForClass(classId),subjects=(existing.length?existing:[{code:"ENG",name:"English"},{code:"MATH",name:"Mathematics"},{code:"SCI",name:"Science"}]).map((subject,index)=>({code:subject.code,name:subject.name,max:Number(form.elements[`max-${index}`].value)}));try{await extraAction({action:"create-exam",classId,title:form.title.value,type:form.type.value,date:form.date.value,subjects}),FX.resultClass=classId,FX.resultExam=(extras.exams||[]).find(item=>item.classId===classId&&item.title===form.title.value.trim())?.id||null,closeModal(),render(),showToast("Exam created. Enter the marks below.","success")}catch(error){showToast(error.message,"error")}}async function fxSubmitStudentResult(event,examId,studentAdm){event.preventDefault();const form=event.currentTarget,exam=(extras.exams||[]).find(item=>item.id===examId);if(!exam)return;const examSubjects=Array.isArray(exam.subjects)?exam.subjects:[],fd=new FormData(form),entries=[];for(const subject of examSubjects){const raw=fd.get(`mark-${subject.code}`);if(raw===null||String(raw).trim()==="")continue;const value=Number(raw);if(!Number.isFinite(value)||value<0||value>Number(subject.max)){showToast(`Enter marks between 0 and ${subject.max} for ${subject.name}.`,"error");return}entries.push({code:subject.code,obtained:value})}const remarks=String(fd.get("remarks")||"").trim().slice(0,600);if(!entries.length){showToast("Enter marks for at least one subject before publishing.","error");return}const submit=form.querySelector('button[type="submit"]');submit&&(submit.disabled=!0);try{await extraAction({action:"save-exam-results",examId,results:[{studentAdm,subjects:entries,remarks}]});const students=getSchoolStudents(state.session.schoolId).filter(student=>student.classId===exam.classId),idx=students.findIndex(student=>student.adm===studentAdm),next=idx>=0&&idx<students.length-1?students[idx+1]:null;next&&(FX.resultStudentAdm=next.adm),render(),showToast(next?`Result published. Next student: ${next.name}`:"Result published. All students covered.","success")}catch(error){submit&&(submit.disabled=!1),showToast(error.message||"Unable to publish result.","error")}}function fxShowStudentResult(index){const entry=FX.studentResults&&FX.studentResults[index];if(!entry)return;const exam=entry.exam,subjects=Array.isArray(entry.subjects)?entry.subjects:[],total=subjects.reduce((sum,subject)=>sum+Number(subject.obtained||0),0),max=subjects.reduce((sum,subject)=>sum+Number(subject.max||0),0),pct=max?(total/max*100).toFixed(1):"0.0";openModal(`<div class="p-5 flex flex-col gap-3 overflow-y-auto">
    <div class="flex items-start justify-between gap-3">
      <div><h2 class="text-base font-extrabold">${h(exam?.title||"Exam")}</h2><p class="text-xs text-[color:var(--es-ink-soft)]">${h(exam?.date||"")} \xB7 ${pct}%</p></div>
      <span class="es-badge">${total} / ${max}</span>
    </div>
    <section class="es-card p-3">${subjects.map(subject=>`<div class="es-row"><div class="min-w-0 flex-1"><p class="es-row__title">${h(subject.name)}</p></div><strong class="text-sm">${h(subject.obtained)} / ${h(subject.max)}</strong></div>`).join("")}</section>
    ${entry.remarks?`<div class="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 leading-relaxed"><strong>Teacher&apos;s Remarks:</strong> ${h(entry.remarks)}</div>`:""}
    <div class="flex gap-2">
      <button type="button" onclick="fxDownloadStudentResultPdf(${index})" class="fx-btn flex-1"><i data-lucide="download" class="w-4 h-4 mr-1.5"></i>Download Result PDF</button>
      <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Close</button>
    </div>
  </div>`)}renderStudentResultsView=function(student){const exams=new Map((extras.exams||[]).map(exam=>[exam.id,exam])),resultRows=(extras.results||[]).filter(result=>result.studentAdm===student.adm&&result.published).map(result=>({...result,exam:exams.get(result.examId)})),seen=new Set(resultRows.map(result=>result.examId));return(student.exams||[]).filter(exam=>exam.published!==!1&&!seen.has(exam.id)).forEach(exam=>resultRows.push({examId:exam.id,exam:{title:exam.title,date:exam.date},subjects:(exam.subjects||[]).map(subject=>({name:subject.name,max:subject.max,obtained:subject.obtained}))})),FX.studentResults=resultRows,FX.studentResultsOwner=student,`<div class="space-y-4 animate-in">${fxBack()}${fxHero("Exam Results","View detailed subject marks or download your official PDF report card","award")}${resultRows.length?resultRows.map((result,index)=>{const exam=result.exam,total=result.subjects.reduce((sum,subject)=>sum+Number(subject.obtained||0),0),max=result.subjects.reduce((sum,subject)=>sum+Number(subject.max||0),0),pct=max?Math.round(total/max*100):0;return`<div class="es-card p-4 flex flex-wrap items-center justify-between gap-3">
      <button type="button" class="min-w-0 flex-1 text-left" onclick="fxShowStudentResult(${index})">
        <strong class="block text-sm text-slate-900">${h(exam?.title||"Exam")}</strong>
        <span class="block text-xs text-[color:var(--es-ink-soft)]">${h(exam?.date||"")} \xB7 ${total}/${max} (${pct}%) \xB7 Tap to inspect</span>
        ${result.remarks?`<span class="block text-[11.5px] text-amber-800 font-semibold mt-1">Remarks: ${h(result.remarks)}</span>`:""}
      </button>
      <div class="flex items-center gap-2 shrink-0">
        <span class="es-badge">${pct}%</span>
        <button type="button" onclick="fxDownloadStudentResultPdf(${index})" class="es-chip es-chip--solid"><i data-lucide="file-down" class="w-3.5 h-3.5 mr-1"></i>Download PDF</button>
      </div>
    </div>`}).join(""):'<div class="es-card"><p class="es-empty">Your results will appear here after your teacher publishes them.</p></div>'}</div>`};function renderPrincipalSubscriptionView(school){const brand=typeof getBrandName=="function"?getBrandName():"EduSphere",fallback=[{id:"SUB-2026-10",month:"2026-10",label:"October 2026",plan:`${brand} Campus Pro`,amount:4999,status:"paid",paidAt:"2026-10-05T10:15:00.000Z",invoiceNo:"SUB-INV-2610",items:[{name:"Campus Portal & LMS License",amount:2999},{name:"Live GPS Van & Parent Sync",amount:1200},{name:"Automated Results & PDF Receipts",amount:800}]},{id:"SUB-2026-11",month:"2026-11",label:"November 2026",plan:`${brand} Campus Pro`,amount:4999,status:"paid",paidAt:"2026-11-04T09:40:00.000Z",invoiceNo:"SUB-INV-2611",items:[{name:"Campus Portal & LMS License",amount:2999},{name:"Live GPS Van & Parent Sync",amount:1200},{name:"Automated Results & PDF Receipts",amount:800}]},{id:"SUB-2026-12",month:"2026-12",label:"December 2026",plan:`${brand} Campus Pro`,amount:4999,status:"due",invoiceNo:"SUB-INV-2612",items:[{name:"Campus Portal & LMS License",amount:2999},{name:"Live GPS Van & Parent Sync",amount:1200},{name:"Automated Results & PDF Receipts",amount:800}]},{id:"SUB-2027-01",month:"2027-01",label:"January 2027",plan:`${brand} Campus Pro`,amount:4999,status:"upcoming",invoiceNo:"SUB-INV-2701",items:[{name:"Campus Portal & LMS License",amount:2999},{name:"Live GPS Van & Parent Sync",amount:1200},{name:"Automated Results & PDF Receipts",amount:800}]}],months=Array.isArray(extras.subscription)&&extras.subscription.length?extras.subscription:fallback,openId=FX.expandedSubId||(months.find(m=>m.status==="due")||months[0]).id,totalPaid=months.filter(m=>m.status==="paid").reduce((s,m)=>s+Number(m.amount||0),0),totalPending=months.filter(m=>m.status!=="paid").reduce((s,m)=>s+Number(m.amount||0),0),pricing=extras.schoolPricing&&typeof extras.schoolPricing=="object"?extras.schoolPricing:null,stuCount=typeof getSchoolStudents=="function"?getSchoolStudents(school.id).length:0,pricingSummary=pricing?pricing.mode==="per_student"?`Per-Student Plan \u2022 ${stuCount} students \xD7 ${formatInr(Number(pricing.perStudentPrice||0))}/student = ${formatInr(stuCount*Number(pricing.perStudentPrice||0))}/month`:`Monthly Offer Price \u2022 ${formatInr(Number(pricing.offerPrice||0))}/month`:"Monthly campus platform subscription";return`<div class="space-y-4 animate-in">
    ${fxBack("Principal Dashboard")}
    ${fxHero("School Subscription",`${h(school.name)} \u2022 ${h(pricingSummary)}`,"credit-card")}
    <section class="grid grid-cols-2 gap-3">
      <div class="es-card p-3.5"><p class="es-row__sub">Settled (Paid)</p><p class="text-base font-extrabold text-emerald-700">${formatInr(totalPaid)}</p></div>
      <div class="es-card p-3.5"><p class="es-row__sub">Due &amp; Upcoming</p><p class="text-base font-extrabold text-rose-700">${formatInr(totalPending)}</p></div>
    </section>
    <div class="rounded-2xl border border-teal-200/80 bg-teal-50/70 px-4 py-3 text-xs text-teal-900 flex items-center gap-2.5">
      <i data-lucide="shield-check" class="w-4 h-4 text-teal-700 shrink-0"></i>
      <span>Payments are settled directly with <strong>${h(brand)} Admin</strong> via <strong>Razorpay Checkout</strong> (UPI, Card, Net Banking). Invoices stay strictly unpaid until Razorpay confirms capture.</span>
    </div>
    ${(()=>{const ap=extras.adminPaymentInfo||{};return!ap.paymentQrUrl&&!ap.upiId?"":`<section class="es-card p-4 flex flex-wrap items-center gap-4 border border-teal-200/70">
        ${ap.paymentQrUrl?`<button type="button" onclick="fxViewImage('${h(ap.paymentQrUrl)}')" class="w-24 h-24 rounded-2xl border border-slate-200 bg-white p-1.5 shrink-0 overflow-hidden shadow-sm" title="Tap to enlarge Admin Payment QR"><img src="${h(ap.paymentQrUrl)}" alt="Admin Payment QR Code" class="w-full h-full object-contain"></button>`:""}
        <div class="min-w-0 flex-1 space-y-1 text-xs">
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-teal-800">${h(ap.companyName||brand)} Admin Payment QR &amp; UPI</span>
          ${ap.upiId?`<p class="font-mono font-extrabold text-slate-900 break-all">UPI ID: ${h(ap.upiId)}</p>`:""}
          ${ap.mobile?`<p class="text-slate-600">Support Mobile: <strong class="font-mono">${h(ap.mobile)}</strong></p>`:""}
          <p class="text-[11px] text-slate-500">${ap.paymentQrUrl?"Tap the QR code to enlarge for direct UPI payment, or pay online via Razorpay below.":"Use Razorpay below or pay via the official Admin UPI ID."}</p>
        </div>
      </section>`})()}
    <div class="space-y-3">
      ${months.map(m=>{const isOpen=openId===m.id,badgeCls=m.status==="paid"?"bg-emerald-100 text-emerald-800":m.status==="due"?"bg-rose-100 text-rose-700":"bg-sky-100 text-sky-800",statusLabel=m.status==="paid"?"Paid":m.status==="due"?"Due Now":"Upcoming",lineItems=Array.isArray(m.items)&&m.items.length?m.items:Array.isArray(m.breakdown)?m.breakdown.map(b=>({name:b.label||b.name||"Monthly Subscription",amount:b.amount})):[{name:m.plan||"Monthly Platform Subscription",amount:m.amount}],displayLabel=m.label||m.month||m.id;return`
          <article class="es-card overflow-hidden border ${isOpen?"border-teal-400 ring-2 ring-teal-200/50":""}">
            <button type="button" onclick="FX.expandedSubId='${isOpen?"__none":h(m.id)}';render()" class="w-full p-4 flex items-center justify-between gap-3 text-left">
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <h3 class="text-sm font-extrabold text-slate-900">${h(displayLabel)}</h3>
                  <span class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${badgeCls}">${statusLabel}</span>
                </div>
                <p class="text-[11px] text-slate-500 mt-0.5">${h(m.plan||`${brand} Campus Plan`)} &bull; Invoice ${h(m.invoiceNo||m.id)}</p>
              </div>
              <div class="flex items-center gap-2.5 shrink-0">
                <strong class="text-sm font-extrabold text-slate-900">${formatInr(m.amount)}</strong>
                <i data-lucide="chevron-${isOpen?"up":"down"}" class="w-4 h-4 text-slate-400"></i>
              </div>
            </button>
            ${isOpen?`
              <div class="border-t border-slate-100 bg-slate-50/70 p-4 space-y-3">
                <div class="bg-white rounded-2xl border border-slate-100 divide-y divide-slate-100">
                  ${lineItems.map(item=>`
                    <div class="flex items-center justify-between px-3.5 py-2.5 text-xs">
                      <span class="font-semibold text-slate-700">${h(item.name)}</span>
                      <strong class="text-slate-900">${formatInr(item.amount)}</strong>
                    </div>
                  `).join("")}
                  <div class="flex items-center justify-between px-3.5 py-2.5 bg-teal-50/50 text-xs font-extrabold">
                    <span>Monthly Subscription Total</span>
                    <span class="text-teal-800">${formatInr(m.amount)}</span>
                  </div>
                </div>
                <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <div class="space-y-0.5">
                    <div>${m.paidAt?`Paid on ${h(new Date(m.paidAt).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"}))}`:"Monthly campus subscription invoice"}</div>
                    ${m.receiptNo?`<div class="font-mono text-[10.5px] text-emerald-700">Receipt: ${h(m.receiptNo)}${m.razorpayPaymentId?` \u2022 ${h(m.razorpayPaymentId)}`:""}</div>`:""}
                  </div>
                  ${m.status==="paid"?'<span class="es-badge">Verified &amp; Settled</span>':`<button type="button" onclick="fxPaySubscription('${h(m.id)}','${h(m.month||"")}',this)" class="fx-btn">${m.status==="due"?"Pay via Razorpay":"Pre-Pay via Razorpay"} (${formatInr(m.amount)})</button>`}
                </div>
              </div>
            `:""}
          </article>
        `}).join("")}
    </div>
  </div>`}async function fxPaySubscription(id,month,btnEl){const origText=btnEl?btnEl.textContent:"",resetBtn=()=>{btnEl&&(btnEl.disabled=!1,btnEl.textContent=origText)};btnEl&&(btnEl.disabled=!0,btnEl.textContent="Opening Razorpay...");try{const orderRes=await fetch("/api/portal-razorpay",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"create-subscription-order",id,month})}),order=await orderRes.json().catch(()=>({}));if(!orderRes.ok||!order.orderId||!order.keyId)throw new Error(order.error||"Could not start Razorpay subscription checkout.");await fxLoadRazorpayScript();const rzp=new window.Razorpay({key:order.keyId,amount:order.amountPaise,currency:order.currency||"INR",name:order.companyName||(typeof getBrandName=="function"?getBrandName():"EduSphere"),description:`${order.mode==="test"?"[TEST MODE] ":""}School Subscription (${order.label||order.month||id})`,order_id:order.orderId,prefill:{name:order.principalName||"",email:order.schoolEmail||"",contact:order.schoolPhone||""},notes:{schoolId:state.session?.schoolId||"",subscriptionId:order.subscriptionId||id,month:order.month||month||""},theme:{color:"#0e4f57"},modal:{ondismiss:()=>{resetBtn(),showToast("Payment cancelled \u2014 subscription remains unpaid.","error")}},handler:async response=>{btnEl&&(btnEl.disabled=!0,btnEl.textContent="Verifying payment...");try{const verifyRes=await fetch("/api/portal-razorpay",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"verify-subscription-payment",razorpay_order_id:response?.razorpay_order_id,razorpay_payment_id:response?.razorpay_payment_id,razorpay_signature:response?.razorpay_signature})}),data=await verifyRes.json().catch(()=>({}));if(!verifyRes.ok||!data.verified)throw new Error(data.error||"Payment could not be verified. Subscription remains unpaid.");typeof loadExtras=="function"&&await loadExtras(),typeof render=="function"&&render(),showToast(`Subscription verified & paid! Receipt ${data.receiptNo}`,"success")}catch(err){resetBtn(),showToast(err.message||"Payment verification failed. Subscription remains unpaid.","error")}}});rzp.on("payment.failed",resp=>{resetBtn(),showToast(resp?.error?.description||"Payment failed \u2014 subscription remains unpaid.","error")}),rzp.open()}catch(error){resetBtn(),showToast(error.message||"Unable to start Razorpay checkout.","error")}}function fxDmKey(roleA,idA,roleB,idB){const a=`${roleA}:${idA}`,b=`${roleB}:${idB}`;return a<=b?`dm:${a}|${b}`:`dm:${b}|${a}`}function fxRoleBadgeLabel(role){return{principal:"Principal",accountant:"Accountant",librarian:"Librarian",teacher:"Teacher",student:"Student"}[role]||"Staff"}function fxLastMsgPreview(list){return list.length?list[list.length-1]:null}function fxThreadKeyForTarget(target){if(!target)return"";if(target.type==="class"&&target.classId)return`class:${target.classId}`;const s=state.session;if(!s)return"";const effectiveRole=s.inspectedStudentAdm?"student":s.inspectedProfile?.role||s.role,effectiveUserId=s.inspectedStudentAdm||(s.inspectedProfile?s.inspectedProfile.id:s.userId);return target.targetRole&&target.targetLoginId?fxDmKey(effectiveRole,effectiveUserId,target.targetRole,target.targetLoginId):""}function fxClearChatNotificationForTarget(target,force=!1){const s=state.session;if(!s||s.inspectedStudentAdm||s.inspectedProfile)return;const threadKey=fxThreadKeyForTarget(target);if(!threadKey)return;const list=Array.isArray(extras.notifications)?extras.notifications:[],hasMatch=list.some(n=>n&&n.kind==="chat"&&n.threadKey===threadKey);!hasMatch&&!force||(hasMatch&&(extras.notifications=list.filter(n=>!(n&&n.kind==="chat"&&n.threadKey===threadKey))),fetch("/api/portal-extras",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"clear-chat-notifications",threadKey})}).catch(()=>{}))}function fxOpenChatThread(target){FX.chatTarget=target,FX.chatPhotoUrl="",fxClearChatNotificationForTarget(target,!0),render(),setTimeout(()=>{const feed=document.getElementById("fx-chat-feed");feed&&(feed.scrollTop=feed.scrollHeight)},20)}function fxOpenChatNotification(notifId){const n=(extras.notifications||[]).find(item=>item&&item.id===notifId);if(typeof closeModal=="function"&&closeModal(),typeof toggleNotifications=="function"&&(state.notificationsOpen=!1),!n){navigatePortal("messages");return}let target=null;n.channelType==="class"&&n.classId?target={type:"class",classId:n.classId}:n.senderRole&&n.senderLoginId&&(target={type:"dm",targetRole:n.senderRole,targetLoginId:n.senderLoginId,targetName:n.senderName||n.senderLoginId,subtitle:fxRoleBadgeLabel(n.senderRole)}),state.session&&(state.session.activeView="messages"),state.drawerOpen=!1,state.notificationsOpen=!1,target?fxOpenChatThread(target):render()}function renderChatThreadPanel(school,effectiveRole,effectiveUserId,inspecting){const target=FX.chatTarget;!inspecting&&target&&fxClearChatNotificationForTarget(target);const allMsgs=extras.messages||[];let threadMessages=[],title="",subtitle="",canReply=!inspecting,canSendPhoto=!1;if(target.type==="class"){const cls=(extras.classes?.length?extras.classes:getSchoolClasses(school.id)).find(c=>c.id===target.classId);title=cls?`${fxClassLabel(cls)} \xB7 Class Group`:"Class Group",subtitle=`Group chat for class students and faculty \xB7 messages auto-delete after ${FX_CHAT_RETENTION_DAYS} days`,threadMessages=allMsgs.filter(m=>(!m.channelType||m.channelType==="class")&&m.classId===target.classId),["student","teacher","principal"].includes(effectiveRole)||(canReply=!1),canSendPhoto=canReply&&["teacher","principal"].includes(effectiveRole)}else{const key=fxDmKey(effectiveRole,effectiveUserId,target.targetRole,target.targetLoginId);title=target.targetName||target.targetLoginId,subtitle=target.subtitle||fxRoleBadgeLabel(target.targetRole),threadMessages=allMsgs.filter(m=>m.channelType==="dm"&&m.threadKey===key),effectiveRole==="student"&&!["teacher","principal"].includes(target.targetRole)&&(canReply=!1)}const recent=threadMessages.slice(-120);return`<div class="space-y-4 animate-in">
    <div class="flex items-center justify-between gap-2">
      <button type="button" onclick="FX.chatTarget=null;render()" class="es-chip whitespace-nowrap"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Back</button>
      <button type="button" class="es-chip whitespace-nowrap" onclick="fxRefreshMessages()"><i data-lucide="refresh-cw" class="w-3.5 h-3.5 mr-1"></i>Refresh</button>
    </div>
    <section class="es-card p-4 space-y-3">
      <div class="flex items-center justify-between gap-3 border-b border-[color:var(--es-line)] pb-3">
        <div class="flex items-center gap-3 min-w-0">
          <span class="es-row__icon shrink-0"><i data-lucide="${target.type==="class"?"users":"user-round"}" class="w-5 h-5"></i></span>
          <div class="min-w-0">
            <h1 class="text-[15px] font-extrabold text-[color:var(--es-ink)] truncate">${h(title)}</h1>
            <p class="text-[11.5px] text-[color:var(--es-ink-soft)] truncate">${h(subtitle)}</p>
          </div>
        </div>
      </div>
      <div id="fx-chat-feed" class="max-h-[52dvh] min-h-[220px] overflow-y-auto space-y-2.5 px-0.5 py-1">
        ${recent.length?recent.map(m=>{const mine=m.senderLoginId===effectiveUserId&&m.senderRole===effectiveRole,timeText=new Date(m.createdAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}),dateShort=new Date(m.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"});return`<div class="flex ${mine?"justify-end":"justify-start"}">
            <article class="max-w-[85%] rounded-2xl px-3.5 py-2.5 ${mine?"bg-[#0e4f57] text-white rounded-br-sm":"bg-slate-100 text-[color:var(--es-ink)] rounded-bl-sm"}">
              ${mine?"":`<p class="text-[10.5px] font-extrabold text-[color:var(--es-teal-700)] mb-0.5">${h(m.senderName||"School member")}${target.type==="class"?" &middot; "+h(fxRoleBadgeLabel(m.senderRole)):""}</p>`}
              ${String(m.text||"").trim()?`<p class="text-[13px] leading-relaxed whitespace-pre-wrap break-words">${h(m.text)}</p>`:""}
              ${m.photoUrl?`<a href="${h(m.photoUrl)}" target="_blank" rel="noopener noreferrer" class="block mt-1.5" aria-label="Open shared photo in a new tab"><img src="${h(m.photoUrl)}" alt="Shared photo" loading="lazy" class="rounded-xl max-h-64 w-auto max-w-full border ${mine?"border-white/20":"border-black/5"}"></a>`:""}
              <time class="block text-[10px] mt-1 tabular-nums ${mine?"text-teal-100/90 text-right":"text-[color:var(--es-ink-soft)]"}">${h(dateShort)} &middot; ${h(timeText)}</time>
            </article>
          </div>`}).join(""):'<p class="es-empty py-10">No messages yet. Say hello below.</p>'}
      </div>
      ${canReply?`<form onsubmit="fxSendChatMessage(event)" class="border-t border-[color:var(--es-line)] pt-3 space-y-2">
        ${canSendPhoto&&FX.chatPhotoUrl?`<div class="flex items-center gap-2">
          <img src="${h(FX.chatPhotoUrl)}" alt="Photo ready to send" class="h-16 w-16 rounded-xl object-cover border border-[color:var(--es-line)]">
          <span class="text-[11px] font-semibold text-[color:var(--es-ink-soft)] min-w-0 flex-1">Photo attached \u2014 add a caption or send now.</span>
          <button type="button" onclick="fxChatClearPhoto()" class="es-chip shrink-0" aria-label="Remove attached photo"><i data-lucide="x" class="w-3.5 h-3.5 mr-1" aria-hidden="true"></i>Remove</button>
        </div>`:""}
        <div class="flex items-end gap-2">
          ${canSendPhoto?`<label class="min-h-[44px] w-11 shrink-0 rounded-xl border border-[color:var(--es-line)] bg-white text-[color:var(--es-ink)] hover:bg-[color:var(--es-bg)] flex items-center justify-center cursor-pointer" title="Send a photo" aria-label="Attach a photo to this message">
            <i data-lucide="image-plus" class="w-5 h-5" aria-hidden="true"></i>
            <input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" class="sr-only" onchange="fxChatAttachPhoto(this)">
          </label>`:""}
          <div class="flex-1 min-w-0">
            <label class="sr-only" for="fx-chat-input">Write a message</label>
            <textarea id="fx-chat-input" name="text" rows="2" maxlength="1200" ${FX.chatPhotoUrl?"":"required"} oninput="FX.chatDraft=this.value" placeholder="${canSendPhoto?"Type your message or attach a photo...":"Type your message..."}" class="fx-input resize-none">${h(FX.chatDraft||"")}</textarea>
          </div>
          <button type="submit" class="fx-btn min-h-[44px] px-4 shrink-0 whitespace-nowrap flex items-center gap-1.5"><i data-lucide="send" class="w-4 h-4"></i>Send</button>
        </div>
      </form>`:`<p class="text-xs font-semibold text-[color:var(--es-ink-soft)] border-t border-[color:var(--es-line)] pt-3">${inspecting?"Read-only preview mode.":"Students cannot send direct messages to Accountant or Librarian accounts."}</p>`}
    </section>
  </div>`}function renderStudentMessagesDirectory(school,student,effectiveUserId){const cat=FX.chatCategory==="faculty"?"faculty":"class",classes=extras.classes?.length?extras.classes:getSchoolClasses(school.id),cls=classes.find(c=>c.id===student.classId),prin=extras.schoolPrincipal&&extras.schoolPrincipal.id?extras.schoolPrincipal:school.principalId||school.principalLoginId||school.principalName?{id:school.principalId||school.principalLoginId||"prin",name:school.principalName||"Principal",role:"principal"}:null,teachers=(extras.teachers?.length?extras.teachers:getSchoolTeachers(school.id)).filter(t=>!["principal","accountant","librarian"].includes(String(t.role||"").toLowerCase())),incharge=teachers.find(t=>t.assignedClassId===student.classId)||teachers.find(t=>cls?.classIncharge&&t.name.toLowerCase()===String(cls.classIncharge).toLowerCase())||null,allMsgs=extras.messages||[],lastClassMsg=fxLastMsgPreview(allMsgs.filter(m=>(!m.channelType||m.channelType==="class")&&m.classId===student.classId)),officeThreads=new Map;allMsgs.forEach(m=>{if(m.channelType!=="dm")return;const otherRole=m.senderLoginId===effectiveUserId&&m.senderRole==="student"?m.targetRole:m.senderRole,otherId=m.senderLoginId===effectiveUserId&&m.senderRole==="student"?m.targetLoginId:m.senderLoginId,otherName=m.senderLoginId===effectiveUserId&&m.senderRole==="student"?m.targetName:m.senderName;otherRole==="teacher"||otherRole==="student"||otherRole==="principal"||officeThreads.set(`${otherRole}:${otherId}`,{role:otherRole,id:otherId,name:otherName||fxRoleBadgeLabel(otherRole),last:m})});const classSection=`<section class="es-card p-4 space-y-2">
    <p class="text-[11px] font-bold text-[color:var(--es-ink-soft)]">Class Group &amp; Incharge</p>
    <button type="button" onclick="fxOpenChatThread(${h(JSON.stringify({type:"class",classId:student.classId}))})" class="es-row w-full text-left hover:bg-slate-50/80 rounded-xl px-2 transition">
      <span class="es-row__icon"><i data-lucide="users" class="w-5 h-5"></i></span>
      <div class="min-w-0 flex-1">
        <p class="es-row__title truncate">${h(cls?fxClassLabel(cls):"My Class")} &middot; Class Group</p>
        <p class="es-row__sub truncate">${lastClassMsg?`${h(lastClassMsg.senderName)}: ${h(fxMessagePreview(lastClassMsg))}`:"Message your class group"}</p>
      </div>
      <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
    </button>
    ${incharge?`<button type="button" onclick="fxOpenChatThread(${h(JSON.stringify({type:"dm",targetRole:"teacher",targetLoginId:incharge.id,targetName:incharge.name,subtitle:`Class Incharge \xB7 ${incharge.subject||"Faculty"}`}))})" class="es-row w-full text-left hover:bg-slate-50/80 rounded-xl px-2 transition">
      <span class="es-row__icon"><i data-lucide="user-check" class="w-5 h-5"></i></span>
      <div class="min-w-0 flex-1">
        <p class="es-row__title truncate">${h(incharge.name)}</p>
        <p class="es-row__sub truncate">Class Incharge &middot; ${h(incharge.subject||"Faculty")}</p>
      </div>
      <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
    </button>`:`<div class="es-row px-2"><span class="es-row__icon"><i data-lucide="user-check" class="w-5 h-5"></i></span><div class="min-w-0 flex-1"><p class="es-row__title">Class Incharge</p><p class="es-row__sub">${h(cls?.classIncharge||"Not assigned yet")}</p></div></div>`}
  </section>`,prinThreadKey=prin?fxDmKey("student",effectiveUserId,"principal",prin.id):"",lastPrinMsg=prin?fxLastMsgPreview(allMsgs.filter(m=>m.channelType==="dm"&&m.threadKey===prinThreadKey)):null,prinHtml=prin?`<button type="button" onclick="fxOpenChatThread(${h(JSON.stringify({type:"dm",targetRole:"principal",targetLoginId:prin.id,targetName:prin.name,subtitle:"Principal \xB7 School Head"}))})" class="es-row w-full text-left hover:bg-slate-50/80 rounded-xl px-2 transition">
      <span class="es-row__icon"><i data-lucide="shield-check" class="w-5 h-5"></i></span>
      <div class="min-w-0 flex-1">
        <p class="es-row__title truncate">${h(prin.name)}</p>
        <p class="es-row__sub truncate">${lastPrinMsg?h(fxMessagePreview(lastPrinMsg)):"Principal \xB7 School Head"}</p>
      </div>
      <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
    </button>`:"",facultySection=`<section class="es-card p-4 space-y-2">
    <p class="text-[11px] font-bold text-[color:var(--es-ink-soft)]">Principal &amp; All Teachers</p>
    ${prinHtml}
    ${teachers.length?teachers.map(t=>{const dmThreadKey=fxDmKey("student",effectiveUserId,"teacher",t.id),last=fxLastMsgPreview(allMsgs.filter(m=>m.channelType==="dm"&&m.threadKey===dmThreadKey)),tCls=classes.find(c=>c.id===t.assignedClassId),isMyIncharge=incharge&&incharge.id===t.id,meta=[t.subject||"Faculty",isMyIncharge?"Class Incharge":tCls?fxClassLabel(tCls):""].filter(Boolean).join(" \xB7 ");return`<button type="button" onclick="fxOpenChatThread(${h(JSON.stringify({type:"dm",targetRole:"teacher",targetLoginId:t.id,targetName:t.name,subtitle:`Teacher \xB7 ${t.subject||"Faculty"}`}))})" class="es-row w-full text-left hover:bg-slate-50/80 rounded-xl px-2 transition">
        <span class="es-row__icon"><i data-lucide="graduation-cap" class="w-5 h-5"></i></span>
        <div class="min-w-0 flex-1">
          <p class="es-row__title truncate">${h(t.name)}</p>
          <p class="es-row__sub truncate">${h(last?fxMessagePreview(last):meta)}</p>
        </div>
        <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
      </button>`}).join(""):prinHtml?"":'<p class="es-empty">No faculty found.</p>'}
  </section>`,officeInbox=officeThreads.size?`<section class="es-card p-4 space-y-2">
    <p class="text-[11px] font-bold text-[color:var(--es-ink-soft)]">School Office Messages (View only)</p>
    ${[...officeThreads.values()].map(item=>`<button type="button" onclick="fxOpenChatThread(${h(JSON.stringify({type:"dm",targetRole:item.role,targetLoginId:item.id,targetName:item.name,subtitle:`${fxRoleBadgeLabel(item.role)} \xB7 View only`}))})" class="es-row w-full text-left hover:bg-slate-50/80 rounded-xl px-2 transition">
      <span class="es-row__icon"><i data-lucide="mail" class="w-5 h-5"></i></span>
      <div class="min-w-0 flex-1">
        <p class="es-row__title truncate">${h(item.name)} &middot; ${h(fxRoleBadgeLabel(item.role))}</p>
        <p class="es-row__sub truncate">${h(fxMessagePreview(item.last))}</p>
      </div>
      <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
    </button>`).join("")}
  </section>`:"";return`<div class="space-y-4 animate-in">
    <div class="flex items-center justify-between gap-2">${fxBack()}<button type="button" class="es-chip" onclick="fxRefreshMessages()">Refresh</button></div>
    ${fxHero("Messages","Chat with your class group, Principal, or teachers","messages-square")}
    <div class="es-tabs" role="tablist" aria-label="Chat categories">
      <button type="button" role="tab" aria-selected="${cat==="class"}" onclick="FX.chatCategory='class';render()" class="es-tab whitespace-nowrap ${cat==="class"?"es-tab--on":""}">Class</button>
      <button type="button" role="tab" aria-selected="${cat==="faculty"}" onclick="FX.chatCategory='faculty';render()" class="es-tab whitespace-nowrap ${cat==="faculty"?"es-tab--on":""}">Faculty (${teachers.length+(prin?1:0)})</button>
    </div>
    ${cat==="class"?classSection:facultySection}
    ${officeInbox}
  </div>`}function fxRenderChatStudentRows(cls,allStudents,effectiveRole,effectiveUserId,allMsgs,query){const q=(query||"").trim().toLowerCase(),classStudents=allStudents.filter(s=>s.classId===(cls?cls.id:FX.chatClassId)).filter(s=>!q||String(s.name||"").toLowerCase().includes(q)||String(s.adm||"").toLowerCase().includes(q)).sort((a,b)=>String(a.name||"").localeCompare(String(b.name||"")));return classStudents.length?classStudents.map(stu=>{const dmKey=fxDmKey(effectiveRole,effectiveUserId,"student",stu.adm),last=fxLastMsgPreview(allMsgs.filter(m=>m.channelType==="dm"&&m.threadKey===dmKey));return`<button type="button" onclick="fxOpenChatThread(${h(JSON.stringify({type:"dm",targetRole:"student",targetLoginId:stu.adm,targetName:stu.name,subtitle:`${cls?fxClassLabel(cls):"Student"} \xB7 ADM ${stu.adm}`}))})" class="es-row w-full text-left hover:bg-slate-50/80 rounded-xl px-2 transition">
      <span class="es-row__icon"><i data-lucide="user-round" class="w-5 h-5"></i></span>
      <div class="min-w-0 flex-1">
        <p class="es-row__title truncate">${h(stu.name)}</p>
        <p class="es-row__sub truncate tabular-nums">${last?h(fxMessagePreview(last)):`ADM ${h(stu.adm)}`}</p>
      </div>
      <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
    </button>`}).join(""):'<p class="es-empty">No students match in this class.</p>'}function fxFilterChatStudents(query){FX.chatSearch=query;const listEl=document.getElementById("fx-chat-student-list");if(!listEl||!FX.chatClassId)return;const school=getCurrentSchool();if(!school)return;const cls=(extras.classes?.length?extras.classes:getSchoolClasses(school.id)).find(c=>c.id===FX.chatClassId)||{id:FX.chatClassId},allStudents=extras.chatStudents?.length?extras.chatStudents:getSchoolStudents(school.id),effectiveRole=state.session.inspectedStudentAdm?"student":state.session.inspectedProfile?.role||state.session.role,effectiveUserId=state.session.inspectedStudentAdm||state.session.inspectedProfile?.id||state.session.userId;listEl.innerHTML=fxRenderChatStudentRows(cls,allStudents,effectiveRole,effectiveUserId,extras.messages||[],query),refreshLucideIcons()}function renderStaffMessagesDirectory(school,effectiveRole,effectiveUserId){const cat=FX.chatCategory==="staff"?"staff":"classes",classes=extras.classes?.length?extras.classes:getSchoolClasses(school.id),allStudents=extras.chatStudents?.length?extras.chatStudents:getSchoolStudents(school.id),allMsgs=extras.messages||[],roleRank={principal:0,accountant:1,librarian:2,teacher:3};let staffList=(extras.staffDirectory||[]).length?[...extras.staffDirectory]:[{id:school.principalLoginId||"prin",name:school.principalName||"Principal",role:"principal",subject:""},...getSchoolTeachers(school.id).map(t=>({id:t.id,name:t.name,role:"teacher",subject:t.subject||"",assignedClassId:t.assignedClassId||""}))];staffList=staffList.filter(person=>!(person.role===effectiveRole&&person.id===effectiveUserId)).sort((a,b)=>(roleRank[a.role]??9)-(roleRank[b.role]??9)||String(a.name||"").localeCompare(String(b.name||"")));let classesHtml="";if(!FX.chatClassId)classesHtml=`<section class="es-card p-4 space-y-2">
      <p class="text-[11px] font-bold text-[color:var(--es-ink-soft)]">Select a Class</p>
      ${classes.length?classes.map(cls=>{const count=allStudents.filter(s=>s.classId===cls.id).length;return`<button type="button" onclick="FX.chatClassId='${h(cls.id)}';FX.chatSearch='';render()" class="es-row w-full text-left hover:bg-slate-50/80 rounded-xl px-2 transition">
          <span class="es-row__icon"><i data-lucide="building-2" class="w-5 h-5"></i></span>
          <div class="min-w-0 flex-1">
            <p class="es-row__title truncate">${h(fxClassLabel(cls))}</p>
            <p class="es-row__sub truncate tabular-nums">${count} student${count===1?"":"s"}${cls.classIncharge?" &middot; Incharge: "+h(cls.classIncharge):""}</p>
          </div>
          <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
        </button>`}).join(""):'<p class="es-empty">No classes found.</p>'}
    </section>`;else{const cls=classes.find(c=>c.id===FX.chatClassId),canClassGroup=["teacher","principal"].includes(effectiveRole),lastGroup=fxLastMsgPreview(allMsgs.filter(m=>(!m.channelType||m.channelType==="class")&&m.classId===FX.chatClassId));classesHtml=`<section class="es-card p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <button type="button" onclick="FX.chatClassId=null;FX.chatSearch='';render()" class="es-chip whitespace-nowrap"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>All classes</button>
        <span class="text-xs font-extrabold text-[color:var(--es-ink)] truncate">${h(cls?fxClassLabel(cls):"Class")}</span>
      </div>
      ${canClassGroup&&cls?`<button type="button" onclick="fxOpenChatThread(${h(JSON.stringify({type:"class",classId:cls.id}))})" class="es-row w-full text-left hover:bg-slate-50/80 rounded-xl px-2 transition bg-teal-50/50">
        <span class="es-row__icon"><i data-lucide="users" class="w-5 h-5"></i></span>
        <div class="min-w-0 flex-1">
          <p class="es-row__title truncate">${h(fxClassLabel(cls))} &middot; Class Group</p>
          <p class="es-row__sub truncate">${lastGroup?`${h(lastGroup.senderName)}: ${h(fxMessagePreview(lastGroup))}`:"Send announcement or message to entire class"}</p>
        </div>
        <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
      </button>`:""}
      <input id="fx-chat-student-search" type="search" value="${h(FX.chatSearch||"")}" oninput="fxFilterChatStudents(this.value)" placeholder="Search student name or ADM..." class="fx-input" aria-label="Search students in class">
      <div id="fx-chat-student-list" class="divide-y divide-[color:var(--es-line)]">
        ${fxRenderChatStudentRows(cls,allStudents,effectiveRole,effectiveUserId,allMsgs,FX.chatSearch)}
      </div>
    </section>`}const staffHtml=`<section class="es-card p-4 space-y-2">
    <p class="text-[11px] font-bold text-[color:var(--es-ink-soft)]">Principal, Accountant, Librarian &amp; Teachers</p>
    ${staffList.length?staffList.map(person=>{const dmKey=fxDmKey(effectiveRole,effectiveUserId,person.role,person.id),last=fxLastMsgPreview(allMsgs.filter(m=>m.channelType==="dm"&&m.threadKey===dmKey)),roleTitle=fxRoleBadgeLabel(person.role),subText=person.subject?`${roleTitle} \xB7 ${person.subject}`:roleTitle,icon=person.role==="principal"?"shield-check":person.role==="accountant"?"badge-indian-rupee":person.role==="librarian"?"library":"graduation-cap";return`<button type="button" onclick="fxOpenChatThread(${h(JSON.stringify({type:"dm",targetRole:person.role,targetLoginId:person.id,targetName:person.name,subtitle:subText}))})" class="es-row w-full text-left hover:bg-slate-50/80 rounded-xl px-2 transition">
        <span class="es-row__icon"><i data-lucide="${icon}" class="w-5 h-5"></i></span>
        <div class="min-w-0 flex-1">
          <p class="es-row__title truncate">${h(person.name)}</p>
          <p class="es-row__sub truncate">${last?`${h(subText)} &middot; ${h(fxMessagePreview(last))}`:h(subText)}</p>
        </div>
        <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
      </button>`}).join(""):'<p class="es-empty">No other staff members found.</p>'}
  </section>`;return`<div class="space-y-4 animate-in">
    <div class="flex items-center justify-between gap-2">${fxBack()}<button type="button" class="es-chip" onclick="fxRefreshMessages()">Refresh</button></div>
    ${fxHero("Messages","Browse classes or school staff to start a chat","messages-square")}
    <div class="es-tabs" role="tablist" aria-label="Chat categories">
      <button type="button" role="tab" aria-selected="${cat==="classes"}" onclick="FX.chatCategory='classes';render()" class="es-tab whitespace-nowrap ${cat==="classes"?"es-tab--on":""}">Classes (${classes.length})</button>
      <button type="button" role="tab" aria-selected="${cat==="staff"}" onclick="FX.chatCategory='staff';render()" class="es-tab whitespace-nowrap ${cat==="staff"?"es-tab--on":""}">Staff (${staffList.length})</button>
    </div>
    ${cat==="classes"?classesHtml:staffHtml}
  </div>`}function renderClassMessagesView(school){const inspecting=!!(state.session.inspectedStudentAdm||state.session.inspectedProfile),effectiveRole=state.session.inspectedStudentAdm?"student":state.session.inspectedProfile?.role||state.session.role,effectiveUserId=state.session.inspectedStudentAdm||state.session.inspectedProfile?.id||state.session.userId,ownerKey=`${effectiveRole}:${effectiveUserId}`;if(FX.chatOwnerKey!==ownerKey&&(FX.chatOwnerKey=ownerKey,FX.chatCategory=null,FX.chatClassId=null,FX.chatTarget=null,FX.chatSearch=""),!["student","teacher","principal","accountant","librarian"].includes(effectiveRole))return fxBack("Dashboard")+'<div class="es-card p-4"><p class="es-empty">Messaging is not available for this account.</p></div>';if(effectiveRole==="teacher"&&fxIsTeacherLocked()){const prin=fxPrincipalContactForTeacher(school);return FX.chatTarget={type:"dm",targetRole:"principal",targetLoginId:prin.id,targetName:prin.name,subtitle:"Principal \xB7 Console Chat"},renderChatThreadPanel(school,effectiveRole,effectiveUserId,inspecting).replace('onclick="FX.chatTarget=null;render()"',`onclick="FX.chatTarget=null;navigatePortal('dashboard')"`)}if(FX.chatTarget)return renderChatThreadPanel(school,effectiveRole,effectiveUserId,inspecting);if(effectiveRole==="student"){const student=fxStudentOf(effectiveUserId);return student?renderStudentMessagesDirectory(school,student,effectiveUserId):fxBack("Dashboard")+'<div class="es-card p-4"><p class="es-empty">Student profile not found.</p></div>'}return renderStaffMessagesDirectory(school,effectiveRole,effectiveUserId)}async function fxChatAttachPhoto(inputEl){const file=inputEl?.files?.[0];if(!file)return;const err=fxValidateUploadFile(file,!0);if(err){showToast(err,"error"),inputEl.value="";return}showToast("Uploading photo...","success","chat-photo");try{const photoUrl=(await fxUpload([file],{imageOnly:!0}))[0]?.url;if(!photoUrl)throw new Error("Photo upload failed.");FX.chatPhotoUrl=photoUrl,render(),showToast("Photo ready to send.","success","chat-photo")}catch(error){showToast(error.message||"Unable to upload photo.","error","chat-photo")}finally{inputEl.value=""}}function fxChatClearPhoto(){FX.chatPhotoUrl="",render()}async function fxSendChatMessage(event){event.preventDefault();const target=FX.chatTarget;if(!target)return;const form=event.currentTarget,textValue=form.text.value,photoUrl=target.type==="class"&&FX.chatPhotoUrl||"";if((!textValue||!textValue.trim())&&!photoUrl)return;const submit=form.querySelector('button[type="submit"]');submit&&(submit.disabled=!0);try{target.type==="class"?await extraAction({action:"send-class-message",classId:target.classId,text:textValue,...photoUrl?{photoUrl}:{}}):await extraAction({action:"send-dm-message",targetRole:target.targetRole,targetLoginId:target.targetLoginId,text:textValue}),FX.chatDraft="",FX.chatPhotoUrl="",form.reset(),render(),setTimeout(()=>{const feed=document.getElementById("fx-chat-feed");feed&&(feed.scrollTop=feed.scrollHeight)},20)}catch(error){showToast(error.message,"error"),submit&&(submit.disabled=!1)}}async function fxRefreshMessages(){await loadExtras(),render(),setTimeout(()=>{const feed=document.getElementById("fx-chat-feed");feed&&(feed.scrollTop=feed.scrollHeight)},20)}function fxIsAbsentAlert(n){return!!(n&&(n.actionView==="attendance"||n.title==="Attendance Alert"||/marked absent/i.test(String(n.body||""))))}function fxDedupeNotifications(list){const seen=new Set;return(Array.isArray(list)?list:[]).filter(n=>{if(!n)return!1;const key=n.kind==="chat"?`chat:${n.threadKey||n.id}`:n.kind==="subscription_reminder"?`sub:${n.month||n.id}`:String(n.title||"Alert").trim().toLowerCase();return seen.has(key)?!1:(seen.add(key),!0)})}function renderNoticesBoardView(school){const{role,inspectedStudentAdm,inspectedProfile}=state.session,effectiveRole=inspectedStudentAdm?"student":inspectedProfile?.role||role,inspecting=!!(inspectedStudentAdm||inspectedProfile),canPost=(effectiveRole==="principal"||effectiveRole==="teacher")&&!inspecting,teacherName=(fxTeacherSelf()||{}).name,canDelete=n=>!inspecting&&(effectiveRole==="principal"||effectiveRole==="teacher"&&(n.author===teacherName||n.author===`${teacherName} (Faculty)`)),notices=getVisibleNoticesForSession(),notes=fxDedupeNotifications(extras.notifications);return`<div class="space-y-4 animate-in"><div class="flex items-center justify-between">${fxBack()}<div class="flex items-center gap-2">${canPost?'<button onclick="openPostNoticeModal()" class="es-chip es-chip--solid"><i data-lucide="plus" class="w-3.5 h-3.5 mr-1"></i>Post notice</button>':""}<button type="button" onclick="navigatePortal('dashboard')" class="es-chip p-2" aria-label="Close notices"><i data-lucide="x" class="w-4 h-4" aria-hidden="true"></i></button></div></div>
    ${fxHero("Notices Board",`${notices.length} active announcements`,"megaphone")}
    ${notes.length?esPanel("For you",notes.slice(0,15).map(n=>{const isChat=n.kind==="chat",isSub=n.kind==="subscription_reminder";return`<div class="es-row"><span class="es-row__icon"><i data-lucide="${isChat?"message-square":isSub?"credit-card":"bell"}" class="w-5 h-5"></i></span><div class="min-w-0 flex-1"><p class="es-row__title">${h(n.title)}</p><p class="es-row__sub">${h(n.body)}</p>${isChat?`<button type="button" onclick="fxOpenChatNotification('${h(n.id)}')" class="es-chip es-chip--solid mt-2">Open Chat</button>`:""}${isSub?`<button type="button" onclick="navigatePortal('principal-subscription')" class="es-chip es-chip--solid mt-2">View Subscription</button>`:""}${fxIsAbsentAlert(n)?`<button type="button" onclick="markAllNoticesRead();navigatePortal('attendance')" class="es-chip es-chip--solid mt-2">View Attendance</button>`:""}${n.date?`<p class="text-[10.5px] text-[color:var(--es-ink-soft)] mt-1 tabular-nums">${h(n.date)}</p>`:""}</div>${n.read?"":'<span class="es-badge es-badge--bad">New</span>'}</div>`}).join("")):""}
    ${notices.length?notices.map(n=>`<article class="es-card p-4 space-y-2"><div class="flex items-center justify-between gap-2"><div class="flex gap-1.5 flex-wrap"><span class="es-badge">${h(n.category)}</span><span class="es-badge es-badge--warn">${h(getAudienceLabel(n.targetAudience))}</span></div><div class="flex items-center gap-2"><span class="text-[11px] text-[color:var(--es-ink-soft)]">${h(n.date)}</span>${canDelete(n)?`<button onclick="deleteNoticePrompt(${h(JSON.stringify(String(n.id)))})" class="text-rose-600" aria-label="Delete notice"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>`:""}</div></div>
      <h2 onclick="openNoticeDetailModal(${h(JSON.stringify(String(n.id)))})" class="cursor-pointer text-[14px] font-extrabold">${h(n.title)}</h2>
      ${n.photoUrl?`<button type="button" onclick="fxViewImage(${h(JSON.stringify(String(n.photoUrl)))})" class="block w-full rounded-2xl overflow-hidden bg-slate-100"><img src="${h(n.photoUrl)}" alt="Notice photo" class="w-full max-h-48 object-cover"></button>`:""}
      <p class="text-[12.5px] leading-relaxed text-[color:var(--es-ink-soft)] line-clamp-3">${h(n.body)}</p><div class="flex items-center justify-between text-[11px] text-[color:var(--es-ink-soft)]"><span>By ${h(n.author)}</span><button onclick="openNoticeDetailModal(${h(JSON.stringify(String(n.id)))})" class="font-bold text-[color:var(--es-teal-700)]">Read full</button></div></article>`).join(""):'<div class="es-card"><p class="es-empty">No notices yet.</p></div>'}</div>`}function openPersonalNotificationModal(notifId){const n=(extras.notifications||[]).find(item=>item.id===notifId);if(!n)return;if(n.kind==="chat"){fxOpenChatNotification(n.id);return}const s=state.session,canMark=s&&["student","teacher","principal","accountant","librarian"].includes(s.role)&&!s.inspectedStudentAdm&&!s.inspectedProfile;!n.read&&canMark&&(n.read=!0,render(!0,!0),extraAction({action:"read-notifications",id:n.id}).catch(()=>{}));const isAbsent=fxIsAbsentAlert(n),isSubReminder=n.kind==="subscription_reminder";openModal(`<div class="p-5 space-y-3 overflow-y-auto">
    <div class="flex items-start justify-between gap-2">
      <div>
        <span class="es-badge">${isAbsent?"Attendance Alert":isSubReminder?"Subscription Reminder":"Personal Alert"}</span>
        <h3 class="text-base font-extrabold mt-2 text-slate-900">${h(n.title||"Notification")}</h3>
        ${n.date?`<p class="text-[11px] text-[color:var(--es-ink-soft)] mt-0.5 tabular-nums">${h(n.date)}</p>`:""}
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <p class="text-[13px] leading-relaxed whitespace-pre-wrap text-slate-700">${h(n.body||"")}</p>
    <div class="pt-2 flex flex-wrap gap-2">
      ${isAbsent?`<button type="button" onclick="closeModal();toggleNotifications(false);navigatePortal('attendance')" class="es-chip es-chip--solid">View Attendance</button>`:""}
      ${isSubReminder?`<button type="button" onclick="closeModal();toggleNotifications(false);navigatePortal('principal-subscription')" class="es-chip es-chip--solid">View Subscription</button>`:""}
      <button type="button" onclick="closeModal()" class="fx-btn flex-1">Close</button>
    </div>
  </div>`)}function openNoticeDetailModal(noticeId){const n=state.db.notices.find(item=>item.id===noticeId&&item.schoolId===state.session.schoolId);if(!n)return;const alreadyPersisted=Array.isArray(extras.myReadNoticeIds)&&extras.myReadNoticeIds.includes(n.id),wasUnread=!!n.unread;(n.unread||!alreadyPersisted)&&(n.unread=!1,extras.myReadNoticeIds=[...new Set([...Array.isArray(extras.myReadNoticeIds)?extras.myReadNoticeIds:[],n.id])],extraAction({action:"mark-notice-read",noticeId:n.id}).catch(()=>{}),wasUnread&&(state.session?.role==="principal"||state.session?.role==="teacher")&&saveDB(),render(!0,!0)),openModal(`<div class="p-5 space-y-3 overflow-y-auto"><div class="flex items-start justify-between gap-2"><div><div class="flex gap-1.5 flex-wrap"><span class="es-badge">${h(n.category)}</span><span class="es-badge es-badge--warn">${h(getAudienceLabel(n.targetAudience))}</span></div><h3 class="text-base font-extrabold mt-2">${h(n.title)}</h3><p class="text-[11px] text-[color:var(--es-ink-soft)]">${h(n.date)} &bull; ${h(n.author)}</p></div><button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button></div>
    ${n.photoUrl?`<button type="button" onclick="fxViewImage(${h(JSON.stringify(String(n.photoUrl)))})" class="block w-full"><img src="${h(n.photoUrl)}" alt="Notice photo" class="w-full rounded-2xl"></button>`:""}<p class="text-[13px] leading-relaxed whitespace-pre-wrap">${h(n.body)}</p>
    <div class="pt-2"><button type="button" onclick="closeModal()" class="fx-btn w-full">Close</button></div></div>`)}const _fxOpenPostNotice=openPostNoticeModal;openPostNoticeModal=function(){_fxOpenPostNotice();const submit=document.querySelector('form[onsubmit^="submitNewNotice"] button[type="submit"]');submit&&submit.insertAdjacentHTML("beforebegin",'<div><label class="block text-xs font-bold text-slate-700 mb-1" for="notice-photo-input">Photo (PNG, JPG, JPEG \u2014 optional)</label><input id="notice-photo-input" type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" class="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"></div>')};const _fxSubmitNotice=submitNewNotice;submitNewNotice=async function(e){e.preventDefault();const file=(document.getElementById("notice-photo-input")||{}).files&&document.getElementById("notice-photo-input").files[0];let photoUrl="";if(file)try{photoUrl=(await fxUpload([file],{imageOnly:!0}))[0].url}catch(error){showToast(error.message,"error");return}if(_fxSubmitNotice(e),photoUrl){const latest=state.db.notices[0];latest&&(latest.photoUrl=photoUrl,saveDB(),render())}};const _fxUnread=getUnreadNoticeCount;getUnreadNoticeCount=function(){const s=state.session,readSet=new Set(Array.isArray(extras.myReadNoticeIds)?extras.myReadNoticeIds:[]),unreadNotices=getVisibleNoticesForSession().filter(n=>n.unread&&!readSet.has(n.id)).length,extra=(s?fxDedupeNotifications(extras.notifications):[]).filter(n=>!n.read).length;return unreadNotices+extra};const _fxMarkRead=markAllNoticesRead;markAllNoticesRead=function(){const visible=getVisibleNoticesForSession(),ids=visible.map(n=>n.id).filter(Boolean),persisted=new Set(Array.isArray(extras.myReadNoticeIds)?extras.myReadNoticeIds:[]),unreadIds=visible.filter(n=>n.unread||!persisted.has(n.id)).map(n=>n.id).filter(Boolean);ids.length&&(extras.myReadNoticeIds=[...new Set([...persisted,...ids])],unreadIds.length&&extraAction({action:"mark-notice-read",noticeIds:unreadIds}).catch(()=>{})),visible.forEach(n=>{n.unread&&(n.unread=!1)}),(state.session?.role==="principal"||state.session?.role==="teacher")&&_fxMarkRead();const s=state.session;s&&["student","teacher","principal","accountant","librarian"].includes(s.role)&&!s.inspectedStudentAdm&&!s.inspectedProfile&&(extras.notifications||[]).some(n=>n.kind!=="chat"&&!n.read)&&(extras.notifications.forEach(n=>{n.kind!=="chat"&&(n.read=!0)}),extraAction({action:"read-notifications"}).catch(()=>{}))};function fxShowNotifications(){const s=state.session;if(!s||!["student","teacher","principal","accountant","librarian"].includes(s.role)||s.inspectedStudentAdm||s.inspectedProfile||state.screen!=="portal"||s.role==="teacher"&&fxIsTeacherLocked()||(document.getElementById("toast-container")?.children?.length||0)>0||window.__esLoginAt&&Date.now()-window.__esLoginAt<3500)return;const fresh=fxDedupeNotifications((extras.notifications||[]).filter(n=>n.kind!=="chat"&&!n.read&&!FX.notifShown[n.id]));!fresh.length||document.getElementById("modal-root").innerHTML.trim()||((extras.notifications||[]).forEach(n=>{n.kind!=="chat"&&!n.read&&(FX.notifShown[n.id]=!0)}),openModal(`<div class="p-6 space-y-3"><div class="flex items-center justify-between gap-2"><div class="flex items-center gap-2"><span class="es-stat__icon"><i data-lucide="bell" class="w-5 h-5"></i></span><h3 class="text-base font-extrabold">New for you</h3></div><button type="button" onclick="closeModal();markAllNoticesRead()" aria-label="Dismiss new updates" class="rounded-xl p-2 text-[color:var(--es-ink-soft)] hover:bg-slate-100"><i data-lucide="x" class="w-4 h-4"></i></button></div>${fresh.map(n=>`<div class="es-card p-3 space-y-1.5"><p class="text-[13px] font-extrabold">${h(n.title)}</p><p class="text-[12px] text-[color:var(--es-ink-soft)]">${h(n.body)}</p>${fxIsAbsentAlert(n)?`<button type="button" onclick="closeModal();markAllNoticesRead();navigatePortal('attendance')" class="es-chip es-chip--solid">View Attendance</button>`:""}${n.kind==="subscription_reminder"?`<button type="button" onclick="closeModal();markAllNoticesRead();navigatePortal('principal-subscription')" class="es-chip es-chip--solid">View Subscription</button>`:""}</div>`).join("")}<button type="button" class="fx-btn w-full" onclick="closeModal();markAllNoticesRead()">OK</button></div>`))}function fxFormatTestDate(dateStr){if(!dateStr||!/^\d{4}-\d{2}-\d{2}$/.test(dateStr))return dateStr||"";const d=new Date(`${dateStr}T00:00:00`);return Number.isNaN(d.getTime())?dateStr:d.toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"})}function fxShortTestDate(dateStr,todayStr){if(!dateStr)return"";if(dateStr===todayStr)return"Today";if(!/^\d{4}-\d{2}-\d{2}$/.test(dateStr))return dateStr;const d=new Date(`${dateStr}T00:00:00`);return Number.isNaN(d.getTime())?dateStr:d.toLocaleDateString("en-IN",{day:"numeric",month:"short"})}function fxSortOnlineTests(list,todayStr){return[...list].sort((a,b)=>{const rank=t=>t.date===todayStr?0:t.date>todayStr?1:2,ra=rank(a),rb=rank(b);return ra!==rb?ra-rb:ra===2?String(b.date||"").localeCompare(String(a.date||"")):String(a.date||"").localeCompare(String(b.date||""))})}function fxTestModeBadge(t){const mode=t.testMode==="mcqs"||t.testMode==="questions"?t.testMode:"link",count=Array.isArray(t.questions)?t.questions.length:0;return mode==="mcqs"?`<span class="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-extrabold">MCQs &middot; ${count} Qs${t.totalMarks?` &middot; ${t.totalMarks}M`:""}</span>`:mode==="questions"?`<span class="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 text-[10px] font-extrabold">Questions &middot; ${count} Qs${t.totalMarks?` &middot; ${t.totalMarks}M`:""}</span>`:'<span class="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[10px] font-extrabold">Exam Link</span>'}function fxStudentTestSubmission(testId,studentAdm){return(extras.onlineTestSubmissions||[]).find(s=>s.testId===testId&&(!studentAdm||s.studentAdm===studentAdm))||null}function renderStudentDashboardOnlineTestsPanel(student){const todayStr=toLocalDateStr(),classTests=(extras.onlineTests||[]).filter(t=>t.classId===student.classId),preview=fxSortOnlineTests(classTests,todayStr).slice(0,3),rows=preview.length?preview.map(t=>{const isToday=t.date===todayStr,isUpcoming=t.date>todayStr,dateShort=fxShortTestDate(t.date,todayStr),mode=t.testMode==="mcqs"||t.testMode==="questions"?t.testMode:"link",sub=mode!=="link"?fxStudentTestSubmission(t.id,student.adm):null;let actionHtml="";return sub?actionHtml=`<button type="button" onclick="fxOpenTakeTestModal('${h(t.id)}')" class="es-chip bg-emerald-50 text-emerald-700 border-emerald-200 shrink-0 whitespace-nowrap">${sub.graded?`${sub.score}/${sub.totalMarks}`:"Review"}</button>`:isToday?actionHtml=mode==="link"?`<a href="${h(t.examLink)}" target="_blank" rel="noopener noreferrer" class="es-chip es-chip--solid shrink-0 whitespace-nowrap"><i data-lucide="external-link" class="w-3.5 h-3.5 mr-1" aria-hidden="true"></i>Start Test</a>`:`<button type="button" onclick="fxOpenTakeTestModal('${h(t.id)}')" class="es-chip es-chip--solid shrink-0 whitespace-nowrap"><i data-lucide="play" class="w-3.5 h-3.5 mr-1" aria-hidden="true"></i>Start Test</button>`:isUpcoming?actionHtml=`<button type="button" disabled class="es-chip opacity-60 cursor-not-allowed shrink-0 whitespace-nowrap" title="Available only on ${h(fxFormatTestDate(t.date))}">On ${h(dateShort)}</button>`:actionHtml='<button type="button" disabled class="es-chip opacity-50 cursor-not-allowed shrink-0 whitespace-nowrap">Closed</button>',`<div class="es-row">
          <span class="es-time tabular-nums">${h(dateShort)}</span>
          <span class="es-dot" aria-hidden="true"></span>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-1.5 flex-wrap">
              <p class="es-row__title truncate">${h(t.subject)}</p>
              ${fxTestModeBadge(t)}
            </div>
            <p class="es-row__sub truncate">${h(fxFormatTestDate(t.date))}${t.title?" &middot; "+h(t.title):""}</p>
          </div>
          ${actionHtml}
        </div>`}).join(""):'<p class="es-empty">No online tests scheduled yet.</p>';return`<section class="es-card es-panel" aria-labelledby="student-online-tests-title">
    <div class="es-panel__head">
      <div>
        <h2 id="student-online-tests-title" class="es-panel__title">Online Tests</h2>
        <p class="text-[11px] text-[color:var(--es-ink-soft)] mt-0.5 tabular-nums">${classTests.length} ${classTests.length===1?"test":"tests"} scheduled</p>
      </div>
      <span class="es-stat__icon es-stat__icon--blue"><i data-lucide="laptop" class="w-4 h-4" aria-hidden="true"></i></span>
    </div>
    <div class="es-timeline">${rows}</div>
    <div class="pt-3 mt-1 border-t border-[color:var(--es-line)]">
      <button type="button" onclick="navigatePortal('online-tests')" class="es-chip w-full justify-center py-2.5 whitespace-nowrap">
        More${classTests.length>0?` (${classTests.length})`:""} <i data-lucide="chevron-right" class="w-3.5 h-3.5 ml-1" aria-hidden="true"></i>
      </button>
    </div>
  </section>`}function renderStudentOnlineTestsView(student){const todayStr=toLocalDateStr(),allTests=fxSortOnlineTests((extras.onlineTests||[]).filter(t=>t.classId===student.classId),todayStr),classSubjects=getSubjectsForClass(student.classId).map(s=>s.name).filter(Boolean),testSubjects=allTests.map(t=>t.subject).filter(Boolean),subjectNames=[...new Set([...classSubjects,...testSubjects])],selectedSubject=FX.onlineTestSubject&&subjectNames.includes(FX.onlineTestSubject)?FX.onlineTestSubject:"all",subjectScoped=selectedSubject==="all"?allTests:allTests.filter(t=>t.subject===selectedSubject),filter=FX.onlineTestFilter||"all",todayCount=subjectScoped.filter(t=>t.date===todayStr).length,upcomingCount=subjectScoped.filter(t=>t.date>todayStr).length,pastCount=subjectScoped.filter(t=>t.date<todayStr).length,filtered=subjectScoped.filter(t=>filter==="today"?t.date===todayStr:filter==="upcoming"?t.date>todayStr:filter==="past"?t.date<todayStr:!0),subjectTabsHtml=`<div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Filter online tests by subject">
    <button type="button" role="tab" aria-selected="${selectedSubject==="all"}" onclick="FX.onlineTestSubject='all';render()" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition shrink-0 whitespace-nowrap ${selectedSubject==="all"?"bg-teal-600 border-teal-600 text-white shadow-sm":"bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}">All Subjects (${allTests.length})</button>
    ${subjectNames.map(subName=>{const cnt=allTests.filter(t=>t.subject===subName).length,on=selectedSubject===subName;return`<button type="button" role="tab" aria-selected="${on}" onclick="FX.onlineTestSubject='${h(subName)}';render()" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition shrink-0 whitespace-nowrap ${on?"bg-teal-600 border-teal-600 text-white shadow-sm":"bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}">${h(subName)}${cnt?` (${cnt})`:""}</button>`}).join("")}
  </div>`,tabs=[["all",`All (${subjectScoped.length})`],["past",`Past (${pastCount})`],["today",`Today (${todayCount})`],["upcoming",`Upcoming (${upcomingCount})`]];return`<div class="space-y-4 animate-in">
    ${fxBack()}
    ${fxHero("Online Tests",`${h(student.studentClass||"Student")} &bull; Subject-wise filter &amp; Past / Today / Upcoming schedule`,"laptop")}
    ${subjectTabsHtml}
    <div class="es-tabs" role="tablist" aria-label="Filter online tests by timing">
      ${tabs.map(([key,label])=>`<button type="button" role="tab" aria-selected="${filter===key}" onclick="FX.onlineTestFilter='${key}';render()" class="es-tab whitespace-nowrap ${filter===key?"es-tab--on":""}">${label}</button>`).join("")}
    </div>
    ${filtered.length?filtered.map(t=>{const isToday=t.date===todayStr,isUpcoming=t.date>todayStr,mode=t.testMode==="mcqs"||t.testMode==="questions"?t.testMode:"link",sub=mode!=="link"?fxStudentTestSubmission(t.id,student.adm):null,statusText=sub?sub.graded?`Submitted \u2022 Score ${sub.score}/${sub.totalMarks}`:"Submitted":isToday?"Active Today":isUpcoming?"Scheduled":"Closed",statusCls=sub||isToday?"text-emerald-700":isUpcoming?"text-amber-700":"text-slate-500";let bodyControl="";return sub?bodyControl=`<button type="button" onclick="fxOpenTakeTestModal('${h(t.id)}')" class="fx-btn w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 whitespace-nowrap"><i data-lucide="check-circle-2" class="w-4 h-4" aria-hidden="true"></i>Review Answers ${sub.graded?`(${sub.score}/${sub.totalMarks})`:""}</button>`:isToday?bodyControl=mode==="link"?`<a href="${h(t.examLink)}" target="_blank" rel="noopener noreferrer" class="fx-btn w-full flex items-center justify-center gap-1.5 whitespace-nowrap"><i data-lucide="external-link" class="w-4 h-4" aria-hidden="true"></i>Open Exam Link</a>`:`<button type="button" onclick="fxOpenTakeTestModal('${h(t.id)}')" class="fx-btn w-full flex items-center justify-center gap-1.5 whitespace-nowrap"><i data-lucide="play" class="w-4 h-4" aria-hidden="true"></i>Start Built-in ${mode==="mcqs"?"MCQ":"Question"} Test</button>`:bodyControl=`<div class="rounded-xl bg-slate-100/90 px-3 py-2.5 text-xs font-semibold text-slate-600 flex items-center gap-2"><i data-lucide="lock" class="w-3.5 h-3.5 shrink-0" aria-hidden="true"></i><span>${isUpcoming?`Unlocks on ${h(fxFormatTestDate(t.date))}`:`Test closed after ${h(fxFormatTestDate(t.date))}`}</span></div>`,`<article class="es-card p-4 space-y-3">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0 flex-1">
            <p class="text-[11.5px] font-bold ${statusCls} flex items-center gap-1.5 flex-wrap">
              <i data-lucide="${sub||isToday?"check-circle-2":isUpcoming?"calendar-clock":"lock"}" class="w-3.5 h-3.5 shrink-0" aria-hidden="true"></i>
              <span>${statusText}</span>
              <span aria-hidden="true">&middot;</span>
              <span class="tabular-nums">${h(fxFormatTestDate(t.date))}</span>
            </p>
            <div class="flex items-center gap-2 flex-wrap mt-1">
              <h2 class="text-[15px] font-extrabold text-[color:var(--es-ink)]">${h(t.subject)}</h2>
              ${fxTestModeBadge(t)}
            </div>
            ${t.title?`<p class="text-xs text-[color:var(--es-ink-soft)] mt-0.5">${h(t.title)}</p>`:""}
            <p class="text-[11px] text-[color:var(--es-ink-soft)] mt-1">Posted by ${h(t.teacherName||"Teacher")}</p>
          </div>
          <span class="es-stat__icon ${sub||isToday?"es-stat__icon--green":isUpcoming?"es-stat__icon--amber":""} shrink-0">
            <i data-lucide="${mode==="link"?isToday?"external-link":"lock":"file-check-2"}" class="w-4 h-4" aria-hidden="true"></i>
          </span>
        </div>
        ${bodyControl}
      </article>`}).join(""):'<div class="es-card"><p class="es-empty">No online tests match this subject or timing filter.</p></div>'}
  </div>`}function fxOpenTakeTestModal(testId,skipHistory=!1){const test=(extras.onlineTests||[]).find(t=>t.id===testId);if(!test)return;const targetAdm=state.session?.inspectedStudentAdm||(state.session?.inspectedProfile?.role==="student"?state.session.inspectedProfile.id:state.session?.role==="student"?state.session.userId:""),student=targetAdm?fxStudentOf(targetAdm):null,sub=student?fxStudentTestSubmission(test.id,student.adm):null,qs=Array.isArray(test.questions)?test.questions:[];FX.activeTestTake.testId!==testId&&(FX.activeTestTake={testId,answers:{},submitting:!1});const readOnly=!!sub||state.session?.role!=="student"||!!state.session?.inspectedStudentAdm||!!state.session?.inspectedProfile,letters=["A","B","C","D","E","F"],qHtml=qs.map((q,idx)=>{const qId=String(q.id||idx),kind=q.kind==="question"?"question":"mcq",savedAns=sub&&sub.answers?sub.answers[qId]:FX.activeTestTake.answers[qId];if(kind==="mcq"){const opts=Array.isArray(q.options)?q.options:[],chosenNum=savedAns==null||savedAns===""?-1:Number(savedAns),hasCorrect=typeof q.correctIndex=="number"&&q.correctIndex>=0;return`<div class="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2">
        <div class="flex items-start justify-between gap-2">
          <p class="text-xs font-extrabold text-slate-900">Q${idx+1}. ${h(q.question)}</p>
          <span class="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-600 shrink-0">${q.marks||1}M</span>
        </div>
        <div class="space-y-1.5">
          ${opts.map((opt,optIdx)=>{const isChosen=chosenNum===optIdx,isRight=hasCorrect&&q.correctIndex===optIdx;return`<label class="flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-semibold ${readOnly?"":"cursor-pointer hover:bg-slate-50"} ${sub&&hasCorrect?isRight?"border-emerald-400 bg-emerald-50 text-emerald-900":isChosen?"border-rose-400 bg-rose-50 text-rose-900":"border-slate-200 bg-white text-slate-700":isChosen?"border-teal-500 bg-teal-50 text-teal-900":"border-slate-200 bg-white text-slate-700"}">
              <input type="radio" name="mcq-ans-${h(qId)}" value="${optIdx}" ${isChosen?"checked":""} ${readOnly?"disabled":`onchange="FX.activeTestTake.answers['${h(qId)}']=${optIdx}"`} class="accent-teal-600 shrink-0">
              <span class="font-extrabold text-[11px] shrink-0">${letters[optIdx]||optIdx+1}.</span>
              <span class="flex-1">${h(opt)}</span>
              ${sub&&hasCorrect&&isRight?'<span class="text-[10px] font-extrabold text-emerald-700">Correct</span>':""}
            </label>`}).join("")}
        </div>
      </div>`}return`<div class="rounded-2xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2">
      <div class="flex items-start justify-between gap-2">
        <p class="text-xs font-extrabold text-slate-900">Q${idx+1}. ${h(q.question)}</p>
        <span class="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-600 shrink-0">${q.marks||5}M</span>
      </div>
      ${sub?`<div class="rounded-xl bg-white border border-slate-200 p-2.5 text-xs text-slate-800 whitespace-pre-wrap">${savedAns?h(savedAns):'<span class="text-slate-400">No answer written</span>'}</div>
           ${q.answerKey?`<div class="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 text-[11px] text-emerald-900"><span class="font-extrabold">Model Answer:</span> ${h(q.answerKey)}</div>`:""}`:`<textarea rows="3" maxlength="3000" ${readOnly?"disabled":`oninput="FX.activeTestTake.answers['${h(qId)}']=this.value"`} placeholder="Write your answer here..." class="fx-input text-xs">${savedAns?h(savedAns):""}</textarea>`}
    </div>`}).join("");openModal(`<div class="p-5 space-y-4 overflow-y-auto max-h-[85vh]">
    <div class="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
      <div class="min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-xs font-extrabold text-teal-700">${h(test.subject)}</span>
          ${fxTestModeBadge(test)}
        </div>
        <h3 class="text-base font-extrabold text-slate-900 mt-1">${h(test.title||`${test.subject} Online Test`)}</h3>
        <p class="text-[11px] text-slate-500 mt-0.5">${h(fxFormatTestDate(test.date))} &bull; By ${h(test.teacherName||"Teacher")}</p>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    ${sub?`<div class="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 flex items-center justify-between gap-2">
      <span class="text-xs font-extrabold text-emerald-900">${sub.graded?`Test Submitted! Your MCQ Score: ${sub.score} / ${sub.totalMarks}`:"Test Submitted! Your teacher will review your answers."}</span>
      <span class="text-[11px] font-bold text-emerald-700">${new Date(sub.submittedAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}</span>
    </div>`:""}
    <div class="space-y-3">${qHtml||'<p class="text-xs text-slate-500">No questions added to this test.</p>'}</div>
    ${!readOnly&&qs.length?`<button type="button" onclick="fxSubmitBuiltInTest('${h(test.id)}')" class="fx-btn w-full">${FX.activeTestTake.submitting?"Submitting...":"Submit Test Answers"}</button>`:'<button type="button" onclick="closeModal()" class="es-chip w-full justify-center py-2.5">Close</button>'}
  </div>`,skipHistory),refreshLucideIcons()}async function fxSubmitBuiltInTest(testId){if(!FX.activeTestTake.submitting){FX.activeTestTake.submitting=!0;try{await extraAction({action:"submit-online-test",testId,answers:FX.activeTestTake.answers||{}}),FX.activeTestTake.submitting=!1,render(),fxOpenTakeTestModal(testId,!0),showToast("Test submitted successfully.","success")}catch(error){FX.activeTestTake.submitting=!1,showToast(error.message||"Unable to submit test.","error")}}}function fxGetTeacherMcqBank(classId=""){const all=Array.isArray(extras.mcqBank)?extras.mcqBank:[];return classId?all.filter(q=>!q.classId||q.classId===classId):all}function fxDownloadMcqSampleCsv(){const csv=["Question,Option A,Option B,Option C,Option D,Correct Answer,Marks",'"What is 12 x 8?","84","96","108","92","B",1','"Which planet is closest to the Sun?","Venus","Earth","Mercury","Mars","Mercury",1'].join(`
`),blob=new Blob([csv],{type:"text/csv;charset=utf-8"}),a=document.createElement("a");a.href=URL.createObjectURL(blob),a.download="sample-mcq-upload.csv",a.click(),setTimeout(()=>URL.revokeObjectURL(a.href),1e3)}function fxAddInlineDraftMcq(){const qEl=document.getElementById("ot-draft-mcq-q"),oA=document.getElementById("ot-draft-mcq-a"),oB=document.getElementById("ot-draft-mcq-b"),oC=document.getElementById("ot-draft-mcq-c"),oD=document.getElementById("ot-draft-mcq-d"),cEl=document.getElementById("ot-draft-mcq-correct"),mEl=document.getElementById("ot-draft-mcq-marks"),question=(qEl?.value||"").trim(),options=[oA?.value,oB?.value,oC?.value,oD?.value].map(v=>String(v||"").trim()).filter(Boolean),correctIndex=Number(cEl?.value||0),marks=Math.max(1,Math.min(100,Number(mEl?.value||1)||1));if(!question){showToast("Enter the MCQ question text.","error");return}if(options.length<2){showToast("Enter at least 2 options (Option A & B).","error");return}if(correctIndex<0||correctIndex>=options.length){showToast("Select a valid correct option.","error");return}FX.draftTestMcqs.push({id:`draft-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,kind:"mcq",question,options,correctIndex,marks}),qEl&&(qEl.value=""),oA&&(oA.value=""),oB&&(oB.value=""),oC&&(oC.value=""),oD&&(oD.value=""),render(),showToast("MCQ added to test draft.","success")}function fxAddInlineDraftQuestion(){const qEl=document.getElementById("ot-draft-q-text"),kEl=document.getElementById("ot-draft-q-key"),mEl=document.getElementById("ot-draft-q-marks"),question=(qEl?.value||"").trim(),answerKey=(kEl?.value||"").trim(),marks=Math.max(1,Math.min(100,Number(mEl?.value||5)||5));if(!question){showToast("Enter the question prompt.","error");return}FX.draftTestQuestions.push({id:`draftq-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,kind:"question",question,answerKey,marks}),qEl&&(qEl.value=""),kEl&&(kEl.value=""),render(),showToast("Question added to test draft.","success")}async function fxImportMcqFile(event,target){const file=event.target?.files?.[0];if(file){FX.mcqUploadBusy=!0;try{const form=new FormData;form.append("file",file);const res=await fetch("/api/portal-mcq-import",{method:"POST",body:form}),data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error||"Could not parse MCQ file.");const validItems=(data.items||[]).filter(item=>item.valid);if(!validItems.length)throw new Error("No valid MCQs found in this file.");target==="draft"?(validItems.forEach((item,idx)=>{FX.draftTestMcqs.push({id:`imp-${Date.now()}-${idx}`,kind:"mcq",question:item.question,options:item.options,correctIndex:item.correctIndex,marks:item.marks||1})}),FX.mcqUploadBusy=!1,render(),showToast(`Imported ${validItems.length} MCQs into test draft.`,"success")):(FX.mcqUploadRows=data.items||[],FX.mcqUploadFileName=file.name,FX.mcqUploadBusy=!1,render(),showToast(`Loaded ${validItems.length} MCQs from ${file.name}.`,"success"))}catch(error){FX.mcqUploadBusy=!1,showToast(error.message||"Unable to read MCQ spreadsheet.","error")}event.target.value=""}}async function fxSaveUploadedMcqRows(){const teacher=fxTeacherSelf(),classes=extras.classes?.length?extras.classes:getSchoolClasses(state.session.schoolId),classId=FX.teacherTestClass||teacher?.assignedClassId||(classes[0]||{}).id||"",subject=(document.getElementById("bank-bulk-subject")?.value||FX.teacherTestSubject||"").trim(),validItems=(FX.mcqUploadRows||[]).filter(r=>r.valid);if(!validItems.length){showToast("No valid MCQs to save.","error");return}try{await extraAction({action:"add-mcq-questions",classId,subject,items:validItems.map(item=>({kind:"mcq",question:item.question,options:item.options,correctIndex:item.correctIndex,marks:item.marks||1}))}),FX.mcqUploadRows=[],FX.mcqUploadFileName="",render(),showToast(`Saved ${validItems.length} MCQs to Question Bank.`,"success")}catch(error){showToast(error.message||"Unable to save uploaded MCQs.","error")}}async function fxSaveBankQuestionForm(event){event.preventDefault();const form=event.currentTarget,kind=FX.bankCreateKind==="question"?"question":"mcq",classId=form.classId?.value||"",subject=(form.subject?.value||"").trim(),question=(form.question?.value||"").trim(),marks=Math.max(1,Math.min(100,Number(form.marks?.value||(kind==="mcq"?1:5))||1)),payload={action:"add-mcq-questions",classId,subject,kind,question,marks};if(kind==="mcq"){const options=[form.optA?.value,form.optB?.value,form.optC?.value,form.optD?.value].map(v=>String(v||"").trim()).filter(Boolean),correctIndex=Number(form.correctIndex?.value||0);if(options.length<2){showToast("Enter at least 2 options.","error");return}if(correctIndex<0||correctIndex>=options.length){showToast("Select a valid correct option.","error");return}payload.options=options,payload.correctIndex=correctIndex}else payload.answerKey=(form.answerKey?.value||"").trim();try{await extraAction(payload),form.reset(),render(),showToast(kind==="mcq"?"MCQ added to Question Bank.":"Question added to Question Bank.","success")}catch(error){showToast(error.message||"Unable to save question.","error")}}async function fxDeleteBankQuestion(id){try{await extraAction({action:"delete-mcq-question",id}),FX.selectedBankIds=FX.selectedBankIds.filter(x=>x!==id),render(),showToast("Removed from bank.","success")}catch(error){showToast(error.message||"Unable to remove question.","error")}}function fxToggleBankSelect(id,checked){const set=new Set(FX.selectedBankIds||[]);checked?set.add(id):set.delete(id),FX.selectedBankIds=[...set],render()}function fxOpenTestSubmissionsModal(testId){const test=(extras.onlineTests||[]).find(t=>t.id===testId);if(!test)return;const qs=Array.isArray(test.questions)?test.questions:[],subs=(extras.onlineTestSubmissions||[]).filter(s=>s.testId===testId),letters=["A","B","C","D","E","F"];openModal(`<div class="p-5 space-y-4 overflow-y-auto max-h-[85vh]">
    <div class="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
      <div>
        <div class="flex items-center gap-2 flex-wrap">
          <span class="text-xs font-extrabold text-teal-700">${h(test.subject)}</span>
          ${fxTestModeBadge(test)}
        </div>
        <h3 class="text-base font-extrabold text-slate-900 mt-1">${h(test.title||`${test.subject} Online Test`)}</h3>
        <p class="text-[11px] text-slate-500 mt-0.5">${h(fxFormatTestDate(test.date))}</p>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <div class="space-y-2">
      <h4 class="text-xs font-extrabold uppercase tracking-wide text-slate-500">Questions (${qs.length})</h4>
      ${qs.map((q,i)=>`<div class="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
        <p class="font-extrabold text-slate-900">Q${i+1}. ${h(q.question)} <span class="text-slate-500 font-semibold">(${q.marks||1}M)</span></p>
        ${q.kind==="question"?q.answerKey?`<p class="text-[11px] text-emerald-700"><span class="font-bold">Hint/Key:</span> ${h(q.answerKey)}</p>`:"":`<p class="text-[11px] text-slate-600">${(q.options||[]).map((o,idx)=>`<span class="${idx===q.correctIndex?"font-extrabold text-emerald-700 underline":""}">${letters[idx]}. ${h(o)}</span>`).join(" &nbsp;&middot;&nbsp; ")}</p>`}
      </div>`).join("")}
    </div>
    <div class="space-y-2 pt-2 border-t border-slate-100">
      <h4 class="text-xs font-extrabold uppercase tracking-wide text-slate-500">Student Submissions (${subs.length})</h4>
      ${subs.length?subs.map(s=>`<div class="rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <p class="text-xs font-extrabold text-slate-900 truncate">${h(s.studentName||s.studentAdm)}</p>
          <p class="text-[11px] text-slate-500">Adm: ${h(s.studentAdm)} &bull; ${new Date(s.submittedAt).toLocaleString("en-IN",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</p>
        </div>
        <span class="px-2.5 py-1 rounded-full ${s.graded?"bg-emerald-100 text-emerald-800":"bg-indigo-50 text-indigo-700"} text-xs font-extrabold shrink-0">${s.graded?`${s.score}/${s.totalMarks}`:"Submitted"}</span>
      </div>`).join(""):'<p class="text-xs text-slate-400">No students have submitted this test yet.</p>'}
    </div>
  </div>`),refreshLucideIcons()}function renderTeacherOnlineTests(){const teacher=fxTeacherSelf(),isPrincipal=state.session.role==="principal",classes=extras.classes?.length?extras.classes:getSchoolClasses(state.session.schoolId),classId=FX.teacherTestClass||teacher?.assignedClassId||(classes[0]||{}).id||"",subjects=classId?getSubjectsForClass(classId):[],todayStr=toLocalDateStr(),tests=fxSortOnlineTests((extras.onlineTests||[]).filter(t=>isPrincipal||!classId||t.classId===classId||t.teacherId===teacher?.id),todayStr),backLabel=isPrincipal?"Principal Dashboard":"Teacher Dashboard",showCustom=FX.teacherTestCustomSubject||!subjects.length,activeTab=FX.teacherTestView==="bank"?"bank":"tests",testMode=FX.teacherTestMode==="mcqs"||FX.teacherTestMode==="questions"?FX.teacherTestMode:"link",bankItems=fxGetTeacherMcqBank(isPrincipal?"":classId),filteredBank=bankItems.filter(q=>FX.bankKindFilter==="all"||(q.kind||"mcq")===FX.bankKindFilter),modeBankItems=bankItems.filter(q=>testMode==="mcqs"?(q.kind||"mcq")==="mcq":!0),selectedIds=new Set(FX.selectedBankIds||[]),letters=["A","B","C","D","E","F"],headerTabs=`<div class="es-tabs" role="tablist" aria-label="Online Test Manager Tabs">
    <button type="button" role="tab" aria-selected="${activeTab==="tests"}" onclick="FX.teacherTestView='tests';render()" class="es-tab whitespace-nowrap ${activeTab==="tests"?"es-tab--on":""}">Online Tests (${tests.length})</button>
    <button type="button" role="tab" aria-selected="${activeTab==="bank"}" onclick="FX.teacherTestView='bank';render()" class="es-tab whitespace-nowrap ${activeTab==="bank"?"es-tab--on":""}">MCQ &amp; Question Bank (${bankItems.length})</button>
  </div>`;if(activeTab==="bank"){const createKind=FX.bankCreateKind==="question"?"question":"mcq",validUploadCount=(FX.mcqUploadRows||[]).filter(r=>r.valid).length;return`<div class="space-y-4 animate-in">
      ${fxBack(backLabel)}
      ${fxHero("MCQ & Question Bank","Upload built-in MCQs or written questions individually or via Excel / CSV, then reuse them in Online Tests.","database")}
      ${headerTabs}
      <form onsubmit="fxSaveBankQuestionForm(event)" class="${fxCard}">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <h2 class="text-sm font-extrabold text-[color:var(--es-ink)]">Add Built-in ${createKind==="mcq"?"MCQ":"Question"}</h2>
          <div class="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button type="button" onclick="FX.bankCreateKind='mcq';render()" class="px-3 py-1 rounded-lg text-xs font-extrabold ${createKind==="mcq"?"bg-white text-teal-700 shadow-sm":"text-slate-600"}">MCQ</button>
            <button type="button" onclick="FX.bankCreateKind='question';render()" class="px-3 py-1 rounded-lg text-xs font-extrabold ${createKind==="question"?"bg-white text-teal-700 shadow-sm":"text-slate-600"}">Question</button>
          </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label class="fx-label" for="bk-class">Class</label>
            <select id="bk-class" name="classId" class="fx-input" onchange="FX.teacherTestClass=this.value;render()">${fxClassOptions(classes,classId)}</select>
          </div>
          <div>
            <label class="fx-label" for="bk-subject">Subject</label>
            <input id="bk-subject" name="subject" type="text" required maxlength="100" value="${h(FX.teacherTestSubject||subjects[0]?.name||"")}" placeholder="e.g. Science" class="fx-input">
          </div>
          <div>
            <label class="fx-label" for="bk-marks">Marks</label>
            <input id="bk-marks" name="marks" type="number" min="1" max="100" value="${createKind==="mcq"?"1":"5"}" class="fx-input tabular-nums">
          </div>
        </div>
        <div>
          <label class="fx-label" for="bk-question">${createKind==="mcq"?"MCQ Question":"Question Prompt"}</label>
          <textarea id="bk-question" name="question" rows="2" required maxlength="1000" placeholder="Enter the question..." class="fx-input"></textarea>
        </div>
        ${createKind==="mcq"?`
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div><label class="fx-label" for="bk-opt-a">Option A</label><input id="bk-opt-a" name="optA" type="text" required maxlength="240" placeholder="Option A" class="fx-input"></div>
            <div><label class="fx-label" for="bk-opt-b">Option B</label><input id="bk-opt-b" name="optB" type="text" required maxlength="240" placeholder="Option B" class="fx-input"></div>
            <div><label class="fx-label" for="bk-opt-c">Option C (optional)</label><input id="bk-opt-c" name="optC" type="text" maxlength="240" placeholder="Option C" class="fx-input"></div>
            <div><label class="fx-label" for="bk-opt-d">Option D (optional)</label><input id="bk-opt-d" name="optD" type="text" maxlength="240" placeholder="Option D" class="fx-input"></div>
          </div>
          <div>
            <label class="fx-label" for="bk-correct">Correct Option</label>
            <select id="bk-correct" name="correctIndex" class="fx-input">
              <option value="0">Option A</option>
              <option value="1">Option B</option>
              <option value="2">Option C</option>
              <option value="3">Option D</option>
            </select>
          </div>
        `:`
          <div>
            <label class="fx-label" for="bk-key">Model Answer / Key Points (optional)</label>
            <textarea id="bk-key" name="answerKey" rows="2" maxlength="1000" placeholder="Shown to students after submission..." class="fx-input"></textarea>
          </div>
        `}
        <button type="submit" class="fx-btn w-full">Save ${createKind==="mcq"?"MCQ":"Question"} to Bank</button>
      </form>

      <section class="${fxCard}">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div>
            <h2 class="text-sm font-extrabold text-[color:var(--es-ink)]">Bulk Upload MCQs (Excel / CSV)</h2>
            <p class="text-[11px] text-[color:var(--es-ink-soft)]">Columns: Question, Option A, Option B, Option C, Option D, Correct Answer, Marks</p>
          </div>
          <button type="button" onclick="fxDownloadMcqSampleCsv()" class="es-chip whitespace-nowrap"><i data-lucide="download" class="w-3.5 h-3.5 mr-1"></i>Sample CSV</button>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <input id="bank-bulk-subject" type="text" maxlength="100" value="${h(FX.teacherTestSubject||subjects[0]?.name||"")}" placeholder="Subject for uploaded MCQs" class="fx-input flex-1 min-w-[160px]">
          <label class="es-chip es-chip--solid cursor-pointer whitespace-nowrap">
            <i data-lucide="upload" class="w-3.5 h-3.5 mr-1"></i>${FX.mcqUploadBusy?"Reading...":"Choose Excel / CSV"}
            <input type="file" accept=".xlsx,.xls,.csv" onchange="fxImportMcqFile(event, 'bank')" class="hidden">
          </label>
        </div>
        ${FX.mcqUploadRows.length?`<div class="rounded-xl border border-teal-200 bg-teal-50/70 p-3 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-extrabold text-teal-900">${h(FX.mcqUploadFileName)} &bull; ${validUploadCount} valid MCQs ready</span>
            <button type="button" onclick="FX.mcqUploadRows=[];FX.mcqUploadFileName='';render()" class="text-[11px] font-bold text-slate-600 hover:underline">Clear</button>
          </div>
          <button type="button" onclick="fxSaveUploadedMcqRows()" class="fx-btn w-full">Save ${validUploadCount} Uploaded MCQs</button>
        </div>`:""}
      </section>

      <section class="space-y-2.5">
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <h2 class="es-section-title mb-0">Saved Questions &amp; MCQs (${filteredBank.length})</h2>
          <div class="flex gap-1.5">
            ${[["all","All"],["mcq","MCQs"],["question","Questions"]].map(([k,lbl])=>`<button type="button" onclick="FX.bankKindFilter='${k}';render()" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border ${FX.bankKindFilter===k?"bg-teal-600 text-white border-teal-600":"bg-white text-slate-600 border-slate-200"}">${lbl}</button>`).join("")}
          </div>
        </div>
        ${filteredBank.length?filteredBank.map(q=>`<article class="es-card p-3.5 space-y-1.5">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="px-2 py-0.5 rounded-full ${q.kind==="question"?"bg-violet-50 text-violet-700":"bg-indigo-50 text-indigo-700"} text-[10px] font-extrabold">${q.kind==="question"?"Question":"MCQ"} &middot; ${q.marks||1}M</span>
                ${q.subject?`<span class="text-[11px] font-bold text-teal-700">${h(q.subject)}</span>`:""}
              </div>
              <p class="text-xs font-extrabold text-slate-900 mt-1">${h(q.question)}</p>
              ${q.kind==="question"?q.answerKey?`<p class="text-[11px] text-slate-600 mt-1">Key: ${h(q.answerKey)}</p>`:"":`<p class="text-[11px] text-slate-600 mt-1">${(q.options||[]).map((o,idx)=>`<span class="${idx===q.correctIndex?"font-extrabold text-emerald-700":""}">${letters[idx]}. ${h(o)}</span>`).join(" &middot; ")}</p>`}
            </div>
            <button type="button" onclick="fxDeleteBankQuestion('${h(q.id)}')" class="p-2 rounded-xl bg-rose-50 text-rose-600 shrink-0" aria-label="Delete question"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
          </div>
        </article>`).join(""):'<div class="es-card"><p class="es-empty">No questions or MCQs uploaded yet.</p></div>'}
      </section>
    </div>`}return`<div class="space-y-4 animate-in">
    ${fxBack(backLabel)}
    ${fxHero("Online Tests","Create a test with an Exam Link, Questions, or built-in MCQs. Tests unlock on their scheduled day.","laptop")}
    ${headerTabs}
    <form onsubmit="fxSubmitOnlineTest(event)" class="${fxCard}">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <h2 class="text-sm font-extrabold text-[color:var(--es-ink)]">Post New Online Test</h2>
        <span class="text-[11px] font-bold text-teal-700">Choose Test Type</span>
      </div>
      <div class="grid grid-cols-3 gap-2" role="tablist" aria-label="Test Mode">
        ${[["link","Exam Link","link"],["questions","Questions","file-text"],["mcqs","MCQs","check-square"]].map(([modeKey,label,icon])=>`<button type="button" role="tab" aria-selected="${testMode===modeKey}" onclick="FX.teacherTestMode='${modeKey}';render()" class="px-2.5 py-2 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${testMode===modeKey?"bg-teal-600 border-teal-600 text-white shadow-sm":"bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}"><i data-lucide="${icon}" class="w-3.5 h-3.5"></i><span>${label}</span></button>`).join("")}
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label class="fx-label" for="ot-class">Class</label>
          <select id="ot-class" name="classId" required class="fx-input" onchange="FX.teacherTestClass=this.value;FX.teacherTestCustomSubject=false;render()">
            ${fxClassOptions(classes,classId)}
          </select>
        </div>
        <div>
          <label class="fx-label" for="ot-date">Test Date</label>
          <input id="ot-date" name="date" type="date" required value="${h(FX.teacherTestDate||todayStr)}" oninput="FX.teacherTestDate=this.value" class="fx-input tabular-nums">
        </div>
      </div>
      <div>
        <div class="flex items-center justify-between">
          <label class="fx-label" for="${showCustom?"ot-subject-custom":"ot-subject"}">Subject</label>
          ${subjects.length?`<button type="button" onclick="FX.teacherTestCustomSubject=!FX.teacherTestCustomSubject;render()" class="text-[11px] font-bold text-[color:var(--es-teal-700)] hover:underline">${FX.teacherTestCustomSubject?"Choose from class subjects":"Enter custom subject"}</button>`:""}
        </div>
        ${showCustom?`<input id="ot-subject-custom" name="subject" type="text" required maxlength="100" value="${h(FX.teacherTestSubject||"")}" oninput="FX.teacherTestSubject=this.value" placeholder="e.g. Mathematics" class="fx-input">`:`<select id="ot-subject" name="subject" required onchange="FX.teacherTestSubject=this.value" class="fx-input">${subjects.map(s=>`<option value="${h(s.name)}" ${(FX.teacherTestSubject||subjects[0]?.name)===s.name?"selected":""}>${h(s.name)}</option>`).join("")}</select>`}
      </div>
      <div>
        <label class="fx-label" for="ot-title">Test Topic / Title (optional)</label>
        <input id="ot-title" name="title" type="text" maxlength="160" value="${h(FX.teacherTestTitle||"")}" oninput="FX.teacherTestTitle=this.value" placeholder="e.g. Chapter 5 Online Assessment" class="fx-input">
      </div>
      ${testMode==="link"?`
        <div>
          <label class="fx-label" for="ot-link">Exam Link</label>
          <input id="ot-link" name="examLink" type="url" required maxlength="600" value="${h(FX.teacherTestLink||"")}" oninput="FX.teacherTestLink=this.value" placeholder="https://forms.gle/..." class="fx-input">
        </div>
      `:testMode==="mcqs"?`
        <div class="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <p class="text-xs font-extrabold text-indigo-950">Select or Add MCQs</p>
              <p class="text-[11px] text-indigo-700">${selectedIds.size} selected from bank &bull; ${FX.draftTestMcqs.length} new draft MCQs</p>
            </div>
            <label class="es-chip bg-white cursor-pointer whitespace-nowrap">
              <i data-lucide="upload" class="w-3.5 h-3.5 mr-1"></i>Upload CSV/XLSX
              <input type="file" accept=".xlsx,.xls,.csv" onchange="fxImportMcqFile(event, 'draft')" class="hidden">
            </label>
          </div>
          ${modeBankItems.length?`<div class="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            ${modeBankItems.map(q=>`<label class="flex items-start gap-2 rounded-xl bg-white border ${selectedIds.has(q.id)?"border-teal-500 bg-teal-50/50":"border-slate-200"} p-2.5 cursor-pointer text-xs">
              <input type="checkbox" ${selectedIds.has(q.id)?"checked":""} onchange="fxToggleBankSelect('${h(q.id)}', this.checked)" class="mt-0.5 accent-teal-600 shrink-0">
              <div class="min-w-0 flex-1">
                <p class="font-bold text-slate-900">${h(q.question)} <span class="text-slate-500">(${q.marks||1}M)</span></p>
                <p class="text-[10.5px] text-slate-500 truncate">${(q.options||[]).map((o,idx)=>`${letters[idx]}. ${o}`).join(" | ")}</p>
              </div>
            </label>`).join("")}
          </div>`:'<p class="text-[11px] text-slate-600">No MCQs in your bank yet. Add MCQs below or upload an Excel/CSV file.</p>'}
          ${FX.draftTestMcqs.length?`<div class="space-y-1.5">
            <p class="text-[11px] font-extrabold text-slate-700">New MCQs added for this test:</p>
            ${FX.draftTestMcqs.map((q,idx)=>`<div class="flex items-center justify-between gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs">
              <span class="truncate font-semibold">${idx+1}. ${h(q.question)} (${q.marks}M &middot; Ans: ${letters[q.correctIndex]||"A"})</span>
              <button type="button" onclick="FX.draftTestMcqs.splice(${idx},1);render()" class="text-rose-600 font-bold text-[11px] shrink-0">Remove</button>
            </div>`).join("")}
          </div>`:""}
          <div class="rounded-xl bg-white border border-slate-200 p-3 space-y-2">
            <p class="text-[11px] font-extrabold text-slate-700">Quick Add MCQ (also saves to Question Bank)</p>
            <input id="ot-draft-mcq-q" type="text" maxlength="1000" placeholder="Enter MCQ question..." class="fx-input text-xs">
            <div class="grid grid-cols-2 gap-1.5">
              <input id="ot-draft-mcq-a" type="text" maxlength="240" placeholder="Option A" class="fx-input text-xs">
              <input id="ot-draft-mcq-b" type="text" maxlength="240" placeholder="Option B" class="fx-input text-xs">
              <input id="ot-draft-mcq-c" type="text" maxlength="240" placeholder="Option C (opt)" class="fx-input text-xs">
              <input id="ot-draft-mcq-d" type="text" maxlength="240" placeholder="Option D (opt)" class="fx-input text-xs">
            </div>
            <div class="grid grid-cols-2 gap-1.5">
              <select id="ot-draft-mcq-correct" class="fx-input text-xs">
                <option value="0">Correct: Option A</option>
                <option value="1">Correct: Option B</option>
                <option value="2">Correct: Option C</option>
                <option value="3">Correct: Option D</option>
              </select>
              <input id="ot-draft-mcq-marks" type="number" min="1" max="100" value="1" placeholder="Marks" class="fx-input text-xs">
            </div>
            <button type="button" onclick="fxAddInlineDraftMcq()" class="es-chip es-chip--solid w-full justify-center py-2">+ Add MCQ to Test</button>
          </div>
        </div>
      `:`
        <div class="rounded-2xl border border-violet-200 bg-violet-50/50 p-3 space-y-3">
          <div>
            <p class="text-xs font-extrabold text-violet-950">Select or Add Written Questions</p>
            <p class="text-[11px] text-violet-700">${selectedIds.size} selected from bank &bull; ${FX.draftTestQuestions.length} new draft questions</p>
          </div>
          ${modeBankItems.length?`<div class="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            ${modeBankItems.map(q=>`<label class="flex items-start gap-2 rounded-xl bg-white border ${selectedIds.has(q.id)?"border-teal-500 bg-teal-50/50":"border-slate-200"} p-2.5 cursor-pointer text-xs">
              <input type="checkbox" ${selectedIds.has(q.id)?"checked":""} onchange="fxToggleBankSelect('${h(q.id)}', this.checked)" class="mt-0.5 accent-teal-600 shrink-0">
              <div class="min-w-0 flex-1">
                <p class="font-bold text-slate-900">${h(q.question)} <span class="text-slate-500">(${q.kind==="question"?"Written":"MCQ"} &middot; ${q.marks||1}M)</span></p>
              </div>
            </label>`).join("")}
          </div>`:""}
          ${FX.draftTestQuestions.length?`<div class="space-y-1.5">
            ${FX.draftTestQuestions.map((q,idx)=>`<div class="flex items-center justify-between gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs">
              <span class="truncate font-semibold">${idx+1}. ${h(q.question)} (${q.marks}M)</span>
              <button type="button" onclick="FX.draftTestQuestions.splice(${idx},1);render()" class="text-rose-600 font-bold text-[11px] shrink-0">Remove</button>
            </div>`).join("")}
          </div>`:""}
          <div class="rounded-xl bg-white border border-slate-200 p-3 space-y-2">
            <p class="text-[11px] font-extrabold text-slate-700">Quick Add Question (also saves to Question Bank)</p>
            <textarea id="ot-draft-q-text" rows="2" maxlength="1000" placeholder="Enter question prompt..." class="fx-input text-xs"></textarea>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              <input id="ot-draft-q-key" type="text" maxlength="1000" placeholder="Model answer / hint (optional)" class="fx-input text-xs sm:col-span-2">
              <input id="ot-draft-q-marks" type="number" min="1" max="100" value="5" placeholder="Marks" class="fx-input text-xs">
            </div>
            <button type="button" onclick="fxAddInlineDraftQuestion()" class="es-chip es-chip--solid w-full justify-center py-2">+ Add Question to Test</button>
          </div>
        </div>
      `}
      <button type="submit" class="fx-btn w-full whitespace-nowrap">Post ${testMode==="mcqs"?"MCQ Test":testMode==="questions"?"Question Test":"Online Test"}</button>
    </form>
    <section class="space-y-3">
      ${(()=>{const listSubjectNames=[...new Set([...subjects.map(s=>s.name).filter(Boolean),...tests.map(t=>t.subject).filter(Boolean)])],selSub=FX.teacherTestListSubject&&listSubjectNames.includes(FX.teacherTestListSubject)?FX.teacherTestListSubject:"all",subScoped=selSub==="all"?tests:tests.filter(t=>t.subject===selSub),tFilter=FX.teacherTestFilter||"all",pCount=subScoped.filter(t=>t.date<todayStr).length,tdCount=subScoped.filter(t=>t.date===todayStr).length,uCount=subScoped.filter(t=>t.date>todayStr).length,visibleTests=subScoped.filter(t=>tFilter==="past"?t.date<todayStr:tFilter==="today"?t.date===todayStr:tFilter==="upcoming"?t.date>todayStr:!0),timingTabs=[["all",`All (${subScoped.length})`],["past",`Past (${pCount})`],["today",`Today (${tdCount})`],["upcoming",`Upcoming (${uCount})`]];return`
      <div class="flex items-center justify-between">
        <h2 class="es-section-title mb-0">Scheduled Online Tests</h2>
        <span class="text-xs font-semibold text-[color:var(--es-ink-soft)] tabular-nums">${visibleTests.length} shown</span>
      </div>
      <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="Filter scheduled tests by subject">
        <button type="button" role="tab" aria-selected="${selSub==="all"}" onclick="FX.teacherTestListSubject='all';render()" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition shrink-0 whitespace-nowrap ${selSub==="all"?"bg-teal-600 border-teal-600 text-white shadow-sm":"bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}">All Subjects (${tests.length})</button>
        ${listSubjectNames.map(subName=>{const cnt=tests.filter(t=>t.subject===subName).length,on=selSub===subName;return`<button type="button" role="tab" aria-selected="${on}" onclick="FX.teacherTestListSubject='${h(subName)}';render()" class="px-3 py-1.5 rounded-xl text-xs font-extrabold border transition shrink-0 whitespace-nowrap ${on?"bg-teal-600 border-teal-600 text-white shadow-sm":"bg-white border-slate-200 text-slate-700 hover:bg-slate-50"}">${h(subName)}${cnt?` (${cnt})`:""}</button>`}).join("")}
      </div>
      <div class="es-tabs" role="tablist" aria-label="Filter scheduled tests by timing">
        ${timingTabs.map(([k,lbl])=>`<button type="button" role="tab" aria-selected="${tFilter===k}" onclick="FX.teacherTestFilter='${k}';render()" class="es-tab whitespace-nowrap ${tFilter===k?"es-tab--on":""}">${lbl}</button>`).join("")}
      </div>
      ${visibleTests.length?visibleTests.map(t=>{const cls=classes.find(c=>c.id===t.classId),isToday=t.date===todayStr,isUpcoming=t.date>todayStr,statusLabel=isToday?"Active for Students Today":isUpcoming?"Upcoming":"Past",statusColor=isToday?"text-emerald-700":isUpcoming?"text-amber-700":"text-slate-500",mode=t.testMode==="mcqs"||t.testMode==="questions"?t.testMode:"link",subCount=(extras.onlineTestSubmissions||[]).filter(s=>s.testId===t.id).length;return`<article class="es-card p-4 space-y-2.5">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0 flex-1">
              <p class="text-[11px] font-bold ${statusColor} tabular-nums">${statusLabel} &middot; ${h(fxFormatTestDate(t.date))}${cls?" &middot; "+h(fxClassLabel(cls)):""}</p>
              <div class="flex items-center gap-2 flex-wrap mt-0.5">
                <h3 class="text-[14.5px] font-extrabold text-[color:var(--es-ink)]">${h(t.subject)}</h3>
                ${fxTestModeBadge(t)}
              </div>
              ${t.title?`<p class="text-xs text-[color:var(--es-ink-soft)] mt-0.5">${h(t.title)}</p>`:""}
              <p class="text-[11px] text-[color:var(--es-ink-soft)] mt-1 truncate">Posted by ${h(t.teacherName||"Teacher")}</p>
            </div>
            <button type="button" onclick="fxDeleteOnlineTest('${h(t.id)}')" class="p-2 rounded-xl bg-rose-50 text-rose-600 shrink-0" aria-label="Delete online test"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
          </div>
          <div class="flex items-center justify-between gap-2 pt-2 border-t border-[color:var(--es-line)]">
            ${mode==="link"?`<span class="text-[11px] text-slate-500 truncate">${h(t.examLink)}</span>
                 <a href="${h(t.examLink)}" target="_blank" rel="noopener noreferrer" class="es-chip shrink-0 whitespace-nowrap"><i data-lucide="external-link" class="w-3.5 h-3.5 mr-1" aria-hidden="true"></i>Preview Link</a>`:`<span class="text-[11px] text-slate-500 truncate">${(t.questions||[]).length} built-in items &bull; ${subCount} submissions</span>
                 <button type="button" onclick="fxOpenTestSubmissionsModal('${h(t.id)}')" class="es-chip shrink-0 whitespace-nowrap"><i data-lucide="eye" class="w-3.5 h-3.5 mr-1" aria-hidden="true"></i>Questions &amp; Results</button>`}
          </div>
        </article>`}).join(""):'<div class="es-card"><p class="es-empty">No online tests match this subject or timing filter.</p></div>'}`})()}
    </section>
  </div>`}async function fxSubmitOnlineTest(event){event.preventDefault();const form=event.currentTarget,submit=form.querySelector('button[type="submit"]'),testMode=FX.teacherTestMode==="mcqs"||FX.teacherTestMode==="questions"?FX.teacherTestMode:"link",payload={action:"add-online-test",classId:form.classId.value,subject:form.subject.value,title:form.title.value,date:form.date.value,testMode};if(testMode==="link")payload.examLink=form.examLink?.value||"";else if(payload.questionIds=FX.selectedBankIds||[],payload.questions=testMode==="mcqs"?FX.draftTestMcqs||[]:FX.draftTestQuestions||[],!payload.questionIds.length&&!payload.questions.length){showToast(testMode==="mcqs"?"Select or add at least 1 MCQ first.":"Select or add at least 1 question first.","error");return}submit.disabled=!0,submit.textContent="Posting...";try{await extraAction(payload),FX.selectedBankIds=[],FX.draftTestMcqs=[],FX.draftTestQuestions=[],FX.teacherTestTitle="",FX.teacherTestLink="",render(),showToast("Online test posted for the class.","success")}catch(error){showToast(error.message,"error"),submit.disabled=!1,submit.textContent="Post Online Test"}}function fxDeleteOnlineTest(id){confirmDeleteModal({entityType:"Online Test",entityName:"this scheduled online test",requiredId:"DELETE",onConfirm:async()=>{try{await extraAction({action:"delete-online-test",id}),render(),showToast("Online test removed.","success")}catch(error){showToast(error.message,"error")}}})}function renderStudentQuickAccessPage(student){return fxRenderQuickAccessMorePage("student",getCurrentSchool())}function fxFormatEventDateRange(startDate,endDate){return startDate?!endDate||endDate===startDate?fxFormatTestDate(startDate):`${fxShortTestDate(startDate,"")} \u2013 ${fxFormatTestDate(endDate)}`:""}function fxStartAddEvent(){FX.editingEventId=null,FX.showEventForm=!0,render()}function fxStartEditEvent(id){FX.editingEventId=id,FX.showEventForm=!0,render()}function fxCancelEventForm(){FX.editingEventId=null,FX.showEventForm=!1,render()}async function fxSaveEvent(event){event.preventDefault();const form=event.currentTarget,submit=form.querySelector('button[type="submit"]');submit&&(submit.disabled=!0,submit.textContent="Saving...");try{await extraAction({action:"save-event",id:form.eventId.value||void 0,kind:form.kind.value,title:form.title.value,startDate:form.startDate.value,endDate:form.endDate.value||form.startDate.value,venue:form.venue.value,description:form.description.value});const wasEdit=!!form.eventId.value;FX.editingEventId=null,FX.showEventForm=!1,render(),showToast(wasEdit?"Event updated successfully.":"Event or holiday added to calendar.","success")}catch(error){showToast(error.message,"error"),submit&&(submit.disabled=!1,submit.textContent=form.eventId.value?"Save changes":"Save entry")}}function fxDeleteEvent(id){const item=(extras.events||[]).find(ev=>ev.id===id);confirmDeleteModal({entityType:item?.kind==="holiday"?"Holiday":"Event",entityName:item?.title||"this entry",requiredId:"DELETE",onConfirm:async()=>{try{await extraAction({action:"delete-event",id}),FX.editingEventId===id&&(FX.editingEventId=null,FX.showEventForm=!1),render(),showToast("Entry removed.","success")}catch(error){showToast(error.message,"error")}}})}function renderEventsHolidaysView(school){const{role,inspectedStudentAdm,inspectedProfile}=state.session,effectiveRole=inspectedStudentAdm?"student":inspectedProfile?.role||role,canEdit=(effectiveRole==="principal"||effectiveRole==="accountant")&&!!!(inspectedStudentAdm||inspectedProfile),todayStr=toLocalDateStr(),allEvents=[...extras.events||[]].sort((a,b)=>{const aPast=String(a.endDate||a.startDate||"")<todayStr?1:0,bPast=String(b.endDate||b.startDate||"")<todayStr?1:0;return aPast!==bPast?aPast-bPast:aPast===0?String(a.startDate||"").localeCompare(String(b.startDate||"")):String(b.startDate||"").localeCompare(String(a.startDate||""))}),holidayCount=allEvents.filter(e=>e.kind==="holiday").length,eventCount=allEvents.filter(e=>e.kind!=="holiday").length,filter=FX.eventFilter||"all",filtered=allEvents.filter(e=>filter==="holiday"?e.kind==="holiday":filter==="event"?e.kind!=="holiday":!0),editing=FX.editingEventId?allEvents.find(e=>e.id===FX.editingEventId):null,formOpen=canEdit&&(FX.showEventForm||editing);return`<div class="space-y-4 animate-in">
    <div class="flex items-center justify-between gap-2">
      ${fxBack()}
      ${canEdit&&!formOpen?'<button type="button" onclick="fxStartAddEvent()" class="es-chip es-chip--solid min-h-[44px] px-4 whitespace-nowrap"><i data-lucide="plus" class="w-4 h-4 mr-1"></i>Add Event / Holiday</button>':""}
    </div>
    ${fxHero("Events & Holidays",`${school?.name||"School"} academic holidays, celebrations & key dates`,"calendar-range")}
    ${formOpen?`<form onsubmit="fxSaveEvent(event)" class="${fxCard}">
      <input type="hidden" name="eventId" value="${h(editing?.id||"")}">
      <div class="flex items-center justify-between gap-2">
        <h2 class="text-sm font-extrabold text-[color:var(--es-ink)]">${editing?"Edit Event / Holiday":"Add Event or Holiday"}</h2>
        <button type="button" onclick="fxCancelEventForm()" class="es-chip">Cancel</button>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label class="fx-label" for="ev-kind">Type</label>
          <select id="ev-kind" name="kind" required class="fx-input">
            <option value="event" ${editing?.kind!=="holiday"?"selected":""}>School Event</option>
            <option value="holiday" ${editing?.kind==="holiday"?"selected":""}>Holiday</option>
          </select>
        </div>
        <div>
          <label class="fx-label" for="ev-venue">Venue / Note (optional)</label>
          <input id="ev-venue" name="venue" type="text" maxlength="120" value="${h(editing?.venue||"")}" placeholder="e.g. Main Auditorium / School Closed" class="fx-input">
        </div>
      </div>
      <div>
        <label class="fx-label" for="ev-title">Title</label>
        <input id="ev-title" name="title" type="text" required maxlength="140" value="${h(editing?.title||"")}" placeholder="e.g. Republic Day Celebration" class="fx-input">
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label class="fx-label" for="ev-start">Start date</label>
          <input id="ev-start" name="startDate" type="date" required value="${h(editing?.startDate||todayStr)}" class="fx-input tabular-nums" onchange="const end=this.form.endDate;if(!end.value||end.value<this.value)end.value=this.value;end.min=this.value;">
        </div>
        <div>
          <label class="fx-label" for="ev-end">End date</label>
          <input id="ev-end" name="endDate" type="date" required min="${h(editing?.startDate||todayStr)}" value="${h(editing?.endDate||editing?.startDate||todayStr)}" class="fx-input tabular-nums">
        </div>
      </div>
      <div>
        <label class="fx-label" for="ev-desc">Description (optional)</label>
        <textarea id="ev-desc" name="description" rows="3" maxlength="1500" placeholder="Timings, reporting instructions or holiday details..." class="fx-input">${h(editing?.description||"")}</textarea>
      </div>
      <button type="submit" class="fx-btn w-full min-h-[44px]">${editing?"Save changes":"Save entry"}</button>
    </form>`:""}
    <div class="es-tabs" role="tablist" aria-label="Filter events and holidays">
      <button type="button" role="tab" aria-selected="${filter==="all"}" onclick="FX.eventFilter='all';render()" class="es-tab whitespace-nowrap ${filter==="all"?"es-tab--on":""}">All (${allEvents.length})</button>
      <button type="button" role="tab" aria-selected="${filter==="holiday"}" onclick="FX.eventFilter='holiday';render()" class="es-tab whitespace-nowrap ${filter==="holiday"?"es-tab--on":""}">Holidays (${holidayCount})</button>
      <button type="button" role="tab" aria-selected="${filter==="event"}" onclick="FX.eventFilter='event';render()" class="es-tab whitespace-nowrap ${filter==="event"?"es-tab--on":""}">Events (${eventCount})</button>
    </div>
    ${filtered.length?filtered.map(ev=>{const isHoliday=ev.kind==="holiday",isOngoing=ev.startDate<=todayStr&&todayStr<=(ev.endDate||ev.startDate),isPast=(ev.endDate||ev.startDate)<todayStr;return`<article class="es-card p-4 space-y-2.5">
        <div class="flex items-start justify-between gap-2.5">
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="es-badge ${isHoliday?"es-badge--warn":""}">${isHoliday?"Holiday":"Event"}</span>
              ${isOngoing?'<span class="es-badge">Today</span>':isPast?'<span class="es-badge" style="background:#f1f5f9;color:#64748b">Past</span>':""}
            </div>
            <h2 class="text-[15px] font-extrabold text-[color:var(--es-ink)]">${h(ev.title)}</h2>
            <p class="text-[12px] font-bold text-[color:var(--es-teal-700)] tabular-nums">${h(fxFormatEventDateRange(ev.startDate,ev.endDate))}${ev.venue?" &bull; "+h(ev.venue):""}</p>
          </div>
          ${canEdit?`<div class="flex items-center gap-1.5 shrink-0">
            <button type="button" onclick="fxStartEditEvent('${h(ev.id)}')" class="p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200" aria-label="Edit ${h(ev.title)}"><i data-lucide="pencil" class="w-4 h-4"></i></button>
            <button type="button" onclick="fxDeleteEvent('${h(ev.id)}')" class="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100" aria-label="Delete ${h(ev.title)}"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
          </div>`:`<span class="es-stat__icon ${isHoliday?"es-stat__icon--amber":"es-stat__icon--blue"} shrink-0"><i data-lucide="${isHoliday?"sun":"calendar-days"}" class="w-4 h-4"></i></span>`}
        </div>
        ${ev.description?`<p class="text-[12.5px] leading-relaxed whitespace-pre-wrap text-[color:var(--es-ink-soft)]">${h(ev.description)}</p>`:""}
        ${ev.updatedBy?`<p class="text-[11px] text-[color:var(--es-ink-soft)]">Updated by ${h(ev.updatedBy)}${ev.updatedByRole?" ("+h(fxRoleBadgeLabel(ev.updatedByRole))+")":""}</p>`:""}
      </article>`}).join(""):'<div class="es-card"><p class="es-empty">No events or holidays listed in this view.</p></div>'}
  </div>`}function renderTeacherDashboardOnlineTestsPanel(teacher){const todayStr=toLocalDateStr(),classes=extras.classes?.length?extras.classes:getSchoolClasses(state.session.schoolId),className=cid=>{const cls=classes.find(c=>c.id===cid);return cls?fxClassLabel(cls):cid||"Class"},relevant=(extras.onlineTests||[]).filter(t=>!teacher.assignedClassId||t.classId===teacher.assignedClassId||t.teacherId===teacher.id),ordered=fxSortOnlineTests(relevant,todayStr),preview=ordered.slice(0,3),rows=preview.length?preview.map(t=>{const isToday=t.date===todayStr,isUpcoming=t.date>todayStr,badgeCls=isToday?"es-badge":isUpcoming?"es-badge es-badge--warn":"es-badge",badgeLabel=isToday?"Active Today":isUpcoming?fxShortTestDate(t.date,todayStr):"Past";return`<div class="es-row">
          <span class="es-time tabular-nums">${h(fxShortTestDate(t.date,todayStr))}</span>
          <span class="es-dot" aria-hidden="true"></span>
          <div class="min-w-0 flex-1">
            <p class="es-row__title truncate">${h(t.subject)}${t.title?" &middot; "+h(t.title):""}</p>
            <p class="es-row__sub truncate">${h(className(t.classId))} &bull; ${h(fxFormatTestDate(t.date))}</p>
          </div>
          <span class="${badgeCls} shrink-0">${h(badgeLabel)}</span>
        </div>`}).join(""):'<p class="es-empty">No online tests scheduled yet.</p>';return`<section class="es-card es-panel" aria-labelledby="teacher-online-tests-title">
    <div class="es-panel__head">
      <div>
        <h2 id="teacher-online-tests-title" class="es-panel__title">Online Tests</h2>
        <p class="text-[11px] text-[color:var(--es-ink-soft)] mt-0.5 tabular-nums">${ordered.length} scheduled ${ordered.length===1?"test":"tests"}</p>
      </div>
      <button type="button" class="es-chip es-chip--solid" onclick="navigatePortal('teacher-online-tests')">Manage</button>
    </div>
    <div class="es-timeline">${rows}</div>
  </section>`}function fxCsvCell(val){const s=String(val??"");return`"${(/^[=+\-@\t\r]/.test(s)?`'${s}`:s).replace(/"/g,'""')}"`}function fxDownloadMassAddSample(){const csv=[["Admission No","Student Name","Father Name","Mobile Number"].map(fxCsvCell).join(","),["1091","Rohan Sharma","Rajesh Sharma","9876543210"].map(fxCsvCell).join(","),["1092","Priya Verma","Suresh Verma","9811122233"].map(fxCsvCell).join(",")].join(`
`),blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}),link=document.createElement("a");link.href=URL.createObjectURL(blob),link.download="mass-add-students-template.csv",document.body.appendChild(link),link.click(),link.remove()}function fxDownloadMassAddCredentialsCsv(){const res=FX.massAdd?.result;if(!res||!Array.isArray(res.students)||!res.students.length)return;const header=["Class","Admission No","Student Name","Father's Name","Mobile Number","Auto Password"].map(fxCsvCell).join(","),rows=res.students.map(s=>[res.className,s.adm,s.name,s.fatherName,s.phone,s.password].map(fxCsvCell).join(",")),blob=new Blob([[header,...rows].join(`
`)],{type:"text/csv;charset=utf-8;"}),link=document.createElement("a");link.href=URL.createObjectURL(blob),link.download=`mass-added-${String(res.className||"class").toLowerCase().replace(/[^a-z0-9]+/g,"-")}.csv`,document.body.appendChild(link),link.click(),link.remove()}async function fxCopyText(text,label="Copied to clipboard."){try{await navigator.clipboard.writeText(String(text||"")),showToast(label,"success")}catch{showToast("Copy failed. Please copy manually.","warning")}}function renderMassAddView(school,actorRole){const classes=extras.classes&&extras.classes.length?extras.classes:getSchoolClasses(school.id),studentList=serviceData&&Array.isArray(serviceData.students)&&serviceData.students.length?serviceData.students:getSchoolStudents(school.id);return`<div class="space-y-4 animate-in">
    ${fxBack(actorRole==="principal"?"Principal Dashboard":"Accountant Dashboard")}
    ${fxHero("Mass Add Students","Tap a class button below to upload an Excel (.xlsx, .xls) or CSV file with Admission No, Student Name, Father Name, and Mobile Number.","file-spreadsheet")}
    <section class="es-card p-4 flex items-center justify-between gap-3 flex-wrap">
      <div class="min-w-0">
        <p class="text-[13px] font-extrabold text-[color:var(--es-ink)]">Spreadsheet Format</p>
        <p class="text-[11.5px] text-[color:var(--es-ink-soft)] mt-0.5">Columns: Admission No &bull; Student Name &bull; Father Name &bull; Mobile No.</p>
      </div>
      <button type="button" onclick="fxDownloadMassAddSample()" class="es-chip shrink-0">
        <i data-lucide="download" class="w-3.5 h-3.5 mr-1" aria-hidden="true"></i>Sample CSV
      </button>
    </section>
    <section>
      <h2 class="es-section-title">Select Class (${classes.length})</h2>
      ${classes.length?`<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        ${classes.map(cls=>{const count=studentList.filter(s=>s.classId===cls.id).length;return`<button type="button" onclick="fxOpenMassAddModal('${h(cls.id)}')" class="es-card p-4 text-left flex items-center justify-between gap-3 hover:border-[color:var(--es-teal-500)] border border-transparent transition active:scale-[0.99]">
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="es-badge">${h(cls.room||"Class")}</span>
                <span class="text-[11px] font-bold text-[color:var(--es-ink-soft)] truncate">Incharge: ${h(cls.classIncharge||"Assigned Teacher")}</span>
              </div>
              <p class="text-[15px] font-extrabold text-[color:var(--es-ink)] mt-1.5">${h(fxClassLabel(cls))}</p>
              <p class="text-[11.5px] text-[color:var(--es-ink-soft)] mt-0.5 tabular-nums">${count} enrolled &bull; Tap to upload Excel / CSV</p>
            </div>
            <span class="es-stat__icon shrink-0"><i data-lucide="upload" class="w-5 h-5" aria-hidden="true"></i></span>
          </button>`}).join("")}
      </div>`:'<div class="es-card"><p class="es-empty">No classes found in this school yet.</p></div>'}
    </section>
  </div>`}function fxOpenMassAddModal(classId){FX.massAdd={classId,fileName:"",rows:[],parsing:!1,saving:!1,parseError:"",result:null},openModal(`<div id="mass-add-modal-body" class="flex flex-col max-h-[88vh]">${fxBuildMassAddModalHtml(classId)}</div>`)}function fxRefreshMassAddModal(){const container=document.getElementById("mass-add-modal-body");container&&(container.innerHTML=fxBuildMassAddModalHtml(FX.massAdd.classId),refreshLucideIcons())}function fxBuildMassAddModalHtml(classId){const cls=(extras.classes&&extras.classes.length?extras.classes:getSchoolClasses(state.session.schoolId)).find(c=>c.id===classId)||{id:classId,name:"Class",section:"",classIncharge:"Class Teacher"},m=FX.massAdd,clsLabel=fxClassLabel(cls);if(m.result){const res=m.result,allMessages=res.students.map(s=>`To ${s.phone} (${s.name}):
${s.message}`).join(`

---

`);return`
      <div class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
        <div class="min-w-0">
          <span class="es-badge">${h(res.className)}</span>
          <h3 class="text-base font-extrabold text-slate-900 mt-1">Added ${res.addedCount} Student${res.addedCount===1?"":"s"}</h3>
          <p class="text-[11px] text-emerald-700 font-bold mt-0.5">Bell notification sent to ${h(res.teacherName)}: "${res.addedCount} new added,"</p>
        </div>
        <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600 shrink-0" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
      </div>
      <div class="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1">
        <div class="flex flex-wrap gap-2">
          <button type="button" onclick="fxDownloadMassAddCredentialsCsv()" class="es-chip es-chip--solid">
            <i data-lucide="download" class="w-3.5 h-3.5 mr-1"></i>Download Passwords CSV
          </button>
          <button type="button" onclick="fxCopyText(decodeURIComponent('${encodeURIComponent(allMessages)}'), 'All WhatsApp admission messages copied.')" class="es-chip">
            <i data-lucide="copy" class="w-3.5 h-3.5 mr-1"></i>Copy All Messages
          </button>
        </div>
        <div class="space-y-2.5">
          ${res.students.map(s=>`
            <div class="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 space-y-2">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <p class="text-[13px] font-extrabold text-slate-900 truncate">${h(s.name)}</p>
                  <p class="text-[11px] text-slate-600">ADM: <strong class="font-mono text-slate-900">${h(s.adm)}</strong> &bull; Father: <strong>${h(s.fatherName)}</strong></p>
                  <p class="text-[11px] text-slate-600">Mobile: <strong class="tabular-nums">${h(s.phone)}</strong> &bull; Pass: <code class="font-mono font-extrabold bg-amber-100 text-amber-950 px-1.5 py-0.5 rounded">${h(s.password)}</code></p>
                </div>
              </div>
              <div class="flex items-center gap-2">
                <a href="${h(s.whatsappUrl)}" target="_blank" rel="noopener noreferrer" class="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition">
                  <i data-lucide="message-circle" class="w-3.5 h-3.5"></i> Send on WhatsApp
                </a>
                <button type="button" onclick="fxCopyText(decodeURIComponent('${encodeURIComponent(s.message)}'), 'Admission message copied.')" class="px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold">
                  Copy
                </button>
              </div>
            </div>
          `).join("")}
        </div>
      </div>
      <div class="p-4 border-t border-slate-100 shrink-0">
        <button type="button" onclick="closeModal()" class="fx-btn w-full">Done</button>
      </div>
    `}const validRows=(m.rows||[]).filter(r=>r.valid),invalidRows=(m.rows||[]).filter(r=>!r.valid);return`
    <div class="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0">
      <div class="min-w-0">
        <span class="es-badge">${h(clsLabel)}</span>
        <h3 class="text-base font-extrabold text-slate-900 mt-1">Mass Add to ${h(clsLabel)}</h3>
        <p class="text-[11px] text-slate-500 mt-0.5">Upload .xlsx, .xls, or .csv with Admission No, Student Name, Father Name &amp; Mobile No.</p>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600 shrink-0" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <div class="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1">
      <div class="flex items-center justify-between gap-2">
        <label class="fx-label mb-0" for="mass-add-file-input">Select Excel / CSV File</label>
        <button type="button" onclick="fxDownloadMassAddSample()" class="text-[11px] font-bold text-[color:var(--es-teal-700)] hover:underline">Download Sample CSV</button>
      </div>
      <input id="mass-add-file-input" type="file" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv" onchange="fxHandleMassAddFile(event, '${h(classId)}')" class="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold">
      ${m.parsing?'<p class="text-xs font-bold text-teal-700">Reading spreadsheet rows...</p>':""}
      ${m.parseError?`<p class="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">${h(m.parseError)}</p>`:""}
      ${m.rows.length?`
        <div class="space-y-2">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="es-badge">${validRows.length} Ready to add</span>
            ${invalidRows.length?`<span class="es-badge es-badge--bad">${invalidRows.length} Skipped / Invalid</span>`:""}
            ${m.fileName?`<span class="text-[11px] text-slate-500 truncate">${h(m.fileName)}</span>`:""}
          </div>
          <div class="max-h-56 overflow-y-auto rounded-2xl border border-slate-200 divide-y divide-slate-100">
            ${m.rows.slice(0,100).map(r=>`
              <div class="px-3 py-2 text-[11.5px] ${r.valid?"bg-white":"bg-rose-50/70"}">
                <div class="flex items-center justify-between gap-2">
                  <span class="font-extrabold text-slate-900 truncate">${h(r.name||"Unnamed")} <span class="font-mono text-slate-500 font-bold">#${h(r.adm||"?")}</span></span>
                  <span class="text-[10px] font-bold ${r.valid?"text-emerald-700":"text-rose-700"} shrink-0">${r.valid?"Ready":h(r.reason)}</span>
                </div>
                <p class="text-[10.5px] text-slate-500 truncate mt-0.5">Father: ${h(r.fatherName||"\u2014")} &bull; Mobile: ${h(r.phone||"\u2014")}</p>
              </div>
            `).join("")}
          </div>
        </div>
      `:'<div class="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-4 text-center text-xs text-slate-500">Passwords will be auto-generated and prepared for individual WhatsApp delivery once you tap Add.</div>'}
    </div>
    <div class="p-4 border-t border-slate-100 flex items-center gap-2 shrink-0">
      <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost flex-1">Cancel</button>
      <button type="button" onclick="fxCommitMassAdd()" ${!validRows.length||m.saving||m.parsing?"disabled":""} class="fx-btn flex-1 ${!validRows.length||m.saving||m.parsing?"opacity-50 cursor-not-allowed":""}">
        ${m.saving?"Adding...":`Add ${validRows.length?validRows.length+" ":""}Student${validRows.length===1?"":"s"}`}
      </button>
    </div>
  `}async function fxHandleMassAddFile(event,classId){const file=event?.target?.files?.[0];if(file){FX.massAdd={...FX.massAdd,classId,fileName:file.name,parsing:!0,parseError:"",rows:[],result:null},fxRefreshMassAddModal();try{const formData=new FormData;formData.append("file",file);const response=await fetch("/api/portal-mass-add",{method:"POST",body:formData}),result=await response.json();if(!response.ok)throw new Error(result.error||"Could not parse the selected file.");FX.massAdd={...FX.massAdd,parsing:!1,rows:Array.isArray(result.rows)?result.rows:[],parseError:""}}catch(error){FX.massAdd={...FX.massAdd,parsing:!1,rows:[],parseError:error.message||"Unable to parse spreadsheet."}}fxRefreshMassAddModal()}}async function fxCommitMassAdd(){const m=FX.massAdd,validRows=(m.rows||[]).filter(r=>r.valid);if(!(!m.classId||!validRows.length||m.saving)){FX.massAdd={...m,saving:!0,parseError:""},fxRefreshMassAddModal();try{const response=await fetch("/api/portal-mass-add",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"commit",classId:m.classId,rows:validRows})}),result=await response.json();if(!response.ok)throw new Error(result.error||"Unable to add students.");FX.massAdd={...FX.massAdd,saving:!1,result};try{const[dataRes]=await Promise.all([fetch("/api/portal-data",{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null),typeof loadServices=="function"?loadServices().catch(()=>null):Promise.resolve()]);dataRes?.data&&(state.db=dataRes.data),render(!0,!0)}catch{}fxRefreshMassAddModal(),showToast(`${result.addedCount} student${result.addedCount===1?"":"s"} added to ${result.className}`,"success","student-add")}catch(error){FX.massAdd={...FX.massAdd,saving:!1,parseError:error.message||"Unable to add students."},fxRefreshMassAddModal()}}}const _fxRenderPortalActiveView=renderPortalActiveView;renderPortalActiveView=function(school){const{role,userId,inspectedStudentAdm,inspectedProfile,activeView}=state.session,effectiveRole=inspectedStudentAdm?"student":inspectedProfile?.role||role;if(activeView==="student-more"&&effectiveRole==="student"){const targetAdm=inspectedStudentAdm||(inspectedProfile?.role==="student"?inspectedProfile.id:userId),student=state.db.students.find(item=>item.schoolId===school.id&&item.adm===targetAdm);if(student)return renderStudentQuickAccessPage(student)}return _fxRenderPortalActiveView(school)};function fxOpenSecureFolderGate(){if(FX.secureFolderUnlocked&&FX.secureFolderPass){navigatePortal("secure-folder");return}openModal(`<div class="p-5 space-y-4">
    <div class="flex items-center justify-between pb-3 border-b border-slate-100">
      <div class="flex items-center gap-2.5">
        <span class="w-10 h-10 rounded-2xl bg-rose-50 text-rose-700 flex items-center justify-center"><i data-lucide="shield-check" class="w-5 h-5"></i></span>
        <div>
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-rose-600">Protected Area</span>
          <h3 class="text-base font-extrabold text-slate-900">Secure Folder</h3>
        </div>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <p class="text-xs text-slate-600 leading-relaxed">Enter the Secure Folder password to manage school UPI ID, automated messaging phone number, optional API keys, and fee structure settings.</p>
    <form onsubmit="fxUnlockSecureFolder(event)" class="space-y-3">
      <div>
        <label class="block text-[11px] font-bold text-slate-700 mb-1" for="sf-gate-pass">Secure Folder Password</label>
        <input id="sf-gate-pass" name="password" type="password" autocomplete="off" required placeholder="Enter password" class="fx-input font-mono text-sm">
      </div>
      <p id="sf-gate-error" class="hidden text-xs font-bold text-rose-600"></p>
      <div class="flex gap-2">
        <button type="submit" class="fx-btn flex-1">Unlock Folder</button>
        <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Cancel</button>
      </div>
    </form>
    <div class="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
      <span class="text-[11px] text-slate-500">Forgot the password?</span>
      <button type="button" onclick="fxForgotSecureFolderPassword()" class="text-xs font-extrabold text-teal-700 hover:text-teal-900 hover:underline inline-flex items-center gap-1">
        <i data-lucide="message-square" class="w-3.5 h-3.5"></i> Forgot Password
      </button>
    </div>
  </div>`),setTimeout(()=>{const inp=document.getElementById("sf-gate-pass");inp&&inp.focus()},60)}async function fxUnlockSecureFolder(event){event.preventDefault();const form=event.currentTarget,pwd=form.password.value.trim(),errEl=document.getElementById("sf-gate-error"),btn=form.querySelector('button[type="submit"]');errEl&&(errEl.classList.add("hidden"),errEl.textContent=""),btn&&(btn.disabled=!0);try{const response=await fetch("/api/portal-extras",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"unlock-secure-folder",password:pwd})}),result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Incorrect Secure Folder password.");FX.secureFolderUnlocked=!0,FX.secureFolderPass=pwd,FX.secureFolderData=result.secureFolder||extras.secureFolderSummary||{},FX.secureFolderSection="",FX.sfPassScope="",FX.sfPasswordsMap={},FX.sfPasswordsAccounts=[],FX.sfPasswordsLoaded=!1,FX.sfPasswordsError="",closeModal(),navigatePortal("secure-folder"),showToast("Secure Folder unlocked.","success","secure-folder")}catch(error){errEl&&(errEl.textContent=error.message||"Incorrect password.",errEl.classList.remove("hidden")),btn&&(btn.disabled=!1)}}function fxLockSecureFolder(){FX.secureFolderUnlocked=!1,FX.secureFolderPass="",FX.secureFolderSection="",FX.sfPassScope="",FX.sfPasswordsMap={},FX.sfPasswordsAccounts=[],FX.sfPasswordsLoaded=!1,FX.sfPasswordsError="",FX.sfQrDraftUrl=null,FX.sfQrDraftCleared=!1,navigatePortal("dashboard"),showToast("Secure Folder locked.","success","secure-folder")}function fxForgotSecureFolderPassword(){const school=getCurrentSchool()||{},prin=fxPrincipalContactForTeacher(school);FX.chatDraft="forgot password (secure folder)",FX.chatTarget={type:"dm",targetRole:"principal",targetLoginId:prin.id,targetName:prin.name||"Principal",subtitle:"Principal \xB7 Secure Folder Help"},closeModal(),navigatePortal("messages"),setTimeout(()=>{const input=document.getElementById("fx-chat-input");input&&(input.value="forgot password (secure folder)",input.focus())},80)}function fxOpenSecureFolderSection(section){FX.secureFolderSection=section||"",FX.sfPassScope="",render(),section==="passwords"&&!FX.sfPasswordsLoading&&fxLoadSecureFolderPasswords()}async function fxLoadSecureFolderPasswords(force=!1){if(!(!FX.secureFolderUnlocked||!FX.secureFolderPass)&&!FX.sfPasswordsLoading&&!(FX.sfPasswordsLoaded&&!force)){FX.sfPasswordsLoading=!0,FX.sfPasswordsError="",render();try{const response=await fetch("/api/portal-extras",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"get-secure-folder-passwords",securePassword:FX.secureFolderPass})}),result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Unable to load passwords.");FX.sfPasswordsMap=result.userPasswords&&typeof result.userPasswords=="object"?result.userPasswords:{},FX.sfPasswordsAccounts=Array.isArray(result.accounts)?result.accounts:[],FX.sfPasswordsLoaded=!0}catch(error){FX.sfPasswordsError=error.message||"Unable to load passwords."}finally{FX.sfPasswordsLoading=!1,render()}}}function fxOpenEditSecurePasswordModal(loginId,displayName,role,currentPassword){openModal(`<form onsubmit="fxSubmitEditSecurePassword(event,'${h(loginId)}','${h(displayName)}')" class="p-5 space-y-4">
    <div class="flex items-center justify-between pb-2 border-b border-slate-100">
      <div>
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-teal-700">${h(role||"User")} Password</span>
        <h3 class="text-base font-extrabold text-slate-900 mt-0.5">${h(displayName||loginId)}</h3>
        <p class="text-[11px] text-slate-500 font-mono">Login ID: ${h(loginId)}</p>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <div>
      <label class="fx-label" for="sf-edit-user-pwd">Password</label>
      <input id="sf-edit-user-pwd" name="newPassword" type="text" minlength="4" maxlength="256" required value="${h(currentPassword||"")}" placeholder="Enter password (min 4 characters)" class="fx-input mt-1 font-mono text-sm">
      <p class="text-[11px] text-slate-500 mt-1">They will log in directly with this password without any forced password change popup. They can optionally change it later inside their portal settings.</p>
    </div>
    <div class="flex gap-2">
      <button type="submit" class="fx-btn flex-1">Save Password</button>
      <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Cancel</button>
    </div>
  </form>`),setTimeout(()=>{const inp=document.getElementById("sf-edit-user-pwd");inp&&(inp.focus(),inp.select())},50)}async function fxSubmitEditSecurePassword(event,loginId,displayName){event.preventDefault();const form=event.currentTarget,newPassword=form.newPassword.value;if(!newPassword||newPassword.length<4){showToast("Password must be at least 4 characters.","error");return}const btn=form.querySelector('button[type="submit"]');btn&&(btn.disabled=!0,btn.textContent="Saving...");try{const response=await fetch("/api/portal-extras",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"update-secure-folder-user-password",securePassword:FX.secureFolderPass,loginId,newPassword})}),result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Unable to update password.");const key=String(loginId||"").toLowerCase();FX.sfPasswordsMap={...FX.sfPasswordsMap||{},[key]:newPassword},Array.isArray(FX.sfPasswordsAccounts)&&(FX.sfPasswordsAccounts=FX.sfPasswordsAccounts.map(a=>String(a.loginId||"").toLowerCase()===key?{...a,password:newPassword}:a)),closeModal(),render(),showToast(`Password updated for ${displayName||loginId}.`,"success")}catch(error){showToast(error.message||"Unable to update password.","error"),btn&&(btn.disabled=!1,btn.textContent="Save Password")}}async function fxToggleOnlinePayments(nextEnabled){try{const response=await fetch("/api/portal-extras",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"toggle-online-payments",securePassword:FX.secureFolderPass,enabled:!!nextEnabled})}),result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Unable to update online payments setting.");FX.secureFolderData=result.secureFolder||{...FX.secureFolderData||{},onlinePaymentsEnabled:!!nextEnabled},extras.secureFolderSummary=result.secureFolder||extras.secureFolderSummary,extras.schoolPaymentInfo={...extras.schoolPaymentInfo||{},onlinePaymentsEnabled:!!FX.secureFolderData?.onlinePaymentsEnabled},render(),showToast(FX.secureFolderData.onlinePaymentsEnabled?"Online payments turned ON for students.":"Online payments turned OFF. Students can view pending fees and download fee slips.","success","online-payments")}catch(error){showToast(error.message||"Unable to toggle online payments.","error")}}function fxOpenChangeFolderPinModal(){openModal(`<form onsubmit="fxChangeSecureFolderPassword(event)" class="p-5 space-y-4">
    <div class="flex items-center justify-between pb-2 border-b border-slate-100">
      <div>
        <h3 class="text-base font-extrabold text-slate-900">Change Secure Folder Password</h3>
        <p class="text-[11px] text-slate-500">Default initial password is 9900. Update it here to protect Secure Folder access.</p>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <div>
      <label class="fx-label">New Password
        <input name="newPassword" type="password" minlength="4" maxlength="64" required placeholder="At least 4 characters" class="fx-input mt-1 font-mono">
      </label>
    </div>
    <div>
      <label class="fx-label">Confirm New Password
        <input name="confirmPassword" type="password" minlength="4" maxlength="64" required placeholder="Re-enter password" class="fx-input mt-1 font-mono">
      </label>
    </div>
    <div class="flex gap-2">
      <button type="submit" class="fx-btn flex-1">Update Folder Password</button>
      <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Cancel</button>
    </div>
  </form>`)}function renderSecureFolderView(school){const role=state.session?.inspectedProfile?.role||state.session?.role;if(!["principal","accountant"].includes(role))return`${fxBack("Dashboard")}<div class="es-card p-6"><p class="es-empty">Secure Folder is restricted to Principal and Accountant accounts.</p></div>`;if(!FX.secureFolderUnlocked||!FX.secureFolderPass)return`<div class="space-y-4 animate-in">
      ${fxBack("Dashboard")}
      ${fxHero("Secure Folder","Password required to view protected settings","shield-check")}
      <section class="es-card p-6 text-center space-y-3">
        <div class="w-16 h-16 rounded-2xl bg-rose-50 text-rose-700 mx-auto flex items-center justify-center"><i data-lucide="lock" class="w-8 h-8"></i></div>
        <h2 class="text-base font-extrabold text-slate-900">This folder is locked</h2>
        <p class="text-xs text-slate-600 max-w-sm mx-auto">Enter the Secure Folder password to access Payment API, WhatsApp Automation, Base Fees, and Passwords.</p>
        <div class="flex flex-wrap justify-center gap-2 pt-1">
          <button type="button" onclick="fxOpenSecureFolderGate()" class="fx-btn px-5">Unlock Secure Folder</button>
          <button type="button" onclick="fxForgotSecureFolderPassword()" class="es-chip px-4">Forgot Password</button>
        </div>
      </section>
    </div>`;const isPrincipal=role==="principal",sf=FX.secureFolderData||extras.secureFolderSummary||{},classes=getSchoolClasses(school.id),students=getSchoolStudents(school.id),section=FX.secureFolderSection||"";if(!section){const onlinePayOn=!!sf.onlinePaymentsEnabled,hasSchoolLoc=!!(extras.schoolLocation&&Number.isFinite(Number(extras.schoolLocation.lat)));return`<div class="space-y-5 animate-in">
      <div class="flex flex-wrap items-center justify-between gap-2">
        ${fxBack("Dashboard")}
        <div class="flex items-center gap-2">
          ${isPrincipal?'<button type="button" onclick="fxOpenChangeFolderPinModal()" class="es-chip"><i data-lucide="key-round" class="w-3.5 h-3.5 mr-1"></i>Folder PIN</button>':""}
          <button type="button" onclick="fxLockSecureFolder()" class="es-chip bg-rose-50 text-rose-700 border-rose-200"><i data-lucide="lock" class="w-3.5 h-3.5 mr-1"></i>Lock Folder</button>
        </div>
      </div>
      ${fxHero("Secure Folder","Protected school payment controls, campus GPS location, automation, base fees & login passwords","shield-check")}
      <section>
        <h2 class="es-section-title">Quick Access</h2>
        <div class="es-tiles">
          ${esTile({title:"School Location",meta:hasSchoolLoc?`Radius ${extras.schoolLocation.radiusMeters||200}m`:"Pin on Google Maps",icon:"map-pin",tone:"teal",onclick:"fxOpenSecureFolderSection('location')"})}
          ${esTile({title:"Payment API",meta:onlinePayOn?"Online Pay: ON":"Online Pay: OFF",icon:"credit-card",tone:"blue",onclick:"fxOpenSecureFolderSection('payment')"})}
          ${esTile({title:"WhatsApp Automation",meta:sf.whatsappApiUrl||sf.schoolPhone?"Configured":"API & Phone",icon:"message-circle",tone:"purple",onclick:"fxOpenSecureFolderSection('whatsapp')"})}
          ${esTile({title:"Base Fees",meta:`${classes.length} class${classes.length===1?"":"es"}`,icon:"banknote",tone:"yellow",onclick:"fxOpenSecureFolderSection('fees')"})}
          ${isPrincipal?esTile({title:"Passwords",meta:"Classes & Staff",icon:"key-round",tone:"rose",onclick:"fxOpenSecureFolderSection('passwords')"}):""}
        </div>
      </section>
    </div>`}if(section==="location")return fxRenderSecureFolderSchoolLocationView(school);if(section==="payment"){const onlinePayOn=!!sf.onlinePaymentsEnabled,id=String(sf.paymentGatewayId||"").trim(),modeBadge=!!(id&&sf.hasPaymentKey)?id.startsWith("rzp_test_")?'<span class="es-badge bg-amber-50 text-amber-800 border-amber-200">Test Mode Active</span>':id.startsWith("rzp_live_")?'<span class="es-badge bg-emerald-50 text-emerald-800 border-emerald-200">Live Mode Active</span>':'<span class="es-badge">Custom Key Saved</span>':'<span class="text-[11px] text-slate-400 font-semibold">Not configured</span>',previewQr=FX.sfQrDraftCleared?"":FX.sfQrDraftUrl||sf.paymentQrUrl||"";return`<div class="space-y-4 animate-in">
      <div class="flex items-center justify-between gap-2">
        <button type="button" onclick="FX.secureFolderSection='';render()" class="es-chip"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Secure Folder</button>
        <button type="button" onclick="fxLockSecureFolder()" class="es-chip bg-rose-50 text-rose-700 border-rose-200"><i data-lucide="lock" class="w-3.5 h-3.5 mr-1"></i>Lock Folder</button>
      </div>
      ${fxHero("Payment API","Enable or disable student online payments and manage Razorpay & UPI details","credit-card")}

      <section class="es-card p-4 flex flex-wrap items-center justify-between gap-3 border ${onlinePayOn?"border-emerald-300 bg-emerald-50/40":"border-slate-200"}">
        <div class="min-w-0 flex-1 space-y-1">
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-sm font-extrabold text-slate-900">Online Payments</h2>
            <span class="px-2.5 py-0.5 rounded-md text-[10.5px] font-extrabold ${onlinePayOn?"bg-emerald-600 text-white":"bg-slate-200 text-slate-700"}">${onlinePayOn?"ON":"OFF"}</span>
          </div>
          <p class="text-[11.5px] text-slate-600">${onlinePayOn?"Students can pay pending fees online via Razorpay checkout.":"Online payment is turned off. Students can view pending fees and download their fee slip PDF only."}</p>
        </div>
        <button type="button" id="fx-online-payments-toggle" onclick="fxToggleOnlinePayments(${onlinePayOn?"false":"true"})" class="px-4 py-2.5 rounded-xl text-xs font-extrabold transition shadow-sm shrink-0 ${onlinePayOn?"bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200":"bg-emerald-600 hover:bg-emerald-700 text-white"}">
          ${onlinePayOn?"Turn OFF Online Payments":"Turn ON Online Payments"}
        </button>
      </section>

      <form onsubmit="fxSaveSecureFolder(event,'payment')" class="es-card p-4 space-y-4">
        <div class="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">Razorpay API &amp; Security Key</h3>
            <div class="flex items-center gap-2">
              ${modeBadge}
              ${sf.hasPaymentKey?`<span class="text-[11px] text-slate-500 font-mono">${h(sf.paymentGatewayKeyMask||"\u2022\u2022\u2022\u2022")}</span>`:""}
            </div>
          </div>
          <p class="text-[11px] text-slate-500">Keys saved here belong only to this school. Student fees remain unpaid until Razorpay verifies the payment.</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label class="fx-label">Razorpay API Key ID (Public)
              <input name="paymentGatewayId" type="text" maxlength="160" value="${h(sf.paymentGatewayId||"")}" placeholder="e.g., rzp_test_xxxxx or rzp_live_xxxxx" class="fx-input mt-1 font-mono bg-white">
            </label>
            <label class="fx-label">Razorpay Security Key (Key Secret)
              <input name="paymentGatewayKey" type="password" autocomplete="new-password" maxlength="500" placeholder="${sf.hasPaymentKey?"Leave blank to keep saved key":"Paste Razorpay Security Key"}" class="fx-input mt-1 font-mono bg-white">
            </label>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2">
            ${sf.hasPaymentKey?'<label class="inline-flex items-center gap-2 text-xs text-rose-700 font-semibold"><input type="checkbox" name="clearPaymentKey" class="rounded border-slate-300"> Remove saved Razorpay security key</label>':"<span></span>"}
            <button type="button" id="fx-test-rzp-btn" onclick="fxTestRazorpayConnection()" class="es-chip">Test Razorpay Keys</button>
          </div>
          ${FX.razorpayTestResult?`<div class="rounded-xl px-3 py-2 text-xs font-semibold ${FX.razorpayTestResult.ok?"bg-emerald-50 text-emerald-800 border border-emerald-200":"bg-rose-50 text-rose-800 border border-rose-200"}">${h(FX.razorpayTestResult.message)}</div>`:""}
        </div>

        <div class="space-y-3 pt-1">
          <label class="fx-label">School UPI ID (Optional)
            <input name="upiId" type="text" maxlength="120" value="${h(sf.upiId||"")}" placeholder="e.g., schoolname@upi" class="fx-input mt-1">
          </label>
          <div class="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <div>
                <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">School Payment QR Code</h3>
                <p class="text-[11px] text-slate-500 mt-0.5">Upload your school's UPI / Bank Payment QR image (.png, .jpg, .jpeg, max 4 MB).</p>
              </div>
              ${previewQr?'<span class="es-badge">QR Uploaded</span>':'<span class="text-[11px] text-slate-400 font-semibold">Optional</span>'}
            </div>
            <div class="flex flex-wrap items-center gap-3.5">
              ${previewQr?`<button type="button" onclick="fxViewImage('${h(previewQr)}')" class="w-20 h-20 rounded-2xl border border-slate-200 bg-white p-1 shrink-0 overflow-hidden shadow-sm" title="Tap to preview QR"><img src="${h(previewQr)}" alt="School Payment QR Code" class="w-full h-full object-contain"></button>`:'<div class="w-20 h-20 rounded-2xl border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center text-slate-400 shrink-0"><i data-lucide="qr-code" class="w-6 h-6"></i><span class="text-[9px] font-bold mt-1">No QR</span></div>'}
              <div class="flex-1 min-w-[200px] space-y-2">
                <div class="flex flex-wrap items-center gap-2">
                  <label class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer shadow-sm transition">
                    <i data-lucide="upload" class="w-3.5 h-3.5"></i> ${previewQr?"Replace Payment QR":"Upload Payment QR"}
                    <input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" class="hidden" onchange="fxUploadSchoolPaymentQr(this)">
                  </label>
                  ${previewQr?'<button type="button" onclick="fxRemoveSchoolPaymentQr()" class="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition">Remove QR</button>':""}
                </div>
                <p class="text-[10.5px] text-slate-500">${FX.sfQrDraftUrl?"New QR ready \u2014 click Save Payment Settings below.":FX.sfQrDraftCleared?"QR marked for removal \u2014 click Save Payment Settings below.":"Accepted formats: PNG, JPG, JPEG."}</p>
              </div>
            </div>
          </div>
        </div>

        <div class="pt-2 flex flex-wrap items-center justify-between gap-2">
          ${sf.updatedAt?`<span class="text-[11px] text-slate-400">Updated by ${h(sf.updatedBy||"Admin")}</span>`:"<span></span>"}
          <button type="submit" class="fx-btn px-5">Save Payment Settings</button>
        </div>
      </form>
    </div>`}if(section==="whatsapp")return`<div class="space-y-4 animate-in">
      <div class="flex items-center justify-between gap-2">
        <button type="button" onclick="FX.secureFolderSection='';render()" class="es-chip"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Secure Folder</button>
        <button type="button" onclick="fxLockSecureFolder()" class="es-chip bg-rose-50 text-rose-700 border-rose-200"><i data-lucide="lock" class="w-3.5 h-3.5 mr-1"></i>Lock Folder</button>
      </div>
      ${fxHero("WhatsApp Automation","School automated messaging phone number and WhatsApp API credentials","message-circle")}
      <form onsubmit="fxSaveSecureFolder(event,'whatsapp')" class="es-card p-4 space-y-4">
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-sm font-extrabold text-slate-900">WhatsApp API &amp; Messaging Number</h2>
          ${sf.hasWhatsappKey?`<span class="es-badge">Key saved: ${h(sf.whatsappKeyMask||"\u2022\u2022\u2022\u2022")}</span>`:'<span class="text-[11px] text-slate-400 font-semibold">Not configured</span>'}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label class="fx-label">School Phone (Automated Messages)
            <input name="schoolPhone" type="tel" inputmode="numeric" maxlength="15" pattern="[0-9]{7,15}" value="${h(String(sf.schoolPhone||"").replace(/\D/g,""))}" placeholder="9876543210" class="fx-input mt-1">
          </label>
          <label class="fx-label">WhatsApp API Endpoint URL
            <input name="whatsappApiUrl" type="url" maxlength="400" value="${h(sf.whatsappApiUrl||"")}" placeholder="https://api.whatsapp-provider.com/..." class="fx-input mt-1">
          </label>
        </div>
        <label class="fx-label">WhatsApp API / Security Key
          <input name="whatsappApiKey" type="password" autocomplete="new-password" maxlength="500" placeholder="${sf.hasWhatsappKey?"Leave blank to keep saved key":"Optional secret key"}" class="fx-input mt-1 font-mono">
        </label>
        ${sf.hasWhatsappKey?'<label class="inline-flex items-center gap-2 text-xs text-rose-700 font-semibold"><input type="checkbox" name="clearWhatsappKey" class="rounded border-slate-300"> Remove saved WhatsApp key</label>':""}
        <div class="pt-2 flex flex-wrap items-center justify-between gap-2">
          ${sf.updatedAt?`<span class="text-[11px] text-slate-400">Updated by ${h(sf.updatedBy||"Admin")}</span>`:"<span></span>"}
          <button type="submit" class="fx-btn px-5">Save WhatsApp Settings</button>
        </div>
      </form>
    </div>`;if(section==="fees")return`<div class="space-y-4 animate-in">
      <div class="flex items-center justify-between gap-2">
        <button type="button" onclick="FX.secureFolderSection='';render()" class="es-chip"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Secure Folder</button>
        <button type="button" onclick="fxLockSecureFolder()" class="es-chip bg-rose-50 text-rose-700 border-rose-200"><i data-lucide="lock" class="w-3.5 h-3.5 mr-1"></i>Lock Folder</button>
      </div>
      ${fxHero("Base Fees","Design default fee structure (Admission, Tuition, Transport, etc.) per class","banknote")}
      <section class="es-card p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 class="text-sm font-extrabold text-slate-900">Class-wise Base Fee Structure</h2>
            <p class="text-[11px] text-slate-500">Tap any class to design or update its base fees.</p>
          </div>
          <button type="button" class="es-chip" onclick="navigatePortal('ledger')">Open Full Fee Ledger</button>
        </div>
        <div class="space-y-2">
          ${classes.length?classes.map(cls=>{const items=serviceData?.baseFees?.[cls.id]||[],summary=items.length?items.map(i=>`${i.category}: ${formatInr(i.amount)}`).join(" \u2022 "):"No fee structure configured yet";return`<div class="rounded-2xl border border-slate-200/80 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="text-sm font-extrabold text-slate-900">${h(fxClassLabel(cls))}</p>
                <p class="text-[11px] text-slate-500 truncate mt-0.5">${h(summary)}</p>
                ${cls.sessionStart||cls.sessionEnd?`<p class="text-[10.5px] font-bold text-teal-700 mt-0.5">Session: ${h(cls.sessionStart||"\u2014")} to ${h(cls.sessionEnd||"\u2014")}</p>`:""}
              </div>
              <button type="button" onclick="fxOpenBaseFees('${h(cls.id)}')" class="es-chip es-chip--solid shrink-0">Design Fees</button>
            </div>`}).join(""):'<p class="es-empty">Add classes first to design fee structures.</p>'}
        </div>
      </section>
    </div>`;if(section==="passwords"&&isPrincipal){const pwdMap=FX.sfPasswordsMap||{},accounts=Array.isArray(FX.sfPasswordsAccounts)?FX.sfPasswordsAccounts:[],teachers=getSchoolTeachers(school.id),getPwd=(loginId,fallback="")=>{const k=String(loginId||"").toLowerCase();return typeof pwdMap[k]=="string"&&pwdMap[k]?pwdMap[k]:fallback||""},staffAccounts=accounts.filter(a=>["teacher","accountant","librarian"].includes(a.role)&&getPwd(a.loginId,a.password)),fallbackTeachers=teachers.map(t=>({loginId:t.id,displayName:t.name,role:"teacher",password:getPwd(t.id,"")})).filter(t=>t.password),staffRows=staffAccounts.length?staffAccounts:fallbackTeachers,renderPasswordRow=({loginId,displayName,subText,roleLabel,pwd})=>`
      <div class="rounded-2xl border border-slate-200/80 bg-white px-3.5 py-3 flex flex-wrap items-center justify-between gap-2.5">
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2 flex-wrap">
            <p class="text-[13px] font-extrabold text-slate-900 truncate">${h(displayName||loginId)}</p>
            ${roleLabel?`<span class="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-teal-50 text-teal-800">${h(roleLabel)}</span>`:""}
          </div>
          <p class="text-[11px] text-slate-500 font-mono mt-0.5">${h(subText||`ID: ${loginId}`)}</p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <code class="px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200/90 text-amber-950 font-mono text-xs font-extrabold select-all">${pwd?h(pwd):"Not set"}</code>
          <button type="button" onclick="fxOpenEditSecurePasswordModal('${h(loginId)}','${h(displayName||loginId)}','${h(roleLabel||"User")}','${h(pwd)}')" class="p-2 rounded-xl bg-slate-100 hover:bg-teal-50 text-slate-700 hover:text-teal-800 transition" title="Edit Password" aria-label="Edit password for ${h(displayName||loginId)}">
            <i data-lucide="pencil" class="w-4 h-4"></i>
          </button>
        </div>
      </div>`;if(FX.sfPassScope==="staff"){const roleRank={accountant:0,librarian:1,teacher:2},sortedStaff=[...staffRows].sort((a,b)=>(roleRank[a.role]??9)-(roleRank[b.role]??9)||String(a.displayName||"").localeCompare(String(b.displayName||"")));return`<div class="space-y-4 animate-in">
        <div class="flex items-center justify-between gap-2">
          <button type="button" onclick="FX.sfPassScope='';render()" class="es-chip"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Passwords</button>
          <button type="button" onclick="fxLoadSecureFolderPasswords(true)" class="es-chip"><i data-lucide="refresh-cw" class="w-3.5 h-3.5 mr-1"></i>Refresh</button>
        </div>
        ${fxHero("Staff Passwords",`${sortedStaff.length} password${sortedStaff.length===1?"":"s"} set \u2014 only passwords you have set are shown`,"users")}
        ${FX.sfPasswordsLoading?'<div class="es-card p-6"><p class="es-empty">Loading staff passwords...</p></div>':""}
        ${FX.sfPasswordsError?`<div class="es-card p-4 text-xs font-bold text-rose-700">${h(FX.sfPasswordsError)}</div>`:""}
        <div class="space-y-2">
          ${sortedStaff.length?sortedStaff.map(acc=>renderPasswordRow({loginId:acc.loginId,displayName:acc.displayName,subText:`Login ID: ${acc.loginId}`,roleLabel:acc.role,pwd:getPwd(acc.loginId,acc.password)})).join(""):'<div class="es-card p-6"><p class="es-empty">No staff passwords set yet.</p></div>'}
        </div>
      </div>`}if(FX.sfPassScope&&FX.sfPassScope.startsWith("class:")){const targetClassId=FX.sfPassScope.slice(6),cls=classes.find(c=>c.id===targetClassId),clsStudents=students.filter(s=>s.classId===targetClassId&&getPwd(s.adm,"")).sort((a,b)=>String(a.name||"").localeCompare(String(b.name||"")));return`<div class="space-y-4 animate-in">
        <div class="flex items-center justify-between gap-2">
          <button type="button" onclick="FX.sfPassScope='';render()" class="es-chip"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Passwords</button>
          <button type="button" onclick="fxLoadSecureFolderPasswords(true)" class="es-chip"><i data-lucide="refresh-cw" class="w-3.5 h-3.5 mr-1"></i>Refresh</button>
        </div>
        ${fxHero(`${cls?fxClassLabel(cls):"Class"} \u2014 Student Passwords`,`${clsStudents.length} password${clsStudents.length===1?"":"s"} set \u2014 only passwords you have set are shown`,"key-round")}
        ${FX.sfPasswordsLoading?'<div class="es-card p-6"><p class="es-empty">Loading student passwords...</p></div>':""}
        ${FX.sfPasswordsError?`<div class="es-card p-4 text-xs font-bold text-rose-700">${h(FX.sfPasswordsError)}</div>`:""}
        <div class="space-y-2">
          ${clsStudents.length?clsStudents.map(stu=>renderPasswordRow({loginId:stu.adm,displayName:stu.name,subText:`Adm No: ${stu.adm}${stu.rollNo?` \u2022 Roll ${stu.rollNo}`:""}`,roleLabel:"",pwd:getPwd(stu.adm,"")})).join(""):'<div class="es-card p-6"><p class="es-empty">No student passwords set in this class yet.</p></div>'}
        </div>
      </div>`}return`<div class="space-y-4 animate-in">
      <div class="flex items-center justify-between gap-2">
        <button type="button" onclick="FX.secureFolderSection='';render()" class="es-chip"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Secure Folder</button>
        <button type="button" onclick="fxLoadSecureFolderPasswords(true)" class="es-chip"><i data-lucide="refresh-cw" class="w-3.5 h-3.5 mr-1"></i>Refresh</button>
      </div>
      ${fxHero("Passwords Directory","Choose Staff or a Class to view the passwords you have set","key-round")}
      ${FX.sfPasswordsError?`<div class="es-card p-4 text-xs font-bold text-rose-700">${h(FX.sfPasswordsError)}</div>`:""}

      <button type="button" onclick="FX.sfPassScope='staff';render()" class="es-card w-full p-4 flex items-center justify-between gap-3 text-left hover:border-teal-400 transition">
        <div class="flex items-center gap-3 min-w-0">
          <span class="w-11 h-11 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0"><i data-lucide="users" class="w-5 h-5"></i></span>
          <div class="min-w-0">
            <h2 class="text-sm font-extrabold text-slate-900">Staff Passwords</h2>
            <p class="text-[11px] text-slate-500 mt-0.5">${staffRows.length} password${staffRows.length===1?"":"s"} set for Teachers, Accountants &amp; Librarians</p>
          </div>
        </div>
        <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
      </button>

      <section class="space-y-2.5">
        <h2 class="es-section-title">Classes (${classes.length})</h2>
        <div class="space-y-2">
          ${classes.length?classes.map(cls=>{const count=students.filter(s=>s.classId===cls.id&&getPwd(s.adm,"")).length;return`<button type="button" onclick="FX.sfPassScope='class:${h(cls.id)}';render()" class="es-card w-full p-4 flex items-center justify-between gap-3 text-left hover:border-teal-400 transition">
              <div class="flex items-center gap-3 min-w-0">
                <span class="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0"><i data-lucide="graduation-cap" class="w-5 h-5"></i></span>
                <div class="min-w-0">
                  <p class="text-sm font-extrabold text-slate-900 truncate">${h(fxClassLabel(cls))}</p>
                  <p class="text-[11px] text-slate-500 mt-0.5">${count} password${count===1?"":"s"} set</p>
                </div>
              </div>
              <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
            </button>`}).join(""):'<div class="es-card p-6"><p class="es-empty">No classes created yet.</p></div>'}
        </div>
      </section>
    </div>`}return FX.secureFolderSection="",renderSecureFolderView(school)}async function fxUploadSchoolPaymentQr(inputEl){const file=inputEl?.files?.[0];if(!file)return;const err=fxValidateUploadFile(file,!0);if(err){showToast(err,"error"),inputEl.value="";return}showToast("Uploading Payment QR Code...","info","sf-qr");try{const url=(await fxUpload([file],{imageOnly:!0}))[0]?.url;if(!url)throw new Error("Payment QR upload failed.");FX.sfQrDraftUrl=url,FX.sfQrDraftCleared=!1,render(),showToast("Payment QR uploaded. Click Save Payment Settings to apply.","success","sf-qr")}catch(error){showToast(error.message||"Unable to upload Payment QR.","error","sf-qr")}finally{inputEl.value=""}}function fxRemoveSchoolPaymentQr(){FX.sfQrDraftUrl="",FX.sfQrDraftCleared=!0,render()}async function fxSaveSecureFolder(event,section="all"){event.preventDefault();const f=event.currentTarget,payload={action:"save-secure-folder",securePassword:FX.secureFolderPass};if((section==="payment"||section==="all")&&(f.upiId&&(payload.upiId=f.upiId.value.trim()),f.paymentGatewayId&&(payload.paymentGatewayId=f.paymentGatewayId.value.trim()),f.paymentGatewayKey&&(payload.paymentGatewayKey=f.paymentGatewayKey.value.trim()),payload.clearPaymentKey=!!f.clearPaymentKey?.checked,payload.clearPaymentQr=!!FX.sfQrDraftCleared,!FX.sfQrDraftCleared&&FX.sfQrDraftUrl&&(payload.paymentQrUrl=FX.sfQrDraftUrl)),section==="whatsapp"||section==="all"){if(f.schoolPhone){const rawSp=f.schoolPhone.value.trim(),spDigits=rawSp.replace(/\D/g,"");if(rawSp&&(/[a-zA-Z]/.test(rawSp)||!/^\d{7,15}$/.test(spDigits)))return showToast("School WhatsApp phone number must contain only numbers (7\u201315 digits).","error");payload.schoolPhone=spDigits}f.whatsappApiUrl&&(payload.whatsappApiUrl=f.whatsappApiUrl.value.trim()),f.whatsappApiKey&&(payload.whatsappApiKey=f.whatsappApiKey.value.trim()),payload.clearWhatsappKey=!!f.clearWhatsappKey?.checked}try{const response=await fetch("/api/portal-extras",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}),result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Unable to save Secure Folder settings.");FX.secureFolderData=result.secureFolder||FX.secureFolderData,extras.secureFolderSummary=result.secureFolder||extras.secureFolderSummary,extras.schoolPaymentInfo={onlinePaymentsEnabled:!!FX.secureFolderData?.onlinePaymentsEnabled,upiId:FX.secureFolderData?.upiId||"",paymentQrUrl:FX.secureFolderData?.paymentQrUrl||"",schoolPhone:FX.secureFolderData?.schoolPhone||""},FX.sfQrDraftUrl=null,FX.sfQrDraftCleared=!1,FX.razorpayTestResult=null,render(),showToast("Secure Folder settings saved.","success","secure-folder")}catch(error){showToast(error.message||"Unable to save settings.","error")}}async function fxTestRazorpayConnection(){const btn=document.getElementById("fx-test-rzp-btn");btn&&(btn.disabled=!0,btn.textContent="Testing...");try{const response=await fetch("/api/portal-razorpay",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"test-connection"})}),result=await response.json().catch(()=>({}));if(!response.ok||!result.ok)throw new Error(result.error||"Could not connect to Razorpay. Click Save Payment Settings first if you changed keys.");FX.razorpayTestResult={ok:!0,message:`${result.message} (${result.keyIdMask||"key verified"})`},showToast(result.message,"success")}catch(error){FX.razorpayTestResult={ok:!1,message:error.message||"Razorpay connection failed."},showToast(FX.razorpayTestResult.message,"error")}finally{typeof render=="function"&&render()}}async function fxChangeSecureFolderPassword(event){event.preventDefault();const f=event.currentTarget,next=f.newPassword.value.trim(),conf=f.confirmPassword.value.trim();if(next.length<4){showToast("Password must be at least 4 characters.","error");return}if(next!==conf){showToast("Passwords do not match.","error");return}try{const response=await fetch("/api/portal-extras",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"change-secure-folder-password",newPassword:next,securePassword:FX.secureFolderPass||""})}),result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Unable to update Secure Folder password.");FX.secureFolderPass=next,FX.secureFolderData=result.secureFolder||FX.secureFolderData,closeModal(),render(),showToast("Secure Folder password updated.","success","secure-folder")}catch(error){showToast(error.message||"Unable to update password.","error")}}async function fxOpenPrincipalAccountsModal(){openModal(`<div class="p-5 flex flex-col max-h-[85vh] space-y-3">
    <div class="flex items-center justify-between pb-2 border-b border-slate-100">
      <div>
        <h3 class="text-base font-extrabold text-slate-900">School User Access Manager</h3>
        <p class="text-[11px] text-slate-500">Set a new password for any user below. Passwords you set are shown in Secure Folder &rarr; Passwords.</p>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <div id="prin-accounts-list" class="overflow-y-auto space-y-2 flex-1 py-1"><p class="es-empty">Loading accounts...</p></div>
  </div>`);try{const response=await fetch("/api/portal-accounts",{cache:"no-store"}),result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Unable to load accounts.");const listEl=document.getElementById("prin-accounts-list");if(!listEl)return;const rows=Array.isArray(result.accounts)?result.accounts:[];listEl.innerHTML=rows.length?rows.map(acc=>{const canReset=acc.role!=="principal";return`<div class="rounded-xl border border-slate-200/80 p-3 flex items-center justify-between gap-2">
        <div class="min-w-0">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="font-mono text-[11px] font-extrabold px-2 py-0.5 rounded bg-slate-100 text-slate-800">${h(acc.loginId)}</span>
            <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-teal-50 text-teal-800">${h(acc.role)}</span>
          </div>
          <p class="text-xs font-bold text-slate-900 truncate mt-1">${h(acc.displayName)}</p>
        </div>
        ${canReset?`<button type="button" onclick="fxOpenPrincipalResetPasswordModal('${h(acc.loginId)}','${h(acc.displayName)}','${h(acc.role)}')" class="es-chip es-chip--solid shrink-0">Reset Password</button>`:'<span class="text-[10px] font-bold text-slate-400 shrink-0">You</span>'}
      </div>`}).join(""):'<p class="es-empty">No school accounts found.</p>'}catch(error){const listEl=document.getElementById("prin-accounts-list");listEl&&(listEl.innerHTML=`<p class="text-xs font-bold text-rose-600 p-4">${h(error.message)}</p>`)}}function fxOpenResetPasswordModal(loginId,displayName,role){openModal(`<form onsubmit="fxSubmitPrincipalResetPassword(event,'${h(loginId)}')" class="p-5 space-y-3">
    <div class="flex items-center justify-between pb-2 border-b border-slate-100">
      <div>
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">${h(role||"User")}</span>
        <h3 class="text-base font-extrabold text-slate-900">Reset Password</h3>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <p class="text-xs text-slate-600">Set a new password for <strong>${h(displayName||loginId)}</strong> (<code class="font-mono font-bold">${h(loginId)}</code>).</p>
    <label class="fx-label">New Password
      <input name="password" type="text" minlength="4" maxlength="256" required autocomplete="off" placeholder="Enter the password you want to set" class="fx-input mt-1 font-mono font-bold">
    </label>
    <div class="flex gap-2">
      <button type="submit" class="fx-btn flex-1">Reset &amp; Apply</button>
      <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Cancel</button>
    </div>
  </form>`),typeof lucide<"u"&&lucide.createIcons&&lucide.createIcons()}function fxOpenPrincipalResetPasswordModal(loginId,displayName,role){fxOpenResetPasswordModal(loginId,displayName,role)}function fxOpenOwnPasswordModal(){const s=state.session||{};if(s.inspectedStudentAdm||s.inspectedProfile){showToast("Password reset is disabled in read-only preview.","error");return}openModal(`<form onsubmit="fxSubmitOwnPassword(event)" class="p-5 space-y-3">
    <div class="flex items-center justify-between pb-2 border-b border-slate-100">
      <div>
        <span class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">Account Security</span>
        <h3 class="text-base font-extrabold text-slate-900">Reset Password</h3>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <label class="fx-label">Current Password
      <input name="currentPassword" type="password" autocomplete="current-password" required class="fx-input mt-1 font-mono">
    </label>
    <label class="fx-label">New Password
      <input name="newPassword" type="password" minlength="4" autocomplete="new-password" required class="fx-input mt-1 font-mono">
    </label>
    <label class="fx-label">Confirm New Password
      <input name="confirmPassword" type="password" minlength="4" autocomplete="new-password" required class="fx-input mt-1 font-mono">
    </label>
    <div class="flex gap-2">
      <button type="submit" class="fx-btn flex-1">Update Password</button>
      <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Cancel</button>
    </div>
  </form>`),typeof lucide<"u"&&lucide.createIcons&&lucide.createIcons()}async function fxSubmitOwnPassword(event){event.preventDefault();const form=event.currentTarget,data=new FormData(form),currentPassword=String(data.get("currentPassword")||""),newPassword=String(data.get("newPassword")||""),confirmPassword=String(data.get("confirmPassword")||"");if(!currentPassword)return showToast("Enter your current password.","error");if(newPassword.length<4)return showToast("New password must be at least 4 characters.","error");if(newPassword!==confirmPassword)return showToast("The passwords do not match.","error");const submitBtn=form.querySelector('button[type="submit"]');submitBtn&&(submitBtn.disabled=!0,submitBtn.textContent="Updating...");try{const response=await fetch("/api/portal-auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"change-password",currentPassword,password:newPassword})}),result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Unable to change password.");closeModal(),typeof loadDB=="function"&&loadDB().catch(()=>{}),showToast("Password updated securely.","success")}catch(error){submitBtn&&(submitBtn.disabled=!1,submitBtn.textContent="Update Password"),showToast(error.message||"Unable to change password.","error")}}async function fxSubmitPrincipalResetPassword(event,loginId){event.preventDefault();const password=event.currentTarget.password.value.trim();if(password.length<4){showToast("Password must be at least 4 characters.","error");return}try{const response=await fetch("/api/portal-accounts",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"reset-password",loginId,password})}),result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.error||"Unable to reset password.");openModal(`<div class="p-5 space-y-3 text-center">
      <div class="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 mx-auto flex items-center justify-center"><i data-lucide="check-circle-2" class="w-6 h-6"></i></div>
      <h3 class="text-base font-extrabold text-slate-900">Password Reset</h3>
      <p class="text-xs text-slate-600">New password for <code class="font-mono font-bold">${h(loginId)}</code>:</p>
      <p class="font-mono text-lg font-extrabold tracking-wider bg-slate-100 rounded-xl py-2.5 text-slate-900 select-all">${h(password)}</p>
      <p class="text-[11px] text-slate-500">Copy and share it safely. You can view it anytime in Secure Folder &rarr; Passwords.</p>
      <button type="button" onclick="closeModal()" class="fx-btn w-full">Done</button>
    </div>`)}catch(error){showToast(error.message||"Unable to reset password.","error")}}function fxMonthRangeBetween(startMonth,endMonth){if(!/^\d{4}-\d{2}$/.test(startMonth||"")||!/^\d{4}-\d{2}$/.test(endMonth||""))return[];const[sy,sm]=startMonth.split("-").map(Number),[ey,em]=endMonth.split("-").map(Number),list=[];let y=sy,m=sm-1;for(let i=0;i<36;i++){const key=`${y}-${String(m+1).padStart(2,"0")}`;if(list.push(key),y===ey&&m===em-1||(m+=1,m>=12&&(m=0,y+=1),y>ey||y===ey&&m>em-1))break}return list}function renderAccountantPendingFeesView(school){const classes=getSchoolClasses(school.id),allStudents=serviceData?.students?.length?serviceData.students:getSchoolStudents(school.id),allFees=serviceData?.fees||[],classRows=classes.map(cls=>{const stuList=allStudents.filter(s=>s.classId===cls.id),admSet=new Set(stuList.map(s=>s.adm)),cFees=allFees.filter(f=>admSet.has(f.studentAdm)),paid=cFees.filter(f=>f.paid).reduce((sum,f)=>sum+(Number(f.amount)||0),0),unpaid=cFees.filter(f=>!f.paid),pending=unpaid.reduce((sum,f)=>sum+(Number(f.amount)||0),0),studentsWithDues=new Set(unpaid.map(f=>f.studentAdm)).size;return{cls,paid,pending,total:paid+pending,students:stuList.length,studentsWithDues}}).filter(row=>row.pending>0).sort((a,b)=>b.pending-a.pending),totalPaid=classRows.reduce((sum,row)=>sum+row.paid,0),totalPending=classRows.reduce((sum,row)=>sum+row.pending,0),overallTotal=totalPaid+totalPending,overallPaidPct=overallTotal?totalPaid/overallTotal*100:0,overallPendingPct=Math.max(0,100-overallPaidPct),classCards=classRows.map(({cls,paid,pending,total,students,studentsWithDues})=>{const paidPct=total?Math.min(100,Math.max(0,paid/total*100)):0,pendingPct=Math.max(0,100-paidPct),label=fxClassLabel(cls);return`<button type="button" onclick="FX.acctFeeClassId='${h(cls.id)}';FX.acctFeeSearch='';navigatePortal('accountant-fee-status')" class="es-card p-4 w-full text-left space-y-3 hover:border-teal-500/60 transition">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <h3 class="text-sm font-extrabold text-slate-900">${h(label)}</h3>
          <p class="text-[11.5px] text-slate-500 mt-0.5">${studentsWithDues} of ${students} student${students===1?"":"s"} have pending fees</p>
        </div>
        <span class="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 text-[11px] font-extrabold tabular-nums shrink-0">Pending ${formatInr(pending)}</span>
      </div>
      <div class="h-2.5 w-full rounded-full overflow-hidden flex bg-rose-100" role="img" aria-label="${h(label)}: paid ${formatInr(paid)}, pending ${formatInr(pending)}">
        <span class="h-full bg-emerald-500" style="width:${paidPct.toFixed(1)}%"></span>
        <span class="h-full bg-rose-500" style="width:${pendingPct.toFixed(1)}%"></span>
      </div>
      <div class="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-bold">
        <span class="inline-flex items-center gap-1.5 text-emerald-700"><span class="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500"></span>Paid ${formatInr(paid)}</span>
        <span class="inline-flex items-center gap-1.5 text-rose-700"><span class="inline-block w-2.5 h-2.5 rounded-full bg-rose-500"></span>Pending ${formatInr(pending)}</span>
      </div>
    </button>`}).join("");return`<div class="space-y-4 animate-in">
    <div class="flex items-center justify-between gap-2">
      ${fxBack("Accountant Dashboard")}
      <button type="button" onclick="FX.acctFeeClassId=null;navigatePortal('accountant-fee-status')" class="es-chip">Fee Status Matrix</button>
    </div>
    ${fxHero("Pending Fees \u2014 Class Statistics","Classes with pending fees: green is paid, red is pending","hourglass")}
    ${classRows.length?`
      <section class="es-card p-4 space-y-3" aria-label="Overall pending fees">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Classes with pending fees</p>
            <p class="text-sm font-extrabold text-slate-900">${classRows.length} class${classRows.length===1?"":"es"} \xB7 Pending ${formatInr(totalPending)}</p>
          </div>
          <span class="es-badge es-badge--bad">Pending ${formatInr(totalPending)}</span>
        </div>
        <div class="h-3 w-full rounded-full overflow-hidden flex bg-rose-100" role="img" aria-label="All classes: paid ${formatInr(totalPaid)}, pending ${formatInr(totalPending)}">
          <span class="h-full bg-emerald-500" style="width:${overallPaidPct.toFixed(1)}%"></span>
          <span class="h-full bg-rose-500" style="width:${overallPendingPct.toFixed(1)}%"></span>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span class="inline-flex items-center gap-1.5 text-emerald-700"><span class="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500"></span>Paid ${formatInr(totalPaid)}</span>
          <span class="inline-flex items-center gap-1.5 text-rose-700"><span class="inline-block w-2.5 h-2.5 rounded-full bg-rose-500"></span>Pending ${formatInr(totalPending)}</span>
        </div>
      </section>
      <section class="space-y-2.5" aria-label="Classes with pending fees">
        <h2 class="es-section-title">Class-wise pending fees</h2>
        <div class="space-y-2.5">${classCards}</div>
      </section>
    `:'<div class="es-card p-6"><p class="es-empty">No class has pending fees right now. Every class is fully paid.</p></div>'}
  </div>`}function renderPrincipalFeeStatusView(school){FX.feeStatusContext="principal";try{return renderAccountantFeeStatusView(school)}finally{FX.feeStatusContext="accountant"}}function renderAccountantFeeStatusView(school){const isPrincipalMode=FX.feeStatusContext==="principal",schoolClasses=getSchoolClasses(school.id),allStudents=serviceData?.students?.length?serviceData.students:getSchoolStudents(school.id),allFees=serviceData?.fees||[],selectedClass=FX.acctFeeClassId?schoolClasses.find(c=>c.id===FX.acctFeeClassId):null;if(!selectedClass){const cards=schoolClasses.map(cls=>{const stuList=allStudents.filter(s=>s.classId===cls.id),admSet2=new Set(stuList.map(s=>s.adm)),cFees=allFees.filter(f=>admSet2.has(f.studentAdm)),paidAmt=fxMonthTotal(cFees.filter(f=>f.paid)),dueAmt=fxMonthTotal(cFees.filter(f=>!f.paid));return`<button type="button" onclick="FX.acctFeeClassId='${h(cls.id)}';FX.acctFeeSearch='';render()" class="es-card p-4 text-left hover:border-teal-500/60 transition flex items-center justify-between gap-3 w-full">
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            <h3 class="text-sm font-extrabold text-slate-900">${h(fxClassLabel(cls))}</h3>
            ${cls.sessionEnd?`<span class="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 text-teal-800">Session till ${h(cls.sessionEnd)}</span>`:""}
          </div>
          <p class="text-xs text-slate-500 mt-1 tabular-nums">${stuList.length} student${stuList.length===1?"":"s"} &bull; Received <strong class="text-emerald-700">${formatInr(paidAmt)}</strong> &bull; Due <strong class="text-rose-700">${formatInr(dueAmt)}</strong></p>
        </div>
        <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0"></i>
      </button>`}).join("");return`<div class="space-y-4 animate-in">
      <div class="flex items-center justify-between gap-2">
        ${fxBack(isPrincipalMode?"Principal Dashboard":"Accountant Dashboard")}
        ${isPrincipalMode?`<button type="button" onclick="navigatePortal('principal-expenses')" class="es-chip">Financial Summary</button>`:'<button type="button" onclick="fxShowTransactions()" class="es-chip">All Transactions</button>'}
      </div>
      ${fxHero(isPrincipalMode?"Fee Status \u2014 Class / Student / Months":"Total Fees Received \u2014 Class-wise",isPrincipalMode?"Choose a class to see its students and fee status for the current class session months only":"Choose a class to view monthly student fee status from joining month to session end","table")}
      <div class="space-y-2.5">${cards||'<div class="es-card p-6"><p class="es-empty">No classes found.</p></div>'}</div>
    </div>`}const query=String(FX.acctFeeSearch||"").trim().toLowerCase(),classStudents=allStudents.filter(s=>s.classId===selectedClass.id&&(!query||`${s.name} ${s.adm}`.toLowerCase().includes(query))),sessionEnd=/^\d{4}-\d{2}$/.test(selectedClass.sessionEnd||"")?selectedClass.sessionEnd:"",sessionStart=/^\d{4}-\d{2}$/.test(selectedClass.sessionStart||"")?selectedClass.sessionStart:"",earliestStart=classStudents.map(s=>typeof s.doj=="string"&&/^\d{4}-\d{2}/.test(s.doj)?s.doj.slice(0,7):"").filter(Boolean).sort()[0]||sessionStart||`${new Date().getFullYear()}-04`,monthsStart=isPrincipalMode&&sessionStart||earliestStart;let computedEnd=sessionEnd;if(!computedEnd){const[sy,sm]=monthsStart.split("-").map(Number),d=new Date(sy,sm-1+11,1);computedEnd=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`}const months=fxMonthRangeBetween(monthsStart,computedEnd),admSet=new Set(classStudents.map(s=>s.adm)),classPaid=fxMonthTotal(allFees.filter(f=>admSet.has(f.studentAdm)&&f.paid)),classDue=fxMonthTotal(allFees.filter(f=>admSet.has(f.studentAdm)&&!f.paid));return`<div class="space-y-4 animate-in">
    <div class="flex items-center justify-between gap-2">
      <button type="button" onclick="FX.acctFeeClassId=null;render()" class="es-chip"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Classes</button>
      <button type="button" onclick="exportServiceFees('${h(selectedClass.id)}')" class="es-chip">Export CSV</button>
    </div>
    ${fxHero(`${h(fxClassLabel(selectedClass))} Fee Status`,isPrincipalMode?`Current class session ${h(months[0]||monthsStart)} to ${h(computedEnd)} &bull; ${classStudents.length} students`:`Joining month to ${h(computedEnd)} &bull; ${classStudents.length} students`,"table")}
    <section class="es-card p-3.5 space-y-2.5">
      <div class="grid grid-cols-2 gap-2">
        <div class="rounded-xl bg-emerald-50 p-2.5"><span class="block text-[10px] font-bold text-emerald-700">Received</span><strong class="text-sm font-extrabold text-emerald-900 tabular-nums">${formatInr(classPaid)}</strong></div>
        <div class="rounded-xl bg-rose-50 p-2.5"><span class="block text-[10px] font-bold text-rose-700">Pending</span><strong class="text-sm font-extrabold text-rose-900 tabular-nums">${formatInr(classDue)}</strong></div>
      </div>
      <input type="search" value="${h(FX.acctFeeSearch||"")}" placeholder="Search student name or Adm No." oninput="FX.acctFeeSearch=this.value;render()" class="fx-input">
    </section>
    <div class="overflow-x-auto es-card">
      <table class="w-full text-left text-xs">
        <thead>
          <tr class="border-b border-[color:var(--es-line)]">
            <th class="p-3 sticky left-0 bg-white z-10 whitespace-nowrap">Student / Adm</th>
            ${months.map(month=>`<th class="p-3 whitespace-nowrap">${MONTHS[Number(month.slice(5))-1].slice(0,3)} ${month.slice(0,4)}</th>`).join("")}
          </tr>
        </thead>
        <tbody>
          ${classStudents.length?classStudents.map(student=>{const stuJoin=typeof student.doj=="string"&&/^\d{4}-\d{2}/.test(student.doj)?student.doj.slice(0,7):earliestStart,stuFees=allFees.filter(f=>f.studentAdm===student.adm);return`<tr class="border-b border-[color:var(--es-line)] last:border-0">
              <td class="p-3 sticky left-0 bg-white z-10 whitespace-nowrap">
                <strong class="block text-slate-900">${h(student.name)}</strong>
                <span class="text-[10.5px] text-[color:var(--es-ink-soft)] font-mono">${h(student.adm)} &bull; DOJ ${h(stuJoin)}</span>
              </td>
              ${months.map(month=>{if(month<stuJoin)return'<td class="p-3 text-slate-300 font-bold text-center">\u2014</td>';const mf=stuFees.filter(f=>f.month===month),hasPaid=mf.some(f=>f.paid),hasUnpaid=mf.some(f=>!f.paid),label=mf.length?hasUnpaid?hasPaid?"Partial":"Unpaid":"Paid":"No charge";return`<td class="p-3 whitespace-nowrap"><button type="button" onclick="fxJumpToAcctFeeMonth('${h(selectedClass.id)}','${h(student.adm)}','${h(month)}')" class="es-badge ${mf.length&&hasUnpaid?"es-badge--warn":""} cursor-pointer hover:opacity-85 transition" title="Tap to view month fee description">${label}</button></td>`}).join("")}
            </tr>`}).join(""):`<tr><td class="p-4" colspan="${Math.max(2,months.length+1)}"><p class="es-empty">No matching students in this class.</p></td></tr>`}
        </tbody>
      </table>
    </div>
  </div>`}async function fxUploadStudentOwnPhoto(inputEl){const file=inputEl?.files?.[0];if(!file)return;const err=fxValidateUploadFile(file,!0);if(err){showToast(err,"error"),inputEl.value="";return}showToast("Uploading profile photo...","success","photo-upload");try{const photoUrl=(await fxUpload([file],{imageOnly:!0}))[0]?.url;if(!photoUrl)throw new Error("Photo upload failed.");await extraAction({action:"update-own-photo",photoUrl});const stu=state.db.students.find(s=>s.adm===state.session.userId);stu&&(stu.photoUrl=photoUrl),render(),showToast("Profile photo updated!","success","photo-upload")}catch(error){showToast(error.message||"Unable to upload photo.","error","photo-upload")}finally{inputEl.value=""}}async function fxUploadPrincipalPhoto(inputEl){const file=inputEl?.files?.[0];if(!file)return;const err=fxValidateUploadFile(file,!0);if(err){showToast(err,"error"),inputEl.value="";return}showToast("Uploading Principal photo...","success","principal-photo");try{const photoUrl=(await fxUpload([file],{imageOnly:!0}))[0]?.url;if(!photoUrl)throw new Error("Photo upload failed.");await extraAction({action:"update-own-photo",photoUrl}),extras.principalPhotoUrl=photoUrl;const school=(state.db.schools||[]).find(s=>s.id===state.session?.schoolId);school&&(school.principalPhotoUrl=photoUrl),render(),showToast("Principal profile photo updated!","success","principal-photo")}catch(error){showToast(error.message||"Unable to upload photo.","error","principal-photo")}finally{inputEl.value=""}}async function fxRemovePrincipalPhoto(){try{await extraAction({action:"update-own-photo",clear:!0}),extras.principalPhotoUrl="";const school=(state.db.schools||[]).find(s=>s.id===state.session?.schoolId);school&&(school.principalPhotoUrl=""),render(),showToast("Principal photo removed.","success","principal-photo")}catch(error){showToast(error.message||"Unable to remove photo.","error","principal-photo")}}function fxCurrentUserSummary(school){const s=state.session;if(!s)return null;const effRole=s.inspectedStudentAdm?"student":s.inspectedProfile?.role||s.role,sch=school||getCurrentSchool()||{};if(effRole==="student"){const adm=s.inspectedStudentAdm||(s.inspectedProfile?.role==="student"?s.inspectedProfile.id:s.userId),stu=fxStudentOf(adm)||{},cls=getSchoolClasses(sch.id).find(c=>c.id===stu.classId);return{role:"Student",name:stu.name||s.displayName||adm,idLabel:"Admission No.",idValue:stu.adm||adm,photoUrl:stu.photoUrl||"",profileView:"profile",details:[["Class & Section",cls?`${cls.name} ${cls.section||""}`.trim():stu.studentClass||"\u2014"],["Roll Number",stu.rollNo||"\u2014"],["Father's Name",stu.fatherName||"\u2014"],["Phone",stu.phone||"\u2014"],["Email",stu.email||"\u2014"],["Blood Group",stu.bloodGroup||"\u2014"],["Date of Birth",stu.dob||"\u2014"],["Address",stu.address||"\u2014"]]}}if(effRole==="teacher"){const t=fxTeacherSelf()||{},cls=getSchoolClasses(sch.id).find(c=>c.id===t.assignedClassId),sp2=extras.staffProfiles&&t.id&&extras.staffProfiles[t.id]||{};return{role:"Teacher",name:t.name||s.displayName||s.userId,idLabel:"Faculty ID",idValue:t.id||s.userId,photoUrl:t.photoUrl||sp2.photoUrl||"",profileView:"settings",details:[["Subject",t.subject||"\u2014"],["Designation",t.designation||"Faculty"],["Class Incharge",cls?`${cls.name} ${cls.section||""}`.trim():"Subject Faculty"],["Gender",t.gender||extras.genders&&extras.genders[t.id]||"\u2014"],["Phone",t.phone||sp2.phone||"\u2014"],["Email",t.email||sp2.email||"\u2014"],["Blood Group",t.bloodGroup||sp2.bloodGroup||"\u2014"],["Qualification",t.qualification||sp2.qualification||"\u2014"],["Address",t.address||sp2.address||"\u2014"]]}}if(effRole==="principal"){const pp=extras.principalProfile||{},photoUrl=extras.principalPhotoUrl||sch.principalPhotoUrl||"";return{role:"Principal",name:sch.principalName||s.displayName||"Principal",idLabel:"Login ID",idValue:s.userId||sch.principalLoginId||"prin",photoUrl,profileView:"settings",details:[["School",sch.name||"\u2014"],["School Code",sch.code||"\u2014"],["Phone",pp.phone||sch.phone||"\u2014"],["Email",pp.email||sch.email||"\u2014"],["Qualification",pp.qualification||"\u2014"],["Address",pp.address||sch.address||"\u2014"]]}}const staffId=s.inspectedProfile?.id||s.userId,sp=extras.staffProfiles&&extras.staffProfiles[staffId]||{},roleLabel=effRole==="accountant"?"Accountant":effRole==="librarian"?"Librarian":"Staff";return{role:roleLabel,name:sp.name||s.inspectedProfile?.name||s.displayName||staffId,idLabel:"Staff ID",idValue:staffId,photoUrl:sp.photoUrl||"",profileView:"settings",details:[["Role",roleLabel],["School",sch.name||"\u2014"],["Gender",sp.gender||extras.genders&&extras.genders[staffId]||"\u2014"],["Phone",sp.phone||"\u2014"],["Email",sp.email||"\u2014"],["Blood Group",sp.bloodGroup||"\u2014"],["Address",sp.address||"\u2014"]]}}function fxRenderHeaderProfileButton(school){const info=fxCurrentUserSummary(school);if(!info)return"";const initials=String(info.name||"U").trim().split(/\s+/).map(w=>w[0]).join("").slice(0,2).toUpperCase()||"U";return`<button type="button" id="es-header-profile-btn" onclick="fxOpenCurrentUserProfileModal()" class="relative w-9 h-9 rounded-full overflow-hidden border-2 border-teal-800/25 bg-teal-700 text-white font-extrabold text-xs flex items-center justify-center shadow-sm hover:scale-105 active:scale-95 transition shrink-0" aria-label="View profile details" title="${h(info.name)} (${h(info.role)})">
    ${info.photoUrl?`<img src="${h(info.photoUrl)}" alt="${h(info.name)}" class="w-full h-full object-cover" onerror="this.remove()">`:`<span>${h(initials)}</span>`}
  </button>`}function fxOpenCurrentUserProfileModal(){const school=getCurrentSchool(),info=fxCurrentUserSummary(school);if(!info)return;const initials=String(info.name||"U").trim().split(/\s+/).map(w=>w[0]).join("").slice(0,2).toUpperCase()||"U",rows=info.details.map(([k,v])=>`<div class="flex items-start justify-between gap-3 py-2 border-b border-slate-100 last:border-0 text-xs">
      <span class="text-slate-500 font-semibold shrink-0">${h(k)}</span>
      <span class="text-slate-900 font-bold text-right break-words">${h(v||"\u2014")}</span>
    </div>`).join("");openModal(`<div class="p-5 space-y-4 overflow-y-auto">
    <div class="flex items-center gap-3.5">
      <div class="w-16 h-16 rounded-2xl overflow-hidden border-2 border-teal-100 bg-teal-700 text-white font-extrabold text-xl flex items-center justify-center shrink-0 shadow-sm">
        ${info.photoUrl?`<img src="${h(info.photoUrl)}" alt="${h(info.name)}" class="w-full h-full object-cover">`:`<span>${h(initials)}</span>`}
      </div>
      <div class="min-w-0 flex-1">
        <span class="inline-block px-2.5 py-0.5 rounded-md bg-teal-50 text-teal-800 text-[10.5px] font-extrabold uppercase tracking-wider">${h(info.role)}</span>
        <h2 class="text-base font-extrabold text-slate-900 truncate mt-1">${h(info.name)}</h2>
        <p class="text-xs text-slate-500 font-mono">${h(info.idLabel)}: ${h(info.idValue)}</p>
      </div>
    </div>
    <section class="es-card px-4 py-1">${rows}</section>
    ${!state.session?.inspectedStudentAdm&&!state.session?.inspectedProfile?`<button type="button" onclick="fxOpenOwnPasswordModal()" class="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold transition">
      <i data-lucide="key-round" class="w-3.5 h-3.5"></i>Reset Password
    </button>`:""}
    <div class="flex gap-2">
      <button type="button" onclick="closeModal();navigatePortal('${h(info.profileView)}')" class="fx-btn flex-1">Open Full Profile</button>
      <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Close</button>
    </div>
  </div>`)}let _fxGmpReadyPromise=null;async function fxEnsureGoogleMapsReady(){return window.google?.maps?.importLibrary?!0:_fxGmpReadyPromise||(_fxGmpReadyPromise=(async()=>{const res=await fetch("/api/maps-config",{credentials:"same-origin"});if(res.status===429)throw window.dispatchEvent(new CustomEvent("gmp-quota-exceeded")),new Error("Google Maps quota exceeded.");const cfg=await res.json();if(!res.ok||!cfg.apiKey)throw new Error("Google Maps API key is not configured on the server.");const key=String(cfg.apiKey);return window.google?.maps?.importLibrary||(g=>{var h2,a,k,p="The Google Maps JavaScript API",c="google",l="importLibrary",q="__ib__",m=document,b=window;b=b[c]||(b[c]={});var d=b.maps||(b.maps={}),r=new Set,e=new URLSearchParams,u=()=>h2||(h2=new Promise(async(f,n)=>{await(a=m.createElement("script")),e.set("libraries",[...r]+"");for(k in g)e.set(k.replace(/[A-Z]/g,t=>"_"+t[0].toLowerCase()),g[k]);e.set("callback",c+".maps."+q),a.src=`https://maps.${c}apis.com/maps/api/js?`+e,d[q]=f,a.onerror=()=>{h2=null,n(Error(p+" could not load."))},a.nonce=m.querySelector("script[nonce]")?.nonce||"",m.head.append(a)}));d[l]?console.warn(p+" only loads once. Ignoring:",g):d[l]=(f,...n)=>r.add(f)&&u().then(()=>d[l](f,...n))})({key,v:"weekly"}),await window.google.maps.importLibrary("maps"),!0})().catch(err=>{throw _fxGmpReadyPromise=null,err}),_fxGmpReadyPromise)}function fxRenderSecureFolderSchoolLocationView(school){const saved=extras.schoolLocation||{},draft=FX.schoolLocDraft||{lat:Number.isFinite(Number(saved.lat))?Number(saved.lat):25.5941,lng:Number.isFinite(Number(saved.lng))?Number(saved.lng):85.1376,radiusMeters:Number(saved.radiusMeters)||200,address:saved.address||school.address||"",placeId:saved.placeId||""};FX.schoolLocDraft=draft;const hasSaved=!!(saved&&Number.isFinite(Number(saved.lat)));return`<div class="space-y-4 animate-in">
    <div class="flex items-center justify-between gap-2">
      <button type="button" onclick="FX.secureFolderSection='';FX.schoolLocDraft=null;render()" class="es-chip"><i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>Secure Folder</button>
      <button type="button" onclick="fxLockSecureFolder()" class="es-chip bg-rose-50 text-rose-700 border-rose-200"><i data-lucide="lock" class="w-3.5 h-3.5 mr-1"></i>Lock Folder</button>
    </div>
    ${fxHero("School Campus Location","Pin your school on Google Maps to verify staff attendance automatically by GPS","map-pin")}

    <section class="es-card p-4 space-y-3.5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 class="text-sm font-extrabold text-slate-900">Campus Pin &amp; Attendance Geofence</h2>
          <p class="text-xs text-slate-500">${hasSaved?`Saved at ${saved.lat}, ${saved.lng} (${saved.radiusMeters||200} m radius)`:"Search your school address, tap the map, or use your current GPS location."}</p>
        </div>
        <button type="button" onclick="fxUseMyGpsForSchoolLocation()" class="es-chip es-chip--solid">
          <i data-lucide="locate-fixed" class="w-3.5 h-3.5 mr-1"></i>Use My GPS Location
        </button>
      </div>

      <div id="fx-school-place-search" class="w-full min-h-[44px]"></div>
      <div id="fx-school-location-map" data-map-mounted="0" class="w-full h-[380px] rounded-2xl border border-slate-200 overflow-hidden bg-slate-100 relative flex items-center justify-center text-xs text-slate-500">
        Loading Google Maps...
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
        <label class="fx-label">Latitude
          <input id="fx-loc-lat" type="number" step="0.000001" value="${Number(draft.lat).toFixed(6)}" onchange="fxUpdateSchoolLocFromInputs()" class="fx-input mt-1 font-mono bg-slate-50">
        </label>
        <label class="fx-label">Longitude
          <input id="fx-loc-lng" type="number" step="0.000001" value="${Number(draft.lng).toFixed(6)}" onchange="fxUpdateSchoolLocFromInputs()" class="fx-input mt-1 font-mono bg-slate-50">
        </label>
        <label class="fx-label">Attendance Radius (<span id="fx-loc-radius-label">${draft.radiusMeters}</span> m)
          <input id="fx-loc-radius" type="range" min="50" max="2000" step="10" value="${draft.radiusMeters}" oninput="fxUpdateSchoolRadius(this.value)" class="w-full mt-2 accent-teal-700">
        </label>
      </div>

      <label class="fx-label block">Campus Address / Landmark
        <input id="fx-loc-address" type="text" maxlength="300" value="${h(draft.address||"")}" oninput="if(FX.schoolLocDraft)FX.schoolLocDraft.address=this.value" placeholder="School street address or landmark" class="fx-input mt-1">
      </label>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span class="text-[11px] text-slate-500">Teachers, Accountants &amp; Librarians within <strong>${draft.radiusMeters}m</strong> are marked <strong>Present</strong> automatically.</span>
        <button type="button" onclick="fxSaveSchoolLocation()" class="fx-btn px-5"><i data-lucide="save" class="w-4 h-4 mr-1.5"></i>Save School Location</button>
      </div>
    </section>
  </div>`}let _fxSchoolMapRef=null;async function fxMountSchoolLocationMap(){const mapEl=document.getElementById("fx-school-location-map");if(!mapEl||mapEl.dataset.mapMounted==="1")return;mapEl.dataset.mapMounted="1";const draft=FX.schoolLocDraft||{lat:25.5941,lng:85.1376,radiusMeters:200,address:"",placeId:""};try{await fxEnsureGoogleMapsReady();const{Map:Map2}=await window.google.maps.importLibrary("maps"),{AdvancedMarkerElement}=await window.google.maps.importLibrary("marker"),{PlaceAutocompleteElement}=await window.google.maps.importLibrary("places"),center={lat:Number(draft.lat)||25.5941,lng:Number(draft.lng)||85.1376};mapEl.innerHTML="";const map=new Map2(mapEl,{center,zoom:16,mapId:"DEMO_MAP_ID",gestureHandling:"greedy",internalUsageAttributionIds:["gmp_mcp_codeassist_v1_aistudio"]}),marker=new AdvancedMarkerElement({map,position:center,title:"School Campus Location",gmpDraggable:!0}),circle=new window.google.maps.Circle({map,center,radius:Number(draft.radiusMeters)||200,fillColor:"#0f766e",fillOpacity:.16,strokeColor:"#0f766e",strokeOpacity:.85,strokeWeight:2,clickable:!1}),syncCoords=(lat,lng,address,placeId)=>{const pos={lat:Number(lat),lng:Number(lng)};FX.schoolLocDraft={...FX.schoolLocDraft||draft,lat:Number(pos.lat.toFixed(6)),lng:Number(pos.lng.toFixed(6)),...address!==void 0?{address}:{},...placeId!==void 0?{placeId}:{}},marker.position=pos,circle.setCenter(pos);const latInput=document.getElementById("fx-loc-lat"),lngInput=document.getElementById("fx-loc-lng"),addrInput=document.getElementById("fx-loc-address");latInput&&(latInput.value=pos.lat.toFixed(6)),lngInput&&(lngInput.value=pos.lng.toFixed(6)),address!==void 0&&addrInput&&(addrInput.value=address)};map.addListener("click",ev=>{ev.latLng&&syncCoords(ev.latLng.lat(),ev.latLng.lng())}),marker.addListener("dragend",()=>{const p=marker.position;if(!p)return;const lat=typeof p.lat=="function"?p.lat():p.lat,lng=typeof p.lng=="function"?p.lng():p.lng;Number.isFinite(lat)&&Number.isFinite(lng)&&syncCoords(lat,lng)});const searchHost=document.getElementById("fx-school-place-search");if(searchHost&&PlaceAutocompleteElement){searchHost.innerHTML="";const autocomplete=new PlaceAutocompleteElement;autocomplete.style.width="100%",searchHost.appendChild(autocomplete),autocomplete.addEventListener("gmp-select",async event=>{try{const pred=event?.placePrediction;if(!pred||typeof pred.toPlace!="function")return;const place=pred.toPlace();if(await place.fetchFields({fields:["displayName","formattedAddress","location","id"]}),place?.location){const lat=typeof place.location.lat=="function"?place.location.lat():place.location.lat,lng=typeof place.location.lng=="function"?place.location.lng():place.location.lng,label=[place.displayName,place.formattedAddress].filter(Boolean).join(", ");syncCoords(lat,lng,label,place.id||""),map.setCenter({lat,lng}),map.setZoom(17)}}catch(err){const msg=String(err?.message||err||"");(msg.includes("RESOURCE_EXHAUSTED")||msg.includes("OVER_QUERY_LIMIT")||msg.includes("429"))&&window.dispatchEvent(new CustomEvent("gmp-quota-exceeded")),showToast("Could not fetch place details. You can still tap directly on the map.","error")}})}_fxSchoolMapRef={map,marker,circle,syncCoords}}catch(err){mapEl.innerHTML=`<div class="p-4 text-center space-y-2"><p class="font-bold text-rose-700">${h(err.message||"Unable to load Google Maps.")}</p><p class="text-[11px] text-slate-500">You can still enter coordinates manually or tap "Use My GPS Location".</p></div>`}}function fxUpdateSchoolRadius(val){const r=Math.max(50,Math.min(2e3,Number(val)||200));FX.schoolLocDraft&&(FX.schoolLocDraft.radiusMeters=r);const lbl=document.getElementById("fx-loc-radius-label");lbl&&(lbl.textContent=String(r)),_fxSchoolMapRef?.circle&&_fxSchoolMapRef.circle.setRadius(r)}function fxUpdateSchoolLocFromInputs(){const lat=Number(document.getElementById("fx-loc-lat")?.value),lng=Number(document.getElementById("fx-loc-lng")?.value);!Number.isFinite(lat)||!Number.isFinite(lng)||(_fxSchoolMapRef?(_fxSchoolMapRef.syncCoords(lat,lng),_fxSchoolMapRef.map.setCenter({lat,lng})):FX.schoolLocDraft&&(FX.schoolLocDraft.lat=lat,FX.schoolLocDraft.lng=lng))}function fxUseMyGpsForSchoolLocation(){if(!navigator.geolocation){showToast("GPS geolocation is not supported by this browser.","error");return}showToast("Reading your current GPS position...","success","school-gps"),navigator.geolocation.getCurrentPosition(pos=>{const lat=pos.coords.latitude,lng=pos.coords.longitude;_fxSchoolMapRef?(_fxSchoolMapRef.syncCoords(lat,lng),_fxSchoolMapRef.map.setCenter({lat,lng}),_fxSchoolMapRef.map.setZoom(17)):(FX.schoolLocDraft={...FX.schoolLocDraft||{},lat,lng,radiusMeters:FX.schoolLocDraft?.radiusMeters||200},render()),showToast("Campus pin moved to your current GPS position.","success","school-gps")},err=>{showToast(err?.message||"Allow location permission in your browser to use current GPS.","error","school-gps")},{enableHighAccuracy:!0,timeout:12e3,maximumAge:0})}async function fxSaveSchoolLocation(){const d=FX.schoolLocDraft||{},lat=Number(document.getElementById("fx-loc-lat")?.value??d.lat),lng=Number(document.getElementById("fx-loc-lng")?.value??d.lng),radiusMeters=Number(document.getElementById("fx-loc-radius")?.value??d.radiusMeters??200),address=String(document.getElementById("fx-loc-address")?.value??d.address??"").trim();if(!Number.isFinite(lat)||!Number.isFinite(lng)){showToast("Select a valid location on the map first.","error");return}try{const res=await extraAction({action:"save-school-location",securePassword:FX.secureFolderPass,lat,lng,radiusMeters,address,placeId:d.placeId||""});res?.schoolLocation&&(extras.schoolLocation=res.schoolLocation),showToast("School campus location saved! Staff attendance will now verify against this geofence.","success"),render()}catch(err){showToast(err.message||"Unable to save school location.","error")}}function fxMyStaffLoginId(){const s=state.session;return s?s.inspectedProfile&&["teacher","accountant","librarian"].includes(s.inspectedProfile.role)?s.inspectedProfile.id:s.userId||"":""}function fxMyTodayStaffAttendanceRecord(){const loginId=fxMyStaffLoginId(),{dateStr}=getLiveTimeInfo();return(extras.staffAttendance&&extras.staffAttendance[loginId]||{})[dateStr]||null}function fxRenderStaffLocationAttendanceCard(school){const loc=extras.schoolLocation,hasLoc=!!(loc&&Number.isFinite(Number(loc.lat))&&Number.isFinite(Number(loc.lng))),rec=fxMyTodayStaffAttendanceRecord(),checking=!!FX.staffGpsChecking,status=rec?.status||null,badge=status==="present"?'<span class="px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-600 text-white inline-flex items-center gap-1"><i data-lucide="check-circle-2" class="w-3.5 h-3.5"></i>Present</span>':status==="absent"?'<span class="px-3 py-1 rounded-full text-xs font-extrabold bg-rose-600 text-white inline-flex items-center gap-1"><i data-lucide="map-pin-off" class="w-3.5 h-3.5"></i>Absent</span>':'<span class="px-3 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800 inline-flex items-center gap-1"><i data-lucide="radar" class="w-3.5 h-3.5"></i>Not Checked</span>',checkedTime=rec?.checkedAt?new Date(rec.checkedAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}):"",subText=hasLoc?rec?rec.method==="manual"?`Updated to ${status==="present"?"Present":"Absent"} by ${rec.updatedBy||"Administration"}${checkedTime?` \xB7 ${checkedTime}`:""}`:`${status==="present"?"Verified inside campus":"Outside school campus"} \xB7 ${rec.distanceMeters} m from school (limit ${rec.radiusMeters||loc.radiusMeters||200} m)${checkedTime?` \xB7 ${checkedTime}`:""}`:FX.staffGpsError||`Automatic GPS attendance \xB7 Campus radius ${loc.radiusMeters||200} m`:"School campus location is not pinned yet. Ask the Principal or Accountant to set it in Secure Folder.";return`<section class="es-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border ${status==="present"?"border-emerald-200 bg-emerald-50/35":status==="absent"?"border-rose-200 bg-rose-50/35":"border-slate-200/80"}">
    <div class="min-w-0 flex-1 space-y-1">
      <div class="flex items-center gap-2 flex-wrap">
        <p class="text-[13px] font-extrabold text-slate-900">Today&apos;s Location Attendance</p>
        ${badge}
      </div>
      <p class="text-[11.5px] text-slate-600">${h(subText)}</p>
    </div>
    <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/70">
      ${hasLoc&&!state.session?.inspectedProfile?`<button type="button" onclick="fxVerifyStaffLocationAttendance(false)" ${checking?"disabled":""} class="es-chip es-chip--solid flex-1 sm:flex-none justify-center">
        <i data-lucide="locate-fixed" class="w-3.5 h-3.5 mr-1"></i>${checking?"Checking GPS...":"Verify Location"}
      </button>`:""}
      <button type="button" onclick="navigatePortal('staff-attendance')" class="es-chip flex-1 sm:flex-none justify-center">
        <i data-lucide="calendar-check-2" class="w-3.5 h-3.5 mr-1"></i>Track Monthly
      </button>
    </div>
  </section>`}let _fxAutoGpsAttemptedFor="";function fxVerifyStaffLocationAttendance(silent=!1){const s=state.session;if(!s||s.inspectedProfile||!["teacher","accountant","librarian"].includes(s.role))return;const loc=extras.schoolLocation;if(!loc||!Number.isFinite(Number(loc.lat))){silent||showToast("School campus location has not been set in Secure Folder yet.","error");return}if(!navigator.geolocation){FX.staffGpsError="Location services are not supported in this browser.",silent||showToast(FX.staffGpsError,"error");return}if(FX.staffGpsChecking)return;FX.staffGpsChecking=!0,FX.staffGpsError="",silent||render();const submitPosition=async pos=>{try{const{dateStr}=getLiveTimeInfo(),res=await extraAction({action:"verify-staff-location-attendance",lat:pos.coords.latitude,lng:pos.coords.longitude,accuracy:pos.coords.accuracy,clientDate:dateStr},{refresh:!1});if(FX.staffGpsChecking=!1,res?.attendance){const loginId=fxMyStaffLoginId(),attDate=res.attendance.dateStr||dateStr;extras.staffAttendance||(extras.staffAttendance={}),extras.staffAttendance[loginId]||(extras.staffAttendance[loginId]={}),extras.staffAttendance[loginId][attDate]=res.attendance;const tObj=(state.db?.teachers||[]).find(t=>t.id===loginId);tObj&&(tObj.selfAttendance={...tObj.selfAttendance||{},[attDate]:res.attendance.status}),silent||showToast(res.attendance.status==="present"?`Marked PRESENT (${res.attendance.distanceMeters}m from school campus).`:`Marked ABSENT \u2014 you are ${res.attendance.distanceMeters}m away from campus (limit ${res.attendance.radiusMeters}m).`,res.attendance.status==="present"?"success":"error")}render()}catch(err){FX.staffGpsChecking=!1,FX.staffGpsError=err.message||"Unable to verify location attendance.",silent||showToast(FX.staffGpsError,"error"),render()}},handleGpsFailure=(err,canFallback)=>{if(canFallback&&err&&(err.code===2||err.code===3)){navigator.geolocation.getCurrentPosition(submitPosition,fallbackErr=>handleGpsFailure(fallbackErr,!1),{enableHighAccuracy:!1,timeout:12e3,maximumAge:6e4});return}FX.staffGpsChecking=!1,FX.staffGpsError=err?.code===1?"Location permission is blocked. Allow location access in your browser site settings, then tap Verify Location again.":"Unable to read GPS signal right now. Move near a window or turn on device Location/GPS and tap Verify Location.",silent||showToast(FX.staffGpsError,"error"),render()};navigator.geolocation.getCurrentPosition(submitPosition,err=>handleGpsFailure(err,!0),{enableHighAccuracy:!0,timeout:1e4,maximumAge:3e4})}function renderStaffMyAttendanceView(school){const loginId=fxMyStaffLoginId(),{dateStr:todayStr}=getLiveTimeInfo(),nowDate=new Date;typeof FX.staffCalYear!="number"&&(FX.staffCalYear=nowDate.getFullYear()),typeof FX.staffCalMonth!="number"&&(FX.staffCalMonth=nowDate.getMonth());const y=FX.staffCalYear,m=FX.staffCalMonth,monthPrefix=`${y}-${String(m+1).padStart(2,"0")}`,records=extras.staffAttendance&&extras.staffAttendance[loginId]||{},monthEntries=Object.entries(records).filter(([d])=>d.startsWith(monthPrefix)),presentCount=monthEntries.filter(([,r])=>r?.status==="present").length,absentCount=monthEntries.filter(([,r])=>r?.status==="absent").length,totalEvaluated=presentCount+absentCount,pct=totalEvaluated?Math.round(presentCount/totalEvaluated*100):0,firstDay=new Date(y,m,1),daysInMonth=new Date(y,m+1,0).getDate(),startOffset=(firstDay.getDay()+6)%7,cells=[];for(let i=0;i<startOffset;i++)cells.push('<div class="h-12 rounded-xl bg-slate-50/60"></div>');for(let d=1;d<=daysInMonth;d++){const dk=`${monthPrefix}-${String(d).padStart(2,"0")}`,rec=records[dk],isToday=dk===todayStr,isSelected=FX.staffCalSelectedDay===dk,cls=rec?.status==="present"?"bg-emerald-50 border-emerald-300 text-emerald-900":rec?.status==="absent"?"bg-rose-50 border-rose-300 text-rose-900":"bg-white border-slate-200/80 text-slate-600",tag=rec?.status==="present"?"P":rec?.status==="absent"?"A":"";cells.push(`<button type="button" onclick="FX.staffCalSelectedDay='${dk}';render()" class="h-12 rounded-xl border ${cls} ${isToday?"ring-2 ring-teal-600":""} ${isSelected?"shadow-md scale-[1.02]":""} flex flex-col items-center justify-center transition">
      <span class="text-xs font-extrabold">${d}</span>
      ${tag?`<span class="text-[10px] font-black">${tag}</span>`:'<span class="text-[9px] text-slate-300">\xB7</span>'}
    </button>`)}const selectedRec=FX.staffCalSelectedDay?records[FX.staffCalSelectedDay]:null;return`<div class="space-y-4 animate-in">
    ${fxBack("Dashboard")}
    ${fxHero("Track Attendance","Monthly GPS-verified staff attendance record","calendar-check-2")}
    ${fxRenderStaffLocationAttendanceCard(school)}
    <div class="grid grid-cols-3 gap-3">
      <div class="es-card p-3.5 text-center"><p class="text-[11px] font-bold text-slate-500">Present</p><p class="text-xl font-extrabold text-emerald-700">${presentCount}</p></div>
      <div class="es-card p-3.5 text-center"><p class="text-[11px] font-bold text-slate-500">Absent</p><p class="text-xl font-extrabold text-rose-700">${absentCount}</p></div>
      <div class="es-card p-3.5 text-center"><p class="text-[11px] font-bold text-slate-500">Attendance</p><p class="text-xl font-extrabold text-teal-800">${pct}%</p></div>
    </div>
    <section class="es-card p-4 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <button type="button" onclick="fxShiftStaffCal(-1)" class="es-chip"><i data-lucide="chevron-left" class="w-4 h-4"></i></button>
        <h2 class="text-sm font-extrabold text-slate-900">${MONTHS[m]} ${y}</h2>
        <button type="button" onclick="fxShiftStaffCal(1)" class="es-chip"><i data-lucide="chevron-right" class="w-4 h-4"></i></button>
      </div>
      <div class="grid grid-cols-7 gap-1.5 text-center text-[10px] font-extrabold text-slate-400 uppercase">
        <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
      </div>
      <div class="grid grid-cols-7 gap-1.5">${cells.join("")}</div>
      <div class="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-500">
        <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-emerald-100 border border-emerald-400"></span>Present (Inside Campus)</span>
        <span class="inline-flex items-center gap-1.5"><span class="w-3 h-3 rounded bg-rose-100 border border-rose-400"></span>Absent (Outside Campus)</span>
      </div>
      ${FX.staffCalSelectedDay?`<div class="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs">
        <strong>${h(FX.staffCalSelectedDay)}:</strong>
        ${selectedRec?` <span class="font-bold ${selectedRec.status==="present"?"text-emerald-700":"text-rose-700"}">${selectedRec.status.toUpperCase()}</span> \xB7 ${selectedRec.distanceMeters??"\u2014"}m from school${selectedRec.checkedAt?` \xB7 Verified ${new Date(selectedRec.checkedAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}`:""}`:" No location check recorded on this date."}
      </div>`:""}
    </section>
  </div>`}function fxShiftStaffCal(delta){const d=new Date(FX.staffCalYear??new Date().getFullYear(),(FX.staffCalMonth??new Date().getMonth())+delta,1);FX.staffCalYear=d.getFullYear(),FX.staffCalMonth=d.getMonth(),FX.staffCalSelectedDay=null,render()}function renderStaffAttendanceRegisterView(school){const role=state.session?.inspectedProfile?.role||state.session?.role;if(!["principal","accountant"].includes(role))return`${fxBack("Dashboard")}<div class="es-card p-6"><p class="es-empty">Staff Attendance Register is restricted to Principal and Accountant.</p></div>`;const{dateStr:todayStr}=getLiveTimeInfo(),mode=FX.staffRegTab||"daily",selDate=FX.staffRegDate||todayStr,selMonth=FX.staffRegMonth||todayStr.slice(0,7),roleFilter=FX.staffRegRole||"all",allStaff=(extras.staffDirectory||[]).filter(p=>["teacher","accountant","librarian"].includes(p.role)),teachersMap=new Map(getSchoolTeachers(school.id).map(t=>[t.id,t])),staffList=allStaff.filter(p=>roleFilter==="all"||p.role===roleFilter),attAll=extras.staffAttendance||{};let presentToday=0,absentToday=0,uncheckedToday=0;const dailyRows=staffList.map(person=>{const tObj=teachersMap.get(person.id),rec=attAll[person.id]?.[selDate]||(tObj?.selfAttendance?.[selDate]?{status:tObj.selfAttendance[selDate],method:"legacy"}:null);rec?.status==="present"?presentToday++:rec?.status==="absent"?absentToday++:uncheckedToday++;const isP=rec?.status==="present",isA=rec?.status==="absent",meta=rec?.method==="manual"?`Updated by ${rec.updatedBy||"Admin"}${rec.checkedAt?` \xB7 ${new Date(rec.checkedAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}`:""}`:rec&&rec.distanceMeters!==void 0?`${rec.distanceMeters} m from campus${rec.checkedAt?` \xB7 ${new Date(rec.checkedAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"})}`:""}`:person.subject||person.role;return`<div class="es-row flex-wrap sm:flex-nowrap gap-2">
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2 flex-wrap">
          <p class="es-row__title truncate">${h(person.name)}</p>
          <span class="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">${h(person.role)}</span>
        </div>
        <p class="es-row__sub truncate">ID ${h(person.id)} \xB7 ${h(meta)}</p>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <button type="button" onclick="fxAdminSetStaffAttendance('${h(person.id)}','present','${h(selDate)}')" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold border transition ${isP?"bg-emerald-600 text-white border-emerald-600 shadow-sm":"bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"}">Present</button>
        <button type="button" onclick="fxAdminSetStaffAttendance('${h(person.id)}','absent','${h(selDate)}')" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold border transition ${isA?"bg-rose-600 text-white border-rose-600 shadow-sm":"bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100"}">Absent</button>
      </div>
    </div>`}).join(""),monthlyRows=staffList.map(person=>{const userMap=attAll[person.id]||{},entries=Object.entries(userMap).filter(([d])=>d.startsWith(selMonth)),pCnt=entries.filter(([,r])=>r?.status==="present").length,aCnt=entries.filter(([,r])=>r?.status==="absent").length,tot=pCnt+aCnt,pct=tot?Math.round(pCnt/tot*100):0;return`<tr class="border-b border-slate-100 text-xs">
      <td class="py-2.5 pr-3"><strong class="text-slate-900 block">${h(person.name)}</strong><span class="text-[10.5px] text-slate-500 uppercase">${h(person.role)} \xB7 ${h(person.id)}</span></td>
      <td class="py-2.5 px-2 text-center font-extrabold text-emerald-700">${pCnt}</td>
      <td class="py-2.5 px-2 text-center font-extrabold text-rose-700">${aCnt}</td>
      <td class="py-2.5 pl-2 text-right font-extrabold text-slate-900">${pct}%</td>
    </tr>`}).join(""),hasSchoolLoc=!!(extras.schoolLocation&&Number.isFinite(Number(extras.schoolLocation.lat)));return`<div class="space-y-4 animate-in">
    ${fxBack("Dashboard")}
    ${fxHero("Staff Attendance Register","Location-verified daily & monthly register for all teachers, accountants, and librarians","user-check")}
    ${hasSchoolLoc?"":`<div class="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
      <span>Campus location is not pinned yet. Pin your school location in Secure Folder so staff attendance verifies automatically via GPS.</span>
      <button type="button" onclick="fxOpenSecureFolderGate()" class="es-chip es-chip--solid">Open Secure Folder</button>
    </div>`}
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex gap-1.5">
        <button type="button" onclick="FX.staffRegTab='daily';render()" class="es-chip ${mode==="daily"?"es-chip--solid":""}">Daily Register</button>
        <button type="button" onclick="FX.staffRegTab='monthly';render()" class="es-chip ${mode==="monthly"?"es-chip--solid":""}">Monthly Summary</button>
      </div>
      <div class="flex items-center gap-2">
        <select class="fx-input py-1.5 text-xs" aria-label="Filter role" onchange="FX.staffRegRole=this.value;render()">
          <option value="all" ${roleFilter==="all"?"selected":""}>All Staff</option>
          <option value="teacher" ${roleFilter==="teacher"?"selected":""}>Teachers</option>
          <option value="accountant" ${roleFilter==="accountant"?"selected":""}>Accountants</option>
          <option value="librarian" ${roleFilter==="librarian"?"selected":""}>Librarians</option>
        </select>
        ${mode==="daily"?`<input type="date" value="${h(selDate)}" onchange="FX.staffRegDate=this.value;render()" class="fx-input py-1.5 text-xs">`:`<input type="month" value="${h(selMonth)}" onchange="FX.staffRegMonth=this.value;render()" class="fx-input py-1.5 text-xs">`}
      </div>
    </div>
    ${mode==="daily"?`
      <div class="grid grid-cols-3 gap-3">
        <div class="es-card p-3.5 text-center"><p class="text-[11px] font-bold text-slate-500">Present</p><p class="text-xl font-extrabold text-emerald-700">${presentToday}</p></div>
        <div class="es-card p-3.5 text-center"><p class="text-[11px] font-bold text-slate-500">Absent</p><p class="text-xl font-extrabold text-rose-700">${absentToday}</p></div>
        <div class="es-card p-3.5 text-center"><p class="text-[11px] font-bold text-slate-500">Unchecked</p><p class="text-xl font-extrabold text-slate-600">${uncheckedToday}</p></div>
      </div>
      <section class="es-card p-4">${dailyRows||'<p class="es-empty">No staff accounts found.</p>'}</section>
    `:`
      <section class="es-card p-4 overflow-x-auto">
        <table class="w-full text-left">
          <thead><tr class="border-b border-slate-200 text-[11px] uppercase text-slate-500"><th class="pb-2">Staff Member</th><th class="pb-2 text-center">Present</th><th class="pb-2 text-center">Absent</th><th class="pb-2 text-right">Attendance %</th></tr></thead>
          <tbody>${monthlyRows||'<tr><td colspan="4" class="py-6 text-center text-xs text-slate-400">No staff records found.</td></tr>'}</tbody>
        </table>
      </section>
    `}
  </div>`}function fxGetTeacherAvailabilityEntries(school){const{dateStr:todayStr}=getLiveTimeInfo(),teachers=getSchoolTeachers(school.id),classes=getSchoolClasses(school.id),classMap=Object.fromEntries(classes.map(c=>[c.id,`${c.name}${c.section?` (${c.section})`:""}`])),attAll=extras.staffAttendance||{};return teachers.map(t=>{const gpsRec=attAll[t.id]?.[todayStr]||null,rawStatus=gpsRec?.status||t.selfAttendance&&t.selfAttendance[todayStr]||null,isPresent=rawStatus==="present",status=isPresent?"present":"absent",assignedClass=t.assignedClassId&&classMap[t.assignedClassId]?classMap[t.assignedClassId]:"",subParts=[t.subject||t.designation||"Teacher"];if(assignedClass&&subParts.push(assignedClass),gpsRec&&gpsRec.distanceMeters!==void 0){const timeStr=gpsRec.checkedAt?new Date(gpsRec.checkedAt).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"}):"";subParts.push(`${gpsRec.distanceMeters}m${timeStr?` \xB7 ${timeStr}`:""}`)}else rawStatus||subParts.push("Not checked in yet");return{teacher:t,status,isPresent,label:isPresent?"Present":"Absent",subtitle:subParts.join(" \xB7 "),photo:t.photoUrl||extras.staffProfiles?.[t.id]?.photoUrl||""}})}function fxToggleTeacherAvailabilitySort(){FX.teacherAvailSort=FX.teacherAvailSort==="absent-first"?"present-first":"absent-first",render()}function fxSetTeacherAvailabilityFilter(filter){FX.teacherAvailFilter=["all","present","absent"].includes(filter)?filter:"all",render()}function fxSortAndFilterTeacherAvailability(entries){const sortMode=FX.teacherAvailSort==="absent-first"?"absent-first":"present-first",filterMode=["all","present","absent"].includes(FX.teacherAvailFilter)?FX.teacherAvailFilter:"all",filtered=filterMode==="all"?[...entries]:entries.filter(e=>e.status===filterMode);return filtered.sort((a,b)=>a.isPresent!==b.isPresent?sortMode==="present-first"?a.isPresent?-1:1:a.isPresent?1:-1:String(a.teacher.name||"").localeCompare(String(b.teacher.name||""))),{list:filtered,sortMode,filterMode}}function fxRenderTeacherAvailabilityRows(list){if(!list.length)return'<p class="es-empty">No teachers match this availability filter.</p>';const{dateStr:todayStr}=getLiveTimeInfo(),effRole=state.session?.inspectedProfile?.role||state.session?.role,canEdit=effRole==="principal"||effRole==="accountant";return list.map(item=>{const t=item.teacher,initials=(t.name||"T").trim().split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase()||"T",avatar=item.photo?`<img src="${h(item.photo)}" alt="${h(t.name)}" class="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0">`:`<span class="w-9 h-9 rounded-full ${item.isPresent?"bg-emerald-50 text-emerald-800 border-emerald-200":"bg-rose-50 text-rose-800 border-rose-200"} border text-xs font-extrabold flex items-center justify-center shrink-0">${h(initials)}</span>`,controls=canEdit?`<div class="flex items-center gap-1 shrink-0" onclick="event.stopPropagation()">
          <button type="button" onclick="fxAdminSetStaffAttendance('${h(t.id)}','present','${h(todayStr)}')" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold border transition ${item.isPresent?"bg-emerald-600 text-white border-emerald-600 shadow-sm":"bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"}">Present</button>
          <button type="button" onclick="fxAdminSetStaffAttendance('${h(t.id)}','absent','${h(todayStr)}')" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold border transition ${item.isPresent?"bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100":"bg-rose-600 text-white border-rose-600 shadow-sm"}">Absent</button>
        </div>`:item.isPresent?'<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0"><span class="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>Present</span>':'<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-100 text-rose-800 border border-rose-200 shrink-0"><span class="w-1.5 h-1.5 rounded-full bg-rose-600"></span>Absent</span>';return`<div class="es-row cursor-pointer hover:bg-slate-50/70 rounded-xl px-1.5 -mx-1.5 transition flex-wrap sm:flex-nowrap gap-2" onclick="openTeacherDetailsModal('${h(t.id)}')">
      ${avatar}
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-1.5 flex-wrap">
          <p class="es-row__title truncate">${h(t.name)}</p>
          <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono font-bold">${h(t.id)}</span>
        </div>
        <p class="es-row__sub truncate">${h(item.subtitle)}</p>
      </div>
      ${controls}
    </div>`}).join("")}async function fxAdminSetStaffAttendance(staffId,status,dateStr){const targetDate=dateStr||getLiveTimeInfo().dateStr;try{const res=await extraAction({action:"set-staff-attendance-status",targetId:staffId,status,dateStr:targetDate},{refresh:!1});if(res?.attendance){extras.staffAttendance||(extras.staffAttendance={}),extras.staffAttendance[staffId]||(extras.staffAttendance[staffId]={}),extras.staffAttendance[staffId][targetDate]=res.attendance;const tObj=(state.db?.teachers||[]).find(t=>t.id===staffId);tObj&&(tObj.selfAttendance={...tObj.selfAttendance||{},[targetDate]:status})}showToast(`Attendance updated to ${status.toUpperCase()}.`,"success"),render()}catch(err){showToast(err.message||"Unable to update staff attendance.","error")}}function fxRenderTeacherAvailabilityPanel(school){const entries=fxGetTeacherAvailabilityEntries(school),presentCount=entries.filter(e=>e.isPresent).length,absentCount=entries.length-presentCount,{list,sortMode,filterMode}=fxSortAndFilterTeacherAvailability(entries),sortLabel=sortMode==="present-first"?"Sort: Present First":"Sort: Absent First",controls=`<div class="flex flex-wrap items-center justify-between gap-2 pb-3 mb-2 border-b border-slate-100">
    <div class="flex items-center gap-1.5 flex-wrap">
      <button type="button" onclick="fxSetTeacherAvailabilityFilter('all')" class="es-chip ${filterMode==="all"?"es-chip--solid":""}">All (${entries.length})</button>
      <button type="button" onclick="fxSetTeacherAvailabilityFilter('present')" class="es-chip ${filterMode==="present"?"bg-emerald-600 text-white border-emerald-600":"text-emerald-800 bg-emerald-50 border-emerald-200"}">Present (${presentCount})</button>
      <button type="button" onclick="fxSetTeacherAvailabilityFilter('absent')" class="es-chip ${filterMode==="absent"?"bg-rose-600 text-white border-rose-600":"text-rose-800 bg-rose-50 border-rose-200"}">Absent (${absentCount})</button>
    </div>
    <button type="button" onclick="fxToggleTeacherAvailabilitySort()" class="es-chip es-chip--solid inline-flex items-center gap-1.5" title="Toggle sorting between Present first and Absent first">
      <i data-lucide="arrow-up-down" class="w-3.5 h-3.5"></i>
      <span>${sortLabel}</span>
    </button>
  </div>`;return esPanel("Teacher Availability",controls+`<div class="max-h-[360px] overflow-y-auto pr-0.5">${fxRenderTeacherAvailabilityRows(list)}</div>`,`<div class="flex items-center gap-1.5">
    <button type="button" class="es-chip" onclick="navigatePortal('principal-teacher-availability')">Full View</button>
  </div>`)}function renderPrincipalTeacherAvailabilityView(school){const{dateStr:todayStr}=getLiveTimeInfo(),entries=fxGetTeacherAvailabilityEntries(school),presentCount=entries.filter(e=>e.isPresent).length,absentCount=entries.length-presentCount,{list,sortMode,filterMode}=fxSortAndFilterTeacherAvailability(entries),sortLabel=sortMode==="present-first"?"Sort: Present First":"Sort: Absent First";return`<div class="space-y-4 animate-in">
    <div class="flex flex-wrap items-center justify-between gap-2">
      ${fxBack("Dashboard")}
      <button type="button" onclick="navigatePortal('principal-staff-register')" class="es-chip">
        <i data-lucide="user-check" class="w-3.5 h-3.5 mr-1"></i>Staff Attendance Register
      </button>
    </div>
    ${fxHero("Teacher Availability",`Live Present / Absent status for all teachers on ${todayStr}`,"users")}
    <div class="grid grid-cols-3 gap-3">
      <div class="es-card p-3.5 text-center"><p class="text-[11px] font-bold text-slate-500">Total Teachers</p><p class="text-xl font-extrabold text-slate-900">${entries.length}</p></div>
      <div class="es-card p-3.5 text-center"><p class="text-[11px] font-bold text-slate-500">Present</p><p class="text-xl font-extrabold text-emerald-700">${presentCount}</p></div>
      <div class="es-card p-3.5 text-center"><p class="text-[11px] font-bold text-slate-500">Absent</p><p class="text-xl font-extrabold text-rose-700">${absentCount}</p></div>
    </div>
    <section class="es-card p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div class="flex items-center gap-1.5 flex-wrap">
          <button type="button" onclick="fxSetTeacherAvailabilityFilter('all')" class="es-chip ${filterMode==="all"?"es-chip--solid":""}">All (${entries.length})</button>
          <button type="button" onclick="fxSetTeacherAvailabilityFilter('present')" class="es-chip ${filterMode==="present"?"bg-emerald-600 text-white border-emerald-600":"text-emerald-800 bg-emerald-50 border-emerald-200"}">Present (${presentCount})</button>
          <button type="button" onclick="fxSetTeacherAvailabilityFilter('absent')" class="es-chip ${filterMode==="absent"?"bg-rose-600 text-white border-rose-600":"text-rose-800 bg-rose-50 border-rose-200"}">Absent (${absentCount})</button>
        </div>
        <button type="button" onclick="fxToggleTeacherAvailabilitySort()" class="es-chip es-chip--solid inline-flex items-center gap-1.5" title="Toggle sorting between Present first and Absent first">
          <i data-lucide="arrow-up-down" class="w-3.5 h-3.5"></i>
          <span>${sortLabel}</span>
        </button>
      </div>
      <div>${fxRenderTeacherAvailabilityRows(list)}</div>
    </section>
  </div>`}function fxHomeworkPhotos(sub){return Array.isArray(sub?.photos)&&sub.photos.length?sub.photos.filter(photo=>photo&&photo.url):[]}function fxHomeworkOpenChip(sub){const photos=fxHomeworkPhotos(sub);return photos.length?`<button type="button" onclick="fxViewImage('${h(photos[0].url)}')" class="es-chip"><i data-lucide="images" class="w-3.5 h-3.5 mr-1"></i>View Photos (${photos.length})</button>`:sub?.pdfUrl?`<a href="${h(sub.pdfUrl)}" target="_blank" rel="noopener noreferrer" class="es-chip"><i data-lucide="file-text" class="w-3.5 h-3.5 mr-1"></i>View PDF</a>`:""}function fxHomeworkPhotoStrip(sub){const photos=fxHomeworkPhotos(sub);return photos.length?`<div class="flex flex-wrap gap-2 pt-1">${photos.map((photo,index)=>`<button type="button" onclick="fxViewImage('${h(photo.url)}')" class="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0" title="Open photo ${index+1}" aria-label="Open homework photo ${index+1}"><img src="${h(photo.url)}" alt="Homework photo ${index+1}" class="w-full h-full object-cover"></button>`).join("")}</div>`:""}const _fxStudentAssignmentsView=typeof renderStudentAssignmentsView=="function"?renderStudentAssignmentsView:null;_fxStudentAssignmentsView&&(renderStudentAssignmentsView=function(school,student){let baseHtml=_fxStudentAssignmentsView(school,student);const isInspecting=!!(state.session?.inspectedStudentAdm||state.session?.inspectedProfile),mySubs=(extras.homeworkSubmissions||[]).filter(s=>s.studentAdm===(student?.adm||student?.id)),submitBtnHtml=isInspecting?"":`<button type="button" onclick="fxOpenStudentSubmitHomeworkModal('${h(student?.classId||"")}')" class="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm shrink-0">
          <i data-lucide="image-plus" class="w-4 h-4"></i> Submit Homework (Photos)
        </button>`,marker='<label class="shrink-0">';submitBtnHtml&&baseHtml.includes(marker)&&(baseHtml=baseHtml.replace(marker,`<div class="flex items-center gap-2 flex-wrap shrink-0">${submitBtnHtml}<label class="shrink-0">`),baseHtml=baseHtml.replace(`</select>
            </label>`,"</select></label></div>"));const subRowsHtml=mySubs.length?mySubs.map(sub=>{const isEval=sub.status==="evaluated",statusBadge=isEval?`<span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">Marks: ${h(sub.marks)} / ${h(sub.maxMarks)}</span>`:'<span class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-50 text-amber-800 border border-amber-200 shrink-0">Pending Review</span>',dt=sub.submittedAt?new Date(sub.submittedAt).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}):"";return`<article class="py-3 border-b border-slate-100 last:border-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div class="min-w-0 flex-1 space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 text-[10.5px] font-extrabold">${h(sub.subject||"Subject")}</span>
                <span class="text-[11px] text-slate-400 font-semibold">${h(dt)}</span>
              </div>
              <p class="text-[13.5px] font-extrabold text-slate-900 truncate">${h(sub.title||"Homework")}</p>
              ${sub.notes?`<p class="text-[11.5px] text-slate-600">${h(sub.notes)}</p>`:""}
              ${fxHomeworkPhotoStrip(sub)}
              ${isEval?`<p class="text-[11.5px] text-emerald-800 font-semibold">Checked by ${h(sub.evaluatedBy||"Faculty")}${sub.feedback?` \xB7 "${h(sub.feedback)}"`:""}</p>`:""}
            </div>
            <div class="flex items-center gap-2 flex-wrap shrink-0">
              ${statusBadge}
              ${fxHomeworkOpenChip(sub)}
              ${!isEval&&!isInspecting?`<button type="button" onclick="fxDeleteHomeworkSubmission('${h(sub.id)}')" class="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100" title="Remove submission" aria-label="Remove submission"><i data-lucide="trash-2" class="w-3.5 h-3.5"></i></button>`:""}
            </div>
          </article>`}).join(""):'<p class="text-xs text-slate-400 py-3 text-center">No homework photos submitted yet. Tap <strong>Submit Homework (Photos)</strong> above to upload photos of your work (up to 5 per subject).</p>',mySubmissionsSection=`<section class="bg-white rounded-2xl border border-slate-200/80 shadow-soft p-4">
      <div class="flex items-center justify-between gap-2 pb-2 mb-1 border-b border-slate-100">
        <div>
          <h2 class="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <i data-lucide="file-check-2" class="w-4 h-4 text-teal-600"></i>
            <span>My Submitted Homeworks (${mySubs.length})</span>
          </h2>
          <p class="text-[11px] text-slate-500 mt-0.5">Upload up to 5 homework photos per subject and view faculty evaluation marks here</p>
        </div>
        ${submitBtnHtml?`<button type="button" onclick="fxOpenStudentSubmitHomeworkModal('${h(student?.classId||"")}')" class="es-chip es-chip--solid">+ Upload Photos</button>`:""}
      </div>
      ${subRowsHtml}
    </section>`;return fxAppend(baseHtml,mySubmissionsSection)});const _fxTeacherAssignmentsView=typeof renderTeacherAssignmentsView=="function"?renderTeacherAssignmentsView:null;_fxTeacherAssignmentsView&&(renderTeacherAssignmentsView=function(school,teacher){let baseHtml=_fxTeacherAssignmentsView(school,teacher);const count=(extras.homeworkSubmissions||[]).length,pending=(extras.homeworkSubmissions||[]).filter(s=>s.status!=="evaluated").length,banner=`<section class="es-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border border-teal-200/80 bg-teal-50/40">
      <div class="min-w-0">
        <p class="text-[13.5px] font-extrabold text-slate-900">Student Submitted Homeworks (${count})</p>
        <p class="text-[11.5px] text-slate-600 mt-0.5">${pending?`${pending} pending evaluation`:"All submissions evaluated"} \xB7 Open any class to review student homework photos &amp; enter marks</p>
      </div>
      <button type="button" onclick="FX.hwSubClassId=null;navigatePortal('homework-submissions')" class="es-chip es-chip--solid justify-center shrink-0">
        <i data-lucide="file-check-2" class="w-3.5 h-3.5 mr-1"></i>View Submissions &amp; Grade
      </button>
    </section>`;return fxAppend(baseHtml,banner)});function fxOpenStudentSubmitHomeworkModal(classId){const subs=classId?getSubjectsForClass(classId).map(s=>s.name).filter(Boolean):[],defaultSubs=subs.length?subs:["Mathematics","Science","English","Hindi","Social Science","Computer Science"],uniqueSubs=[...new Set(defaultSubs)];openModal(`<div class="p-5 flex flex-col max-h-[88vh]">
    <div class="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
      <div>
        <span class="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-teal-50 text-teal-800">Student Submission</span>
        <h3 class="text-base font-extrabold text-slate-900 mt-0.5">Submit Homework Photos</h3>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <form onsubmit="fxSubmitStudentHomeworkPhotos(event)" class="pt-3 space-y-3 overflow-y-auto no-scrollbar flex-1">
      <div>
        <label class="fx-label" for="stu-hw-title">Homework Name / Title *</label>
        <input id="stu-hw-title" name="title" type="text" required maxlength="160" placeholder="e.g., Chapter 4 Quadratic Equations Solutions" class="fx-input">
      </div>
      <div>
        <label class="fx-label" for="stu-hw-subject">Subject *</label>
        <select id="stu-hw-subject" name="subject" required class="fx-input" onchange="document.getElementById('stu-hw-custom-sub-wrap').classList.toggle('hidden', this.value !== '__custom__')">
          ${uniqueSubs.map(s=>`<option value="${h(s)}">${h(s)}</option>`).join("")}
          <option value="__custom__">+ Other Subject</option>
        </select>
      </div>
      <div id="stu-hw-custom-sub-wrap" class="hidden">
        <label class="fx-label" for="stu-hw-custom-sub">Custom Subject Name *</label>
        <input id="stu-hw-custom-sub" name="customSubject" type="text" maxlength="100" placeholder="Enter subject name" class="fx-input">
      </div>
      <div>
        <label class="fx-label" for="stu-hw-photos">Homework Photos \u2014 JPG or PNG, up to 5 photos, max 4 MB each *</label>
        <input id="stu-hw-photos" name="photos" type="file" accept="image/png,image/jpeg,image/jpg" multiple required class="fx-input" onchange="fxHomeworkPhotoPicked(this)">
        <p id="stu-hw-photo-count" class="text-[11px] font-semibold text-slate-500 mt-1">Attach up to 5 photos of your work for this subject at a time.</p>
        <div id="stu-hw-photo-preview" class="flex flex-wrap gap-2 mt-2"></div>
      </div>
      <div>
        <label class="fx-label" for="stu-hw-notes">Notes for Teacher (optional)</label>
        <textarea id="stu-hw-notes" name="notes" rows="2" maxlength="500" placeholder="Any short note about your submission..." class="fx-input"></textarea>
      </div>
      <div class="flex gap-2 pt-1">
        <button id="stu-hw-submit-btn" type="submit" class="fx-btn flex-1">Upload &amp; Submit Photos</button>
        <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Cancel</button>
      </div>
    </form>
  </div>`),refreshLucideIcons()}function fxHomeworkPhotoPicked(input){const files=Array.from(input.files||[]),countEl=document.getElementById("stu-hw-photo-count"),previewEl=document.getElementById("stu-hw-photo-preview"),resetHint=()=>{countEl&&(countEl.textContent="Attach up to 5 photos of your work for this subject at a time.",countEl.className="text-[11px] font-semibold text-slate-500 mt-1")};if(!(!countEl||!previewEl)){if(files.length>5){input.value="",previewEl.innerHTML="",countEl.textContent=`You selected ${files.length} photos. Only 5 photos are allowed at a time for a subject.`,countEl.className="text-[11px] font-bold text-rose-600 mt-1",showToast("You can attach up to 5 photos at a time for a subject.","error");return}if(!files.length){previewEl.innerHTML="",resetHint();return}previewEl.innerHTML=files.map((file,index)=>`<img src="${URL.createObjectURL(file)}" alt="Selected homework photo ${index+1}" class="w-14 h-14 rounded-xl object-cover border border-slate-200">`).join(""),countEl.textContent=`${files.length} photo${files.length===1?"":"s"} selected (max 5 per subject).`,countEl.className="text-[11px] font-semibold text-teal-700 mt-1"}}async function fxSubmitStudentHomeworkPhotos(event){event.preventDefault();const f=event.currentTarget,btn=document.getElementById("stu-hw-submit-btn"),title=(f.title.value||"").trim(),subjectVal=f.subject.value==="__custom__"?(f.customSubject?.value||"").trim():(f.subject.value||"").trim(),notes=(f.notes?.value||"").trim(),files=Array.from(f.photos?.files||[]);if(!title){showToast("Enter a homework name.","error");return}if(!subjectVal){showToast("Select or enter a subject.","error");return}if(!files.length){showToast("Choose at least one homework photo.","error");return}if(files.length>5){showToast("You can attach up to 5 photos at a time for a subject.","error");return}for(const file of files){const ext=String(file.name||"").split(".").pop().toLowerCase(),allowedExt=["png","jpg","jpeg"].includes(ext),type=String(file.type||"").toLowerCase(),allowedType=!type||["image/png","image/jpeg","image/jpg"].includes(type);if(!allowedExt||!allowedType){showToast("Only JPG or PNG photos are allowed.","error");return}if(file.size===0||file.size>4e6){showToast("Each photo must be under 4 MB.","error");return}}btn&&(btn.disabled=!0,btn.textContent=`Uploading photo 1 of ${files.length}...`);try{const photos=[];for(let index=0;index<files.length;index++){btn&&(btn.textContent=`Uploading photo ${index+1} of ${files.length}...`);const fd=new FormData;fd.append("file",files[index]),fd.append("imageOnly","1");const upRes=await fetch("/api/portal-files",{method:"POST",body:fd}),upData=await upRes.json().catch(()=>({}));if(!upRes.ok||!upData.url)throw new Error(upData.error||"Failed to upload homework photo.");photos.push({url:upData.url,name:upData.name||files[index].name})}await extraAction({action:"submit-homework-photos",title,subject:subjectVal,photos,notes}),closeModal(),render(),showToast("Homework photos submitted successfully!","success")}catch(err){btn&&(btn.disabled=!1,btn.textContent="Upload & Submit Photos"),showToast(err.message||"Unable to submit homework.","error")}}async function fxDeleteHomeworkSubmission(submissionId){try{await extraAction({action:"delete-homework-submission",submissionId}),extras.homeworkSubmissions=(extras.homeworkSubmissions||[]).filter(s=>s.id!==submissionId),render(),showToast("Homework submission removed.","success")}catch(err){showToast(err.message||"Unable to delete submission.","error")}}function renderFacultyHomeworkSubmissionsView(school){const effRole=state.session?.inspectedProfile?.role||state.session?.role;if(!["teacher","principal","accountant"].includes(effRole))return`${fxBack("Dashboard")}<div class="es-card p-6"><p class="es-empty">Submitted Homeworks are accessible only to Faculty (Teachers, Principal, and Accountant).</p></div>`;const allSubs=Array.isArray(extras.homeworkSubmissions)?extras.homeworkSubmissions:[],schoolClasses=getSchoolClasses(school.id).length?getSchoolClasses(school.id):extras.classes||[],selectedClassId=FX.hwSubClassId||null;if(!selectedClassId){const classCards=schoolClasses.map(cls=>{const clsSubs=allSubs.filter(s=>s.classId===cls.id),pending=clsSubs.filter(s=>s.status!=="evaluated").length,evaluated=clsSubs.length-pending;return`<button type="button" onclick="FX.hwSubClassId='${h(cls.id)}';FX.hwSubSubject='all';render()" class="es-card p-4 text-left hover:border-teal-400 transition flex items-center justify-between gap-3 w-full">
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-sm font-extrabold text-slate-900">${h(cls.name)}${cls.section?` (${h(cls.section)})`:""}</span>
            ${cls.sessionStart||cls.sessionEnd?`<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">${h(cls.sessionStart||"")}${cls.sessionEnd?` \u2192 ${h(cls.sessionEnd)}`:""}</span>`:""}
          </div>
          <p class="text-[11.5px] text-slate-500 mt-1">${clsSubs.length} submission${clsSubs.length===1?"":"s"} \xB7 ${evaluated} evaluated</p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          ${pending>0?`<span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold">${pending} pending</span>`:`<span class="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 text-[11px] font-bold">${clsSubs.length}</span>`}
          <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400"></i>
        </div>
      </button>`}).join("");return`<div class="space-y-4 animate-in">
      ${fxBack("Dashboard")}
      ${fxHero("Submitted Homeworks","Click a class to view students who submitted homework photos and evaluate their marks","file-check-2")}
      <div class="grid grid-cols-3 gap-3">
        <div class="es-card p-3.5 text-center"><p class="text-[11px] font-bold text-slate-500">Total</p><p class="text-xl font-extrabold text-slate-900">${allSubs.length}</p></div>
        <div class="es-card p-3.5 text-center"><p class="text-[11px] font-bold text-slate-500">Pending</p><p class="text-xl font-extrabold text-amber-700">${allSubs.filter(s=>s.status!=="evaluated").length}</p></div>
        <div class="es-card p-3.5 text-center"><p class="text-[11px] font-bold text-slate-500">Evaluated</p><p class="text-xl font-extrabold text-emerald-700">${allSubs.filter(s=>s.status==="evaluated").length}</p></div>
      </div>
      <section class="space-y-2.5">
        <h2 class="es-section-title">Select Class (${schoolClasses.length})</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          ${classCards||'<div class="es-card p-6"><p class="es-empty">No classes found in this school.</p></div>'}
        </div>
      </section>
    </div>`}const clsObj=schoolClasses.find(c=>c.id===selectedClassId),classTitle=clsObj?`${clsObj.name}${clsObj.section?` (${clsObj.section})`:""}`:"Selected Class",classSubs=allSubs.filter(s=>s.classId===selectedClassId),subjects=[...new Set(classSubs.map(s=>s.subject).filter(Boolean))].sort((a,b)=>a.localeCompare(b)),activeSubj=FX.hwSubSubject&&subjects.includes(FX.hwSubSubject)?FX.hwSubSubject:"all",visibleSubs=activeSubj==="all"?classSubs:classSubs.filter(s=>s.subject===activeSubj),rows=visibleSubs.length?visibleSubs.map(sub=>{const isEval=sub.status==="evaluated",dt=sub.submittedAt?new Date(sub.submittedAt).toLocaleString("en-IN",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}):"";return`<article class="es-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex items-center gap-2 flex-wrap">
              <p class="text-sm font-extrabold text-slate-900">${h(sub.studentName||sub.studentAdm)}</p>
              <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-mono font-bold">Adm ${h(sub.studentAdm)}</span>
              <span class="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 text-[10.5px] font-extrabold">${h(sub.subject||"Subject")}</span>
            </div>
            <p class="text-[13px] font-bold text-slate-800">${h(sub.title||"Homework")}</p>
            <p class="text-[11px] text-slate-500">Submitted ${h(dt)}${sub.notes?` \xB7 Note: ${h(sub.notes)}`:""}</p>
            ${fxHomeworkPhotoStrip(sub)}
            ${isEval?`<p class="text-[11.5px] font-semibold text-emerald-800">Marks: <strong>${h(sub.marks)} / ${h(sub.maxMarks)}</strong> \xB7 Checked by ${h(sub.evaluatedBy||"Faculty")}${sub.feedback?` \xB7 "${h(sub.feedback)}"`:""}</p>`:""}
          </div>
          <div class="flex flex-wrap items-center gap-2 shrink-0">
            ${fxHomeworkOpenChip(sub)}
            <button type="button" onclick="fxOpenEvaluateHomeworkModal('${h(sub.id)}')" class="es-chip es-chip--solid">
              <i data-lucide="check-square" class="w-3.5 h-3.5 mr-1"></i>${isEval?`Edit Marks (${h(sub.marks)}/${h(sub.maxMarks)})`:"Evaluate Marks"}
            </button>
          </div>
        </article>`}).join(""):'<div class="es-card p-6"><p class="es-empty">No students in this class have submitted homework yet.</p></div>';return`<div class="space-y-4 animate-in">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <button type="button" onclick="FX.hwSubClassId=null;render()" class="es-chip">
        <i data-lucide="arrow-left" class="w-3.5 h-3.5 mr-1"></i>All Classes
      </button>
      <span class="text-xs font-extrabold text-slate-600">${classSubs.length} submission${classSubs.length===1?"":"s"}</span>
    </div>
    ${fxHero(`${classTitle} \u2014 Submitted Homeworks`,"Review student homework photos and evaluate marks","file-check-2")}
    ${subjects.length?`<div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
      <button type="button" onclick="FX.hwSubSubject='all';render()" class="es-chip shrink-0 ${activeSubj==="all"?"es-chip--solid":""}">All Subjects (${classSubs.length})</button>
      ${subjects.map(subj=>`<button type="button" data-subj="${h(subj)}" onclick="FX.hwSubSubject=this.dataset.subj;render()" class="es-chip shrink-0 ${activeSubj===subj?"es-chip--solid":""}">${h(subj)} (${classSubs.filter(s=>s.subject===subj).length})</button>`).join("")}
    </div>`:""}
    <div class="space-y-2.5">${rows}</div>
  </div>`}function fxOpenEvaluateHomeworkModal(submissionId){const sub=(extras.homeworkSubmissions||[]).find(s=>s.id===submissionId);if(!sub){showToast("Submission not found.","error");return}openModal(`<div class="p-5 flex flex-col max-h-[88vh]">
    <div class="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
      <div>
        <span class="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-teal-50 text-teal-800">${h(sub.subject||"Homework")}</span>
        <h3 class="text-base font-extrabold text-slate-900 mt-0.5">Evaluate Homework</h3>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>
    <div class="py-3 space-y-2 border-b border-slate-100 text-xs">
      <p><strong class="text-slate-800">Student:</strong> ${h(sub.studentName)} (Adm ${h(sub.studentAdm)}) \xB7 ${h(sub.className||"")}</p>
      <p><strong class="text-slate-800">Homework:</strong> ${h(sub.title)}</p>
      ${sub.notes?`<p class="text-slate-600"><strong>Student Note:</strong> ${h(sub.notes)}</p>`:""}
      ${fxHomeworkPhotos(sub).length?`<div class="pt-1"><p class="text-[11px] font-bold text-slate-500 mb-1.5">Submitted Photos (${fxHomeworkPhotos(sub).length}) \u2014 tap to open</p>${fxHomeworkPhotoStrip(sub)}</div>`:sub.pdfUrl?`<a href="${h(sub.pdfUrl)}" target="_blank" rel="noopener noreferrer" class="es-chip es-chip--solid inline-flex items-center gap-1.5 mt-1"><i data-lucide="file-text" class="w-3.5 h-3.5"></i> Open Student PDF (${h(sub.pdfName||"Homework.pdf")})</a>`:""}
    </div>
    <form onsubmit="fxSaveHomeworkEvaluation(event, '${h(sub.id)}')" class="pt-3 space-y-3">
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="fx-label" for="eval-hw-marks">Marks Obtained *</label>
          <input id="eval-hw-marks" name="marks" type="number" step="0.5" min="0" max="1000" required value="${h(sub.marks??"")}" placeholder="e.g., 18" class="fx-input">
        </div>
        <div>
          <label class="fx-label" for="eval-hw-max">Max Marks *</label>
          <input id="eval-hw-max" name="maxMarks" type="number" step="1" min="1" max="1000" required value="${h(sub.maxMarks??20)}" class="fx-input">
        </div>
      </div>
      <div>
        <label class="fx-label" for="eval-hw-feedback">Remarks / Feedback (optional)</label>
        <textarea id="eval-hw-feedback" name="feedback" rows="3" maxlength="600" placeholder="e.g., Neat presentation and correct steps!" class="fx-input">${h(sub.feedback||"")}</textarea>
      </div>
      <div class="flex gap-2">
        <button id="eval-hw-save-btn" type="submit" class="fx-btn flex-1">Save Marks &amp; Notify Student</button>
        <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Cancel</button>
      </div>
    </form>
  </div>`),refreshLucideIcons()}async function fxSaveHomeworkEvaluation(event,submissionId){event.preventDefault();const f=event.currentTarget,btn=document.getElementById("eval-hw-save-btn"),marks=Number(f.marks.value),maxMarks=Number(f.maxMarks.value),feedback=(f.feedback?.value||"").trim();if(!Number.isFinite(maxMarks)||maxMarks<=0){showToast("Enter valid maximum marks.","error");return}if(!Number.isFinite(marks)||marks<0||marks>maxMarks){showToast(`Marks must be between 0 and ${maxMarks}.`,"error");return}btn&&(btn.disabled=!0,btn.textContent="Saving...");try{const res=await extraAction({action:"evaluate-homework-submission",submissionId,marks,maxMarks,feedback});res?.submission&&(extras.homeworkSubmissions=(extras.homeworkSubmissions||[]).map(s=>s.id===submissionId?res.submission:s)),closeModal(),render(),showToast(`Evaluated: ${marks}/${maxMarks} saved!`,"success")}catch(err){btn&&(btn.disabled=!1,btn.textContent="Save Marks & Notify Student"),showToast(err.message||"Unable to save evaluation.","error")}}function fxDefaultResultTemplateConfig(){return{headerTitle:"PROGRESS REPORT CARD",subtitle:"Official Academic Performance Statement",academicSession:"2026-27",accentColor:"#0f766e",borderStyle:"classic",fontFamily:"helvetica",watermarkText:"",watermarkOpacity:8,showLetterhead:!0,photoPosition:"right",showStudentPhoto:!0,showFields:{name:!0,rollNo:!0,classSection:!0,fatherName:!0,admNo:!0,dob:!1},showGrade:!0,showPercentage:!0,showRemarks:!0,showPassFail:!0,passMarkPct:33,showPrincipalSignature:!0,showTeacherSignature:!0,showParentSignature:!1,footerNote:"This report card is generated from verified school examination records."}}function fxGetActiveResultTemplate(){const activeId=extras.activeResultTemplateId||"default";if(activeId!=="default"){const found=(extras.resultTemplates||[]).find(t=>t.id===activeId);if(found&&found.config)return{id:found.id,name:found.name,config:{...fxDefaultResultTemplateConfig(),...found.config,showFields:{...fxDefaultResultTemplateConfig().showFields,...found.config.showFields||{}}}}}return{id:"default",name:"Default School Template",config:fxDefaultResultTemplateConfig()}}function fxResultGrade(pct){return pct>=91?"A1":pct>=81?"A2":pct>=71?"B1":pct>=61?"B2":pct>=51?"C1":pct>=41?"C2":pct>=33?"D":"E"}function fxEnsureTemplateDraft(){if(!FX.rtDraft){const active=fxGetActiveResultTemplate();FX.rtDraft={id:active.id==="default"?"":active.id,name:active.id==="default"?"Default School Template":active.name,config:JSON.parse(JSON.stringify(active.config))}}return FX.rtDraft}function fxLoadDefaultResultTemplate(){FX.rtDraft={id:"",name:"Default School Template",config:fxDefaultResultTemplateConfig()},render(),showToast("Loaded Default Template (Letterhead top, Student details left, Photo right, Marks table, Principal signature bottom).","success")}function fxLoadSavedResultTemplate(id){if(id==="default"){fxLoadDefaultResultTemplate();return}const tpl=(extras.resultTemplates||[]).find(t=>t.id===id);tpl&&(FX.rtDraft={id:tpl.id,name:tpl.name,config:{...fxDefaultResultTemplateConfig(),...tpl.config||{},showFields:{...fxDefaultResultTemplateConfig().showFields,...tpl.config?.showFields||{}}}},render())}function fxSetRtField(key,val){const d=fxEnsureTemplateDraft();if(key.startsWith("showFields.")){const sub=key.split(".")[1];d.config.showFields[sub]=val}else d.config[key]=val;const prev=document.getElementById("fx-rt-preview-host");prev&&(prev.innerHTML=fxRenderResultSheetHtmlPreview(getCurrentSchool(),d.config))}async function fxSaveResultTemplate(setActive=!1){const d=fxEnsureTemplateDraft(),nameInput=document.getElementById("fx-rt-name"),name=String(nameInput?.value||d.name||"Custom Report Card").trim();if(!name){showToast("Enter a template name.","error");return}d.name=name;try{const res=await extraAction({action:"save-result-template",id:d.id||void 0,name,config:d.config,setActive});if(res?.template){d.id=res.template.id;const list=Array.isArray(extras.resultTemplates)?[...extras.resultTemplates]:[],idx=list.findIndex(t=>t.id===res.template.id);idx>=0?list[idx]=res.template:list.unshift(res.template),extras.resultTemplates=list}res?.activeResultTemplateId&&(extras.activeResultTemplateId=res.activeResultTemplateId),render(),showToast(setActive?"Template saved and set as Active for all student PDF downloads!":"Result template saved.","success")}catch(err){showToast(err.message||"Unable to save template.","error")}}async function fxActivateResultTemplate(id){try{await extraAction({action:"set-active-result-template",id}),extras.activeResultTemplateId=id,render(),showToast(id==="default"?"Default School Template is now active for students.":"Template activated for all student PDF downloads!","success")}catch(err){showToast(err.message||"Unable to activate template.","error")}}async function fxDeleteResultTemplate(id){if(!(!id||id==="default"))try{await extraAction({action:"delete-result-template",id}),extras.resultTemplates=(extras.resultTemplates||[]).filter(t=>t.id!==id),extras.activeResultTemplateId===id&&(extras.activeResultTemplateId="default"),FX.rtDraft?.id===id&&(FX.rtDraft=null),render(),showToast("Template deleted.","success")}catch(err){showToast(err.message||"Unable to delete template.","error")}}function fxRenderResultSheetHtmlPreview(school,cfg){const assets=serviceData.receiptAssets||{},accent=cfg.accentColor||"#0f766e",fontCss=cfg.fontFamily==="times"?"Georgia, Times New Roman, serif":cfg.fontFamily==="courier"?"ui-monospace, monospace":"Plus Jakarta Sans, Inter, sans-serif",borderCss=cfg.borderStyle==="double"?`border: 4px double ${accent};`:cfg.borderStyle==="modern"?`border-top: 8px solid ${accent}; border-left: 1px solid #cbd5e1; border-right: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1;`:cfg.borderStyle==="minimal"?"border: 1px solid #e2e8f0;":`border: 2px solid ${accent};`,sampleSubjects=[{name:"English",max:100,obtained:88},{name:"Mathematics",max:100,obtained:94},{name:"Science",max:100,obtained:85},{name:"Social Studies",max:100,obtained:81},{name:"Computer Science",max:100,obtained:92}],totalObt=sampleSubjects.reduce((s,x)=>s+x.obtained,0),totalMax=sampleSubjects.reduce((s,x)=>s+x.max,0),overallPct=(totalObt/totalMax*100).toFixed(1),overallPass=Number(overallPct)>=(cfg.passMarkPct||33),fields=cfg.showFields||{},detailsBox=`<div class="flex-1 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
    ${[fields.name!==!1?["Student Name","Aarav Sharma"]:null,fields.rollNo!==!1?["Roll Number","12"]:null,fields.classSection!==!1?["Class & Section","Class 10 - A"]:null,fields.fatherName!==!1?["Father's Name","Rajesh Sharma"]:null,fields.admNo?["Admission No.","2001"]:null,fields.dob?["Date of Birth","14-05-2011"]:null].filter(Boolean).map(([k,v])=>`<div><span class="text-slate-500 font-semibold">${h(k)}:</span> <strong class="text-slate-900">${h(v)}</strong></div>`).join("")}
  </div>`,photoBox=cfg.showStudentPhoto!==!1?`<div class="w-20 h-24 rounded-lg border-2 flex flex-col items-center justify-center bg-slate-50 text-slate-400 shrink-0 overflow-hidden" style="border-color:${h(accent)}">
        <i data-lucide="user-round" class="w-8 h-8"></i>
        <span class="text-[8.5px] font-bold uppercase mt-1">Student Photo</span>
      </div>`:"";return`<div class="bg-white shadow-lg rounded-lg mx-auto w-full max-w-[660px] p-6 relative overflow-hidden" style="${borderCss} font-family:${fontCss};">
    ${cfg.watermarkText?`<div class="pointer-events-none select-none absolute inset-0 flex items-center justify-center"><span class="text-5xl font-black uppercase tracking-widest -rotate-30" style="color:${h(accent)};opacity:${(cfg.watermarkOpacity||8)/100}">${h(cfg.watermarkText)}</span></div>`:""}
    <div class="relative z-10 space-y-4">
      ${cfg.showLetterhead!==!1?assets.letterheadUrl?`<div class="w-full pb-2 border-b" style="border-color:${h(accent)}40"><img src="${h(assets.letterheadUrl)}" alt="School Letterhead" class="w-full max-h-24 object-contain mx-auto"></div>`:`<div class="text-center pb-3 border-b-2" style="border-color:${h(accent)}"><h3 class="text-lg font-extrabold tracking-tight" style="color:${h(accent)}">${h(school?.name||"School Name")}</h3><p class="text-[10.5px] text-slate-500">${h(school?.address||"Official School Letterhead")}</p></div>`:""}
      <div class="text-center py-1.5 rounded-md" style="background:${h(accent)}14">
        <p class="text-xs font-black tracking-wider uppercase" style="color:${h(accent)}">${h(cfg.headerTitle||"PROGRESS REPORT CARD")}</p>
        <p class="text-[10px] text-slate-600 font-semibold">${h(cfg.subtitle?`${cfg.subtitle} \xB7 `:"")}Academic Session ${h(cfg.academicSession||"2026-27")}</p>
      </div>

      <div class="flex items-center gap-4 p-3 rounded-lg border border-slate-200 bg-slate-50/50 ${cfg.photoPosition==="left"?"flex-row-reverse":""}">
        ${detailsBox}
        ${photoBox}
      </div>

      <div class="rounded-lg border border-slate-300 overflow-hidden">
        <table class="w-full text-[11px] border-collapse">
          <thead>
            <tr style="background:${h(accent)};color:#fff;">
              <th class="py-2 px-2.5 text-left font-bold">#</th>
              <th class="py-2 px-2.5 text-left font-bold">Subject</th>
              <th class="py-2 px-2 text-center font-bold">Max</th>
              <th class="py-2 px-2 text-center font-bold">Obtained</th>
              ${cfg.showPercentage!==!1?'<th class="py-2 px-2 text-center font-bold">%</th>':""}
              ${cfg.showGrade!==!1?'<th class="py-2 px-2 text-center font-bold">Grade</th>':""}
            </tr>
          </thead>
          <tbody>
            ${sampleSubjects.map((sub,i)=>{const p=Math.round(sub.obtained/sub.max*100);return`<tr class="border-b border-slate-200">
                <td class="py-1.5 px-2.5 text-slate-500">${i+1}</td>
                <td class="py-1.5 px-2.5 font-semibold text-slate-900">${h(sub.name)}</td>
                <td class="py-1.5 px-2 text-center">${sub.max}</td>
                <td class="py-1.5 px-2 text-center font-bold">${sub.obtained}</td>
                ${cfg.showPercentage!==!1?`<td class="py-1.5 px-2 text-center">${p}%</td>`:""}
                ${cfg.showGrade!==!1?`<td class="py-1.5 px-2 text-center font-bold">${fxResultGrade(p)}</td>`:""}
              </tr>`}).join("")}
            <tr class="bg-slate-100 font-extrabold">
              <td class="py-2 px-2.5" colspan="2">GRAND TOTAL</td>
              <td class="py-2 px-2 text-center">${totalMax}</td>
              <td class="py-2 px-2 text-center">${totalObt}</td>
              ${cfg.showPercentage!==!1?`<td class="py-2 px-2 text-center">${overallPct}%</td>`:""}
              ${cfg.showGrade!==!1?`<td class="py-2 px-2 text-center">${fxResultGrade(Number(overallPct))}</td>`:""}
            </tr>
          </tbody>
        </table>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-50 rounded-lg px-3 py-2 border border-slate-200">
        ${cfg.showPassFail!==!1?`<span>Result: <strong class="${overallPass?"text-emerald-700":"text-rose-700"}">${overallPass?"PASSED":"NEEDS IMPROVEMENT"}</strong></span>`:""}
        ${cfg.showRemarks!==!1?'<span>Remarks: <strong class="text-slate-800">Excellent academic performance</strong></span>':""}
      </div>

      <div class="pt-6 flex items-end justify-between gap-4 text-[10.5px]">
        ${cfg.showTeacherSignature?'<div class="text-center"><div class="w-28 border-t border-slate-400 pt-1 font-bold text-slate-700">Class Teacher</div></div>':""}
        ${cfg.showParentSignature?'<div class="text-center"><div class="w-28 border-t border-slate-400 pt-1 font-bold text-slate-700">Parent / Guardian</div></div>':""}
        ${cfg.showPrincipalSignature!==!1?`<div class="text-center ml-auto">
          ${assets.principalSignatureUrl?`<img src="${h(assets.principalSignatureUrl)}" alt="Principal Signature" class="h-10 mx-auto object-contain mb-1">`:'<div class="h-8"></div>'}
          <div class="w-32 border-t border-slate-500 pt-1 font-extrabold text-slate-900">Principal Signature</div>
        </div>`:""}
      </div>
      ${cfg.footerNote?`<p class="text-[9.5px] text-center text-slate-400 pt-1">${h(cfg.footerNote)}</p>`:""}
    </div>
  </div>`}function renderResultTemplatesDesignerView(school){const role=state.session?.inspectedProfile?.role||state.session?.role;if(!["principal","accountant"].includes(role))return`${fxBack("Dashboard")}<div class="es-card p-6"><p class="es-empty">Result Templates Designer is restricted to Principal and Accountant accounts.</p></div>`;if(typeof window<"u"&&window.innerWidth<1024)return`<div class="space-y-4 animate-in">
      ${fxBack("Dashboard")}
      ${fxHero("Result Templates","Desktop / Laptop Only Designer Studio","monitor")}
      <section class="es-card p-6 text-center space-y-3">
        <div class="w-16 h-16 rounded-2xl bg-amber-50 text-amber-700 mx-auto flex items-center justify-center"><i data-lucide="laptop" class="w-8 h-8"></i></div>
        <h2 class="text-base font-extrabold text-slate-900">Available on Desktop / Laptop Only</h2>
        <p class="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">The Result Sheet Template Designer requires a desktop or laptop screen (at least 1024px wide). Please open this portal on a PC, laptop, or switch to Desktop Site to design custom report card templates.</p>
        <button type="button" onclick="navigatePortal('dashboard')" class="fx-btn">Back to Dashboard</button>
      </section>
    </div>`;const d=fxEnsureTemplateDraft(),cfg=d.config,savedList=extras.resultTemplates||[],activeId=extras.activeResultTemplateId||"default",swatches=["#0f766e","#1d4ed8","#7c3aed","#b91c1c","#0f172a","#b45309"];return`<div class="space-y-4 animate-in">
    <div class="flex flex-wrap items-center justify-between gap-2">
      ${fxBack("Dashboard")}
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" onclick="fxLoadDefaultResultTemplate()" class="es-chip bg-teal-50 text-teal-800 border-teal-200"><i data-lucide="sparkles" class="w-3.5 h-3.5 mr-1"></i>Default Template</button>
        <button type="button" onclick="fxActivateResultTemplate('default')" class="es-chip ${activeId==="default"?"es-chip--solid":""}">Use Default for Students</button>
        <button type="button" onclick="fxSaveResultTemplate(false)" class="es-chip"><i data-lucide="save" class="w-3.5 h-3.5 mr-1"></i>Save Draft</button>
        <button type="button" onclick="fxSaveResultTemplate(true)" class="fx-btn px-4"><i data-lucide="check-circle-2" class="w-4 h-4 mr-1.5"></i>Save &amp; Set Active</button>
      </div>
    </div>

    ${fxHero("Result Templates Designer","Design custom A4 marksheet templates for student PDF report cards (Desktop Studio)","file-badge")}

    <section class="es-card p-3 flex flex-wrap items-center gap-2">
      <span class="text-xs font-extrabold text-slate-500 mr-1">Saved Templates:</span>
      <button type="button" onclick="fxLoadSavedResultTemplate('default')" class="es-chip ${d.id?"":"es-chip--solid"}">Default Template ${activeId==="default"?"\u2605 Active":""}</button>
      ${savedList.map(tpl=>`<div class="inline-flex items-center gap-1 rounded-full border ${d.id===tpl.id?"border-teal-700 bg-teal-50":"border-slate-200 bg-white"} pl-3 pr-1 py-1 text-xs">
        <button type="button" onclick="fxLoadSavedResultTemplate('${h(tpl.id)}')" class="font-bold text-slate-800">${h(tpl.name)}${activeId===tpl.id?" \u2605 Active":""}</button>
        ${activeId!==tpl.id?`<button type="button" onclick="fxActivateResultTemplate('${h(tpl.id)}')" class="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold" title="Set Active">Set Active</button>`:""}
        <button type="button" onclick="fxDeleteResultTemplate('${h(tpl.id)}')" class="p-1 text-rose-600 hover:bg-rose-50 rounded-full" title="Delete Template"><i data-lucide="x" class="w-3 h-3"></i></button>
      </div>`).join("")}
      <button type="button" onclick="FX.rtDraft={id:'',name:'Custom Marksheet '+(${savedList.length}+1),config:fxDefaultResultTemplateConfig()};render()" class="es-chip ml-auto">+ New Blank</button>
    </section>

    <div class="grid grid-cols-12 gap-5 items-start">
      <section class="col-span-4 es-card p-4 space-y-4 max-h-[78vh] overflow-y-auto">
        <div>
          <label class="fx-label">Template Name
            <input id="fx-rt-name" type="text" maxlength="80" value="${h(d.name)}" oninput="if(FX.rtDraft)FX.rtDraft.name=this.value" class="fx-input mt-1">
          </label>
        </div>

        <div class="space-y-2 border-t border-slate-100 pt-3">
          <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Header &amp; Letterhead</h3>
          <label class="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" ${cfg.showLetterhead!==!1?"checked":""} onchange="fxSetRtField('showLetterhead',this.checked)"> Show School Letterhead at Top</label>
          <label class="fx-label">Report Title<input type="text" value="${h(cfg.headerTitle)}" oninput="fxSetRtField('headerTitle',this.value)" class="fx-input mt-1"></label>
          <label class="fx-label">Subtitle<input type="text" value="${h(cfg.subtitle||"")}" oninput="fxSetRtField('subtitle',this.value)" class="fx-input mt-1"></label>
          <label class="fx-label">Academic Session<input type="text" value="${h(cfg.academicSession||"2026-27")}" oninput="fxSetRtField('academicSession',this.value)" class="fx-input mt-1"></label>
        </div>

        <div class="space-y-2 border-t border-slate-100 pt-3">
          <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Theme, Border &amp; Watermark</h3>
          <div class="flex items-center gap-1.5 flex-wrap">
            ${swatches.map(c=>`<button type="button" onclick="fxSetRtField('accentColor','${c}');render()" class="w-7 h-7 rounded-full border-2 ${cfg.accentColor===c?"border-slate-900 scale-110":"border-white shadow"}" style="background:${c}" title="${c}"></button>`).join("")}
            <input type="color" value="${h(cfg.accentColor)}" onchange="fxSetRtField('accentColor',this.value);render()" class="w-8 h-7 rounded cursor-pointer border border-slate-200">
          </div>
          <div class="grid grid-cols-2 gap-2">
            <label class="fx-label">Border Style
              <select class="fx-input mt-1" onchange="fxSetRtField('borderStyle',this.value)">
                <option value="classic" ${cfg.borderStyle==="classic"?"selected":""}>Classic</option>
                <option value="double" ${cfg.borderStyle==="double"?"selected":""}>Double Frame</option>
                <option value="modern" ${cfg.borderStyle==="modern"?"selected":""}>Modern Top Bar</option>
                <option value="minimal" ${cfg.borderStyle==="minimal"?"selected":""}>Minimal</option>
              </select>
            </label>
            <label class="fx-label">Font Style
              <select class="fx-input mt-1" onchange="fxSetRtField('fontFamily',this.value)">
                <option value="helvetica" ${cfg.fontFamily==="helvetica"?"selected":""}>Clean Sans</option>
                <option value="times" ${cfg.fontFamily==="times"?"selected":""}>Classic Serif</option>
                <option value="courier" ${cfg.fontFamily==="courier"?"selected":""}>Monospace</option>
              </select>
            </label>
          </div>
          <label class="fx-label">Watermark Text (Optional)<input type="text" maxlength="60" value="${h(cfg.watermarkText||"")}" placeholder="e.g., OFFICIAL COPY" oninput="fxSetRtField('watermarkText',this.value)" class="fx-input mt-1"></label>
        </div>

        <div class="space-y-2 border-t border-slate-100 pt-3">
          <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Student Details &amp; Photo</h3>
          <div class="grid grid-cols-2 gap-2">
            <label class="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" ${cfg.showStudentPhoto!==!1?"checked":""} onchange="fxSetRtField('showStudentPhoto',this.checked)"> Show Student Photo</label>
            <select class="fx-input py-1 text-xs" onchange="fxSetRtField('photoPosition',this.value)">
              <option value="right" ${cfg.photoPosition!=="left"?"selected":""}>Photo on Right</option>
              <option value="left" ${cfg.photoPosition==="left"?"selected":""}>Photo on Left</option>
            </select>
          </div>
          <div class="grid grid-cols-2 gap-1.5 text-xs">
            <label class="flex items-center gap-1.5"><input type="checkbox" ${cfg.showFields?.name!==!1?"checked":""} onchange="fxSetRtField('showFields.name',this.checked)"> Student Name</label>
            <label class="flex items-center gap-1.5"><input type="checkbox" ${cfg.showFields?.rollNo!==!1?"checked":""} onchange="fxSetRtField('showFields.rollNo',this.checked)"> Roll Number</label>
            <label class="flex items-center gap-1.5"><input type="checkbox" ${cfg.showFields?.classSection!==!1?"checked":""} onchange="fxSetRtField('showFields.classSection',this.checked)"> Class &amp; Section</label>
            <label class="flex items-center gap-1.5"><input type="checkbox" ${cfg.showFields?.fatherName!==!1?"checked":""} onchange="fxSetRtField('showFields.fatherName',this.checked)"> Father&apos;s Name</label>
            <label class="flex items-center gap-1.5"><input type="checkbox" ${cfg.showFields?.admNo?"checked":""} onchange="fxSetRtField('showFields.admNo',this.checked)"> Admission No.</label>
            <label class="flex items-center gap-1.5"><input type="checkbox" ${cfg.showFields?.dob?"checked":""} onchange="fxSetRtField('showFields.dob',this.checked)"> Date of Birth</label>
          </div>
        </div>

        <div class="space-y-2 border-t border-slate-100 pt-3">
          <h3 class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Marks Container &amp; Signatures</h3>
          <div class="grid grid-cols-2 gap-1.5 text-xs">
            <label class="flex items-center gap-1.5"><input type="checkbox" ${cfg.showPercentage!==!1?"checked":""} onchange="fxSetRtField('showPercentage',this.checked)"> Show % Column</label>
            <label class="flex items-center gap-1.5"><input type="checkbox" ${cfg.showGrade!==!1?"checked":""} onchange="fxSetRtField('showGrade',this.checked)"> Show Grade</label>
            <label class="flex items-center gap-1.5"><input type="checkbox" ${cfg.showPassFail!==!1?"checked":""} onchange="fxSetRtField('showPassFail',this.checked)"> Pass / Fail Badge</label>
            <label class="flex items-center gap-1.5"><input type="checkbox" ${cfg.showRemarks!==!1?"checked":""} onchange="fxSetRtField('showRemarks',this.checked)"> Remarks Row</label>
            <label class="flex items-center gap-1.5"><input type="checkbox" ${cfg.showPrincipalSignature!==!1?"checked":""} onchange="fxSetRtField('showPrincipalSignature',this.checked)"> Principal Signature</label>
            <label class="flex items-center gap-1.5"><input type="checkbox" ${cfg.showTeacherSignature?"checked":""} onchange="fxSetRtField('showTeacherSignature',this.checked)"> Teacher Signature</label>
            <label class="flex items-center gap-1.5"><input type="checkbox" ${cfg.showParentSignature?"checked":""} onchange="fxSetRtField('showParentSignature',this.checked)"> Parent Signature</label>
          </div>
          <label class="fx-label">Passing Percentage (%)<input type="number" min="1" max="100" value="${cfg.passMarkPct||33}" oninput="fxSetRtField('passMarkPct',Number(this.value)||33)" class="fx-input mt-1"></label>
          <label class="fx-label">Footer Note<input type="text" maxlength="240" value="${h(cfg.footerNote||"")}" oninput="fxSetRtField('footerNote',this.value)" class="fx-input mt-1"></label>
        </div>
      </section>

      <section class="col-span-8 bg-slate-100/80 rounded-2xl border border-slate-200 p-6">
        <div class="flex items-center justify-between mb-3">
          <span class="text-xs font-extrabold text-slate-600 uppercase tracking-wider">Live A4 Report Card Preview</span>
          <button type="button" onclick="fxDownloadSampleResultPdf()" class="es-chip es-chip--solid"><i data-lucide="file-down" class="w-3.5 h-3.5 mr-1"></i>Download Sample PDF</button>
        </div>
        <div id="fx-rt-preview-host">${fxRenderResultSheetHtmlPreview(school,cfg)}</div>
      </section>
    </div>
  </div>`}function fxHexToRgb(hex){const clean=String(hex||"#0f766e").replace("#",""),full=clean.length===3?clean.split("").map(c=>c+c).join(""):clean.padEnd(6,"0").slice(0,6),n=parseInt(full,16);return[n>>16&255,n>>8&255,n&255]}async function fxGenerateResultPdfDoc({school,student,exam,subjects,config,remarks=""}){const pdfLib=await fxLoadJsPdf().catch(()=>null);if(!pdfLib)throw new Error("PDF generator is unavailable. Please reload the page.");const cfg={...fxDefaultResultTemplateConfig(),...config||{},showFields:{...fxDefaultResultTemplateConfig().showFields,...config?.showFields||{}}},assets=serviceData.receiptAssets||{},[letterhead,principalSig,stuPhoto]=await Promise.all([cfg.showLetterhead!==!1?fxReceiptImage(assets.letterheadUrl):Promise.resolve(null),cfg.showPrincipalSignature!==!1?fxReceiptImage(assets.principalSignatureUrl):Promise.resolve(null),cfg.showStudentPhoto!==!1&&student?.photoUrl?fxReceiptImage(student.photoUrl):Promise.resolve(null)]),doc=new pdfLib.jsPDF({unit:"pt",format:"a4"}),W=595,H=842,[ar,ag,ab]=fxHexToRgb(cfg.accentColor),font=["helvetica","times","courier"].includes(cfg.fontFamily)?cfg.fontFamily:"helvetica",put=(txt,x,y2,size=10,style="normal",opts=void 0)=>{doc.setFont(font,style),doc.setFontSize(size),doc.text(String(txt??""),x,y2,opts)};doc.setDrawColor(ar,ag,ab),cfg.borderStyle==="double"?(doc.setLineWidth(2),doc.rect(22,22,W-44,H-44),doc.setLineWidth(.8),doc.rect(28,28,W-56,H-56)):cfg.borderStyle==="modern"?(doc.setFillColor(ar,ag,ab),doc.rect(24,24,W-48,10,"F"),doc.setDrawColor(203,213,225),doc.setLineWidth(1),doc.rect(24,24,W-48,H-48)):cfg.borderStyle==="minimal"?(doc.setDrawColor(226,232,240),doc.setLineWidth(1),doc.rect(26,26,W-52,H-52)):(doc.setLineWidth(1.6),doc.rect(24,24,W-48,H-48));let y=42;cfg.showLetterhead!==!1&&(letterhead?(doc.addImage(letterhead.data,letterhead.format,42,y,511,78),y+=88):(doc.setFillColor(ar,ag,ab),doc.roundedRect(42,y,511,64,6,6,"F"),doc.setTextColor(255,255,255),put(school?.name||"School Name",W/2,y+30,18,"bold",{align:"center"}),put(school?.address||"Official Examination Report Card",W/2,y+48,9.5,"normal",{align:"center"}),y+=74)),doc.setFillColor(Math.min(255,ar+225),Math.min(255,ag+225),Math.min(255,ab+225)),doc.roundedRect(42,y,511,40,4,4,"F"),doc.setTextColor(ar,ag,ab),put(cfg.headerTitle||"PROGRESS REPORT CARD",W/2,y+17,13,"bold",{align:"center"}),doc.setTextColor(71,85,105);const subLine=[exam?.title||"",cfg.academicSession?`Session ${cfg.academicSession}`:"",exam?.date||""].filter(Boolean).join("  \u2022  ");put(subLine||cfg.subtitle||"",W/2,y+32,9,"normal",{align:"center"}),y+=52;const cls=getSchoolClasses(school?.id).find(c=>c.id===student?.classId),classSection=cls?`${cls.name} ${cls.section||""}`.trim():student?.studentClass||"\u2014",f=cfg.showFields||{},infoRows=[f.name!==!1?["Student Name",student?.name||"\u2014"]:null,f.rollNo!==!1?["Roll Number",student?.rollNo||"\u2014"]:null,f.classSection!==!1?["Class & Section",classSection]:null,f.fatherName!==!1?["Father's Name",student?.fatherName||"\u2014"]:null,f.admNo?["Admission No.",student?.adm||"\u2014"]:null,f.dob?["Date of Birth",student?.dob||"\u2014"]:null].filter(Boolean),boxH=Math.max(96,Math.ceil(infoRows.length/2)*24+22);doc.setDrawColor(203,213,225),doc.setFillColor(248,250,252),doc.roundedRect(42,y,511,boxH,6,6,"FD");const photoW=74,photoH=86,photoOnLeft=cfg.photoPosition==="left",photoX=photoOnLeft?54:553-photoW-12,detailsStartX=cfg.showStudentPhoto!==!1&&photoOnLeft?54+photoW+18:56,detailsColGap=cfg.showStudentPhoto!==!1?205:245;if(cfg.showStudentPhoto!==!1){const photoY=y+(boxH-photoH)/2;doc.setDrawColor(ar,ag,ab),doc.setLineWidth(1),doc.rect(photoX,photoY,photoW,photoH),stuPhoto?doc.addImage(stuPhoto.data,stuPhoto.format,photoX+1,photoY+1,photoW-2,photoH-2):(doc.setTextColor(148,163,184),put("PHOTO",photoX+photoW/2,photoY+photoH/2+3,9,"bold",{align:"center"}))}infoRows.forEach(([label,val],idx)=>{const col=idx%2,row=Math.floor(idx/2),rx=detailsStartX+col*detailsColGap,ry=y+24+row*24;doc.setTextColor(100,116,139),put(`${label}:`,rx,ry,8.5,"bold"),doc.setTextColor(15,23,42),put(String(val).slice(0,26),rx,ry+11,10,"bold")}),y+=boxH+18;const rows=Array.isArray(subjects)?subjects:[];doc.setFillColor(ar,ag,ab),doc.rect(42,y,511,24,"F"),doc.setTextColor(255,255,255),put("#",52,y+16,9,"bold"),put("Subject",82,y+16,9,"bold"),put("Max Marks",330,y+16,9,"bold",{align:"center"}),put("Obtained",405,y+16,9,"bold",{align:"center"}),cfg.showPercentage!==!1&&put("%",468,y+16,9,"bold",{align:"center"}),cfg.showGrade!==!1&&put("Grade",522,y+16,9,"bold",{align:"center"}),y+=24;let totalMax=0,totalObt=0;doc.setDrawColor(226,232,240),doc.setLineWidth(.7),rows.forEach((sub,idx)=>{const maxM=Number(sub.max||0),obtM=Number(sub.obtained||0);totalMax+=maxM,totalObt+=obtM;const p=maxM?Math.round(obtM/maxM*100):0;idx%2===1&&(doc.setFillColor(248,250,252),doc.rect(42,y,511,22,"F")),doc.rect(42,y,511,22,"S"),doc.setTextColor(71,85,105),put(String(idx+1),52,y+15,9),doc.setTextColor(15,23,42),put(String(sub.name||"").slice(0,34),82,y+15,9.5,"bold"),put(String(maxM),330,y+15,9.5,"normal",{align:"center"}),put(String(obtM),405,y+15,9.5,"bold",{align:"center"}),cfg.showPercentage!==!1&&put(`${p}%`,468,y+15,9,"normal",{align:"center"}),cfg.showGrade!==!1&&put(fxResultGrade(p),522,y+15,9,"bold",{align:"center"}),y+=22});const overallPct=totalMax?(totalObt/totalMax*100).toFixed(1):"0.0",passed=Number(overallPct)>=(cfg.passMarkPct||33);if(doc.setFillColor(241,245,249),doc.rect(42,y,511,26,"FD"),doc.setTextColor(15,23,42),put("GRAND TOTAL",82,y+17,10,"bold"),put(String(totalMax),330,y+17,10,"bold",{align:"center"}),put(String(totalObt),405,y+17,10,"bold",{align:"center"}),cfg.showPercentage!==!1&&put(`${overallPct}%`,468,y+17,10,"bold",{align:"center"}),cfg.showGrade!==!1&&put(fxResultGrade(Number(overallPct)),522,y+17,10,"bold",{align:"center"}),y+=38,(cfg.showPassFail!==!1||cfg.showRemarks!==!1)&&(doc.setFillColor(248,250,252),doc.setDrawColor(203,213,225),doc.roundedRect(42,y,511,32,4,4,"FD"),cfg.showPassFail!==!1&&(doc.setTextColor(passed?5:190,passed?122:18,passed?85:60),put(`RESULT: ${passed?"PASSED":"NEEDS IMPROVEMENT"}`,56,y+20,10,"bold")),cfg.showRemarks!==!1&&!remarks)){const remark=Number(overallPct)>=85?"Outstanding Performance":Number(overallPct)>=70?"Very Good Performance":passed?"Good Effort":"Needs Additional Focus";doc.setTextColor(51,65,85),put(`Remarks: ${remark}`,540,y+20,9.5,"bold",{align:"right"})}if(y+=44,cfg.showRemarks!==!1&&remarks){const remarkLines=doc.splitTextToSize(String(remarks),470).slice(0,4),remarkBoxH=34+remarkLines.length*13;doc.setFillColor(255,251,235),doc.setDrawColor(253,230,138),doc.roundedRect(42,y,511,remarkBoxH,4,4,"FD"),doc.setTextColor(ar,ag,ab),put("TEACHER REMARKS",56,y+15,8.5,"bold"),doc.setTextColor(51,65,85),remarkLines.forEach((line,idx)=>put(line,56,y+30+idx*13,9.5,"normal")),y+=remarkBoxH+8}const sigY=Math.max(y+115,735);return doc.setDrawColor(100,116,139),doc.setLineWidth(.8),doc.setTextColor(30,41,59),cfg.showTeacherSignature&&(doc.line(54,sigY,174,sigY),put("Class Teacher",114,sigY+14,9,"bold",{align:"center"})),cfg.showParentSignature&&(doc.line(234,sigY,354,sigY),put("Parent / Guardian",294,sigY+14,9,"bold",{align:"center"})),cfg.showPrincipalSignature!==!1&&(principalSig&&doc.addImage(principalSig.data,principalSig.format,425,sigY-42,110,36),doc.line(415,sigY,545,sigY),put("Principal Signature",480,sigY+14,9.5,"bold",{align:"center"})),cfg.footerNote&&(doc.setTextColor(148,163,184),put(cfg.footerNote,W/2,804,8,"normal",{align:"center"})),doc}async function fxDownloadStudentResultPdf(index){const entry=FX.studentResults&&FX.studentResults[index],student=FX.studentResultsOwner||fxStudentOf(state.session?.inspectedStudentAdm||state.session?.userId);if(!entry||!student){showToast("Result data not available.","error");return}showToast("Preparing official PDF report card...","success","result-pdf");try{const activeTpl=fxGetActiveResultTemplate(),doc=await fxGenerateResultPdfDoc({school:getCurrentSchool(),student,exam:entry.exam,subjects:entry.subjects,remarks:entry.remarks||"",config:activeTpl.config}),safeTitle=String(entry.exam?.title||"result").replace(/[^a-z0-9]+/gi,"-").toLowerCase();doc.save(`${safeTitle}-${student.adm||"student"}.pdf`),showToast("Result PDF downloaded!","success","result-pdf")}catch(err){showToast(err.message||"Unable to generate Result PDF.","error","result-pdf")}}async function fxDownloadSampleResultPdf(){const d=fxEnsureTemplateDraft();showToast("Generating sample PDF...","success","result-pdf");try{(await fxGenerateResultPdfDoc({school:getCurrentSchool(),student:{name:"Aarav Sharma",rollNo:"12",adm:"2001",studentClass:"Class 10 - A",fatherName:"Rajesh Sharma",dob:"14-05-2011"},exam:{title:"Mid-Term Examination",date:toLocalDateStr()},subjects:[{name:"English",max:100,obtained:88},{name:"Mathematics",max:100,obtained:94},{name:"Science",max:100,obtained:85},{name:"Social Studies",max:100,obtained:81},{name:"Computer Science",max:100,obtained:92}],config:d.config})).save("sample-result-template.pdf"),showToast("Sample Result PDF downloaded!","success","result-pdf")}catch(err){showToast(err.message||"Unable to generate sample PDF.","error","result-pdf")}}FX.p2a=FX.p2a||{step:"capture",defaultClassId:"",previewDataUrl:"",analyzing:!1,saving:!1,error:"",extracted:null,result:null,draft:null};function renderQuickAddP2AView(school,roleLabel){const classes=getSchoolClasses(school.id);return`<div class="space-y-4 animate-in">
    ${fxBack(roleLabel==="accountant"?"Accountant Dashboard":"Principal Dashboard")}
    ${fxHero("Quick Add (P2A)","Snap or upload a photo of a student form, ID card, or admission register to extract details automatically.","camera")}
    <section class="es-card p-5 space-y-4">
      <div class="flex items-start gap-3">
        <span class="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
          <i data-lucide="scan-text" class="w-5 h-5"></i>
        </span>
        <div class="min-w-0 flex-1">
          <h2 class="text-sm font-extrabold text-slate-900">Photo-to-Admission Enrollment</h2>
          <p class="text-xs text-slate-600 mt-1">AI reads the photo, identifies the student&apos;s <strong>Name</strong> and <strong>Class</strong> (compulsory) along with father/mother names, mobile, DOB, address, roll/admission number, and opens a review popup before adding.</p>
        </div>
      </div>
      <div class="flex flex-wrap gap-2.5">
        <button type="button" onclick="fxOpenP2AModal()" class="fx-btn flex items-center gap-2">
          <i data-lucide="camera" class="w-4 h-4"></i> Open Quick Add (P2A) Camera / Upload
        </button>
        <button type="button" onclick="fxOpenP2AManualDraft()" class="fx-btn fx-btn--ghost flex items-center gap-2">
          <i data-lucide="file-pen-line" class="w-4 h-4"></i> Open Blank Student Form
        </button>
      </div>
      ${classes.length?`<div class="pt-2 border-t border-slate-100">
        <p class="text-[11px] font-bold text-slate-500 mb-2">Or scan directly into a pre-selected class (${classes.length} classes):</p>
        <div class="flex flex-wrap gap-1.5">
          ${classes.map(c=>`<button type="button" onclick="fxOpenP2AModal('${h(c.id)}')" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-xs font-bold text-slate-700 transition">${h(c.name)}${c.section?` (${h(c.section)})`:""}</button>`).join("")}
        </div>
      </div>`:'<p class="text-xs text-amber-700 bg-amber-50 rounded-xl p-3 font-semibold">Create at least one class under Classes &amp; Students before enrolling students.</p>'}
    </section>
  </div>`}function fxResetP2AState(defaultClassId=""){FX.p2a={step:"capture",defaultClassId:defaultClassId||"",previewDataUrl:"",analyzing:!1,saving:!1,error:"",extracted:null,result:null,draft:null}}function fxOpenP2AModal(defaultClassId=""){const school=getCurrentSchool();if(!(school?getSchoolClasses(school.id):[]).length){showToast("Please create a class first in Classes & Students.","error");return}fxResetP2AState(defaultClassId),openModal(`<div id="fx-p2a-modal-body" class="flex flex-col max-h-[90vh]">${fxBuildP2AModalHtml()}</div>`),typeof lucide<"u"&&lucide.createIcons&&lucide.createIcons()}function fxOpenP2AManualDraft(defaultClassId=""){const school=getCurrentSchool(),classes=school?getSchoolClasses(school.id):[];if(!classes.length){showToast("Please create a class first in Classes & Students.","error");return}const targetId=defaultClassId||FX.p2a?.defaultClassId||classes[0].id,clsStudents=getSchoolStudents(school.id).filter(s=>s.classId===targetId);FX.p2a={...FX.p2a||{},step:"review",defaultClassId:targetId,analyzing:!1,saving:!1,error:"",result:null,extracted:FX.p2a?.extracted||{confidenceNote:"Fill or verify Student Name and Class below to enroll directly."},draft:{name:"",classId:targetId,adm:String(Math.floor(1e4+Math.random()*89999)),rollNo:String(clsStudents.length+1).padStart(2,"0"),password:Math.random().toString(36).replace(/[^a-z0-9]/gi,"").slice(0,8)||"Pass1234",fatherName:"",motherName:"",gender:"",bloodGroup:"",dob:"",doj:getLiveTimeInfo().dateStr,phone:"",email:"",address:"",vanAssigned:"",photoUrl:""}},document.getElementById("fx-p2a-modal-body")?fxRefreshP2AModal():(openModal(`<div id="fx-p2a-modal-body" class="flex flex-col max-h-[90vh]">${fxBuildP2AModalHtml()}</div>`),typeof lucide<"u"&&lucide.createIcons&&lucide.createIcons())}function fxRefreshP2AModal(){const el=document.getElementById("fx-p2a-modal-body");el&&(el.innerHTML=fxBuildP2AModalHtml(),typeof lucide<"u"&&lucide.createIcons&&lucide.createIcons())}async function fxCompressP2AImage(file){const readDataUrl=f=>new Promise((resolve,reject)=>{const r=new FileReader;r.onload=()=>resolve(String(r.result||"")),r.onerror=()=>reject(new Error("Unable to read image.")),r.readAsDataURL(f)});if(typeof document>"u"||!file.type.startsWith("image/"))return{blob:file,previewUrl:""};const objectUrl=URL.createObjectURL(file);try{const img=await new Promise((resolve,reject)=>{const i=new Image;i.onload=()=>resolve(i),i.onerror=()=>reject(new Error("Unsupported image format. Please choose a PNG or JPG photo.")),i.src=objectUrl}),maxSide=1600;let w=img.naturalWidth||img.width||1e3,hImg=img.naturalHeight||img.height||1e3;if(w>maxSide||hImg>maxSide){const scale=maxSide/Math.max(w,hImg);w=Math.round(w*scale),hImg=Math.round(hImg*scale)}const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");let previewUrl="";const attempts=[{scale:1,quality:.84},{scale:.8,quality:.74},{scale:.62,quality:.64}];for(const att of attempts){const cw=Math.max(200,Math.round(w*att.scale)),ch=Math.max(200,Math.round(hImg*att.scale));canvas.width=cw,canvas.height=ch,ctx.fillStyle="#ffffff",ctx.fillRect(0,0,cw,ch),ctx.drawImage(img,0,0,cw,ch),previewUrl||(previewUrl=canvas.toDataURL("image/jpeg",.82));const blob=await new Promise(resolve=>canvas.toBlob(b=>resolve(b),"image/jpeg",att.quality));if(blob&&blob.size>0&&blob.size<=900*1024)return{blob:new File([blob],"student-p2a.jpg",{type:"image/jpeg"}),previewUrl}}const lastBlob=await new Promise(resolve=>canvas.toBlob(b=>resolve(b),"image/jpeg",.55));if(lastBlob&&lastBlob.size>0&&lastBlob.size<=980*1024)return{blob:new File([lastBlob],"student-p2a.jpg",{type:"image/jpeg"}),previewUrl};const fallbackUrl=await readDataUrl(file);return{blob:file,previewUrl:previewUrl||fallbackUrl}}finally{URL.revokeObjectURL(objectUrl)}}function fxP2ATextOnly(value,max=140){return String(value??"").normalize("NFKC").replace(/[^\p{L}\p{M}]+/gu," ").replace(/\s+/g," ").trim().slice(0,max)}function fxP2AMixedOnly(value,max=140){return String(value??"").normalize("NFKC").replace(/[^\p{L}\p{M}\p{N}\s/-]+/gu," ").replace(/\s+/g," ").trim().slice(0,max)}function fxP2AAddressOnly(value,max=320){return String(value??"").normalize("NFKC").replace(/[^\p{L}\p{M}\p{N}\s,./-]+/gu," ").replace(/\s+/g," ").replace(/\s*,\s*/g,", ").replace(/^[\s,./-]+|[\s,./-]+$/g,"").slice(0,max)}async function fxHandleP2APhoto(event){const file=event?.target?.files?.[0];if(file){FX.p2a.analyzing=!0,FX.p2a.error="",FX.p2a.step="capture",fxRefreshP2AModal();try{const{blob,previewUrl}=await fxCompressP2AImage(file);FX.p2a.previewDataUrl=previewUrl,fxRefreshP2AModal();const fd=new FormData;fd.append("photo",blob),FX.p2a.defaultClassId&&fd.append("defaultClassId",FX.p2a.defaultClassId);const res=await fetch("/api/portal-p2a",{method:"POST",body:fd}),data=await res.json().catch(()=>({}));if(!res.ok||!data?.extracted)throw new Error(data?.error||"Could not extract student details from photo.");const ex=data.extracted;FX.p2a.analyzing=!1,FX.p2a.extracted=ex,FX.p2a.step="review",FX.p2a.error="",FX.p2a.draft={name:fxP2ATextOnly(ex.name),classId:ex.matchedClassId||FX.p2a.defaultClassId||"",adm:fxP2AMixedOnly(ex.adm||data.suggestedAdm||"",60).replace(/\s+/g,""),rollNo:fxP2AMixedOnly(ex.rollNo||data.suggestedRollNo||"",40).replace(/\s+/g,""),password:data.suggestedPassword||"Pass1234",fatherName:fxP2ATextOnly(ex.fatherName),motherName:fxP2ATextOnly(ex.motherName),gender:ex.gender||"",bloodGroup:String(ex.bloodGroup||"").replace(/[^A-Za-z+-]/g,"").toUpperCase().slice(0,4),dob:ex.dob||"",doj:ex.doj||data.today||getLiveTimeInfo().dateStr,phone:String(ex.phone||"").replace(/\D/g,"").slice(0,15),email:ex.email||"",address:fxP2AAddressOnly(ex.address||""),vanAssigned:fxP2AMixedOnly(ex.vanAssigned||""),photoUrl:""};const draft=FX.p2a.draft;(!draft.name||!draft.classId)&&(FX.p2a.error=!draft.name&&!draft.classId?"Student Name and Class are compulsory \u2014 fill both below.":draft.name?"Class is compulsory \u2014 select it below.":"Student Name is compulsory \u2014 fill it below.")}catch(err){FX.p2a.analyzing=!1,FX.p2a.error=err?.message||"Unable to analyze the uploaded photo."}fxRefreshP2AModal()}}function fxWhatsAppNumber(phone){const digits=String(phone||"").replace(/\D/g,"");return digits.length===10?`91${digits}`:digits.length>=11&&digits.length<=15?digits:""}function fxWhatsAppShareUrl(phone,message){return`https://wa.me/${fxWhatsAppNumber(phone)}?text=${encodeURIComponent(String(message||""))}`}function fxBuildEnrollmentMessage(info){const schoolName=info.schoolName||"School",portalUrl=info.portalUrl||`${location.origin}/`;return[`*${schoolName}*`,"Greetings!","","Your student has been successfully enrolled.","","*Details:-*",`Student :- ${info.name||""}`,`F'Name :- ${info.fatherName||"-"}`,`Roll :- ${info.rollNo||"-"}`,`Admn :- ${info.adm||""}`,`Pass :- ${info.password||""}`,"",`Portal :- ${portalUrl}`].join(`
`)}function fxUpdateEnrollmentWhatsAppLink(value){const link=document.getElementById("fx-enroll-wa-send");link&&link.setAttribute("href",fxWhatsAppShareUrl(link.dataset.phone||"",value))}function fxCopyEnrollmentMessage(){const textarea=document.getElementById("fx-enroll-wa-message");textarea&&typeof fxCopyText=="function"&&fxCopyText(textarea.value,"WhatsApp message copied.")}function fxOpenEnrollmentWhatsAppModal(info){const message=fxBuildEnrollmentMessage(info),waPhone=fxWhatsAppNumber(info.phone),waUrl=fxWhatsAppShareUrl(info.phone,message);openModal(`<div class="flex flex-col flex-1 min-h-0">
    <div class="px-5 py-4 border-b border-[color:var(--es-line)] flex items-start justify-between gap-2 shrink-0">
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-9 h-9 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0"><i data-lucide="message-circle" class="w-4 h-4" aria-hidden="true"></i></span>
        <div class="min-w-0">
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">Student enrolled</span>
          <h3 class="text-sm font-extrabold text-slate-900 truncate">Send WhatsApp message</h3>
          <p class="text-[11px] text-[color:var(--es-ink-soft)] mt-0.5 truncate">${h(info.name||"")}${info.className?` &bull; ${h(info.className)}`:""} &bull; Adm ${h(info.adm||"")}</p>
        </div>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600 shrink-0" aria-label="Close"><i data-lucide="x" class="w-4 h-4" aria-hidden="true"></i></button>
    </div>
    <div class="p-4 sm:p-5 space-y-2.5 overflow-y-auto min-h-0 flex-1">
      <label for="fx-enroll-wa-message" class="fx-label">Message (editable)</label>
      <textarea id="fx-enroll-wa-message" rows="11" oninput="fxUpdateEnrollmentWhatsAppLink(this.value)" class="fx-input font-medium leading-relaxed">${h(message)}</textarea>
      <p class="text-[11px] leading-relaxed text-[color:var(--es-ink-soft)]">Edit any detail above before sending. The WhatsApp button opens WhatsApp with this exact message pre-filled${waPhone?` for +${h(waPhone)}`:""}.</p>
    </div>
    <div class="px-4 sm:px-5 py-3.5 border-t border-[color:var(--es-line)] flex flex-wrap items-center gap-2 shrink-0">
      <a id="fx-enroll-wa-send" data-phone="${h(waPhone)}" href="${h(waUrl)}" target="_blank" rel="noopener noreferrer" class="flex-1 min-w-[170px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition"><i data-lucide="message-circle" class="w-4 h-4" aria-hidden="true"></i>Send on WhatsApp</a>
      <button type="button" onclick="fxCopyEnrollmentMessage()" class="es-chip">Copy message</button>
      <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost">Done</button>
    </div>
  </div>`,!0),typeof lucide<"u"&&lucide.createIcons&&lucide.createIcons()}async function fxCommitP2AStudent(event){if(event.preventDefault(),FX.p2a.saving)return;const g=id=>document.getElementById(id)?.value?.trim()||"",name=fxP2ATextOnly(g("p2a-name")),classId=document.getElementById("p2a-classId")?.value||"",adm=g("p2a-adm"),password=g("p2a-password");if(!name){FX.p2a.error="Student Name is compulsory.",fxRefreshP2AModal();return}if(!classId){FX.p2a.error="Please select a Class \u2014 Class is compulsory.",fxRefreshP2AModal();return}if(password&&password.length<4){FX.p2a.error="Password must be at least 4 characters.",fxRefreshP2AModal();return}const phone=g("p2a-phone").replace(/\D/g,""),email=g("p2a-email").toLowerCase();if(phone&&!/^\d{7,15}$/.test(phone)){FX.p2a.error="Phone number must contain only numbers (7\u201315 digits).",fxRefreshP2AModal();return}if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)){FX.p2a.error="Please enter a valid email address.",fxRefreshP2AModal();return}const payload={action:"commit",name,classId,adm:fxP2AMixedOnly(adm,60).replace(/\s+/g,""),rollNo:fxP2AMixedOnly(g("p2a-rollNo"),40).replace(/\s+/g,""),password,fatherName:fxP2ATextOnly(g("p2a-fatherName")),motherName:fxP2ATextOnly(g("p2a-motherName")),gender:document.getElementById("p2a-gender")?.value||"",bloodGroup:g("p2a-bloodGroup").replace(/[^A-Za-z+-]/g,"").toUpperCase(),dob:g("p2a-dob"),doj:g("p2a-doj"),phone,email,address:fxP2AAddressOnly(g("p2a-address")),vanAssigned:fxP2AMixedOnly(g("p2a-vanAssigned")),photoUrl:g("p2a-photoUrl")};FX.p2a.draft={...FX.p2a.draft||{},...payload},FX.p2a.saving=!0,FX.p2a.error="",fxRefreshP2AModal();try{const res=await fetch("/api/portal-p2a",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}),data=await res.json().catch(()=>({}));if(!res.ok||!data?.added)throw new Error(data?.error||"Unable to enroll student.");FX.p2a.saving=!1,FX.p2a.step="done",FX.p2a.result=data,showToast(`Enrolled ${data.student?.name||name} into ${data.className}!`,"success","student-add"),fxOpenEnrollmentWhatsAppModal({name:data.student?.name||name,fatherName:payload.fatherName||data.student?.fatherName||"",rollNo:payload.rollNo||data.student?.rollNo||"",adm:data.adm||data.student?.adm||payload.adm||"",password:data.password||password,className:data.className||"",phone:payload.phone||data.student?.phone||"",schoolName:getCurrentSchool()?.name||"",portalUrl:`${window.location.origin}/`}),(async()=>{try{const dataRes=await fetch("/api/portal-data",{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null);dataRes?.data&&(state.db=dataRes.data),render(!0,!0)}catch{}try{await Promise.all([typeof loadExtras=="function"?loadExtras().catch(()=>null):Promise.resolve(null),typeof _fxLoadServices=="function"?_fxLoadServices(!0).catch(()=>null):Promise.resolve(null)]),render(!0,!0)}catch{}})();return}catch(err){FX.p2a.saving=!1,FX.p2a.error=err?.message||"Unable to save student."}fxRefreshP2AModal()}function fxBuildP2AModalHtml(){const m=FX.p2a||{},school=getCurrentSchool(),classes=school?getSchoolClasses(school.id):[],drivers=Array.isArray(extras?.drivers)?extras.drivers:[],header=`
    <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-9 h-9 rounded-2xl bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
          <i data-lucide="camera" class="w-4 h-4"></i>
        </span>
        <div class="min-w-0">
          <span class="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">Photo to Add (P2A)</span>
          <h3 class="text-sm font-extrabold text-slate-900 truncate">${m.step==="review"?"Verify &amp; Submit Student Details":m.step==="done"?"Student Enrolled Successfully":"Quick Add Student from Photo"}</h3>
        </div>
      </div>
      <button type="button" onclick="closeModal()" class="p-2 rounded-xl bg-slate-100 text-slate-600 shrink-0" aria-label="Close"><i data-lucide="x" class="w-4 h-4"></i></button>
    </div>`;if(m.step==="done"&&m.result){const r=m.result;return`${header}
      <div class="p-5 space-y-4 overflow-y-auto no-scrollbar">
        <div class="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm font-extrabold text-emerald-950">${h(r.student?.name||"")}</span>
            <span class="es-badge">${h(r.className||"")}</span>
          </div>
          <p class="text-xs text-emerald-900">Admission No.: <strong class="font-mono">${h(r.adm||"")}</strong> &bull; Password: <strong class="font-mono">${h(r.password||"")}</strong></p>
          <p class="text-[11px] text-emerald-800">Class teacher notified automatically and class fees synced.</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" onclick="fxCopyText(decodeURIComponent('${encodeURIComponent(String(r.message||""))}'), 'Student credentials copied.')" class="fx-btn fx-btn--ghost flex-1">Copy Credentials</button>
          ${r.whatsappUrl?`<a href="${h(r.whatsappUrl)}" target="_blank" rel="noopener noreferrer" class="fx-btn flex-1 text-center">Share on WhatsApp</a>`:""}
        </div>
      </div>
      <div class="px-5 py-3.5 border-t border-slate-100 flex items-center gap-2 shrink-0">
        <button type="button" onclick="closeModal()" class="fx-btn fx-btn--ghost flex-1">Done</button>
        <button type="button" onclick="fxOpenP2AModal('${h(r.classId||m.defaultClassId||"")}')" class="fx-btn flex-1">Scan Another (P2A)</button>
      </div>`}if(m.step==="review"&&m.draft){const d=m.draft,ex=m.extracted||{},detectedClsText=ex.extractedClassName?`${ex.extractedClassName}${ex.extractedSection?` (${ex.extractedSection})`:""}`:"";return`${header}
      <form onsubmit="fxCommitP2AStudent(event)" class="flex flex-col flex-1 min-h-0">
        <div class="p-4 sm:p-5 space-y-3 overflow-y-auto no-scrollbar flex-1">
          ${m.error?`<div class="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">${h(m.error)}</div>`:""}
          <div class="flex items-center gap-3 rounded-2xl bg-indigo-50/70 border border-indigo-200/80 p-3">
            ${m.previewDataUrl?`<img src="${h(m.previewDataUrl)}" alt="Scanned form" class="w-16 h-16 rounded-xl object-cover border border-white shadow-sm shrink-0">`:'<div class="w-12 h-12 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0"><i data-lucide="file-text" class="w-5 h-5"></i></div>'}
            <div class="min-w-0 flex-1">
              <p class="text-[11px] font-extrabold text-indigo-900">Scanned Form Preview</p>
              <p class="text-[11px] text-indigo-800 mt-0.5 leading-snug">${h(ex.confidenceNote||"Review or edit the extracted details below and submit directly.")}</p>
              ${detectedClsText?`<p class="text-[10.5px] font-bold text-indigo-700 mt-1">Detected Class on Photo: <span class="underline">${h(detectedClsText)}</span></p>`:""}
              ${ex.rawText?`<details class="mt-1.5"><summary class="text-[10.5px] font-bold text-indigo-700 cursor-pointer select-none">View scanned text</summary><pre class="mt-1 p-2 rounded-lg bg-white/80 border border-indigo-100 text-[10px] text-slate-700 whitespace-pre-wrap max-h-24 overflow-y-auto font-mono">${h(ex.rawText)}</pre></details>`:""}
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label class="fx-label" for="p2a-name">Student Full Name *</label>
              <input id="p2a-name" type="text" required maxlength="140" value="${h(d.name||"")}" placeholder="Compulsory \u2014 student full name" class="fx-input font-bold">
            </div>
            <div>
              <label class="fx-label" for="p2a-classId">Target Class *</label>
              <select id="p2a-classId" required class="fx-input font-bold bg-white">
                <option value="">Select class...</option>
                ${classes.map(c=>`<option value="${h(c.id)}" ${d.classId===c.id?"selected":""}>${h(c.name)}${c.section?` (${h(c.section)})`:""}</option>`).join("")}
              </select>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2">
            <div>
              <label class="fx-label" for="p2a-adm">Admission No.</label>
              <input id="p2a-adm" type="text" maxlength="60" value="${h(d.adm||"")}" placeholder="Auto if blank" class="fx-input font-mono font-bold">
            </div>
            <div>
              <label class="fx-label" for="p2a-rollNo">Roll No.</label>
              <input id="p2a-rollNo" type="text" maxlength="40" value="${h(d.rollNo||"")}" placeholder="e.g. 01" class="fx-input font-mono">
            </div>
            <div>
              <label class="fx-label" for="p2a-password">Password</label>
              <input id="p2a-password" type="text" minlength="4" maxlength="100" value="${h(d.password||"")}" placeholder="Min 4 chars" class="fx-input font-mono">
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label class="fx-label" for="p2a-fatherName">Father&apos;s Name</label>
              <input id="p2a-fatherName" type="text" maxlength="140" value="${h(d.fatherName||"")}" placeholder="Extracted father's name" class="fx-input">
            </div>
            <div>
              <label class="fx-label" for="p2a-motherName">Mother&apos;s Name</label>
              <input id="p2a-motherName" type="text" maxlength="140" value="${h(d.motherName||"")}" placeholder="Extracted mother's name" class="fx-input">
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <label class="fx-label" for="p2a-gender">Gender</label>
              <select id="p2a-gender" class="fx-input bg-white">
                <option value="" ${d.gender?"":"selected"}>Optional</option>
                <option value="male" ${d.gender==="male"?"selected":""}>Male</option>
                <option value="female" ${d.gender==="female"?"selected":""}>Female</option>
                <option value="other" ${d.gender==="other"?"selected":""}>Other</option>
              </select>
            </div>
            <div>
              <label class="fx-label" for="p2a-bloodGroup">Blood Group</label>
              <input id="p2a-bloodGroup" type="text" maxlength="20" value="${h(d.bloodGroup||"")}" placeholder="e.g. O+" class="fx-input">
            </div>
            <div>
              <label class="fx-label" for="p2a-dob">Date of Birth</label>
              <input id="p2a-dob" type="date" value="${h(d.dob||"")}" class="fx-input">
            </div>
            <div>
              <label class="fx-label" for="p2a-doj">Date of Joining</label>
              <input id="p2a-doj" type="date" value="${h(d.doj||getLiveTimeInfo().dateStr)}" class="fx-input">
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label class="fx-label" for="p2a-phone">Phone Number</label>
              <input id="p2a-phone" type="tel" inputmode="numeric" maxlength="15" pattern="[0-9]{7,15}" value="${h(String(d.phone||"").replace(/\D/g,""))}" placeholder="9876543210" class="fx-input">
            </div>
            <div>
              <label class="fx-label" for="p2a-email">Email Address</label>
              <input id="p2a-email" type="email" maxlength="160" value="${h(d.email||"")}" placeholder="student@school.edu.in" class="fx-input">
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label class="fx-label" for="p2a-address">Residential Address</label>
              <textarea id="p2a-address" rows="2" maxlength="320" placeholder="Extracted home address" class="fx-input">${h(d.address||"")}</textarea>
            </div>
            <div>
              <label class="fx-label" for="p2a-vanAssigned">Van / Transport</label>
              <input id="p2a-vanAssigned" list="p2a-vans-list" type="text" maxlength="140" value="${h(d.vanAssigned||"")}" placeholder="Optional transport route" class="fx-input">
              <datalist id="p2a-vans-list">
                ${drivers.map(dr=>`<option value="${h(dr.vanName||dr.vehicle||dr.name)}">${h(dr.name)}</option>`).join("")}
              </datalist>
              <label class="fx-label mt-2" for="p2a-photoUrl">Student Portrait URL (optional)</label>
              <input id="p2a-photoUrl" type="text" maxlength="350" value="${h(d.photoUrl||"")}" placeholder="https://... (optional)" class="fx-input">
            </div>
          </div>
        </div>

        <div class="px-4 sm:px-5 py-3.5 border-t border-slate-100 flex items-center gap-2 shrink-0 bg-white rounded-b-3xl">
          <button type="button" onclick="FX.p2a.step='capture';FX.p2a.error='';fxRefreshP2AModal()" class="fx-btn fx-btn--ghost">Retake Photo</button>
          <button type="submit" ${m.saving?"disabled":""} class="fx-btn flex-1 ${m.saving?"opacity-60 cursor-not-allowed":""}">
            ${m.saving?"Adding Student...":"Confirm & Add Student"}
          </button>
        </div>
      </form>`}return`${header}
    <div class="p-5 space-y-4 overflow-y-auto no-scrollbar">
      ${m.error?`<div class="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-700">${h(m.error)}</div>`:""}
      ${m.analyzing?`
        <div class="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-6 text-center space-y-3">
          ${m.previewDataUrl?`<img src="${h(m.previewDataUrl)}" alt="Capturing student photo" class="w-32 h-32 mx-auto rounded-2xl object-cover border-2 border-white shadow">`:""}
          <div class="inline-flex items-center gap-2 text-xs font-extrabold text-indigo-800">
            <span class="w-4 h-4 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin"></span>
            Analyzing photo &amp; extracting student details...
          </div>
          <p class="text-[11px] text-indigo-700">Matching class, student name, guardian details, phone, and address.</p>
        </div>
      `:`
        <div class="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-5 text-center space-y-3">
          ${m.previewDataUrl?`<img src="${h(m.previewDataUrl)}" alt="Last captured photo" class="w-28 h-28 mx-auto rounded-2xl object-cover border-2 border-white shadow">`:'<div class="w-14 h-14 mx-auto rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center"><i data-lucide="camera" class="w-7 h-7"></i></div>'}
          <div class="space-y-1">
            <p class="text-sm font-extrabold text-slate-900">Click or Upload Student Form / ID Photo</p>
            <p class="text-xs text-slate-600">AI automatically extracts <strong>Class</strong>, <strong>Student Name</strong>, and all readable bio details into a review form before saving.</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <label class="fx-btn flex items-center justify-center gap-2 cursor-pointer">
              <i data-lucide="camera" class="w-4 h-4"></i> Take Photo (Camera)
              <input type="file" accept="image/*" capture="environment" class="hidden" onchange="fxHandleP2APhoto(event)">
            </label>
            <label class="fx-btn fx-btn--ghost flex items-center justify-center gap-2 cursor-pointer">
              <i data-lucide="image-plus" class="w-4 h-4"></i> Upload Image
              <input type="file" accept="image/png,image/jpeg,image/webp,image/*" class="hidden" onchange="fxHandleP2APhoto(event)">
            </label>
          </div>
          <div class="pt-1">
            <button type="button" onclick="fxOpenP2AManualDraft('${h(m.defaultClassId||"")}')" class="text-[11px] font-bold text-indigo-700 hover:underline">
              Or fill the Quick Add form manually &rarr;
            </button>
          </div>
        </div>
      `}
    </div>`}const _fxRender=render;render=function(fromHistory,noAnim){_fxRender(fromHistory,noAnim);try{fxLockLeaveButtons(),fxShowNotifications(),document.getElementById("fx-school-location-map")&&fxMountSchoolLocationMap();const s=state.session;if(s&&!s.inspectedProfile&&["teacher","accountant","librarian"].includes(s.role)&&extras.schoolLocation&&!fxMyTodayStaffAttendanceRecord()){const key=`${s.schoolId}:${s.userId}:${getLiveTimeInfo().dateStr}`;_fxAutoGpsAttemptedFor!==key&&(_fxAutoGpsAttemptedFor=key,fxVerifyStaffLocationAttendance(!0))}}catch{}},state.screen==="portal"&&!state.booting&&loadExtras().then(()=>render(!0,!0)),document.addEventListener("input",event=>{const el=event.target;if(!(el instanceof HTMLInputElement)||el.type!=="tel")return;const digitsOnly=el.value.replace(/\D/g,"").slice(0,15);el.value!==digitsOnly&&(el.value=digitsOnly)});const FX_EXPENSE_BUILTIN=[{id:"salaries",name:"Salaries Paid"},{id:"electricity",name:"Electricity"},{id:"events",name:"Events"}],FX_EXPENSE_PALETTE=["#2a9d99","#e0a916","#4f8fe8","#7b5cc0","#d6455d","#2e9a58"];function fxExpenseMonthKey(date=new Date){return`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`}function fxExpenseRollingMonths(){const now=new Date,months=[];for(let i=11;i>=0;i--)months.push(fxExpenseMonthKey(new Date(now.getFullYear(),now.getMonth()-i,1)));return months}function fxExpenseMonthLabel(month){const[year,mon]=String(month||"").split("-").map(Number);return year&&MONTHS[mon-1]?`${MONTHS[mon-1]} ${year}`:"Selected month"}function fxExpenseCategories(){const customList=Array.isArray(extras.expenseCategories)?extras.expenseCategories:[],seen=new Set(FX_EXPENSE_BUILTIN.map(c=>c.id)),custom=customList.filter(c=>c&&typeof c.id=="string"&&c.id&&!seen.has(c.id)).map(c=>({id:c.id,name:String(c.name||"Custom"),custom:!0}));return[...FX_EXPENSE_BUILTIN,...custom]}function fxExpenseCategoryInfo(categoryId){const list=fxExpenseCategories(),idx=list.findIndex(c=>c.id===categoryId);return{...idx>=0?list[idx]:{id:String(categoryId||"other"),name:"Other",custom:!1},color:FX_EXPENSE_PALETTE[(idx>=0?idx:list.length)%FX_EXPENSE_PALETTE.length]}}function fxExpenseList(){return(Array.isArray(extras.expenses)?extras.expenses:[]).map(item=>({id:String(item.id||""),categoryId:String(item.categoryId||""),month:String(item.month||""),title:String(item.title||"Expense"),note:String(item.note||""),amount:Number(item.amount)||0,createdAt:String(item.createdAt||"")})).filter(item=>item.id&&/^\d{4}-\d{2}$/.test(item.month))}function fxExpenseBarRow({label,amount,pct,color="",selected=!1,onclick=""}){const width=pct>0?Math.max(4,Math.min(100,pct)):0,fillStyle=color?`width:${width}%;background:linear-gradient(90deg,${color},color-mix(in srgb,${color} 52%,white))`:`width:${width}%`,inner=`<div class="flex items-center justify-between gap-2 mb-1.5 text-[13px] font-bold text-[color:var(--es-ink)]">
      <span class="min-w-0 truncate ${!color&&selected?"text-[color:var(--es-teal-900)]":""}">${label}</span>
      <span class="shrink-0 tabular-nums">${amount}<span class="ml-1.5 text-[11px] font-bold text-[color:var(--es-ink-soft)]">${pct}%</span></span>
    </div>
    <div class="es-bar ${!color&&selected?"es-bar--picked":""}"${!color&&selected?' style="background:#ffffff"':""}><span style="${fillStyle}"></span></div>`;return onclick?`<button type="button" onclick="${onclick}" aria-haspopup="dialog" class="block w-full text-left rounded-2xl px-2.5 py-2 transition ${selected?"bg-[#e3f4f1]":"hover:bg-[#f3fafb]"}">${inner}</button>`:`<div class="px-0.5 py-2">${inner}</div>`}function fxExpenseBreakdownParts(month){const monthExpenses=fxExpenseList().filter(item=>item.month===month).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))),monthTotal=monthExpenses.reduce((sum,item)=>sum+item.amount,0),catTotals=new Map;monthExpenses.forEach(item=>catTotals.set(item.categoryId,(catTotals.get(item.categoryId)||0)+item.amount));const catRows=[...catTotals.entries()].map(([categoryId,total])=>({...fxExpenseCategoryInfo(categoryId),total})).sort((a,b)=>b.total-a.total),categoryBars=catRows.map(cat=>fxExpenseBarRow({label:`<span class="inline-flex items-center gap-1.5 min-w-0"><span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${cat.color}"></span><span class="truncate">${h(cat.name)}</span></span>`,amount:h(formatInr(cat.total)),pct:monthTotal>0?Math.round(cat.total/monthTotal*100):0,color:cat.color})).join(""),entryRows=monthExpenses.map(item=>{const cat=fxExpenseCategoryInfo(item.categoryId);return`<div class="es-row">
      <span class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style="background:${cat.color}1f; color:${cat.color}"><i data-lucide="receipt" class="w-4 h-4"></i></span>
      <div class="min-w-0 flex-1">
        <p class="es-row__title truncate">${h(item.title)}</p>
        <p class="es-row__sub truncate">${h(cat.name)}${item.note?" &bull; "+h(item.note):""}</p>
      </div>
      <span class="text-[12.5px] font-extrabold tabular-nums text-[color:var(--es-ink)] shrink-0">${h(formatInr(item.amount))}</span>
      <button type="button" onclick="fxDeleteExpense('${h(item.id)}')" aria-label="Delete expense ${h(item.title)}" class="shrink-0 rounded-lg p-1.5 text-[color:var(--es-ink-soft)] hover:bg-rose-50 hover:text-rose-600"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
    </div>`}).join("");return{monthExpenses,monthTotal,catRows,categoryBars,entryRows}}function fxExpenseOpenMonthModalRoot(){const el=document.querySelector("#modal-root [data-expense-month]");return el&&/^\d{4}-\d{2}$/.test(el.dataset.expenseMonth||"")?el.dataset.expenseMonth:""}function fxOpenExpenseMonthModal(month){if(!/^\d{4}-\d{2}$/.test(String(month||"")))return;FX.expenseMonth=month;const{monthExpenses,monthTotal,categoryBars,entryRows}=fxExpenseBreakdownParts(month);openModal(`<div data-expense-month="${h(month)}" class="flex flex-col flex-1 min-h-0">
    <div class="flex items-start justify-between gap-2 p-5 pb-3 border-b border-[color:var(--es-line)]">
      <div class="min-w-0">
        <h3 class="text-base font-extrabold text-[color:var(--es-ink)] truncate">${h(fxExpenseMonthLabel(month))} breakdown</h3>
        <p class="text-xs text-[color:var(--es-ink-soft)] mt-0.5">${monthExpenses.length} expense${monthExpenses.length===1?"":"s"} in this month</p>
      </div>
      <div class="flex items-center gap-1.5 shrink-0">
        <span class="es-badge tabular-nums">${h(formatInr(monthTotal))}</span>
        <button type="button" onclick="closeModal()" aria-label="Close breakdown" class="rounded-lg p-1.5 text-[color:var(--es-ink-soft)] hover:bg-[#f1f8f9]"><i data-lucide="x" class="w-4 h-4"></i></button>
      </div>
    </div>
    <div class="p-5 pt-4 space-y-4 overflow-y-auto min-h-0 flex-1">
      ${categoryBars?`<div class="space-y-3">${categoryBars}</div>`:'<p class="es-empty">No expenses recorded for this month yet.</p>'}
      ${monthExpenses.length?`<div><h4 class="text-[11px] font-extrabold uppercase tracking-wide text-[color:var(--es-ink-soft)] mb-1">Entries</h4><div>${entryRows}</div></div>`:""}
    </div>
    <div class="p-5 pt-3 border-t border-[color:var(--es-line)]">
      <button type="button" onclick="fxOpenExpenseModal('${h(month)}')" class="fx-btn w-full inline-flex items-center justify-center"><i data-lucide="plus" class="w-4 h-4 mr-1"></i>Add expense</button>
    </div>
  </div>`)}function fxBackFromExpenseModal(form){const backMonth=form&&form.dataset?form.dataset.expenseBack:"";backMonth?fxOpenExpenseMonthModal(backMonth):closeModal()}function fxOpenExpenseModal(month){const categories=fxExpenseCategories(),defaultMonth=/^\d{4}-\d{2}$/.test(String(month||""))?month:FX.expenseMonth||fxExpenseMonthKey(),backMonth=fxExpenseOpenMonthModalRoot();openModal(`<form onsubmit="fxSaveExpense(event)" data-expense-back="${h(backMonth)}" class="p-5 space-y-3 overflow-y-auto">
    <div>
      <h3 class="text-base font-extrabold text-[color:var(--es-ink)]">Add school expense</h3>
      <p class="text-xs text-[color:var(--es-ink-soft)] mt-0.5">It will be added to the selected month and category.</p>
    </div>
    <label class="fx-label">Category
      <select name="categoryId" class="fx-input" required>${categories.map(c=>`<option value="${h(c.id)}">${h(c.name)}</option>`).join("")}</select>
    </label>
    <div class="grid grid-cols-2 gap-2">
      <label class="fx-label">Month<input name="month" type="month" value="${h(defaultMonth)}" required class="fx-input"></label>
      <label class="fx-label">Amount (INR)<input name="amount" type="number" min="1" max="1000000000" step="0.01" inputmode="decimal" placeholder="0" required class="fx-input"></label>
    </div>
    <label class="fx-label">Title<input name="title" maxlength="120" placeholder="e.g. October staff salary" required class="fx-input"></label>
    <label class="fx-label">Note (optional)<textarea name="note" maxlength="500" rows="2" placeholder="Paid to, bill number, remarks" class="fx-input"></textarea></label>
    <div class="flex gap-2 pt-1">
      <button type="submit" class="fx-btn flex-1">Save expense</button>
      <button type="button" onclick="fxBackFromExpenseModal(this.closest('form'))" class="fx-btn fx-btn--ghost">Cancel</button>
    </div>
  </form>`)}async function fxSaveExpense(event){event.preventDefault();const form=event.currentTarget,amount=Number(form.amount.value),month=form.month.value,title=form.title.value.trim();if(!/^\d{4}-\d{2}$/.test(month))return showToast("Choose a valid expense month.","error");if(!Number.isFinite(amount)||amount<=0)return showToast("Enter an expense amount greater than zero.","error");if(!title)return showToast("Enter a short description for this expense.","error");const submit=form.querySelector('button[type="submit"]'),backMonth=form.dataset.expenseBack||"";submit&&(submit.disabled=!0,submit.textContent="Saving...");try{await extraAction({action:"save-expense",categoryId:form.categoryId.value,month,amount,title,note:form.note.value});const rolling=fxExpenseRollingMonths();FX.expenseMonth=rolling.includes(month)?month:fxExpenseMonthKey(),closeModal(),render(),backMonth&&fxOpenExpenseMonthModal(month),showToast("Expense added to "+fxExpenseMonthLabel(month)+".","success")}catch(error){showToast(error.message||"Unable to save expense.","error"),submit&&(submit.disabled=!1,submit.textContent="Save expense")}}async function fxDeleteExpense(id){const backMonth=fxExpenseOpenMonthModalRoot(),item=fxExpenseList().find(entry=>entry.id===id),label=item?`"${item.title}" (${formatInr(item.amount)})`:"this expense";if(!await fxConfirm("Delete expense",`Remove ${label} from ${fxExpenseMonthLabel(item?.month||FX.expenseMonth)}?`,"Delete",!0)){backMonth&&fxOpenExpenseMonthModal(backMonth);return}try{await extraAction({action:"delete-expense",id}),render(),backMonth&&fxOpenExpenseMonthModal(backMonth),showToast("Expense removed.","success")}catch(error){showToast(error.message||"Unable to remove expense.","error")}}function fxOpenExpenseCategoryModal(){const custom=fxExpenseCategories().filter(c=>c.custom);openModal(`<div class="p-5 space-y-4 overflow-y-auto">
    <div>
      <h3 class="text-base font-extrabold text-[color:var(--es-ink)]">Expense categories</h3>
      <p class="text-xs text-[color:var(--es-ink-soft)] mt-0.5">Salaries Paid, Electricity and Events are built in. Add extras like Transport, Maintenance or Stationery.</p>
    </div>
    <form onsubmit="fxSaveExpenseCategory(event)" class="flex items-end gap-2">
      <label class="fx-label flex-1">New category<input name="name" maxlength="40" minlength="2" required placeholder="e.g. Transport" class="fx-input"></label>
      <button type="submit" class="fx-btn whitespace-nowrap">Add</button>
    </form>
    <div>
      <h4 class="text-[11px] font-extrabold uppercase tracking-wide text-[color:var(--es-ink-soft)] mb-1.5">Built in</h4>
      <div class="flex flex-wrap gap-1.5">${FX_EXPENSE_BUILTIN.map(c=>`<span class="es-badge">${h(c.name)}</span>`).join("")}</div>
    </div>
    <div>
      <h4 class="text-[11px] font-extrabold uppercase tracking-wide text-[color:var(--es-ink-soft)] mb-1">Your categories</h4>
      ${custom.length?`<div>${custom.map(c=>`<div class="es-row py-2"><span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${fxExpenseCategoryInfo(c.id).color}"></span><span class="min-w-0 flex-1 text-[12.5px] font-bold truncate">${h(c.name)}</span><button type="button" onclick="fxDeleteExpenseCategory('${h(c.id)}', ${h(JSON.stringify(c.name))})" aria-label="Delete category ${h(c.name)}" class="shrink-0 rounded-lg p-1.5 text-[color:var(--es-ink-soft)] hover:bg-rose-50 hover:text-rose-600"><i data-lucide="trash-2" class="w-4 h-4"></i></button></div>`).join("")}</div>`:'<p class="es-empty py-2">No extra categories yet.</p>'}
    </div>
    <button type="button" onclick="closeModal()" class="es-chip w-full justify-center">Done</button>
  </div>`)}async function fxSaveExpenseCategory(event){event.preventDefault();const form=event.currentTarget,name=form.name.value.trim();if(name.length<2)return showToast("Enter a category name with at least 2 characters.","error");const submit=form.querySelector('button[type="submit"]');submit&&(submit.disabled=!0);try{await extraAction({action:"save-expense-category",name}),render(),fxOpenExpenseCategoryModal(),showToast("Category added.","success")}catch(error){showToast(error.message||"Unable to add category.","error"),submit&&(submit.disabled=!1)}}async function fxDeleteExpenseCategory(id,name){if(await fxConfirm("Delete category",`Remove "${name}" from expense categories? This cannot be undone.`,"Delete",!0))try{await extraAction({action:"delete-expense-category",id}),render(),fxOpenExpenseCategoryModal(),showToast("Category removed.","success")}catch(error){showToast(error.message||"Unable to remove category.","error")}}function fxIncomeMonthOf(fee){const paidMonth=typeof fee?.paidAt=="string"&&/^\d{4}-\d{2}/.test(fee.paidAt)?fee.paidAt.slice(0,7):"";if(paidMonth)return paidMonth;const feeMonth=String(fee?.month||"");return/^\d{4}-\d{2}$/.test(feeMonth)?feeMonth:""}function fxIncomeEntries(){return(Array.isArray(serviceData?.fees)?serviceData.fees:[]).filter(fee=>fee&&fee.paid&&Number(fee.amount)>0).map(fee=>({...fee,amount:Number(fee.amount)||0,incomeMonth:fxIncomeMonthOf(fee)})).filter(fee=>fee.incomeMonth)}function fxOpenIncomeReceivedModal(){const rolling=fxExpenseRollingMonths(),entries=fxIncomeEntries(),total=entries.filter(entry=>rolling.includes(entry.incomeMonth)).reduce((sum,entry)=>sum+entry.amount,0),rows=[...rolling].reverse().map(month=>{const list=entries.filter(entry=>entry.incomeMonth===month),monthTotal=list.reduce((sum,entry)=>sum+entry.amount,0);return`<button type="button" onclick="fxOpenIncomeMonthModal('${h(month)}')" class="es-row w-full text-left rounded-xl hover:bg-emerald-50/70 transition">
      <span class="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0"><i data-lucide="trending-up" class="w-4 h-4" aria-hidden="true"></i></span>
      <div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(fxExpenseMonthLabel(month))}</p><p class="es-row__sub">${list.length} payment${list.length===1?"":"s"}</p></div>
      <span class="text-[12.5px] font-extrabold tabular-nums shrink-0">${h(formatInr(monthTotal))}</span>
      <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true"></i>
    </button>`}).join("");openModal(`<div class="flex flex-col flex-1 min-h-0">
    <div class="flex items-start justify-between gap-2 p-5 pb-3 border-b border-[color:var(--es-line)]">
      <div><h3 class="text-base font-extrabold text-[color:var(--es-ink)]">Income Received</h3><p class="text-xs text-[color:var(--es-ink-soft)] mt-0.5">Month-wise fee collections &bull; last 12 months</p></div>
      <button type="button" onclick="closeModal()" aria-label="Close income received" class="rounded-lg p-1.5 text-[color:var(--es-ink-soft)] hover:bg-[#f1f8f9]"><i data-lucide="x" class="w-4 h-4" aria-hidden="true"></i></button>
    </div>
    <div class="p-4 space-y-1 overflow-y-auto min-h-0 flex-1">
      <div class="rounded-2xl bg-emerald-50 border border-emerald-200/70 p-3.5 flex items-center justify-between gap-2 mb-2"><span class="text-[11.5px] font-extrabold text-emerald-800">Last 12 months total</span><strong class="text-[16px] font-extrabold text-emerald-950 tabular-nums">${h(formatInr(total))}</strong></div>
      ${rows}
    </div>
  </div>`)}function fxOpenIncomeMonthModal(month){if(!/^\d{4}-\d{2}$/.test(String(month||"")))return;const entries=fxIncomeEntries().filter(entry=>entry.incomeMonth===month).sort((a,b)=>String(b.paidAt||"").localeCompare(String(a.paidAt||""))),total=entries.reduce((sum,entry)=>sum+entry.amount,0),rows=entries.length?entries.map(fee=>`<div class="es-row">
      <div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(serviceStudentName(fee.studentAdm))}</p><p class="es-row__sub truncate">${h(fee.label||"Fee")} &bull; ${h(fee.receiptNo||"Receipt pending")}${fee.paidAt?` &bull; ${h(String(fee.paidAt).slice(0,10))}`:""}</p></div>
      <span class="text-[12.5px] font-extrabold tabular-nums shrink-0">${h(formatInr(fee.amount))}</span>
    </div>`).join(""):'<p class="es-empty">No fee payments received in this month.</p>';openModal(`<div class="flex flex-col flex-1 min-h-0">
    <div class="flex items-start justify-between gap-2 p-5 pb-3 border-b border-[color:var(--es-line)]">
      <div class="min-w-0"><h3 class="text-base font-extrabold text-[color:var(--es-ink)] truncate">${h(fxExpenseMonthLabel(month))} income</h3><p class="text-xs text-[color:var(--es-ink-soft)] mt-0.5">${entries.length} payment${entries.length===1?"":"s"} received</p></div>
      <div class="flex items-center gap-1.5 shrink-0"><span class="es-badge tabular-nums">${h(formatInr(total))}</span><button type="button" onclick="fxOpenIncomeReceivedModal()" aria-label="Back to income received" class="rounded-lg p-1.5 text-[color:var(--es-ink-soft)] hover:bg-[#f1f8f9]"><i data-lucide="arrow-left" class="w-4 h-4" aria-hidden="true"></i></button></div>
    </div>
    <div class="p-4 overflow-y-auto min-h-0 flex-1">${rows}</div>
  </div>`)}function fxOpenExpenseSummaryModal(){const rolling=fxExpenseRollingMonths(),allExpenses=fxExpenseList(),total=allExpenses.filter(item=>rolling.includes(item.month)).reduce((sum,item)=>sum+item.amount,0),rows=[...rolling].reverse().map(month=>{const list=allExpenses.filter(item=>item.month===month),monthTotal=list.reduce((sum,item)=>sum+item.amount,0);return`<button type="button" onclick="fxOpenExpenseMonthModal('${h(month)}')" class="es-row w-full text-left rounded-xl hover:bg-[#f3fafb] transition">
      <span class="w-8 h-8 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0"><i data-lucide="receipt" class="w-4 h-4" aria-hidden="true"></i></span>
      <div class="min-w-0 flex-1"><p class="es-row__title truncate">${h(fxExpenseMonthLabel(month))}</p><p class="es-row__sub">${list.length} expense${list.length===1?"":"s"}</p></div>
      <span class="text-[12.5px] font-extrabold tabular-nums shrink-0">${h(formatInr(monthTotal))}</span>
      <i data-lucide="chevron-right" class="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true"></i>
    </button>`}).join("");openModal(`<div class="flex flex-col flex-1 min-h-0">
    <div class="flex items-start justify-between gap-2 p-5 pb-3 border-b border-[color:var(--es-line)]">
      <div><h3 class="text-base font-extrabold text-[color:var(--es-ink)]">Expenses</h3><p class="text-xs text-[color:var(--es-ink-soft)] mt-0.5">Month-wise school payouts &bull; last 12 months</p></div>
      <button type="button" onclick="closeModal()" aria-label="Close expenses" class="rounded-lg p-1.5 text-[color:var(--es-ink-soft)] hover:bg-[#f1f8f9]"><i data-lucide="x" class="w-4 h-4" aria-hidden="true"></i></button>
    </div>
    <div class="p-4 space-y-1 overflow-y-auto min-h-0 flex-1">
      <div class="rounded-2xl bg-rose-50 border border-rose-200/70 p-3.5 flex items-center justify-between gap-2 mb-2"><span class="text-[11.5px] font-extrabold text-rose-800">Last 12 months total</span><strong class="text-[16px] font-extrabold text-rose-950 tabular-nums">${h(formatInr(total))}</strong></div>
      ${rows}
    </div>
    <div class="p-4 pt-3 border-t border-[color:var(--es-line)] flex items-center gap-2">
      <button type="button" onclick="fxOpenExpenseModal()" class="fx-btn flex-1 inline-flex items-center justify-center"><i data-lucide="plus" class="w-4 h-4 mr-1" aria-hidden="true"></i>Add expense</button>
      <button type="button" onclick="fxOpenExpenseCategoryModal()" class="es-chip">Categories</button>
    </div>
  </div>`)}function fxCashFlowMonthRow(month,income,expense,scaleMax){const width=value=>scaleMax>0&&value>0?Math.max(4,Math.min(100,Math.round(value/scaleMax*100))):0,net=income-expense,incomeWidth=width(income),expenseWidth=width(expense),label=h(fxExpenseMonthLabel(month));return`<div class="py-2.5 border-b border-[color:var(--es-line)] last:border-0">
    <div class="flex items-center justify-between gap-2 mb-1.5">
      <span class="text-[12.5px] font-extrabold text-[color:var(--es-ink)]">${label}</span>
      <span class="text-[11px] font-bold tabular-nums ${net>=0?"text-emerald-700":"text-rose-700"}">${net>=0?"Surplus":"Deficit"} ${h(formatInr(Math.abs(net)))}</span>
    </div>
    <div class="space-y-1.5">
      <button type="button" onclick="fxOpenIncomeMonthModal('${h(month)}')" class="block w-full text-left rounded-xl px-2 py-1.5 hover:bg-emerald-50/70 transition" aria-label="Income received in ${label}: ${h(formatInr(income))}">
        <div class="flex items-center justify-between text-[11px] font-bold mb-1"><span class="text-emerald-700 inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-emerald-500" aria-hidden="true"></span>Income</span><span class="tabular-nums text-[color:var(--es-ink)]">${h(formatInr(income))}</span></div>
        <div class="h-2.5 rounded-full bg-emerald-100 overflow-hidden" role="img" aria-label="Income bar for ${label}"><span class="block h-full rounded-full bg-emerald-500" style="width:${incomeWidth}%"></span></div>
      </button>
      <button type="button" onclick="fxOpenExpenseMonthModal('${h(month)}')" class="block w-full text-left rounded-xl px-2 py-1.5 hover:bg-rose-50/60 transition" aria-label="Expenses in ${label}: ${h(formatInr(expense))}">
        <div class="flex items-center justify-between text-[11px] font-bold mb-1"><span class="text-rose-700 inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-rose-500" aria-hidden="true"></span>Expenses</span><span class="tabular-nums text-[color:var(--es-ink)]">${h(formatInr(expense))}</span></div>
        <div class="h-2.5 rounded-full bg-rose-100 overflow-hidden" role="img" aria-label="Expense bar for ${label}"><span class="block h-full rounded-full bg-rose-500" style="width:${expenseWidth}%"></span></div>
      </button>
    </div>
  </div>`}function fxCashFlowYearGroups(){const monthTotals=new Map,ensure=month=>(monthTotals.has(month)||monthTotals.set(month,{income:0,expense:0,incomeCount:0,expenseCount:0}),monthTotals.get(month));fxIncomeEntries().forEach(entry=>{if(!/^\d{4}-\d{2}$/.test(entry.incomeMonth))return;const bucket=ensure(entry.incomeMonth);bucket.income+=entry.amount,bucket.incomeCount+=1}),fxExpenseList().forEach(item=>{const bucket=ensure(item.month);bucket.expense+=item.amount,bucket.expenseCount+=1});const years=new Map;monthTotals.forEach((bucket,month)=>{const year=month.slice(0,4);years.has(year)||years.set(year,{year,income:0,expense:0,months:new Map});const group=years.get(year);group.income+=bucket.income,group.expense+=bucket.expense,group.months.set(month,bucket)});const currentYear=String(new Date().getFullYear());return years.has(currentYear)||years.set(currentYear,{year:currentYear,income:0,expense:0,months:new Map}),[...years.values()].sort((a,b)=>b.year.localeCompare(a.year))}function fxCashFlowYearHtml(groups){return`<div class="space-y-2">${groups.map(group=>{const isOpen=FX.expenseYear===group.year,net=group.income-group.expense,monthRows=Array.from({length:12},(_,idx)=>{const month=`${group.year}-${String(idx+1).padStart(2,"0")}`,bucket=group.months.get(month)||{income:0,expense:0,incomeCount:0,expenseCount:0},short=MONTHS[idx].slice(0,3),incomeBtn=bucket.income>0?`<button type="button" onclick="fxOpenIncomeMonthModal('${h(month)}')" class="flex-1 min-w-0 rounded-xl px-2 py-1.5 text-left hover:bg-emerald-50/70 transition" aria-label="Income in ${h(fxExpenseMonthLabel(month))}: ${h(formatInr(bucket.income))}"><span class="block text-[9.5px] font-extrabold uppercase tracking-wide text-emerald-700">Income</span><span class="block text-[12px] font-extrabold tabular-nums text-[color:var(--es-ink)]">${h(formatInr(bucket.income))}</span></button>`:'<span class="flex-1 min-w-0 px-2 py-1.5"><span class="block text-[9.5px] font-extrabold uppercase tracking-wide text-[color:var(--es-ink-soft)]">Income</span><span class="block text-[12px] font-bold text-[color:var(--es-ink-soft)]">&mdash;</span></span>',expenseBtn=bucket.expense>0?`<button type="button" onclick="fxOpenExpenseMonthModal('${h(month)}')" class="flex-1 min-w-0 rounded-xl px-2 py-1.5 text-left hover:bg-rose-50/70 transition" aria-label="Expenses in ${h(fxExpenseMonthLabel(month))}: ${h(formatInr(bucket.expense))}"><span class="block text-[9.5px] font-extrabold uppercase tracking-wide text-rose-700">Expenses</span><span class="block text-[12px] font-extrabold tabular-nums text-[color:var(--es-ink)]">${h(formatInr(bucket.expense))}</span></button>`:'<span class="flex-1 min-w-0 px-2 py-1.5"><span class="block text-[9.5px] font-extrabold uppercase tracking-wide text-[color:var(--es-ink-soft)]">Expenses</span><span class="block text-[12px] font-bold text-[color:var(--es-ink-soft)]">&mdash;</span></span>';return`<div class="flex items-center gap-1.5 py-1 border-b border-[color:var(--es-line)] last:border-0 ${bucket.income<=0&&bucket.expense<=0?"opacity-70":""}">
        <span class="w-10 shrink-0 text-[11.5px] font-extrabold text-[color:var(--es-ink-soft)]">${h(short)}</span>
        ${incomeBtn}
        ${expenseBtn}
      </div>`}).join("");return`<div class="rounded-2xl border border-[color:var(--es-line)] bg-white overflow-hidden">
      <button type="button" onclick="FX.expenseYear=FX.expenseYear==='${h(group.year)}'?null:'${h(group.year)}';render()" aria-expanded="${isOpen}" class="w-full flex items-center justify-between gap-2 px-3 py-3 text-left hover:bg-[#f3fafb] transition">
        <span class="inline-flex items-center gap-2.5 min-w-0">
          <span class="w-9 h-9 rounded-2xl bg-[#e3f4f1] text-[color:var(--es-teal-700)] flex items-center justify-center shrink-0"><i data-lucide="calendar-range" class="w-4 h-4" aria-hidden="true"></i></span>
          <span class="min-w-0">
            <span class="block text-[13px] font-extrabold text-[color:var(--es-ink)]">${h(group.year)}</span>
            <span class="block text-[10.5px] font-semibold text-[color:var(--es-ink-soft)] tabular-nums">Income ${h(formatInr(group.income))} &bull; Expenses ${h(formatInr(group.expense))}</span>
          </span>
        </span>
        <span class="flex items-center gap-1.5 shrink-0">
          <span class="es-badge tabular-nums ${net>=0?"":"es-badge--bad"}">${net>=0?"+":"-"}${h(formatInr(Math.abs(net)))}</span>
          <i data-lucide="chevron-down" class="w-4 h-4 text-[color:var(--es-ink-soft)] transition-transform ${isOpen?"rotate-180":""}" aria-hidden="true"></i>
        </span>
      </button>
      ${isOpen?`<div class="px-3 pb-3 pt-1 border-t border-[color:var(--es-line)]" role="group" aria-label="Monthly breakdown for ${h(group.year)}">
        <p class="text-[10.5px] font-semibold text-[color:var(--es-ink-soft)] py-1.5">Tap an amount to open that month&rsquo;s details</p>
        ${monthRows}
      </div>`:""}
    </div>`}).join("")}</div>`}function renderPrincipalExpensesView(school){const expenses=fxExpenseList(),currentMonth=fxExpenseMonthKey(),rolling=fxExpenseRollingMonths(),incomeEntries=fxIncomeEntries(),incomeTotals=new Map,incomeCounts=new Map;rolling.forEach(month=>{incomeTotals.set(month,0),incomeCounts.set(month,0)}),incomeEntries.forEach(entry=>{incomeTotals.has(entry.incomeMonth)&&(incomeTotals.set(entry.incomeMonth,incomeTotals.get(entry.incomeMonth)+entry.amount),incomeCounts.set(entry.incomeMonth,incomeCounts.get(entry.incomeMonth)+1))});const expenseTotals=new Map,expenseCounts=new Map;rolling.forEach(month=>{expenseTotals.set(month,0),expenseCounts.set(month,0)}),expenses.forEach(item=>{expenseTotals.has(item.month)&&(expenseTotals.set(item.month,expenseTotals.get(item.month)+item.amount),expenseCounts.set(item.month,expenseCounts.get(item.month)+1))});const incomeSum=rolling.reduce((sum,month)=>sum+incomeTotals.get(month),0),expenseSum=rolling.reduce((sum,month)=>sum+expenseTotals.get(month),0),incomeCount=rolling.reduce((sum,month)=>sum+incomeCounts.get(month),0),expenseCount=rolling.reduce((sum,month)=>sum+expenseCounts.get(month),0),net=incomeSum-expenseSum,scaleMax=Math.max(...rolling.map(month=>Math.max(incomeTotals.get(month),expenseTotals.get(month))),1),rangeStart=fxExpenseMonthLabel(rolling[0]).split(" "),rangeEnd=fxExpenseMonthLabel(currentMonth).split(" "),rangeLabel=rolling[0].slice(0,4)===currentMonth.slice(0,4)?`${rangeStart[0].slice(0,3)} \u2013 ${rangeEnd[0].slice(0,3)} ${rangeEnd[1]}`:`${rangeStart[0].slice(0,3)} ${rangeStart[1]} \u2013 ${rangeEnd[0].slice(0,3)} ${rangeEnd[1]}`,flowRows=[...rolling].reverse().map(month=>fxCashFlowMonthRow(month,incomeTotals.get(month),expenseTotals.get(month),scaleMax)).join(""),flowBody=incomeSum+expenseSum>0?`<div class="flex flex-wrap items-center justify-between gap-2 mb-1">
        <div class="flex items-center gap-3 text-[11px] font-bold text-[color:var(--es-ink-soft)]"><span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-emerald-500" aria-hidden="true"></span>Income Received</span><span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-full bg-rose-500" aria-hidden="true"></span>Expenses</span></div>
        <span class="es-badge tabular-nums ${net>=0?"":"es-badge--bad"}">Net ${net>=0?"+":"-"}${h(formatInr(Math.abs(net)))}</span>
      </div>
      <div role="group" aria-label="Monthly income and expenses for the last 12 months">${flowRows}</div>
      <p class="text-[10.5px] font-semibold text-[color:var(--es-ink-soft)] text-center mt-2.5">Bars share one scale so income and expenses compare by month &bull; Tap an Income or Expenses bar for that month&rsquo;s details</p>`:`<div class="rounded-2xl border border-dashed border-[color:var(--es-line)] bg-[#f7fbfc] px-4 py-7 text-center space-y-2">
        <span class="mx-auto w-11 h-11 rounded-2xl bg-[#e3f4f1] text-[color:var(--es-teal-700)] flex items-center justify-center"><i data-lucide="pie-chart" class="w-5 h-5" aria-hidden="true"></i></span>
        <p class="text-[13px] font-extrabold text-[color:var(--es-ink)]">No income or expenses recorded yet</p>
        <p class="text-[11.5px] text-[color:var(--es-ink-soft)] max-w-xs mx-auto leading-relaxed">Fee payments appear here as income. Add salaries paid, electricity bills or event costs to see both bars side by side.</p>
        <button type="button" onclick="fxOpenExpenseModal()" class="fx-btn mx-auto inline-flex items-center"><i data-lucide="plus" class="w-4 h-4 mr-1" aria-hidden="true"></i>Add first expense</button>
      </div>`;return`<div class="space-y-4 animate-in">
    <div class="flex flex-wrap items-center justify-between gap-2">
      ${fxBack("Principal Dashboard")}
      <div class="flex items-center gap-1.5">
        <button type="button" onclick="fxOpenExpenseCategoryModal()" class="es-chip"><i data-lucide="tags" class="w-3.5 h-3.5 mr-1" aria-hidden="true"></i>Categories</button>
        <button type="button" onclick="fxOpenExpenseModal()" class="es-chip es-chip--solid"><i data-lucide="plus" class="w-3.5 h-3.5 mr-1" aria-hidden="true"></i>Add expense</button>
      </div>
    </div>
    ${fxHero("Financial Summary",`All money in and out for ${h(school?.name||"your school")} &mdash; month-wise income received and expenses`,"receipt")}

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <button type="button" onclick="fxOpenIncomeReceivedModal()" class="es-card p-4 text-left space-y-2 border border-emerald-200/80 bg-emerald-50/70 hover:shadow-md transition" aria-label="Open month-wise income received">
        <span class="flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-2.5 text-[12.5px] font-extrabold text-emerald-900"><span class="w-9 h-9 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0"><i data-lucide="trending-up" class="w-5 h-5" aria-hidden="true"></i></span>Income Received</span>
          <i data-lucide="chevron-right" class="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true"></i>
        </span>
        <span class="block text-[21px] font-extrabold leading-tight tabular-nums text-emerald-950">${h(formatInr(incomeSum))}</span>
        <span class="block text-[11px] font-semibold text-emerald-800/85">Last 12 months &bull; ${incomeCount} payment${incomeCount===1?"":"s"} &bull; Tap for month-wise</span>
      </button>
      <button type="button" onclick="fxOpenExpenseSummaryModal()" class="es-card p-4 text-left space-y-2 border border-rose-200/80 bg-rose-50/60 hover:shadow-md transition" aria-label="Open month-wise expenses">
        <span class="flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-2.5 text-[12.5px] font-extrabold text-rose-900"><span class="w-9 h-9 rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0"><i data-lucide="receipt" class="w-5 h-5" aria-hidden="true"></i></span>Expenses</span>
          <i data-lucide="chevron-right" class="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true"></i>
        </span>
        <span class="block text-[21px] font-extrabold leading-tight tabular-nums text-rose-950">${h(formatInr(expenseSum))}</span>
        <span class="block text-[11px] font-semibold text-rose-800/85">Last 12 months &bull; ${expenseCount} expense${expenseCount===1?"":"s"} &bull; Tap for month-wise</span>
      </button>
    </div>

    ${esPanel("Month-wise Income &amp; Expenses",flowBody,`<span class="es-badge shrink-0">${h(rangeLabel)}</span>`)}
    ${esPanel("Year-wise Breakdown",fxCashFlowYearHtml(fxCashFlowYearGroups()),'<span class="es-badge shrink-0">Tap a year</span>')}
  </div>`}
