(() => {
const BANK = window.QUESTION_BANK || [];
const $ = id => document.getElementById(id);
const state = {view:'home',mode:'practice',items:BANK,index:0,answers:{},submitted:{},filter:'all',timer:null,remaining:90*60,attemptId:null,lastResult:null,history:[],user:null,db:null,auth:null,review:false};
const LS_KEY='tinHoc12Study_v1', HISTORY_KEY='tinHoc12History_v1';
const scoreTF = n => ({0:0,1:0.1,2:0.25,3:0.5,4:1}[n] || 0);
// Xáo trộn thứ tự câu hỏi
function shuffleArray(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
}

// Tạo đề thi thử gồm 24 câu MCQ và 4 câu Đúng/Sai
function generateMockExam() {
    const mcqQuestions = BANK.filter(q => q.type === 'mcq');
    const tfQuestions = BANK.filter(q => q.type === 'tf');

    if (mcqQuestions.length < 24 || tfQuestions.length < 4) {
        alert('Ngân hàng câu hỏi không đủ để tạo đề thi!');
        return BANK.slice();
    }

    const selectedMCQ = shuffleArray(mcqQuestions).slice(0, 24);
    const selectedTF = shuffleArray(tfQuestions).slice(0, 4);

    // Trộn thứ tự 28 câu trong đề thi
    return shuffleArray([...selectedMCQ, ...selectedTF]);
}
const escapeHTML = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Preserve inline code-like fragments visually while escaping unsafe HTML.
function rich(s){return escapeHTML(s).replace(/(&lt;\/?[\w!:-]+[^&]*?&gt;)/g,'<code>$1</code>');}
function setView(v){document.querySelectorAll('.view').forEach(x=>x.classList.remove('active'));$(v+'View').classList.add('active');state.view=v;window.scrollTo({top:0,behavior:'smooth'});}
function localHistory(){try{return JSON.parse(localStorage.getItem(HISTORY_KEY)||'[]')}catch{return []}}
function saveLocal(){localStorage.setItem(HISTORY_KEY,JSON.stringify(state.history.slice(0,40)))}
function setSync(text,online=false){$('syncStatus').innerHTML='<i></i> '+text;$('syncStatus').classList.toggle('online',online)}
function firebaseReady(){return window.FIREBASE_CONFIG && window.FIREBASE_CONFIG.apiKey && !window.FIREBASE_CONFIG.apiKey.startsWith('YOUR_') && window.FIREBASE_CONFIG.databaseURL && !window.FIREBASE_CONFIG.databaseURL.includes('YOUR_PROJECT_ID')}
function initFirebase(){
 if(!firebaseReady()||!window.firebase){setSync('Chỉ lưu trên thiết bị');return}
 try{if(!firebase.apps.length)firebase.initializeApp(window.FIREBASE_CONFIG);state.auth=firebase.auth();state.db=firebase.database();
 state.auth.onAuthStateChanged(async user=>{state.user=user||null;if(user){setSync('Đang đồng bộ',true);$('signedEmail').textContent=user.email||'Tài khoản';$('authForms').hidden=true;$('signedInPanel').hidden=false;await loadCloudHistory()}else{setSync('Chưa đăng nhập');$('authForms').hidden=false;$('signedInPanel').hidden=true;state.history=localHistory();renderHistory()}});
 }catch(e){console.error(e);setSync('Lỗi cấu hình Firebase')}
}
async function loadCloudHistory(){if(!state.user||!state.db)return;try{const snap=await state.db.ref('users/'+state.user.uid+'/attempts').limitToLast(40).once('value');const cloud=Object.values(snap.val()||{}).sort((a,b)=>(b.timestamp||0)-(a.timestamp||0));const local=localHistory();const ids=new Set(cloud.map(x=>x.id));state.history=[...cloud,...local.filter(x=>!ids.has(x.id))].sort((a,b)=>(b.timestamp||0)-(a.timestamp||0)).slice(0,40);saveLocal();renderHistory();setSync('Đã đồng bộ',true)}catch(e){console.error(e);setSync('Không thể đồng bộ')}}
async function persistResult(result){state.history.unshift(result);state.history=state.history.slice(0,40);saveLocal();renderHistory();if(state.user&&state.db){try{await state.db.ref('users/'+state.user.uid+'/attempts/'+result.id).set(result);setSync('Đã lưu lên đám mây',true)}catch(e){console.error(e);setSync('Đã lưu trên máy · lỗi đồng bộ')}}else setSync('Đã lưu trên thiết bị')}
function renderHistory(){const el=$('recentHistory');if(!state.history.length){el.innerHTML='<div class="empty-state">Bạn chưa có kết quả nào. Hoàn thành một lượt học để xem tiến độ tại đây.</div>';return}
 el.innerHTML=state.history.slice(0,4).map(h=>`<div class="history-row"><div><b>${h.mode==='exam'?'Thi thử':'Luyện tập'} · ${h.total||216} câu</b><small>${new Date(h.timestamp).toLocaleString('vi-VN')}</small></div><div class="history-score">${Number(h.score10||0).toFixed(2)}<small>/10</small></div></div>`).join('')}
function start(mode){
    state.mode = mode;

    // Luyện tập: giữ nguyên toàn bộ ngân hàng câu hỏi
    // Thi thử: lấy ngẫu nhiên 24 MCQ + 4 câu Đúng/Sai
    state.items = mode === 'exam'
        ? generateMockExam()
        : BANK.slice();

    state.index = 0;
    state.answers = {};
    state.submitted = {};
    state.filter = 'all';
    state.remaining = 90 * 60;
    state.attemptId = 'a' + Date.now();
    state.review = false; $('studyModeLabel').textContent=mode==='practice'?'CHẾ ĐỘ LUYỆN TẬP':'CHẾ ĐỘ THI THỬ';$('timerWrap').hidden=mode!=='exam';$('submitExam').hidden=mode!=='exam';$('studyBottomNote').textContent=mode==='practice'?'Chọn đáp án để xem kết quả ngay.':'Đáp án của bạn sẽ được lưu tự động trong phiên thi.';
 setView('study');renderQuestion();renderNavigator();if(mode==='exam')startTimer();else stopTimer()}
function startTimer(){stopTimer();updateTimer();state.timer=setInterval(()=>{state.remaining--;updateTimer();if(state.remaining<=0){stopTimer();finish(true)}},1000)}
function stopTimer(){if(state.timer){clearInterval(state.timer);state.timer=null}}
function updateTimer(){const m=Math.floor(state.remaining/60),s=state.remaining%60;$('timer').textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');$('timerWrap').style.background=state.remaining<300?'#ffe5e8':'#fff0f1'}
function answeredCount(){return Object.keys(state.answers).filter(k=>state.answers[k]!==null && state.answers[k]!==undefined && (typeof state.answers[k]==='string'||Object.keys(state.answers[k]).length>0)).length}
function isDone(q){const a=state.answers[q.id];if(q.type==='mcq')return !!a;if(!a)return false;return ['a','b','c','d'].every(k=>typeof a[k]==='boolean')}
function renderQuestion(){const q=state.items[state.index];if(!q)return;$('progressText').textContent=`Câu ${state.index+1} / ${state.items.length}`;$('answeredText').textContent=`Đã trả lời ${answeredCount()}`;$('progressBar').style.width=((state.index+1)/state.items.length*100)+'%';$('questionNumber').textContent='CÂU '+String(q.id).padStart(3,'0');$('questionType').textContent=q.type==='mcq'?'TRẮC NGHIỆM 4 LỰA CHỌN':'TRẮC NGHIỆM ĐÚNG / SAI';$('questionPrompt').innerHTML=rich(q.prompt);
 const area=$('answerArea'),fb=$('feedback');fb.hidden=true;area.innerHTML='';
 if(q.type==='mcq'){const chosen=state.answers[q.id]||'';Object.entries(q.options).forEach(([key,val])=>{const label=document.createElement('label');label.className='option'+(chosen===key?' selected':'');if(state.mode==='practice'&&state.submitted[q.id]){if(key===q.answer)label.classList.add('correct');else if(key===chosen)label.classList.add('incorrect')}
 label.innerHTML=`<input type="radio" name="mcq" value="${key}" ${chosen===key?'checked':''} ${state.mode==='practice'&&state.submitted[q.id]?'disabled':''}><span class="option-key">${key}</span><span class="option-text">${rich(val)}</span>`;label.addEventListener('click',()=>chooseMCQ(q,key));area.appendChild(label)})}
 else{const chosen=state.answers[q.id]||{};q.statements.forEach(st=>{const row=document.createElement('div');row.className='tf-statement';const picked=chosen[st.key];row.innerHTML=`<div class="option-key">${st.key.toUpperCase()}</div><div class="tf-text">${rich(st.text)}</div><div class="tf-controls"><button class="tf-btn ${picked===true?'active true':''}" data-v="true">Đúng</button><button class="tf-btn ${picked===false?'active false':''}" data-v="false">Sai</button></div>`;row.querySelectorAll('button').forEach(btn=>{btn.disabled=state.mode==='practice'&&!!state.submitted[q.id];btn.addEventListener('click',()=>chooseTF(q,st.key,btn.dataset.v==='true'))});if(state.mode==='practice'&&state.submitted[q.id]){const mark=document.createElement('span');mark.className='tf-result';mark.textContent=st.answer?' · Đáp án: Đúng':' · Đáp án: Sai';row.querySelector('.tf-text').appendChild(mark)}area.appendChild(row)})}
 if(state.mode==='practice'&&state.submitted[q.id])renderFeedback(q);
 $('prevQuestion').disabled=state.index===0;$('prevQuestion').style.opacity=state.index===0?'.4':'1';$('nextQuestion').textContent=state.index===state.items.length-1?(state.mode==='exam'?'Kiểm tra bài →':'Hoàn thành →'):'Câu tiếp theo →';renderNavigator()}
function chooseMCQ(q,key){if(state.mode==='practice'&&state.submitted[q.id])return;state.answers[q.id]=key;if(state.mode==='practice')state.submitted[q.id]=true;renderQuestion()}
function chooseTF(q,key,val){if(state.mode==='practice'&&state.submitted[q.id])return;state.answers[q.id]={...(state.answers[q.id]||{}),[key]:val};if(state.mode==='practice'&&['a','b','c','d'].every(k=>typeof state.answers[q.id][k]==='boolean'))state.submitted[q.id]=true;renderQuestion()}
function tfCorrectCount(q){const a=state.answers[q.id]||{};return q.statements.filter(st=>a[st.key]===st.answer).length}
function renderFeedback(q){const fb=$('feedback');fb.hidden=false;if(q.type==='mcq'){const ok=state.answers[q.id]===q.answer;fb.className='feedback '+(ok?'good':'bad');fb.textContent=ok?'Chính xác! Bạn đã chọn đúng đáp án.':`Chưa chính xác. Đáp án đúng là ${q.answer}.`;return}
 const n=tfCorrectCount(q),pts=scoreTF(n);fb.className='feedback '+(n===4?'good':'bad');fb.textContent=`Bạn đúng ${n}/4 ý · Đạt ${pts.toLocaleString('vi-VN')} điểm cho câu này. Thang điểm: 0 ý = 0; 1 ý = 0,1; 2 ý = 0,25; 3 ý = 0,5; 4 ý = 1,0.`}
function renderNavigator(){const grid=$('questionGrid');$('navCount').textContent=state.items.length+' câu';grid.innerHTML='';state.items.forEach((q,i)=>{if(state.filter!=='all'&&q.type!==state.filter)return;const b=document.createElement('button');b.className='q-number'+(i===state.index?' current':'')+(isDone(q)?' done':'');b.textContent=q.id;b.title='Câu '+q.id;b.addEventListener('click',()=>{state.index=i;renderQuestion()});grid.appendChild(b)})}
function goNext(){if(state.index<state.items.length-1){state.index++;renderQuestion()}else if(state.mode==='practice'){finish(false)}else{$('questionGrid').scrollIntoView({behavior:'smooth',block:'nearest'});if(confirm('Bạn đã đến câu cuối. Bạn có muốn nộp bài ngay không?'))finish(false)}}
function goPrev(){if(state.index>0){state.index--;renderQuestion()}}
function calculate() {
    let mcqCorrect = 0;
    let mcqAnswered = 0;
    let tfPoints = 0;
    let tfMax = 0;
    let tfPerfect = 0;
    let tfAnswered = 0;

    const detail = [];

    // Chỉ tính những câu thực sự xuất hiện trong lượt làm bài
    state.items.forEach(q => {
        const a = state.answers[q.id];

        if (q.type === 'mcq') {
            if (a) mcqAnswered++;

            const ok = a === q.answer;
            if (ok) mcqCorrect++;

            detail.push({
                id: q.id,
                type: q.type,
                correct: ok,
                answer: q.answer,
                user: a || 'Chưa trả lời'
            });

        } else {
            const n = tfCorrectCount(q);
            const points = scoreTF(n);

            tfPoints += points;
            tfMax += 1;

            if (n === 4) tfPerfect++;
            if (a && Object.keys(a).length) tfAnswered++;

            detail.push({
                id: q.id,
                type: q.type,
                correct: n === 4,
                correctCount: n,
                points,
                answers: q.statements.map(s => ({
                    key: s.key,
                    expected: s.answer,
                    user: a?.[s.key]
                }))
            });
        }
    });

    const mcqTotal = state.items.filter(q => q.type === 'mcq').length;
    const tfTotal = state.items.filter(q => q.type === 'tf').length;

    const mcqRaw = mcqCorrect * 0.25;
    const raw = mcqRaw + tfPoints;

    // Thi thử: tối đa 10 điểm
    // Luyện tập: giữ nguyên thang điểm cũ trên toàn bộ ngân hàng
    const max = state.mode === 'exam'
        ? 10
        : 191 * 0.25 + 25;

    const score10 = raw / max * 10;

    return {
        mcqCorrect,
        mcqAnswered,
        mcqTotal,
        mcqRaw,
        tfPoints,
        tfMax,
        tfTotal,
        tfPerfect,
        tfAnswered,
        raw,
        max,
        score10,
        detail
    };
}
async function finish(auto = false) {
    if (state.mode === 'practice' && !auto) {
        const unanswered = state.items.filter(q => !isDone(q)).length;

        if (unanswered && !confirm(
            `Còn ${unanswered} câu chưa trả lời. Kết thúc lượt luyện tập?`
        )) return;
    }

    stopTimer();

    const r = calculate();

    const result = {
        id: state.attemptId || 'a' + Date.now(),
        mode: state.mode,
        total: state.items.length,
        score10: r.score10,
        mcqCorrect: r.mcqCorrect,
        mcqAnswered: r.mcqAnswered,
        mcqTotal: r.mcqTotal,
        tfPoints: r.tfPoints,
        tfMax: r.tfMax,
        tfTotal: r.tfTotal,
        tfPerfect: r.tfPerfect,
        raw: r.raw,
        max: r.max,
        timestamp: Date.now(),
        duration: state.mode === 'exam'
            ? 90 * 60 - state.remaining
            : null,
        autoSubmitted: auto,
        detail: r.detail
    };

    state.lastResult = result;

    await persistResult(result);
    showResult(result);
}
function showResult(res){$('scoreValue').textContent=res.score10.toFixed(2);$('scoreRing').style.setProperty('--score',(res.score10*10)+'%');$('resultSubtitle').textContent=(res.mode==='exam'?'Bài thi thử':'Lượt luyện tập')+' · '+new Date(res.timestamp).toLocaleString('vi-VN');$('scoreTitle').textContent=res.score10>=8?'Rất tốt!':res.score10>=6.5?'Khá tốt!':res.score10>=5?'Đã có nền tảng!':'Tiếp tục cố gắng!';$('scoreDescription').textContent='Hãy xem lại các câu chưa chính xác để củng cố kiến thức.';$('scoreBreakdown').innerHTML = `
    <span>Trắc nghiệm đúng
        <b>${res.mcqCorrect}/${res.mcqTotal ?? 191}</b>
    </span>

    <span>Điểm Đúng/Sai
        <b>${Number(res.tfPoints).toFixed(2)}/${res.tfMax ?? 25}</b>
    </span>

    <span>Điểm thô
        <b>${Number(res.raw).toFixed(2)}/${Number(res.max).toFixed(2)}</b>
    </span>
`;$('scoreBreakdown').innerHTML = `
    <span>Trắc nghiệm đúng
        <b>${res.mcqCorrect}/${res.mcqTotal ?? 191}</b>
    </span>

    <span>Điểm Đúng/Sai
        <b>${Number(res.tfPoints).toFixed(2)}/${res.tfMax ?? 25}</b>
    </span>

    <span>Điểm thô
        <b>${Number(res.raw).toFixed(2)}/${Number(res.max).toFixed(2)}</b>
    </span>
`;$('reviewPanel').hidden=true;$('reviewAnswers').textContent='Xem lại bài làm';renderReview(res);setView('result')}
function renderReview(res){const el=$('reviewList');el.innerHTML=res.detail.map(d=>{const q=BANK[d.id-1];if(d.type==='mcq')return `<div class="review-item"><b>Câu ${d.id} · ${d.correct?'<span class="review-correct">Đúng</span>':'<span class="review-wrong">Sai</span>'}</b><p>${escapeHTML(q.prompt)}</p><p>Bạn chọn: ${escapeHTML(d.user)} · Đáp án: ${d.answer}</p></div>`;return `<div class="review-item"><b>Câu ${d.id} · ${d.correct?'<span class="review-correct">Đúng cả 4 ý</span>':'<span class="review-wrong">Đúng '+d.correctCount+'/4 ý · '+d.points+' điểm</span>'}</b><p>${escapeHTML(q.prompt)}</p><p>${d.answers.map(a=>a.key.toUpperCase()+': bạn chọn '+(a.user===true?'Đúng':a.user===false?'Sai':'Chưa chọn')+' · đáp án '+(a.expected?'Đúng':'Sai')).join(' | ')}</p></div>`}).join('')}
function showAccount(){$('accountModal').hidden=false;$('authMessage').textContent='';if(state.user){$('authForms').hidden=true;$('signedInPanel').hidden=false;$('signedEmail').textContent=state.user.email||'Tài khoản'}else{$('authForms').hidden=false;$('signedInPanel').hidden=true}}
async function authAction(type){const email=$('authEmail').value.trim(),password=$('authPassword').value;if(!state.auth){$('authMessage').textContent='Firebase chưa được cấu hình. Hãy xem README để kết nối Firebase.';return}if(!email||!password){$('authMessage').textContent='Vui lòng nhập email và mật khẩu.';return}try{$('authMessage').textContent='Đang xử lý...';if(type==='login')await state.auth.signInWithEmailAndPassword(email,password);else await state.auth.createUserWithEmailAndPassword(email,password);$('authMessage').textContent='Thành công!'}catch(e){$('authMessage').textContent=({ 'auth/invalid-email':'Email không hợp lệ.','auth/user-not-found':'Không tìm thấy tài khoản.','auth/wrong-password':'Mật khẩu chưa đúng.','auth/email-already-in-use':'Email này đã được đăng ký.','auth/weak-password':'Mật khẩu cần ít nhất 6 ký tự.','auth/invalid-credential':'Email hoặc mật khẩu không chính xác.'})[e.code]||e.message}}
$('startPractice').onclick=$('practiceCard').onclick=()=>start('practice');$('startExam').onclick=$('examCard').onclick=()=>start('exam');$('backHome').onclick=()=>{stopTimer();setView('home')};$('prevQuestion').onclick=goPrev;$('nextQuestion').onclick=goNext;$('submitExam').onclick=()=>{const left=BANK.filter(q=>!isDone(q)).length;if(confirm(`Bạn còn ${left} câu chưa hoàn thành. Nộp bài thi?`))finish(false)};document.querySelectorAll('.filter-btn').forEach(b=>b.onclick=()=>{state.filter=b.dataset.filter;document.querySelectorAll('.filter-btn').forEach(x=>x.classList.toggle('active',x===b));renderNavigator()});$('toggleNavigator').onclick=()=>{$('questionGrid').hidden=!$('questionGrid').hidden};$('accountBtn').onclick=showAccount;$('closeAccount').onclick=()=>$('accountModal').hidden=true;$('accountModal').addEventListener('click',e=>{if(e.target===$('accountModal'))$('accountModal').hidden=true});$('loginBtn').onclick=()=>authAction('login');$('registerBtn').onclick=()=>authAction('register');$('logoutBtn').onclick=()=>state.auth.signOut();$('allHistoryBtn').onclick=()=>{alert(state.history.length?state.history.map(h=>`${h.mode==='exam'?'Thi thử':'Luyện tập'} · ${Number(h.score10).toFixed(2)}/10 · ${new Date(h.timestamp).toLocaleString('vi-VN')}`).join('\\n'):'Chưa có lịch sử')};$('reviewAnswers').onclick=()=>{$('reviewPanel').hidden=!$('reviewPanel').hidden;$('reviewAnswers').textContent=$('reviewPanel').hidden?'Xem lại bài làm':'Ẩn phần xem lại'};$('retryExam').onclick=()=>start(state.lastResult?.mode||'exam');$('resultHome').onclick=$('resultHome2').onclick=()=>setView('home');$('homeBrand').onclick=e=>{e.preventDefault();stopTimer();setView('home')};
state.history=localHistory();renderHistory();initFirebase();
if('serviceWorker' in navigator && location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();