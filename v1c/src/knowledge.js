/* Positive baseline signals are not absence proofs. Evidence level is not a ranking weight. */
const INTELLIGENCE1C = (()=>{
 const patch='7.3g',fields=['identity','mechanics','damage','durability','mobility','crowdControl','powerCurve','economy','resource','teamfight','macro','counter','synergy','build','failureModes','evidence'];
 const cell=(value,source,limits='',level='E1')=>({level:value===null?'E0':level,value,source:value===null?[]:source,patch,limits});
 const tag=(n,ks)=>ks.filter(k=>has(k,n));
 const positive=(n,ks)=>{const t=tag(n,ks);return t.length?t:null;};
 // Build the field index once; preserve source order and empty cells without rescanning the ledger.
 const fieldClaims=new Map();
 for(const x of RESEARCH1C.claims){const key=x.champion+'|'+x.field;if(!fieldClaims.has(key))fieldClaims.set(key,[]);fieldClaims.get(key).push(x);}
 const profiles=Object.fromEntries(NAMES.map(n=>{
  const r=roles(n),p=profile115(n),id=identity9(n),th=THREAT7[n],ab=FOUNDATION.abilities[n]||[],knownRules=RULE115.filter(x=>!x.x.has(n)&&(x.p.has(n)||x.t.has(n))),exact=EVIDENCE113.rows.filter(x=>x.a===n||x.b===n),sources=[...new Set([...exact.flatMap(x=>x.sources),...knownRules.flatMap(x=>x.providerSources?.[n]||x.basis)])];
  const relation=side=>{const g=knownRules.filter(x=>x.side===side).map(x=>x.id),e=exact.filter(x=>(x.kind==='synergy'?'ally':'enemy')===side).map(x=>x.id);return g.length||e.length?{rules:g,exact:e}:null;};
  const f={
   identity:cell({roles:r,group:group(n),pattern:p.key,label:id.label,window:id.tip},['IDENTITY91_ROWS','KN115.profiles','roles'],'Editorial identity, not exclusive archetype.'),
   mechanics:cell(ab.length?{abilities:ab.map(({slot,name,cd})=>({slot,name,cd})),threat:th?{slot:th[0],advice:th[1]}:null}:null,['FOUNDATION.abilities','THREAT7'],'Names/CD are catalog reference, not full mechanic verification.'),
   damage:cell({roles:r.map(x=>({role:x,type:dmg(n,x)})),signals:tag(n,['auto','dps','poke','ap','mixed','aoe'])},['dmg','TAG'],'Damage family heuristic; no measured shares or uptime.'),
   durability:cell(positive(n,['front','heal','shield']),['TAG'],'Positive signals only; magnitude unknown.'),
   mobility:cell(positive(n,['dash','dive','engage']),['TAG'],'Not a skill-level dash/blink classification.'),
   crowdControl:cell(positive(n,['lock','engage','peel']),['TAG'],'Reliability, duration, delivery not verified by these tags.'),
   powerCurve:cell(positive(n,['early','late']),['TAG'],'No numeric power curve or timing validation.'),
   economy:cell(null,[],'No item/gold dependency evidence.'),
   resource:cell(MANALESS.has(n)?'manaless':null,['MANALESS'],'Other resource types not classified by this registry.'),
   teamfight:cell({pattern:p.key,capabilities:tag(n,['front','engage','peel','dps','poke','lock','anti','reset','dive','aoe'])},['KN115','TAG'],'Intrinsic signals; actual archetype can change mission.'),
   macro:cell(positive(n,['wave','side','early','late']),['TAG'],'No live priority or rotation evidence.'),
   counter:cell(relation('enemy'),['KN115.rules','EVIDENCE113'],'Record references, not measured outcomes.'),
   synergy:cell(relation('ally'),['KN115.rules','EVIDENCE113'],'Record references, not measured outcomes.'),
   build:cell(r.map(x=>({role:x,archetype:arch(n,x),variants:Object.keys(variants(n,x)),roleCore:ROLE_CORE[n+':'+x]||null})),['ROLE_CORE','variants','arch'],'Authored templates, not empirical optimization.'),
   failureModes:cell({dependency:p.dependency,against:p.against,threat:th?.[1]||null},['KN115.patterns','THREAT7'],'Conditional tactical guidance.'),
   evidence:cell({exact:exact.map(x=>x.id),ruleSources:sources},['EVIDENCE113','KN115.sources'],'Prior review ledger; current patch execution untested.')
  };for(const key of fields)f[key].claims=[...(fieldClaims.get(n+'|'+key)||[])];return [n,{champion:n,signals:tag(n,Object.keys(TAG)),fields:f}];
 }));
 const rules=RESEARCH1C.rules;
 const signal=(n,k)=>profiles[n]?.signals.includes(k)||false;
 const matches=(n,keys,any=false)=>any?keys.some(k=>signal(n,k)):keys.every(k=>signal(n,k));
 const infer=(n,a,e,occupied)=>{
  if(!profiles[n])return [];const byPair=new Map();
  for(const r of rules)for(const other of new Set(r.side==='ally'?a:e)){
   if(other===n||!profiles[other])continue;const key=r.side+'|'+other;if(occupied.has(key))continue;
   const provider=matches(n,r.provider)&&matches(other,r.target,r.anyTarget),target=matches(other,r.provider)&&matches(n,r.target,r.anyTarget);
   if(!provider&&!target)continue;
   // In an ambiguous mutual threat, show the risk rather than a favorable claim.
   const asProvider=provider&&!(r.side==='enemy'&&target),row={id:r.id,other,kind:r.side==='ally'?'synergy':asProvider?'counter':'risk',provider:asProvider?n:other,advice:asProvider?r.providerAdvice:r.targetAdvice,basis:['baseline','curated'],priority:r.priority,evidenceLevel:'E2',inputLevel:'E1',patch,rankEffect:'none'};
   const old=byPair.get(key);if(!old||Number(row.kind==='risk')>Number(old.kind==='risk')||(row.kind===old.kind&&row.priority>old.priority))byPair.set(key,row);
  }return [...byPair.values()];
 };
 // Reviewed control-window claims activate conditional advice, never ranking weights or inferred cooldown state.
 const activeControl=RESEARCH1C.claims.filter(x=>x.activation&&!x.activation.ability&&x.level==='E3');
 const controlWindows=(n,enemies)=>{
  if(!profiles[n])return [];const known=[...new Set(enemies)].filter(x=>x!==n&&profiles[x]),rows=[];
  const labels={
   self_cc_immunity:{against:'Nếu Ragnarok đang hoạt động, đừng phụ thuộc vào CC để chặn Olaf; giữ khoảng cách, đổi mục tiêu hoặc giữ khóa tới khi cửa sổ miễn CC kết thúc.',own:'Giữ Ragnarok cho nhịp CC nguy hiểm; miễn CC không phải miễn sát thương. Không mặc định duy trì được cửa sổ nếu mất tiếp xúc.'},
   self_spell_shield:{against:'Nếu Spell Shield còn sẵn, câu hoặc chờ cửa sổ chặn phép hết trước khi dùng kỹ năng khóa chính; không giả định mọi kỹ năng đều bị chặn.',own:'Giữ Spell Shield cho kỹ năng nguy hiểm có thể chặn, không coi khiên là miễn cả chuỗi CC.'},
   magic_shield_cc_immunity:{against:'Nếu Black Shield còn trên mục tiêu, đợi hết hoặc phá khiên bằng sát thương phép phù hợp trước khi nối CC; không coi mọi đồng minh đều miễn CC.',own:'Giữ Black Shield cho bản thân hoặc đồng minh thực sự bị đe dọa; miễn CC chỉ tồn tại khi khiên còn nguyên, không phải chống mọi sát thương.'}
  };
  const row=(x,names,text)=>({id:'1c-control-'+x.champion.toLowerCase(),names,text,evidenceLevel:'E2',inputLevel:'E3',claimId:x.id,sourceUrl:x.source.url,rankEffect:'none'});
  const self=activeControl.find(x=>x.champion===n),lock=known.filter(x=>signal(x,'lock')||signal(x,'engage'));
  if(self&&lock.length)rows.push(row(self,[n,...lock.slice(0,2)],labels[self.activation.kind].own));
  if(signal(n,'lock')||signal(n,'engage'))for(const x of activeControl)if(known.includes(x.champion))rows.push(row(x,[x.champion],labels[x.activation.kind].against));
  return rows.slice(0,2);
 };
 // Typed, ability-scoped access advice: two reviewed descriptions, conditional inference, no ranking effect.
 const reviewedAbilities=new Map(RESEARCH1C.claims.filter(x=>x.level==='E3'&&x.activation?.ability&&!x.activation.kind.startsWith('power_')).map(x=>[x.champion,x]));
 const reviewedPower=new Map(RESEARCH1C.claims.filter(x=>x.level==='E3'&&x.activation?.kind.startsWith('power_')).map(x=>[x.champion,x]));
 const reviewedPair=(family,def,source,other,relation,priority,text)=>({id:'1c-'+family+'-'+def.champion.toLowerCase().replaceAll(' ','-')+'-'+source.champion.toLowerCase().replaceAll(' ','-'),family,relation,priority,names:[other],text,evidenceLevel:'E2',inputLevel:'E3',claimId:def.id,claimIds:[def.id,source.id],sourceUrl:def.source.url,sourceUrls:[def.source.url,source.source.url],rankEffect:'none'});
 const sortWindows=(rows,limit=3)=>rows.sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id)).slice(0,limit);
 const activeAccess=new Map([...reviewedAbilities].filter(([n,x])=>['dash_stop','knockback_peel','dash_entry','blink','unstoppable_entry'].includes(x.activation.kind)));
 const accessWindows=(n,enemies)=>{
  const own=activeAccess.get(n);if(!own)return [];
  const rows=[];
  for(const other of [...new Set(enemies)].sort()){
   if(other===n)continue;const foe=activeAccess.get(other);if(!foe)continue;
   const pair=[own,foe],def=pair.find(x=>['dash_stop','knockback_peel'].includes(x.activation.kind)),move=pair.find(x=>['dash_entry','blink','unstoppable_entry'].includes(x.activation.kind));if(!def||!move)continue;
   const d=def.activation,m=move.activation,protect=def.champion===n;let advice,priority,relation;
   if(m.kind==='unstoppable_entry'){
    relation='unstoppable_exception';priority=3;
    advice=protect?'Paranoia: Nocturne không thể bị gián đoạn trong lúc lao tới. Đừng dựa vào '+d.ability+' để chặn đường bay; giữ vị trí cạnh carry và dùng công cụ phòng thủ sau khi hắn đáp xuống nếu còn trong tầm.':'Paranoia có cửa sổ không thể bị gián đoạn khi lao tới, không phải miễn CC sau khi đáp. Kiểm tra '+d.ability+' của '+def.champion+' và đường rút trước khi chọn mục tiêu.';
   }else if(m.kind==='blink'){
    relation='blink_exception';priority=2;
    if(d.kind==='dash_stop')advice=protect?m.ability+': đây là blink, không mặc định Steadfast Presence chặn được. Giữ vị trí bảo kê và dùng CC phù hợp khi '+move.champion+' xuất hiện trong tầm.':m.ability+' là blink; không đồng nhất với dash để suy ra bị Steadfast Presence chặn. Vẫn kiểm tra trạng thái grounded, CC và đường thoát.';
    else advice=protect?m.ability+': '+move.champion+' có thể xuất hiện hoặc rời tầm bằng blink. Giữ Monsoon cho lúc đối thủ thực sự áp sát; không dùng trước chỉ vì thấy kỹ năng dịch chuyển.':'Monsoon có thể đẩy bạn ra sau khi '+m.ability+' đưa bạn vào tầm. Chọn điểm đến và giữ đường thoát; không mặc định blink miễn CC.';
   }else{
    relation='conditional_dash';priority=1;
    if(d.kind==='dash_stop')advice=protect?'Grand Entrance là cú dash của Rakan. Giữ Steadfast Presence khi Rakan có góc lao qua vùng bảo kê; khả năng chặn phụ thuộc vị trí, thời điểm và điều kiện kỹ năng.':'Nếu Steadfast Presence còn sẵn, tránh dùng Grand Entrance qua vùng của Poppy; câu W hoặc đổi góc, giữ đường rút. Không coi mọi lần lao vào đều bị chặn.';
    else advice=protect?'Nếu Rakan dùng Grand Entrance vào tầm, giữ Monsoon để tách hắn khỏi carry khi có góc phù hợp. Không giả định luôn ngắt được cú lao hoặc hất tung.':'Nếu Monsoon còn sẵn, không ép Grand Entrance khi đồng đội chưa theo kịp; câu công cụ đẩy lùi hoặc đổi góc, giữ đường rút.';
   }
   rows.push(reviewedPair('access',def,move,other,relation,priority,advice));
  }
  // Keep all reviewed access conditions for the five known opponent slots; synthesis handles display priority.
  return sortWindows(rows,5);
 };
 // Damage delivery is scoped to a named ability, not the champion's entire kit.
 const damageWindows=(n,enemies)=>{
  const own=reviewedAbilities.get(n);if(!own)return [];
  const rows=[];
  for(const other of [...new Set(enemies)].sort()){
   if(other===n)continue;const foe=reviewedAbilities.get(other);if(!foe)continue;
   const pair=[own,foe],def=pair.find(x=>['attack_dodge','attack_block_zone','projectile_wall'].includes(x.activation.kind)),source=pair.find(x=>['attack_true_damage','traveling_projectile','beam_spell'].includes(x.activation.kind));if(!def||!source)continue;
   const d=def.activation,s=source.activation,protect=def.champion===n;let relation,priority,advice;
   if(s.kind==='attack_true_damage'&&d.kind!=='projectile_wall'){
    relation='attack_denial';priority=3;
    if(d.kind==='attack_dodge')advice=protect?'Giữ Counter Strike cho nhịp Master Yi đánh với Wuju Style. Sát thương chuẩn không bảo đảm đòn đánh trúng; né đòn hợp lệ và giữ khoảng cách cho cú stun, không coi E là miễn mọi sát thương.':'Nếu Counter Strike còn hoạt động, đừng tiêu cửa sổ Wuju Style vào các đòn bị né; lùi khỏi stun, đổi mục tiêu hoặc đánh tiếp sau E. Không suy ra Alpha Strike chắc chắn xuyên E.';
    else advice=protect?"Giữ Spirit's Refuge cho mục tiêu đang bị Master Yi đánh; đòn đánh bị chặn không bảo đảm truyền Wuju Style. Chỉ bảo vệ trong vùng, không mặc định miễn kỹ năng.":"Nếu mục tiêu ở trong Spirit's Refuge, đừng phí Wuju Style vào đòn bị chặn; đổi mục tiêu hoặc chờ vùng hết. Không coi vùng này là miễn mọi kỹ năng.";
   }else if(s.kind==='traveling_projectile'&&d.kind==='projectile_wall'){
    relation='projectile_denial';priority=3;
    advice=protect?'Giữ Wind Wall trên đường bay của Enchanted Crystal Arrow nếu có thể che mục tiêu; không mặc định tường luôn ở đúng góc hoặc đã sẵn sàng.':'Enchanted Crystal Arrow phụ thuộc đường bay; nếu Wind Wall còn sẵn, đổi góc hoặc chờ tường hết trước khi dùng R mở giao tranh. Không mặc định mọi kỹ năng của Ashe bị chặn.';
   }else if(s.kind==='beam_spell'&&d.kind==='projectile_wall'){
    relation='beam_exception';priority=4;
    advice=protect?'Final Spark là tia sát thương, không dựa vào vật thể bay đi qua Wind Wall. Đừng dùng W như lá chắn cho R Lux; né đường tia, giữ W cho kỹ năng dạng vật thể bay phù hợp.':'Final Spark là tia sáng, không đồng nhất với vật thể bay bị Wind Wall chặn. Vẫn cần góc trúng và an toàn; ngoại lệ này không áp dụng cho toàn bộ bộ kỹ năng Lux.';
   }else if((s.kind==='beam_spell'||s.kind==='traveling_projectile')&&d.kind!=='projectile_wall'){
    relation='spell_exception';priority=2;
    advice=protect?s.ability+' không được phân loại là đòn đánh trong ghi nhận này. Không dựa riêng vào '+d.ability+' để tránh kỹ năng; ưu tiên né đường tác động và giữ công cụ phòng thủ cho đòn đánh đủ điều kiện.':s.ability+' là kỹ năng gây tác động riêng, không suy ra bị '+d.ability+' vô hiệu chỉ vì đối thủ chặn đòn đánh. Vẫn kiểm tra giảm sát thương, vị trí và hiệu ứng khác.';
   }else continue;
   rows.push(reviewedPair('delivery',def,source,other,relation,priority,advice));
  }
  return sortWindows(rows);
 };
 // Defensive windows use a reviewed ability and known identities only. No live state or predicted damage.
 const survivalText={
  damage_reduction:{priority:2,enemy:'Nếu Unbreakable Will đang hoạt động, tránh dồn cả combo vào Alistar khi còn mục tiêu an toàn khác; câu hết R hoặc giữ sát thương cho sau R. Giảm sát thương không phải bất tử, giải CC lúc kích hoạt không phải miễn CC suốt R.',own:'Giữ Unbreakable Will cho lúc thực sự bị dồn sát thương hoặc cần giải CC; không bật quá sớm. Giảm sát thương không phải bất tử hay miễn CC suốt R.'},
  healing_amplification:{priority:2,enemy:'Nếu World Ender còn hoạt động, hạn chế cho Aatrox gây sát thương và lấy takedown; lùi khỏi vùng Q nguy hiểm, không kéo dài giao tranh bất lợi. Cân nhắc giảm hồi máu nếu hồi phục thực sự là vấn đề và có người áp dụng ổn định; không ép mua.',own:'World Ender tăng hồi phục và có thể kéo dài khi takedown. Chỉ commit khi có khả năng tiếp tục gây sát thương an toàn; không mặc định có reset, hồi đủ máu hoặc hồi sinh.'},
  grit_shield:{priority:2,enemy:'Haymaker: quan sát Grit và khiên Sett. Né tâm W, đổi góc hoặc giữ sát thương tới khi khiên suy giảm nếu an toàn. Khiên không phải hồi máu; giảm hồi máu không giải quyết riêng cơ chế khiên, không ép mua phá khiên.',own:'Haymaker dùng Grit để tạo khiên suy giảm và phản công. Căn thời điểm theo Grit và góc trúng, không giả định khiên luôn lớn hoặc mình sống được qua mọi burst.'},
  untargetable_window:{priority:4,enemy:'Nếu Playful / Trickster đang hoạt động, giữ kỹ năng cần trúng Fizz tới lúc hắn đáp; chuẩn bị né điểm đáp và giữ đường lui. Không suy ra E vô hiệu mọi hiệu ứng đã đặt trước.',own:'Giữ Playful / Trickster cho kỹ năng nguy hiểm hoặc đường thoát; cân nhắc điểm đáp và khả năng tái kích hoạt sớm. Không coi trạng thái không thể chọn mục tiêu là miễn mọi hiệu ứng đã đặt trước.'},
  death_prevention:{priority:5,enemy:'Nếu Undying Rage còn hiệu lực, Tryndamere chưa thể bị kết liễu. Dùng khoảng cách, peel hoặc đổi mục tiêu an toàn; giữ kết liễu đến sau R. Hắn vẫn có thể chịu sát thương và CC, và có thể bật R khi bị CC.',own:'Undying Rage ngăn chết trong cửa sổ có giới hạn, không miễn sát thương hoặc CC. Căn lúc bật R, tính đường rút trước khi hết; không mặc định sẽ sống sau khi hiệu lực kết thúc.'},
  outside_zone_denial:{priority:4,enemy:'Nếu Gwen ở trong Hallowed Mist và bạn ở ngoài, đừng phí kỹ năng vào mục tiêu đang được vùng bảo vệ. Chờ vùng hết, đổi mục tiêu hoặc chỉ vào trong nếu an toàn; không mặc định Gwen miễn sát thương với người ở trong vùng.',own:'Hallowed Mist bảo vệ Gwen khỏi đối thủ bên ngoài khi cô ở trong vùng; tận dụng vị trí, đừng coi đối thủ đã vào trong là bị vô hiệu. Không tự lao vào chỉ vì W còn sẵn.'},
  shared_death_zone:{priority:6,enemy:"Nếu Lamb's Respite đang hoạt động, cả hai phe trong vùng đều được bảo vệ khỏi kết liễu. Kiểm tra vị trí mục tiêu; giữ kết liễu cho sau khi vùng kết thúc hoặc mục tiêu ra khỏi vùng nếu an toàn. Không giả định mục tiêu trong vùng chỉ là đồng minh Kindred.",own:"Lamb's Respite có thể cứu đồng minh nhưng cũng cứu đối thủ trong vùng. Dùng khi lợi ích cứu người đáng giá; phối hợp vị trí, giữ đòn kết liễu cho sau khi vùng kết thúc. Không coi R là bảo vệ toàn bản đồ.",ally:"Kindred đồng minh: Lamb's Respite cũng có thể cứu đối thủ trong vùng. Phối hợp vị trí và đòn kết liễu khi vùng hết; đừng dồn hết combo vào mục tiêu đã chạm ngưỡng bảo vệ. Không mặc định Kindred sẽ bật R đúng lúc."}
 };
 const survivalWindows=(n,allies,enemies)=>{
  if(!profiles[n])return [];const known=xs=>[...new Set(xs)].filter(x=>x!==n&&profiles[x]).sort(),e=known(enemies),a=known(allies);
  if(!e.length)return [];const row=(x,side)=>({id:'1c-survival-'+x.champion.toLowerCase()+'-'+side,family:'survival',relation:x.activation.kind,side,priority:survivalText[x.activation.kind].priority,names:[x.champion],text:survivalText[x.activation.kind][side],evidenceLevel:'E2',inputLevel:'E3',claimId:x.id,sourceUrl:x.source.url,sourceUrls:[x.source.url],rankEffect:'none'});
  const own=reviewedAbilities.get(n),out=[];
  if(own&&survivalText[own.activation.kind])out.push(row(own,'own'));
  const ally=reviewedAbilities.get('Kindred');if(a.includes('Kindred')&&!e.includes('Kindred')&&ally)out.push(row(ally,'ally'));
  const threats=e.map(x=>reviewedAbilities.get(x)).filter(x=>x&&survivalText[x.activation.kind]).map(x=>row(x,'enemy'));
  return [...out,...sortWindows(threats)];
 };
 // Pre-game progression is separate from combat threat windows: no opponent is needed for own milestones.
 const powerText={
  power_level:{priority:4,check:'Cấp độ thực tế 5 / 9 / 13 và nội tại',own:'Divine Ascent: trước cấp 5 ưu tiên kinh nghiệm và farm an toàn; ở cấp 5 có tầm đánh xa, cấp 9 có sóng lửa khi đủ cộng dồn, cấp 13 tăng tầm và duy trì thưởng tối đa. Chỉ tranh chấp khi đủ điều kiện vị trí, trang bị và đồng đội.',ally:'Kayle đồng minh: bảo toàn kinh nghiệm, hỗ trợ wave an toàn trước cấp 5; khi đạt 9/13 hãy kiểm tra trang bị và góc đánh trước khi giao tranh. Không bỏ mọi mục tiêu chỉ để chờ scale.',enemy:'Kayle đối phương: nếu chưa cấp 5, khai thác lợi thế tầm đánh hoặc tempo khi an toàn; sau cấp 5/9/13 đánh giá lại tầm đánh và sát thương lan, không mặc định thắng hoặc thua theo cấp.'},
  power_damage_stack:{priority:2,check:'Điểm tích lũy Q thực tế',own:'Siphoning Strike: tích Q bằng last hit an toàn, ưu tiên mục tiêu cho nhiều điểm khi có thể; không đánh đổi mạng hoặc mọi objective vì một stack. Khi đã tích đủ theo tình huống, đánh giá khả năng áp sát trước khi duel.',ally:'Nasus đồng minh: tạo không gian farm Q nếu có thể, nhưng cân bằng wave và mục tiêu đội; kiểm tra lượng stack thực tế trước khi giao nhiệm vụ đánh cánh.',enemy:'Nasus đối phương: hạn chế farm Q bằng wave và trao đổi an toàn khi có lợi thế; kiểm tra stack, R và khoảng cách trước duel, không mặc định hắn yếu vì thời gian trận đấu.'},
  power_ap_stack:{priority:2,check:'Điểm Phenomenal Evil thực tế',own:'Phenomenal Evil Power: tích AP qua kỹ năng trúng tướng và takedown; tận dụng cơ hội an toàn thay vì ép trade. Đánh giá stack, trang bị và khả năng đặt lồng trước burst.',ally:'Veigar đồng minh: tạo góc kỹ năng và farm an toàn; không giả định đã đủ AP để kết liễu, phối hợp CC và kiểm tra trang bị.',enemy:'Veigar đối phương: tránh cho tích Phenomenal Evil miễn phí bằng các trao đổi bất lợi, giữ khoảng cách lồng; kiểm tra stack thực tế, không suy ra sát thương từ phút trận.'},
  power_form:{priority:5,check:'Dạng thực tế và tiến độ năng lượng',own:'The Darkin Scythe: sát thương lên tướng tay dài tích dạng Shadow Assassin, tướng cận chiến tích Rhaast; chuyển dạng khi đủ năng lượng và về căn cứ. Chọn hướng theo nhiệm vụ và đội hình, không ép gank mất tempo chỉ để lấy dạng. Build đề xuất không xác nhận đã chuyển dạng.',ally:'Kayn đồng minh: trước chuyển dạng ưu tiên pha phối hợp có lợi, không ép gank chỉ để tích năng lượng. Sau khi xác nhận dạng, phối hợp burst với Shadow Assassin hoặc giao tranh kéo dài với Rhaast theo tình huống.',enemy:'Kayn đối phương: trước chuyển dạng khai thác cửa sổ tempo nếu an toàn; khi đã xác nhận dạng, điều chỉnh bảo kê trước Shadow Assassin hoặc tránh giao tranh kéo dài bất lợi trước Rhaast. Không suy ra dạng từ build dự kiến.'},
  power_resource:{priority:4,check:'Nộ thực tế so với mốc 50',own:'Reign of Anger: kiểm tra Nộ trước trao đổi; từ 50 Nộ, kỹ năng đủ điều kiện được cường hóa và tiêu Nộ. Giữ Nộ cho công cụ phù hợp, không giả định lúc nào cũng đủ hoặc tự động dùng W.',ally:'Renekton đồng minh: kiểm tra Nộ và kỹ năng còn sẵn trước khi nối gank; từ 50 Nộ có thể cường hóa kỹ năng, không mặc định sẽ có W cường hóa.',enemy:'Renekton đối phương: kiểm tra mốc 50 Nộ trước trade, tránh nhịp cường hóa nguy hiểm và tận dụng khi Nộ đã tiêu nếu an toàn; Nộ thấp không bảo đảm thắng trao đổi.'},
  power_evolution:{priority:4,check:'Trang bị đã hoàn thành và kỹ năng đã tiến hóa',own:"Second Skin / Living Weapon: hoàn thành trang bị mở cơ hội tiến hóa kỹ năng. Kiểm tra kỹ năng nào đã tiến hóa; chọn theo hướng build đã khóa và nhiệm vụ, không coi trang bị đề xuất là đã mua hay mặc định thứ tự tiến hóa.",ally:"Kai'Sa đồng minh: kiểm tra trang bị hoàn thành và tiến hóa trước khi ép giao tranh; hỗ trợ farm an toàn, không coi build dự kiến là sức mạnh đã đạt.",enemy:"Kai'Sa đối phương: đánh giá lại khi hoàn thành trang bị và xác nhận tiến hóa; điều chỉnh khoảng cách và bảo kê theo kỹ năng thực tế, không mặc định Q/E/W đã tiến hóa."},
  power_mark:{priority:3,check:'Dấu ấn thực tế và thông tin bản đồ',own:"Mark of the Kindred: dấu ấn tăng sức mạnh kỹ năng, tầm đánh tăng ở mốc 3 và mỗi 3 dấu tiếp theo. Chỉ tranh dấu khi đường có ưu tiên, thông tin rừng và đường rút phù hợp; không ép invade vì một dấu.",ally:'Kindred đồng minh: hỗ trợ tranh dấu khi có ưu tiên đường và thông tin an toàn; không hy sinh wave hoặc mục tiêu lớn chỉ vì dấu. Kiểm tra dấu ấn thực tế trước giao tranh.',enemy:'Kindred đối phương: kiểm soát dấu ấn nếu có ưu tiên và thông tin rừng; không lao vào bẫy để cướp dấu. Kiểm tra dấu thực tế và tầm đánh, không suy ra đã đạt mốc 3 hay các mốc sau.'}
 };
 const powerWindows=(n,allies,enemies)=>{
  if(!profiles[n])return [];const known=xs=>[...new Set(xs)].filter(x=>x!==n&&profiles[x]).sort(),e=known(enemies),a=known(allies).filter(x=>!e.includes(x));
  const row=(x,side)=>({id:'1c-power-'+x.id+'-'+side,family:'power',relation:x.activation.kind,side,priority:powerText[x.activation.kind].priority,names:[x.champion],check:powerText[x.activation.kind].check,progress:'unknown',text:powerText[x.activation.kind][side],evidenceLevel:'E2',inputLevel:'E3',claimId:x.id,sourceUrl:x.source.url,sourceUrls:[x.source.url],rankEffect:'none'});
  const collect=(xs,side)=>xs.map(x=>reviewedPower.get(x)).filter(Boolean).map(x=>row(x,side)).sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id));
  const own=reviewedPower.get(n);return [...(own?[row(own,'own')]:[]),...collect(e,'enemy').slice(0,2),...collect(a,'ally').slice(0,1)];
 };
 // One conditional decision synthesis, derived from existing advice. Priority is editorial, not a matchup score.
 const claimById=new Map(RESEARCH1C.claims.map(x=>[x.id,x]));
 const pairGroups={attack_denial:'delivery',retaliation:'durability',cleanse_window:'control',airborne_exception:'response',cc_followup:'coordination',magic_followup:'coordination',dash_gate:'access',cc_immunity:'control',trap_followup:'coordination',ball_followup:'coordination',attack_support:'coordination'};
 // Index only known subject/side/opponent triples; pre-resolve provenance and direction once.
 const reviewedPairsByChampion=new Map();
 for(const rule of [...RESEARCH1C.reviewedPairs,...RESEARCH1C.mechanismPairs]){
  const first=claimById.get(rule.a),second=claimById.get(rule.b);if(!first||!second)continue;
  for(const isA of [true,false]){
   const n=isA?first.champion:second.champion,other=isA?second.champion:first.champion;
   const group=rule.template?(isA?rule.groupA:rule.groupB):(['attack_denial','dash_gate','cc_immunity','retaliation'].includes(rule.relation)&&!isA)?'response':pairGroups[rule.relation];
   const row={id:rule.id,family:'reviewed_pair',relation:rule.relation,group,side:rule.side,names:[other],text:isA?rule.adviceA:rule.adviceB,abilityLabels:rule.labels,claimId:rule.a,claimIds:[rule.a,rule.b],sourceUrl:first.source.url,sourceUrls:[first.source.url,second.source.url],evidenceLevel:'E2',inputLevel:'E3',rankEffect:'none',progress:'unknown',...(rule.template?{template:rule.template}:{})};
   if(!reviewedPairsByChampion.has(n))reviewedPairsByChampion.set(n,new Map());
   const index=reviewedPairsByChampion.get(n),key=rule.side+'|'+other,list=index.get(key)||[];list.push(row);index.set(key,list);
  }
 }
 const reviewedPairWindows=(n,allies,enemies)=>{
  const index=reviewedPairsByChampion.get(n);if(!index)return [];
  const a=new Set(allies.filter(x=>x!==n&&profiles[x])),e=new Set(enemies.filter(x=>x!==n&&profiles[x])),rows=[];
  for(const [side,own,opp] of [['ally',a,e],['enemy',e,a]])for(const other of own){
   if(opp.has(other))continue;
   for(const z of index.get(side+'|'+other)||[])rows.push({...z,names:[...z.names],abilityLabels:[...z.abilityLabels],claimIds:[...z.claimIds],sourceUrls:[...z.sourceUrls]});
  }
  return rows.sort((x,y)=>x.id.localeCompare(y.id));
 };
 const synthesisLabels={
  finish:['Kết liễu','Giữ kỹ năng kết liễu cho lúc mục tiêu thực sự có thể chết; nếu chưa đạt điều kiện, đổi mục tiêu hoặc lùi an toàn.'],
  delivery:['Gây sát thương','Kiểm tra cửa sổ chặn/né đòn hoặc vật thể bay đúng kỹ năng; đổi góc, mục tiêu hoặc giữ sát thương tới khi có đường truyền hợp lệ.'],
  access:['Tiếp cận','Chỉ áp sát khi có góc và công cụ phòng thủ liên quan đã được xử lý; không ép lao qua vùng cản.'],
  target:['Chọn mục tiêu','Kiểm tra khả năng chọn mục tiêu và vị trí trong/ngoài vùng; chờ hoặc đổi mục tiêu thay vì lao vào bằng mọi giá.'],
  control:['Khống chế','Kiểm tra miễn/chặn CC và nguồn khóa còn lại trước khi nối kỹ năng; không coi một kỹ năng đã dùng là hết mọi nguy hiểm.'],
  response:['Phòng thủ và ngoại lệ','Kiểm tra đúng kỹ năng, vị trí và thời điểm; giữ công cụ phản ứng phù hợp, không suy rộng thành miễn nhiễm cả bộ kỹ năng.'],
  durability:['Cửa sổ chống chịu','Cân nhắc chờ giảm sát thương, khiên hoặc hồi phục; đổi mục tiêu nếu an toàn. Không tự phá core vì một cơ chế.'],
  progression:['Ngưỡng sức mạnh','Kiểm tra cấp, tài nguyên, tiến hóa, trang bị hoặc tiến độ thực tế; không coi build dự kiến hay thời gian trận là đã đạt ngưỡng.'],
  coordination:['Phối hợp cơ chế','Chỉ nối kỹ năng khi điều kiện áp dụng, tầm và thời điểm của đồng đội thực sự phù hợp; không mặc định combo chắc chắn.'],
  pressure:['Áp lực còn lại','Kiểm tra nguồn khóa, dive hoặc poke còn sẵn và tầm đồng đội; không mặc định thứ tự kỹ năng.']
 };
 const synthesize=(n,allies,enemies,combat,power,plan=null)=>{
  const a=new Set(allies.filter(x=>profiles[x])),e=new Set(enemies.filter(x=>profiles[x]&&x!==n));
  const known=x=>x===n||a.has(x)||e.has(x),groups=new Map(),seen=new Set(),kind=plan?.kind||null;
  const classify=w=>{
   if(w.family==='power')return 'progression';
   if(w.family==='reviewed_pair')return w.group;
   const own=claimById.get(w.claimId)?.champion===n;
   if(w.family==='survival'){
    if(w.relation==='shared_death_zone'||w.relation==='death_prevention'&&w.side==='enemy')return 'finish';
    if(w.side==='own')return 'response';
    if(['untargetable_window','outside_zone_denial'].includes(w.relation))return 'target';
    return 'durability';
   }
   if(w.family==='delivery')return !own&&['attack_denial','projectile_denial'].includes(w.relation)?'delivery':'response';
   if(w.family==='access')return !own&&w.relation==='conditional_dash'?'access':'response';
   if(w.claimId&&!w.family)return own?'response':'control';
   // Name the inherited multi-lock condition without promoting it to reviewed evidence.
   if(['1c-lock-chain','nautilus-ahri','nautilus-rammus'].includes(w.id))return 'control';
   return 'pressure';
  };
  const priority=(g,w)=>({finish:90,delivery:kind==='reset'||kind==='dps'?95:76,access:kind==='burst'||kind==='follow'?94:82,target:85,control:w.inputLevel==='E3'?(kind==='reset'||kind==='burst'?93:80):(kind==='reset'||kind==='burst'?84:74),response:kind==='peel'||kind==='front'?92:64,durability:60,progression:45,coordination:68,pressure:70}[g]);
  for(const w of [...combat,...power]){
   if(!w?.id||seen.has(w.id)||!w.names?.length||!w.names.every(known))continue;
   seen.add(w.id);const g=classify(w),entry=groups.get(g)||{id:g,label:synthesisLabels[g][0],action:synthesisLabels[g][1],priority:priority(g,w),names:[],checks:[],sources:[]};
   entry.priority=Math.max(entry.priority,priority(g,w));
   const claim=claimById.get(w.claimId),abilities=w.abilityLabels||(w.claimIds||[w.claimId]).map(id=>claimById.get(id)).filter(Boolean).map(x=>x.activation?.ability||({self_cc_immunity:'Ragnarok',self_spell_shield:'Spell Shield',magic_shield_cc_immunity:'Black Shield'}[x.activation?.kind])||x.champion);
   const sourceIds=w.claimIds||[w.claimId].filter(Boolean);
   const subject=w.side==='ally'?'Đồng minh ':w.side==='own'||claim?.champion===n?'Bản thân / tương tác ': '';
   entry.names.push(...w.names.filter(x=>x!==n));entry.checks.push({id:w.id,label:subject+w.names.join(' + ')+(abilities.length?' · '+abilities.join(' / '):''),text:w.text,claimIds:sourceIds,sourceUrls:w.sourceUrls||[w.sourceUrl].filter(Boolean),progress:w.progress||'unknown'});
   entry.sources.push(...(w.sourceUrls||[w.sourceUrl].filter(Boolean)));groups.set(g,entry);
  }
  const all=[...groups.values()].map(g=>({...g,names:[...new Set(g.names)].sort(),sources:[...new Set(g.sources)].sort(),checks:g.checks.sort((x,y)=>x.id.localeCompare(y.id))})).sort((x,y)=>y.priority-x.priority||x.id.localeCompare(y.id));
  const primary=all.slice(0,2),additional=all.slice(2);
  let setup='Chưa khóa build và nhiệm vụ của lựa chọn này; đánh giá góc vào, tầm đồng đội và vai trò thực tế trước khi commit.';
  if(plan){
   if(plan.executionConstraint)setup=plan.executionConstraint;
   else if(kind==='reset')setup=plan.engage&&plan.engage!==n?'Theo nhịp setup của '+plan.engage+' nếu thực sự có góc và follow-up; không mở trước. Chỉ vào khi có mục tiêu tiếp cận được và cửa sổ takedown.':'Chưa có người mở phù hợp được xác nhận; không tự mở như tanker. Chờ setup, mục tiêu cô lập hoặc phản công có lợi.';
   else if(['peel','front'].includes(kind)&&['defensive','space'].includes(plan.personal))setup='Giữ vị trí giữa threat và '+(plan.carry&&plan.carry!==n?plan.carry:'carry')+'; tạo khoảng trống hoặc phản mở, không nhận nhiệm vụ mở bằng mọi giá.';
   else if(plan.personal==='primary'&&plan.engage===n)setup='Bạn là người mở dự kiến: chỉ mở khi có góc, tầm nhìn và đồng đội đủ tầm; không ép mở nếu điều kiện chưa đạt.';
   else if(kind==='dps')setup='Duy trì sát thương lên mục tiêu an toàn trong tầm'+(plan.peel&&plan.peel!==n?', giữ khoảng cách nhận hỗ trợ từ '+plan.peel:'')+'; không vượt tuyến trước chỉ để chase carry.';
   else if(kind==='poke')setup='Bào máu và kiểm soát wave trước; chỉ chuyển sang all-in nếu có lợi thế thực tế và đường lui.';
   else if(kind==='burst')setup='Chờ mục tiêu cô lập hoặc mất phòng thủ, chọn góc có đường thoát; không nhận vai trò tanker chính.';
   else if(plan.engage&&plan.engage!==n)setup='Theo nhịp '+plan.engage+' nếu có setup và đồng đội theo kịp; không suy ra kỹ năng đang sẵn.';
   else setup='Chờ setup, quân số và tầm follow-up thực tế; nếu thiếu người mở bền vững, ưu tiên phản công hoặc bắt lẻ.';
  }
  if(plan?.engageUncertain)setup+=' '+plan.engage+' chỉ là người mở có điều kiện; xác nhận role và build thực tế trước khi dựa vào tuyến trước.';
  const fallback=plan?.macroBranches?.[plan.macroBranches.length-1]?.action||'Nếu thiếu thông tin, quân số hoặc đường rút, không ép giao tranh; giữ wave, tầm nhìn hoặc đổi tài nguyên khi an toàn.';
  return {scope:plan?(plan.coverage||'Dự kiến'):'Lựa chọn chưa khóa',setup,primary,additional,fallback,readiness:'unknown',note:'Đây là điều kiện cần kiểm tra trước trận, không xác nhận cooldown, tiến độ, vị trí hoặc kết quả. Phải kiểm tra cả điều kiện còn lại; ưu tiên hiển thị không phải cho phép bỏ qua.',rankEffect:'none'};
 };
 const laneReady=(c,r)=>{const a=c.knownA||[],e=c.knownE||[];return r>=3?!!(a[3]&&a[4]&&e[3]&&e[4]):!!(a[r]&&e[r]);};
 const commit=(c,b,q)=>{
  const enemies=(c.enemyNames||c.e).filter(Boolean),out=[];
  const lock=enemies.filter(n=>signal(n,'lock')),dive=enemies.filter(n=>signal(n,'dive')),poke=enemies.filter(n=>signal(n,'poke'));
  if(['reset','dps','burst','follow'].includes(q.kind)&&lock.length>=2&&!q.commitRules.some(x=>x.names.every(n=>lock.includes(n))))out.push({id:'1c-lock-chain',names:lock.slice(0,3),text:'Có nhiều nguồn khóa theo tag baseline. Nếu một công cụ đã dùng, vẫn kiểm tra các nguồn còn lại trước khi tiếp cận; không mặc định chuỗi CC hoặc thời lượng khóa. Giữ đường rút và chờ đồng đội đủ tầm.',evidenceLevel:'E2',inputLevel:'E1'});
  const opener=dive.find(n=>lock.some(x=>x!==n));const follow=lock.find(n=>n!==opener);
  if(['dps','peel','poke','control'].includes(q.kind)&&opener&&follow&&!q.commitRules.some(x=>x.names.includes(opener)&&x.names.includes(follow)))out.push({id:'1c-dive-lock',names:[opener,follow],text:'Nếu nguồn áp sát mở và nguồn khóa khác đủ tầm, có thể nối áp lực lên backline. Giữ công cụ phòng thủ cho lượt vào, tránh đứng cô lập; không suy ra cooldown hoặc thứ tự kỹ năng.',evidenceLevel:'E2',inputLevel:'E1'});
  if(!out.length&&poke.length>=2&&['front','follow','peel'].includes(q.kind))out.push({id:'1c-poke-window',names:poke.slice(0,3),text:'Nếu bị bào máu trước objective, ưu tiên reset và wave; chỉ mở khi carry đủ tầm và còn máu. Không giả định đội đã mất máu.',evidenceLevel:'E2',inputLevel:'E1'});
  return [...out.slice(0,2),...controlWindows(c.n,enemies),...accessWindows(c.n,enemies),...damageWindows(c.n,enemies),...survivalWindows(c.n,c.allyNames||c.a,enemies),...reviewedPairWindows(c.n,c.allyNames||c.a,enemies)];
 };
 if(JSON.stringify(RESEARCH1C.ontology.champions)!==JSON.stringify(NAMES)||JSON.stringify(RESEARCH1C.ontology.fields)!==JSON.stringify(fields)||JSON.stringify(RESEARCH1C.ontology.signals)!==JSON.stringify(Object.keys(TAG)))throw Error('Knowledge ontology differs from frozen runtime');
 const context=(c,b,q)=>({champion:c.n,patch,role:S.role,archetype:b.plan,knownRoles:LANES.map((name,r)=>({name,ally:c.knownA[r]||null,enemy:c.knownE[r]||null,matchupReady:laneReady(c,r)})),knownIdentities:{ally:c.allyNames,enemy:c.enemyNames},mission:q.kind,engageType:q.engageType||null,plannedItems:itemCapabilities1b(b),evidence:'E1 inherited; E2 conditional inference; no empirical calibration'});
 return {patch,fields,profiles,rules,infer,laneReady,commit,context,controlWindows,accessWindows,damageWindows,survivalWindows,powerWindows,reviewedPairWindows,synthesize};
})();

