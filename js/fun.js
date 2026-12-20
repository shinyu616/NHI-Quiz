const PREVIEW_KEY='pharmacy-learning-nhi-audit-preview-20261220';
let attempts=[], practiceXP=0, storageOk=true;
try{const saved=JSON.parse(localStorage.getItem(PREVIEW_KEY)||'{}');attempts=Array.isArray(saved.attempts)?saved.attempts:[];practiceXP=Number(saved.practiceXP)||0}catch{storageOk=false}
function persistPreview(){try{localStorage.setItem(PREVIEW_KEY,JSON.stringify({attempts,practiceXP}));storageOk=true}catch{storageOk=false}}
function updateDashboard(){
 $('stats-attempts').textContent=attempts.length;
 $('stats-xp').textContent=(practiceXP+attempts.reduce((n,r)=>n+r.correct*10,0))+' XP';
 $('stats-best').textContent=attempts.length?Math.max(...attempts.map(r=>r.score))+' 分':'—';
}
function saveAttempt(category,topic,session,total,score){
 attempts.unshift({category,topic,correct:session.score,total,score,date:new Date().toISOString()});persistPreview();updateDashboard();
}
function updateActivity(mode,answers,total){
 const correct=answers.filter(a=>a.correct).length;let streak=0;
 for(let i=answers.length-1;i>=0&&answers[i].correct;i--)streak++;
 $(mode==='quiz'?'progress-bar':'match-bar').style.width=(answers.length/total*100)+'%';
 $(mode+'-xp').textContent=correct*10+' XP';
 $(mode+'-streak').textContent=(streak>=3?'🔥 ':'')+'連續答對 '+streak+' 題';
}
function animateFeedback(el,ok){el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');if(ok)el.setAttribute('aria-label','答對，獲得十點積分');else el.removeAttribute('aria-label')}
function celebrate(){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const layer=$('confetti');layer.replaceChildren();const colors=['#1eae92','#7663ed','#ffcb4f','#f28aa6'];
 for(let i=0;i<34;i++){let el=document.createElement('i');el.className='confetti-piece';el.style.left=(Math.random()*100)+'%';el.style.background=colors[i%colors.length];el.style.setProperty('--dx',(Math.random()*130-65)+'px');el.style.animationDelay=(Math.random()*.35)+'s';layer.append(el)}
 setTimeout(()=>layer.replaceChildren(),2200);
}
function node(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function action(text,onclick,cls='secondary'){const b=node('button',text,cls);b.type='button';b.onclick=onclick;return b}
function csvDownload(rows,name){
 const csv='\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""').replace(/^[=+\-@]/,m=>"'"+m)+'"').join(',')).join('\n');
 const a=node('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));a.download=name;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)
}
function showMatchReview(){
 const box=$('match-review');box.replaceChildren();matchState.answers.forEach((a,i)=>{
 const d=node('div',undefined,'review-item');d.append(node('strong','第 '+(i+1)+' 題：'+a.question),node('div','你的答案：'+a.selectedAnswer,a.correct?'right':'wrong-text'),node('div','正確答案：'+a.correctAnswer,'right'));box.append(d)
 });box.classList.remove('hidden');$('match-download').classList.remove('hidden')
}
$('match-download').onclick=()=>csvDownload([['認識藥品測驗成績'],['卡號',matchState.cardNumber],['身分',matchState.role],['測驗主題',matchingTitle()],['分數',Math.round(matchState.score/matchState.questions.length*100)],[],['題號','題目','你的答案','正確答案','結果'],...matchState.answers.map((a,i)=>[i+1,a.question,a.selectedAnswer,a.correctAnswer,a.correct?'答對':'答錯'])],'Pharmacy_Drug_Score.csv');
$('history-open').onclick=()=>{show('history');renderHistory()};
$('history-back').onclick=()=>show('start');
$('history-export').onclick=()=>csvDownload([['時間','類別','主題','答對','總題數','分數'],...attempts.map(r=>[new Date(r.date).toLocaleString('zh-TW'),r.category,r.topic,r.correct,r.total,r.score])],'Pharmacy_Local_History.csv');
$('history-clear').onclick=()=>{if(confirm('確定清除本瀏覽器內的學習紀錄與積分？正式紀錄不受影響。')){attempts=[];practiceXP=0;persistPreview();renderHistory();updateDashboard()}};
function renderHistory(){let list=$('history-list');list.replaceChildren();if(!attempts.length)list.append(node('p','尚未完成測驗，開始第一個學習任務吧！','muted'));if(!storageOk)list.append(node('p','瀏覽器不允許永久保存，請下載 CSV 保存紀錄。','error'));for(const a of attempts){let r=node('div',undefined,'record'),d=node('div');d.append(node('strong',a.topic),node('small',a.category+'｜'+new Date(a.date).toLocaleString('zh-TW')));r.append(d,node('span',a.score+' 分','record-score'));list.append(r)}$('history-export').disabled=!attempts.length}
$('quiz-home').onclick=()=>{if(state.locked===false||state.answers.length<state.questions.length){if(!confirm('離開會放棄本次尚未完成的測驗，確定返回？'))return}show('start')};
const gameBanks={common:COMMON_BULK_DATA,similar:SIMILAR_TABLETS_DATA,rare:RARE_BULK_DATA,blister:MATCH_DATA};
let gameMode='flash',g=null;
document.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>{gameMode=b.dataset.game;show('games');startGame()});
$('game-back').onclick=()=>show('start');$('game-bank').onchange=()=>startGame();
function startGame(){
 const pool=gameBanks[$('game-bank').value].filter(d=>typeof d.image==='string'&&d.image.startsWith('assets/drugs/'));
 if(gameMode==='flash'){g={deck:shuffle(pool),index:0,flipped:false,seen:new Set(),complete:false};$('game-title').textContent='藥品翻翻卡';renderFlash()}
 else{const deck=shuffle(pool).filter((d,i,a)=>a.findIndex(x=>x.name===d.name)===i).slice(0,4);g={deck,right:shuffle(deck),done:new Set(),selected:null,mistakes:0,complete:false};$('game-title').textContent='藥品配對遊戲';renderPair()}
}
function setGameProgress(n,total){$('game-bar').style.width=100*n/total+'%';$('game-counter').textContent=n+' / '+total+' 已完成'}
function photoNode(d,alt='藥品照片'){const img=node('img',undefined,'game-photo');img.src=new URL(d.image.replace(/^assets\/drugs\//, ''),drugImageBase).href;img.alt=alt;return img}
function renderFlash(){
 const b=$('game-body');b.replaceChildren();setGameProgress(g.seen.size,g.deck.length);const d=g.deck[g.index];
 const card=action('',()=>{g.flipped=!g.flipped;if(g.flipped)g.seen.add(d.id);renderFlash()},'flash-card'+(g.flipped?' flipped':''));
 card.setAttribute('aria-pressed',String(g.flipped));
 if(g.flipped){card.append(photoNode(d,d.name),node('strong',d.name),node('div','規格：'+d.dose),node('div','原題庫適應症：'+d.indication),node('span','點擊翻回','muted'))}
 else{card.append(photoNode(d),node('strong','你認得這個藥品嗎？'),node('span','點一下翻面查看答案','muted'))}
 b.append(node('p','第 '+(g.index+1)+' 張／共 '+g.deck.length+' 張','muted'),card);
 const buttons=node('div',undefined,'flash-buttons');const prev=action('上一張',()=>{g.index--;g.flipped=false;renderFlash()});prev.disabled=g.index===0;buttons.append(prev);
 const next=action(g.index===g.deck.length-1?'完成／重新練習':'下一張',()=>{
 if(g.index===g.deck.length-1){if(g.seen.size===g.deck.length){if(!g.complete){practiceXP+=g.deck.length;persistPreview();g.complete=true;celebrate()}b.replaceChildren(node('div','完成全部 '+g.deck.length+' 張翻卡！','pair-results'),action('再練一次',startGame,'primary'));setGameProgress(g.deck.length,g.deck.length)}else{const first=g.deck.findIndex(x=>!g.seen.has(x.id));g.index=first;g.flipped=false;renderFlash()}}else{g.index++;g.flipped=false;renderFlash()}},'primary');buttons.append(next);b.append(buttons);
}
function renderPair(){
 const b=$('game-body');b.replaceChildren();setGameProgress(g.done.size,g.deck.length);
 b.append(node('p','先選左側照片，再點選右側藥名。答錯可以重試。','muted'));
 const board=node('div',undefined,'pair-board'),left=node('div',undefined,'pair-column'),right=node('div',undefined,'pair-column');
 for(const d of g.deck){const btn=action('',()=>{g.selected=d.id;renderPair()},'pair-btn'+(g.done.has(d.id)?' done':g.selected===d.id?' selected':''));btn.append(photoNode(d,'待辨識藥品照片'));btn.setAttribute('aria-label','照片 '+(g.deck.indexOf(d)+1));btn.setAttribute('aria-pressed',String(g.selected===d.id));btn.disabled=g.done.has(d.id);left.append(btn)}
 for(const d of g.right){const btn=action(d.name,()=>{if(!g.selected){$('pair-feedback').textContent='請先選一張左側照片。';return}if(g.selected===d.id){g.done.add(d.id);g.selected=null;renderPair();$('pair-feedback').textContent='配對成功！';if(g.done.size===g.deck.length&&!g.complete){g.complete=true;practiceXP+=g.deck.length*10;persistPreview();celebrate()}}else{g.mistakes++;btn.classList.add('error-pair');$('pair-feedback').textContent='還沒配對成功，再試一次！';setTimeout(()=>btn.classList.remove('error-pair'),450)}},'pair-btn'+(g.done.has(d.id)?' done':''));btn.disabled=g.done.has(d.id);right.append(btn)}
 board.append(left,right);b.append(board);let feedback=node('div','已配對 '+g.done.size+' 組，錯誤 '+g.mistakes+' 次。','feedback info');feedback.id='pair-feedback';feedback.setAttribute('aria-live','polite');b.append(feedback);
 if(g.done.size===g.deck.length){const result=node('div',undefined,'pair-results');result.append(node('strong','★ 全部配對成功！'),node('p','完成 '+g.deck.length+' 組 · 獲得 '+g.deck.length*10+' XP · 錯誤 '+g.mistakes+' 次'),action('再挑戰一局',startGame,'primary'));b.append(result)}
}
updateDashboard();
