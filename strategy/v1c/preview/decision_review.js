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
