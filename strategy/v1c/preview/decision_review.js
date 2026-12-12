/* Internal DI preview only. Read existing scores; never rerank or infer live state. */
function diPreviewPair(rows,enemyNames,weight){
 const pair=rows.slice(0,2);
 if(!pair.length)return {status:'NONE',names:[]};
 const names=pair.map(x=>x.n);
 if(pair.length===1)return {status:'ONLY_ELIGIBLE',names};
 if(!enemyNames.length)return {status:'UNKNOWN_CONTEXT',names};
 const [a,b]=pair,w=1-weight/100,margin=a.rawScore-b.rawScore;
 const diffs=['counter','composition','identity'].map(k=>w*(a.groups[k]-b.groups[k]));
 const fixed=margin-diffs.reduce((s,v)=>s+v,0);
 const lower=fixed+diffs.reduce((s,v)=>s+Math.min(0,v),0);
 const upper=fixed+diffs.reduce((s,v)=>s+Math.max(0,v),0);
 return {status:lower>1e-7||upper< -1e-7?'STABLE_UNDER_TESTED_COMPONENT_MASKS':'REVIEW_BOTH',names,lower,upper};
}
function diPreviewSummary(rows){
 const a=ns(S.picks,S.side),e=ns(S.picks,opp(S.side));
 const info=diPreviewPair(rows,e,S.weight);
 if(info.names.length<2)return '';
 const labels={UNKNOWN_CONTEXT:'Chưa rõ đối thủ: chưa đủ căn cứ chọn theo cơ chế.',
 REVIEW_BOTH:'Cân nhắc cả hai: ưu thế điểm có thể đổi khi bỏ một số thành phần heuristic.',
 STABLE_UNDER_TESTED_COMPONENT_MASKS:'Thứ tự hai lựa chọn không đổi trong phép kiểm tra giới hạn này.'};
 const note=S.weight===100?'Chế độ 100% meta: đây là so sánh theo snapshot, không kiểm chứng ưu thế cơ chế.':'Chỉ đối chiếu 3 nhóm điểm hiện có; không phải xác suất thắng hoặc độ tin cậy thực nghiệm.';
 const content=rows.slice(0,2).map(x=>{
  const specialist=specialistWindows1c({n:x.n,allyNames:a,enemyNames:e});
  // Preserve the existing context rule order and source pointers; do not invent
  // negative capabilities when no specialist rule has matched.
  const lines=specialist.length?specialist.slice(0,2).map(z=>'<p class="caption">'+H(z.text)+' '+z.sourceUrls.map((u,i)=>'<a href="'+H(u)+'" target="_blank" rel="noopener noreferrer">Nguồn '+(i+1)+'</a>').join(' ')+'</p>').join(''):
   '<p class="caption">Chưa có ghi chú specialist khớp đội hình; không suy ra tướng thiếu công cụ.</p>';
  return '<div data-di-preview-option="'+H(x.n)+'"><b>'+H(x.n)+'</b>'+lines+'</div>';
 }).join('');
 return '<details data-di-preview class="note"><summary>So sánh 2 lựa chọn đầu · thử nghiệm</summary><p>'+H(labels[info.status])+'</p>'+content+'<small>'+H(note)+' Giữ nguyên thứ hạng bên dưới; chưa xác thực client.</small></details>';
}

/* Roster-wide conditional alternatives, from existing reviewed pair index.
   No new champion-specific activation or ranking weights. */
function diPreviewContextNotes(n,allyNames,enemyNames,knownAdc){
 const claims=new Map(RESEARCH1C.claims.map(x=>[x.id,x]));
 const relations={attack_denial:'B',retaliation:'B',attack_slow:'B',dash_gate:'B',cc_immunity:'B',cleanse_window:'A',magic_shield:'B',projectile_denial:'B',lethal_gate:'B',reset_gate:'B',revive_window:'B',single_spell_block:'B',self_cleanse:'B',peel_displacement:'B',first_immobilization:'B'};
 const pairs=INTELLIGENCE1C.reviewedPairWindows(n,allyNames,enemyNames);
 const seen=new Set(),notes=[];
 for(const row of pairs){
  const [a,b]=row.claimIds.map(id=>claims.get(id));
  if(!a||!b||a.level!=='E3'||b.level!=='E3')continue;
  const own=a.champion===n?'A':b.champion===n?'B':null;if(!own)continue;
  const key=[row.side,row.relation,...row.claimIds.slice().sort()].join('|');
  if(seen.has(key))continue;seen.add(key);
  notes.push({...row,affordance:row.side==='ally'&&row.group==='coordination'||row.side==='enemy'&&relations[row.relation]===own});
 }
 // Preserve the already reviewed specialist notes as supplementary scope, not the main engine.
 const positive=new Set(['1c-context-specialist-magic','1c-context-specialist-peel','1c-context-specialist-frontline']);
 for(const row of specialistWindows1c({n,allyNames,enemyNames}))notes.push({...row,affordance:positive.has(row.id)&&(row.id!=='1c-context-specialist-peel'||knownAdc)});
 return notes;
}
function diPreviewAlternatives(allRows,allyNames,enemyNames,knownAdc){
 if(!allyNames.length&&!enemyNames.length)return [];
 return allRows.flatMap((x,i)=>{
  if(i<5)return [];
  const notes=diPreviewContextNotes(x.n,allyNames,enemyNames,knownAdc),matched=notes.filter(z=>z.affordance);
  return matched.length?[{n:x.n,rank:i+1,matched,tradeoffs:notes.filter(z=>!z.affordance)}]:[];
 });
}
function diPreviewAlternativeUI(allRows){
 const a=ns(S.picks,S.side),e=ns(S.picks,opp(S.side)),rows=diPreviewAlternatives(allRows,a,e,!!S.picks[S.side+'4']);
 if(!rows.length)return '';
 const renderNotes=xs=>xs.map(z=>'<p class="caption">'+H(z.text)+' '+z.sourceUrls.map((u,i)=>'<a href="'+H(u)+'" target="_blank" rel="noopener noreferrer">Nguồn '+(i+1)+'</a>').join(' ')+'</p>').join('');
 const section=(xs,label)=>xs.length?'<details><summary>'+H(label)+' · '+xs.length+'</summary>'+renderNotes(xs)+'</details>':'';
 return '<details class="note" data-di-alternatives><summary>Ngoài top 5 · '+rows.length+' lựa chọn theo cơ chế</summary><p class="caption">Cân nhắc thêm theo cơ chế đã đối chiếu của cả hai phe, không nâng hạng. Khớp điều kiện không đồng nghĩa pick tốt hơn; thứ tự vẫn theo Strat.</p>'+rows.map(x=>'<div data-di-alternative="'+H(x.n)+'" class="strat-pick"><span class="caption">'+x.rank+'</span><div><b>'+H(x.n)+'</b>'+renderNotes(x.matched.slice(0,1))+section(x.matched.slice(1),'Cơ chế khác')+section(x.tradeoffs,'Điều kiện và rủi ro')+'</div><button data-strat="pick" data-name="'+H(x.n)+'">Chọn</button></div>').join('')+'</details>';
}