function claimUI1c(c){const enemies=(c.enemyNames||c.e).filter(Boolean),allies=(c.allyNames||c.a).filter(Boolean),claims=[...new Set([c.n,...enemies,...(enemies.length&&allies.includes('Kindred')?['Kindred']:[])])].filter(Boolean).flatMap(n=>INTELLIGENCE1C.profiles[n]?.fields.mechanics.claims||[]);return claims.length?`<details><summary>Evidence cơ chế · ${claims.length} ghi nhận</summary>${claims.map(x=>`<p class="caption"><b>${H(x.champion)} · ${H(x.level)}</b> · ${H(x.statement)} · <a href="${H(x.source.url)}" target="_blank" rel="noopener noreferrer">Nguồn</a><br><small>${H(x.origin)} · ${H(x.patchScope)}</small></p>`).join('')}</details>`:'';}

function powerUI1c(q){const rows=q.powerWindows||[];return rows.length?panel('Ngưỡng sức mạnh · điều kiện',rows.map(x=>'<div class="rule"><b>'+H(x.names[0]+' · '+(x.side==='own'?'Bản thân':x.side==='ally'?'Đồng minh':'Đối thủ'))+'</b><p>'+H(x.text)+'</p><small>'+H('Cần kiểm tra: '+x.check+' · Chưa biết tiến độ thực tế')+' · <a href="'+H(x.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Nguồn</a></small></div>').join('')+'<small>Điều kiện trước trận; không dự đoán cấp, vàng, stack hoặc kết quả giao tranh.</small>'):'';}

function synthesisText1c(s){return ['ƯU TIÊN TRƯỚC GIAO TRANH · '+s.scope,'1. Setup: '+s.setup,...s.primary.map((g,i)=>(i+2)+'. '+g.label+': '+g.action+' Kiểm tra: '+g.checks.map(x=>x.label).join('; ')),...(s.additional.length?['Điều kiện còn lại (không bỏ qua): '+s.additional.map(g=>g.label+' — '+g.checks.map(x=>x.label).join('; ')).join(' | ')]:[]),'Nếu chưa đạt: '+s.fallback,s.note].join('\n');}
function synthesisUI1c(s){const group=g=>'<div class="rule"><b>'+H(g.label)+'</b><p>'+H(g.action)+'</p><small>'+H('Kiểm tra: '+g.checks.map(x=>x.label).join('; '))+'</small>'+g.checks.filter(x=>x.id.startsWith('1c-pair-')||x.id.startsWith('1c-mech-')).map(x=>'<p class="caption">'+H(x.text)+'</p>').join('')+(g.sources.length?'<p class="caption">'+g.sources.map((url,i)=>'<a href="'+H(url)+'" target="_blank" rel="noopener noreferrer">Nguồn '+(i+1)+'</a>').join(' · ')+'</p>':'')+'</div>';return '<div class="strategic115" data-synthesis1c><p class="gold"><b>Ưu tiên trước giao tranh</b></p><p>'+H(s.setup)+'</p>'+s.primary.map(group).join('')+(s.additional.length?'<details><summary>Điều kiện còn lại ('+s.additional.length+') · không bỏ qua</summary>'+s.additional.map(group).join('')+'</details>':'')+'<p class="warning"><b>Nếu chưa đạt:</b> '+H(s.fallback)+'</p><small>'+H(s.note)+'</small></div>';}

// Scoped reviewed field guidance is distinct from active interaction windows and ranking evidence.
function reviewedFieldNotes1c(c){const own=c.n,allies=(c.allyNames||c.a||[]).filter(Boolean),enemies=(c.enemyNames||c.e||[]).filter(Boolean);if(!INTELLIGENCE1C.profiles[own]||enemies.includes(own))return [];const a=new Set(allies),e=new Set(enemies);return RESEARCH1C.claims.filter(x=>x.decisionAdvice&&x.level==='E3').flatMap(x=>{const n=x.champion,side=n===own?'own':a.has(n)&&!e.has(n)?'ally':e.has(n)&&!a.has(n)?'enemy':null;return side?[{id:x.id,champion:n,field:x.field,side,text:x.decisionAdvice[side],sourceUrl:x.source.url,inputLevel:'E3',evidenceLevel:'E2',readiness:'unknown',rankEffect:'none'}]:[];});}
function reviewedFieldUI1c(c){const rows=reviewedFieldNotes1c(c);return rows.length?'<details data-reviewed-field1c><summary>Lưu ý cơ chế đã đối chiếu · '+rows.length+'</summary>'+rows.map(x=>'<p class="caption"><b>'+H(x.champion+' · '+({own:'Bản thân',ally:'Đồng minh',enemy:'Đối thủ'}[x.side]))+'</b> · '+H(x.text)+' · <a href="'+H(x.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Nguồn</a></p>').join('')+'<small>Điều kiện cần kiểm tra; không xác nhận trạng thái trận hoặc thay đổi điểm pick.</small></details>':'';}
function candidateFieldUI1c(n){
 const rows=reviewedFieldNotes1c({n,allyNames:[],enemyNames:[]});
 return rows.length?'<div data-candidate-field1c><small>Điều kiện cơ chế riêng của lựa chọn (không cộng điểm xếp hạng)</small>'+rows.map(x=>'<p class="caption">'+H(x.text)+' · <a href="'+H(x.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Nguồn</a></p>').join('')+'</div>':'';
}
function reviewedFieldText1c(c){const rows=reviewedFieldNotes1c(c);return rows.length?'LƯU Ý CƠ CHẾ ĐÃ ĐỐI CHIẾU: '+rows.map(x=>x.champion+' · '+({own:'Bản thân',ally:'Đồng minh',enemy:'Đối thủ'}[x.side])+': '+x.text+' ['+x.sourceUrl+']').join(' | '):'';}

/* Scoped pre-game loadout and multi-champion checks. Never assume purchase, selection or readiness. */
const CONTEXT_CLAIMS1c=new Map(RESEARCH1C.claims.map(x=>[x.id,x]));
// Index authored claim-list identities once; retain original ordering across known champions.
const CONTEXT_LIST_INDEX1c=new Map();
if(RESEARCH1C.contextRules){
 const spec=RESEARCH1C.contextRules;
 for(const ids of [...spec.loadout.map(x=>x.claims),...spec.multi.flatMap(x=>[x.own,x.ally,x.enemy])]){
  const byName=new Map();ids.forEach((id,i)=>{const x=CONTEXT_CLAIMS1c.get(id);if(!x)return;if(!byName.has(x.champion))byName.set(x.champion,[]);byName.get(x.champion).push({x,i});});
  CONTEXT_LIST_INDEX1c.set(ids,byName);
 }
}
function contextClaimMatch1c(ids,known){
 const index=CONTEXT_LIST_INDEX1c.get(ids);
 if(!index)return ids.map(id=>CONTEXT_CLAIMS1c.get(id)).filter(x=>x&&known.has(x.champion));
 return [...known].flatMap(n=>index.get(n)||[]).sort((a,b)=>a.i-b.i).map(z=>z.x);
}

function specialistWindows1c(c){
 const spec=RESEARCH1C.contextRules?.specialists||[],n=c?.n;
 if(!n||!INTELLIGENCE1C.profiles[n])return [];
 const a=new Set(c.allyNames||c.a||[]),e=new Set(c.enemyNames||c.e||[]);
 if(e.has(n))return [];
 const out=[];
 for(const rule of spec){
  const own=CONTEXT_CLAIMS1c.get(rule.own);if(own?.champion!==n)continue;
  const foes=rule.enemy.map(id=>CONTEXT_CLAIMS1c.get(id)).filter(x=>x&&e.has(x.champion)&&!a.has(x.champion));
  if(!foes.length)continue;
  const names=[...new Set(foes.map(x=>x.champion))];
  out.push({id:rule.id,type:'specialist',side:'enemy',names,text:rule.text.replace('{enemy}',names.join(', ')),claimIds:[own.id,...foes.map(x=>x.id)],sourceUrls:[...new Set([own.source.url,...foes.map(x=>x.source.url)])],inputLevel:'E3',evidenceLevel:'E2',rankEffect:'none',progress:'unknown',selection:'conditional'});
 }
 return out;
}
function specialistCandidateUI1c(n,ctx){
 const rows=specialistWindows1c({n,allyNames:ctx.a,enemyNames:ctx.e});
 return rows.length?'<div data-specialist-candidate1c><small>Điểm mạnh và đánh đổi theo đội hình đã biết · không cộng điểm</small>'+rows.map(x=>'<p class="caption">'+H(x.text)+' '+x.sourceUrls.map((u,i)=>'<a href="'+H(u)+'" target="_blank" rel="noopener noreferrer">Nguồn '+(i+1)+'</a>').join(' · ')+'</p>').join('')+'</div>':'';
}

function contextWindows1c(c,b){
 const spec=RESEARCH1C.contextRules;if(!spec||!c||!b||!INTELLIGENCE1C.profiles[c.n])return [];
 const own=c.n,a=new Set((c.allyNames||c.a||[]).filter(n=>n!==own&&INTELLIGENCE1C.profiles[n])),e=new Set((c.enemyNames||c.e||[]).filter(n=>n!==own&&INTELLIGENCE1C.profiles[n]));
 if((c.enemyNames||c.e||[]).includes(own))return [];
 for(const n of [...a])if(e.has(n)){a.delete(n);e.delete(n);}
 const eligible={own:new Set([own]),ally:a,enemy:e},match=(ids,side)=>contextClaimMatch1c(ids,eligible[side]);
 const spells=new Set(String(b.spell||'').split(/[+/]/).map(x=>x.trim())),items=new Set(b.items||[]),runes=new Set([b.rune,...(b.minor||[])]),out=[];
 const fmt=(s,vals)=>s.replace(/\{(\w+)\}/g,(_,k)=>vals[k]);
 const links=rows=>[...new Set(rows.map(x=>x.source.url))];
 for(const row of spec.loadout){
  const n=row.asset,kind=row.type;let url,input;
  if(kind==='item'){
   const ref=FOUNDATION.items[n];if(!items.has(n)||!ref||KDB.items[n]?.effect!==ref.effect)continue;
   url=FOUNDATION.sources[ref.source]?.url;input='E1 + E3';
  }else if(kind==='rune'){
   if(!runes.has(n)||KDB.runes[n]!==FOUNDATION.runes[n])continue;
   url=FOUNDATION.sources.runes.url;input='E1 + E3';
  }else{
   if(!spells.has(n))continue;url=spec.spellSource.url;input='E3';
  }
  if(!url)continue;
  for(const x of match(row.claims,row.side))out.push({id:row.id+'|'+x.id,type:kind,asset:n,side:row.side,names:[x.champion],text:fmt(row.text,{asset:n,name:x.champion}),claimIds:[x.id],sourceUrls:[...new Set([url,...links([x])])],inputLevel:input,evidenceLevel:'E2',rankEffect:'none',progress:'unknown',selection:kind==='spell'?'option_or_plan':'planned'});
 }
 for(const row of spec.multi){
  const ownRows=match(row.own,'own'),allyRows=match(row.ally,'ally'),enemyRows=match(row.enemy,'enemy');
  if(!ownRows.length||!allyRows.length||!enemyRows.length)continue;
  const names=x=>[...new Set(x.map(y=>y.champion))].join(', '),all=[...ownRows,...allyRows,...enemyRows];
  out.push({id:row.id,type:'team',side:'mixed',names:[...new Set(all.map(x=>x.champion))],text:fmt(row.text,{own,ally:names(allyRows),enemy:names(enemyRows)}),claimIds:[...new Set(all.map(x=>x.id))],sourceUrls:links(all),inputLevel:'E3',evidenceLevel:'E2',rankEffect:'none',progress:'unknown',selection:'conditional'});
 }
 return [...out,...specialistWindows1c(c)];
}
function contextWindowsUI1c(c,b){const rows=contextWindows1c(c,b);return rows.length?'<details data-context-windows1c><summary>Trang bị, rune, phép & phối hợp · '+rows.length+'</summary><small>Dự kiến / lựa chọn, không xác nhận đã mua hoặc đang sẵn.</small>'+rows.map(x=>'<p class="caption">'+H(x.text)+' <small>'+H('E2 từ '+x.inputLevel)+' · '+x.sourceUrls.map((u,i)=>'<a href="'+H(u)+'" target="_blank" rel="noopener noreferrer">Nguồn '+(i+1)+'</a>').join(' · ')+'</small></p>').join('')+'</details>':'';}
function contextWindowsText1c(c,b){const rows=contextWindows1c(c,b);return rows.length?'KIỂM TRA TRƯỚC TRẬN (dự kiến, không xác nhận trạng thái): '+rows.map(x=>'[E2 từ '+x.inputLevel+'] '+x.text+' ['+x.sourceUrls.join(' · ')+']').join(' | '):'';}
